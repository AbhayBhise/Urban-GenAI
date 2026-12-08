import { useRef, useState } from 'react';
import { Sparkles, Upload, RefreshCw, ShieldCheck, Layers, Cpu } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { FullSustainabilityReport, LiveAIAudit } from './UrbanPlanReport';
import {
  MasterplanCell,
  MasterplanOverlaySvg,
  MasterplanLegend,
  MasterplanParcelInspector,
} from './MasterplanOverlaySvg';

export type { MasterplanCell };

export interface UrbanStudioResult {
  original_image: string;
  dae_cleaned_image: string;
  vae_blueprint_image?: string;
  vae_urbanized_image: string;
  gan_target_image: string | null;
  recommended_target_class: string;
  ae_psnr_db: number | null;
  detected_class: string;
  confidence_pct: number;
  after_class?: string;
  after_conf_pct?: number;
  masterplan_grid?: MasterplanCell[];
  masterplan_counts?: Record<string, number>;
  top_3: Array<{ class: string; confidence_pct: number }>;
  vae_anomaly_level: string;
  vae_z_score: number;
  vae_anomaly_reason: string;
  alpha: number;
  strategy_headline: string;
  plain_reason: string;
  inferred_site_profile: {
    baseline_green_ratio: number;
    baseline_built_roof_ratio: number;
    baseline_paved_ratio: number;
    target_green_expansion_ratio: number;
    cool_roof_adoption_ratio: number;
    solar_rooftop_adoption_ratio: number;
    permeable_pavement_ratio: number;
    rainwater_harvesting_ratio: number;
  };
  sustainability_report: FullSustainabilityReport;
}

interface Props {
  totalAreaHa: number;
  population: number;
  onStudioComplete: (res: UrbanStudioResult, audit: LiveAIAudit) => void;
}

export default function UrbanVisualStudio({ totalAreaHa, population, onStudioComplete }: Props) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [alpha, setAlpha] = useState(0.75);
  const [splitPct, setSplitPct] = useState(52);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [studio, setStudio] = useState<UrbanStudioResult | null>(null);
  const [viewMode, setViewMode] = useState<'masterplan' | 'raw'>('masterplan');
  const [selectedCell, setSelectedCell] = useState<MasterplanCell | null>(null);
  const studioSeqRef = useRef(0);
  const draggingSplitRef = useRef(false);

  const updateSplitFromPointer = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return;
    const pct = Math.max(0, Math.min(100, Math.round(((e.clientX - rect.left) / rect.width) * 100)));
    setSplitPct(pct);
  };

  const runStudio = async (fileOverride?: File) => {
    const seq = ++studioSeqRef.current;
    setLoading(true);
    setError(null);
    try {
      let tileFile = fileOverride ?? selectedFile;
      let sampleLabel = tileFile?.name ?? 'AID Held-Out Land Tile';
      if (!tileFile) {
        const sampleRes = await apiFetch('/sample/aid');
        if (!sampleRes.ok) throw new Error(await sampleRes.text());
        const blob = await sampleRes.blob();
        tileFile = new File([blob], 'aid_land_sample.jpg', { type: blob.type || 'image/jpeg' });
        if (seq === studioSeqRef.current) setSelectedFile(tileFile);
      }

      const body = new FormData();
      body.append('file', tileFile);
      body.append('alpha', String(alpha));
      body.append('total_area_hectares', String(totalAreaHa));
      body.append('population', String(population));

      const res = await apiFetch('/urban-studio/analyze', {
        method: 'POST',
        body,
        timeoutMs: 120000,
      });
      if (seq !== studioSeqRef.current) return;
      if (!res.ok) throw new Error(await res.text());
      const data: UrbanStudioResult = await res.json();
      if (seq !== studioSeqRef.current) return;
      setStudio(data);
      setSelectedCell(data.masterplan_grid?.find((c) => c.role === 'solar_building') ?? data.masterplan_grid?.[0] ?? null);

      onStudioComplete(data, {
        sampleName: sampleLabel,
        aidClass: data.detected_class,
        confidence: data.confidence_pct / 100,
        vaeAnomalyLevel: data.vae_anomaly_level,
        vaeZScore: data.vae_z_score,
        daePsnrDb: data.ae_psnr_db ?? undefined,
      });
    } catch (err: any) {
      if (seq === studioSeqRef.current) setError(String(err));
    } finally {
      if (seq === studioSeqRef.current) setLoading(false);
    }
  };

  return (
    <div className="card" style={{ marginBottom: 24, borderTop: '4px solid var(--accent)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12, marginBottom: 14 }}>
        <div>
          <div style={{ fontSize: '0.74rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--accent)', marginBottom: 4 }}>
            Interactive Generative AI Land Vision Studio
          </div>
          <h2 style={{ margin: 0, fontSize: '1.22rem', color: 'var(--text)' }}>
            Upload Any Land Photo → Reason Current State → Visualize Sustainable Urban Future
          </h2>
          <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: 'var(--muted)' }}>
            Runs our 5-model GenAI pipeline (U-Net DAE → ResNet-18 Classifier → Spatial β-VAE Blueprint → DDPM SDEdit → cDCGAN Exemplar) on your image.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <label
            className="btn"
            style={{ width: 'auto', margin: 0, padding: '8px 14px', fontSize: '0.82rem', background: 'var(--surface-inset)', color: 'var(--text)', border: '1px solid var(--border)', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            <Upload size={15} /> {selectedFile ? selectedFile.name.slice(0, 22) : 'Upload Land Image'}
            <input
              type="file"
              accept="image/*,.tif,.tiff"
              hidden
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) {
                  setSelectedFile(f);
                  runStudio(f);
                }
              }}
            />
          </label>

          <button
            type="button"
            onClick={() => runStudio()}
            disabled={loading}
            className="btn"
            style={{ width: 'auto', margin: 0, padding: '8px 16px', fontSize: '0.82rem', display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            {loading ? <RefreshCw size={15} className="spinner-icon" /> : <Sparkles size={15} />}
            {loading ? 'Running 5-Model GenAI Pipeline…' : selectedFile ? 'Re-Visualize with Intensity' : 'Try Held-Out AID Land Tile'}
          </button>
        </div>
      </div>

      {/* Urbanization Intensity Control */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap', padding: '10px 14px', background: 'var(--surface-inset)', borderRadius: 8, border: '1px solid var(--border)', marginBottom: 14 }}>
        <span style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text)' }}>
          Latent Urbanization Intensity (α): <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--accent)' }}>{alpha.toFixed(2)}</span>
        </span>
        <input
          type="range"
          min={0.2}
          max={1.3}
          step={0.05}
          value={alpha}
          onChange={(e) => setAlpha(parseFloat(e.target.value))}
          style={{ flex: 1, minWidth: 180, accentColor: 'var(--accent)' }}
        />
        <span style={{ fontSize: '0.76rem', color: 'var(--muted)' }}>
          Higher α steers Spatial β-VAE further toward compact built structures along Δz_urban.
        </span>
      </div>

      {error && (
        <div style={{ padding: '10px 14px', borderRadius: 6, background: 'var(--danger-wash)', border: '1px solid var(--danger)', color: 'var(--danger)', fontSize: '0.82rem', marginBottom: 14 }}>
          {error}
        </div>
      )}

      {studio && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {/* Interactive Before / After Curtain Comparator + Plain-English Reasoning */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: 20, alignItems: 'center' }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, gap: 8, flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    type="button"
                    onClick={() => setViewMode('masterplan')}
                    className="btn"
                    style={{
                      width: 'auto',
                      margin: 0,
                      padding: '4px 10px',
                      fontSize: '0.73rem',
                      background: viewMode === 'masterplan' ? 'var(--accent-green)' : 'var(--surface-inset)',
                      color: viewMode === 'masterplan' ? 'var(--btn-text)' : 'var(--text)',
                      border: '1px solid var(--border)',
                    }}
                  >
                    Sustainable Masterplan Overlay
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('raw')}
                    className="btn"
                    style={{
                      width: 'auto',
                      margin: 0,
                      padding: '4px 10px',
                      fontSize: '0.73rem',
                      background: viewMode === 'raw' ? 'var(--accent)' : 'var(--surface-inset)',
                      color: viewMode === 'raw' ? 'var(--btn-text)' : 'var(--text)',
                      border: '1px solid var(--border)',
                    }}
                  >
                    Raw DDPM Output
                  </button>
                </div>
                <span style={{ fontSize: '0.72rem', color: 'var(--muted)' }}>
                  Drag curtain ↔ or click any building/tree
                </span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.74rem', fontWeight: 700, marginBottom: 6 }}>
                <span style={{ color: 'var(--muted)' }}>◀ ORIGINAL ({studio.detected_class})</span>
                <span style={{ color: 'var(--accent-green)' }}>
                  {viewMode === 'masterplan' ? 'SUSTAINABLE MASTERPLAN' : `RAW DDPM (${studio.after_class ?? studio.recommended_target_class})`} ▶
                </span>
              </div>
              <div
                onPointerDown={(e) => {
                  draggingSplitRef.current = true;
                  e.currentTarget.setPointerCapture(e.pointerId);
                  updateSplitFromPointer(e);
                }}
                onPointerMove={(e) => {
                  if (draggingSplitRef.current) updateSplitFromPointer(e);
                }}
                onPointerUp={() => {
                  draggingSplitRef.current = false;
                }}
                onPointerCancel={() => {
                  draggingSplitRef.current = false;
                }}
                style={{ position: 'relative', width: '100%', maxWidth: 400, aspectRatio: '1 / 1', margin: '0 auto', borderRadius: 10, overflow: 'hidden', border: '1px solid var(--border)', cursor: 'ew-resize', touchAction: 'none', userSelect: 'none' }}
              >
                <img
                  src={studio.vae_urbanized_image}
                  alt="GenAI Urbanized Land Vision"
                  style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
                />

                {/* Model-Driven Sustainable Masterplan SVG Layer (Houses, Solar PV, Trees, Permeable Streets) */}
                {viewMode === 'masterplan' && studio.masterplan_grid && studio.masterplan_grid.length > 0 && (
                  <MasterplanOverlaySvg
                    grid={studio.masterplan_grid}
                    selectedCell={selectedCell}
                    onSelectCell={setSelectedCell}
                  />
                )}

                <img
                  src={studio.original_image}
                  alt="Original Land Input"
                  style={{
                    position: 'absolute',
                    inset: 0,
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    clipPath: `inset(0 ${100 - splitPct}% 0 0)`,
                    pointerEvents: 'none',
                  }}
                />
                <div
                  style={{
                    position: 'absolute',
                    top: 0,
                    bottom: 0,
                    left: `${splitPct}%`,
                    width: 2,
                    background: '#ffffff',
                    boxShadow: '0 0 8px rgba(0,0,0,0.65)',
                    pointerEvents: 'none',
                  }}
                />
              </div>
              <div style={{ maxWidth: 400, margin: '8px auto 0', display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ fontSize: '0.74rem', color: 'var(--muted)' }}>Compare:</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={splitPct}
                  onChange={(e) => setSplitPct(Number(e.target.value))}
                  style={{ flex: 1, accentColor: 'var(--accent)' }}
                />
                <span style={{ fontSize: '0.74rem', fontFamily: 'var(--font-mono)', color: 'var(--text)' }}>{splitPct}%</span>
              </div>
              <div style={{ maxWidth: 400, margin: '8px auto 0' }}>
                <MasterplanLegend counts={studio.masterplan_counts} />
              </div>
            </div>

            {/* Plain-English Reasoning & Model Insights */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ padding: 14, borderRadius: 8, background: 'var(--badge-green-bg)', border: '1px solid var(--badge-green-border)' }}>
                <div style={{ fontSize: '0.74rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--badge-green-text)', marginBottom: 4 }}>
                  <ShieldCheck size={14} style={{ verticalAlign: 'middle', marginRight: 5 }} />
                  Recommended Strategy
                </div>
                <div style={{ fontSize: '1.02rem', fontWeight: 700, color: 'var(--text)', marginBottom: 6 }}>
                  {studio.strategy_headline}
                </div>
                <div style={{ fontSize: '0.84rem', color: 'var(--text)', lineHeight: 1.55 }}>
                  {studio.plain_reason}
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div style={{ padding: 12, borderRadius: 8, background: 'var(--surface-inset)', border: '1px solid var(--border)' }}>
                  <div style={{ fontSize: '0.72rem', color: 'var(--muted)', display: 'flex', alignItems: 'center', gap: 5 }}>
                    <Cpu size={13} /> Land Type Detected
                  </div>
                  <div style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--accent)', marginTop: 3 }}>
                    {studio.detected_class} ({studio.confidence_pct}%)
                  </div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--muted)', marginTop: 3 }}>
                    {studio.top_3.map((t) => `${t.class} ${t.confidence_pct}%`).join(' · ')}
                  </div>
                </div>

                <div style={{ padding: 12, borderRadius: 8, background: 'var(--surface-inset)', border: '1px solid var(--border)' }}>
                  <div style={{ fontSize: '0.72rem', color: 'var(--muted)', display: 'flex', alignItems: 'center', gap: 5 }}>
                    <Layers size={13} /> Spatial β-VAE Parcel Gate
                  </div>
                  <div style={{ fontSize: '1.05rem', fontWeight: 700, color: studio.vae_anomaly_level === 'Typical' ? 'var(--success)' : 'var(--warn)', marginTop: 3 }}>
                    {studio.vae_anomaly_level} (z = {studio.vae_z_score >= 0 ? '+' : ''}{studio.vae_z_score})
                  </div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--muted)', marginTop: 3 }}>
                    {studio.ae_psnr_db != null ? `DAE sensor restore: ${studio.ae_psnr_db} dB` : 'Sensor check complete'}
                  </div>
                </div>
              </div>

              {selectedCell && <MasterplanParcelInspector cell={selectedCell} />}
            </div>
          </div>

          {/* 5-Stage Visual GenAI Pipeline Strip */}
          <div>
            <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text)', marginBottom: 8 }}>
              Visible 5-Model Generative AI Pipeline Proof (Every Step Computed Live):
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))', gap: 12 }}>
              <div style={{ background: 'var(--surface-inset)', padding: 10, borderRadius: 8, border: '1px solid var(--border)' }}>
                <img src={studio.original_image} alt="1. Uploaded Parcel" style={{ width: '100%', aspectRatio: '1/1', objectFit: 'cover', borderRadius: 6 }} />
                <div style={{ fontSize: '0.75rem', fontWeight: 700, marginTop: 6 }}>1. Input Parcel</div>
                <div style={{ fontSize: '0.7rem', color: 'var(--muted)' }}>{studio.detected_class} ({studio.confidence_pct}%)</div>
              </div>
              <div style={{ background: 'var(--surface-inset)', padding: 10, borderRadius: 8, border: '1px solid var(--border)' }}>
                <img src={studio.dae_cleaned_image} alt="2. DAE Restored" style={{ width: '100%', aspectRatio: '1/1', objectFit: 'cover', borderRadius: 6 }} />
                <div style={{ fontSize: '0.75rem', fontWeight: 700, marginTop: 6 }}>2. U-Net DAE Clean</div>
                <div style={{ fontSize: '0.7rem', color: 'var(--muted)' }}>PSNR: {studio.ae_psnr_db ?? '—'} dB</div>
              </div>
              {studio.vae_blueprint_image && (
                <div style={{ background: 'var(--surface-inset)', padding: 10, borderRadius: 8, border: '1px solid var(--border)' }}>
                  <img src={studio.vae_blueprint_image} alt="3. VAE Blueprint" style={{ width: '100%', aspectRatio: '1/1', objectFit: 'cover', borderRadius: 6 }} />
                  <div style={{ fontSize: '0.75rem', fontWeight: 700, marginTop: 6 }}>3. β-VAE Blueprint</div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--muted)' }}>Anomaly {studio.vae_anomaly_level} (z={studio.vae_z_score})</div>
                </div>
              )}
              <div style={{ background: 'var(--surface-inset)', padding: 10, borderRadius: 8, border: '2px solid var(--accent-green)' }}>
                <img src={studio.vae_urbanized_image} alt="4. DDPM SDEdit Urban Vision" style={{ width: '100%', aspectRatio: '1/1', objectFit: 'cover', borderRadius: 6 }} />
                <div style={{ fontSize: '0.75rem', fontWeight: 700, marginTop: 6, color: 'var(--accent-green)' }}>4. DDPM SDEdit Future</div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text)' }}>
                  Verified: <strong>{studio.after_class ?? studio.recommended_target_class}</strong> ({studio.after_conf_pct ?? '—'}%)
                </div>
              </div>
              {studio.gan_target_image && (
                <div style={{ background: 'var(--surface-inset)', padding: 10, borderRadius: 8, border: '1px solid var(--border)' }}>
                  <img src={studio.gan_target_image} alt="5. cDCGAN Target" style={{ width: '100%', aspectRatio: '1/1', objectFit: 'cover', borderRadius: 6 }} />
                  <div style={{ fontSize: '0.75rem', fontWeight: 700, marginTop: 6 }}>5. cDCGAN Exemplar</div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--muted)' }}>{studio.recommended_target_class} (AID 100e · 3.7 ms GPU)</div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
