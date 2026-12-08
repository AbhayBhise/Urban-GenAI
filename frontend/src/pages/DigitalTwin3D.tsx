import { useEffect, useRef, useState } from 'react';
import {
  Box,
  Upload,
  Sparkles,
  Loader2,
  Sliders,
  Ruler,
  Leaf,
  Sun,
  Droplets,
  ShieldCheck,
  AlertTriangle,
  Cpu,
  Image as ImageIcon,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import Urban3DDigitalTwin from '../components/Urban3DDigitalTwin';
import TransparencyBanner from '../lib/TransparencyBanner';

interface SampleItem {
  name: string;
  label: string;
}

function parseParcelFootprint(footprint?: string, areaM2 = 16384): { width: number; height: number } {
  if (footprint) {
    const m = footprint.match(/([\d.]+)\s*m\s*x\s*([\d.]+)\s*m/i);
    if (m) {
      const w = parseFloat(m[1]);
      const h = parseFloat(m[2]);
      if (Number.isFinite(w) && Number.isFinite(h) && w > 0 && h > 0) {
        return { width: w, height: h };
      }
    }
  }
  const side = Math.sqrt(Math.max(areaM2, 100));
  return { width: side, height: side };
}

export default function DigitalTwin3D() {
  const [samples, setSamples] = useState<SampleItem[]>([]);
  const [selectedSample, setSelectedSample] = useState<string>('');
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [wardName, setWardName] = useState('Pune TOD 3D Digital Twin Parcel');
  const [gsd, setGsd] = useState(1.0);
  const [scenarioMode, setScenarioMode] = useState<'fast' | 'photorealistic' | 'both'>('fast');

  // Interactive 3D intervention sliders (also used for live 3D simulation before/alongside inference)
  const [greenAdd, setGreenAdd] = useState(0.14);
  const [coolRoof, setCoolRoof] = useState(0.6);
  const [solarRoof, setSolarRoof] = useState(0.5);
  const [permPave, setPermPave] = useState(0.45);
  const [rwhRatio, setRwhRatio] = useState(0.65);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<any>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const autoRanRef = useRef(false);

  const run3DInference = async (opts?: {
    sampleName?: string;
    fileOverride?: File | null;
    wardOverride?: string;
  }) => {
    const targetFile = opts?.fileOverride !== undefined ? opts.fileOverride : uploadedFile;
    const targetSample = opts?.sampleName ?? selectedSample;
    const targetWard = opts?.wardOverride ?? wardName;

    if (!targetFile && !targetSample) return;

    setLoading(true);
    setError(null);
    try {
      const fd = new FormData();
      if (targetFile) {
        fd.append('file', targetFile);
      } else if (targetSample) {
        fd.append('sample_name', targetSample);
      }
      fd.append('gsd_m_per_px', String(gsd));
      fd.append('ward_name', targetWard || '3D Digital Twin Parcel');
      fd.append('scenario_mode', scenarioMode);
      fd.append('grid_size', '20');

      const res = await apiFetch('/infer/3d', { method: 'POST', body: fd, timeoutMs: 180000 });
      if (!res.ok) {
        const msg = res.status === 401 ? 'API key required — configure URBANGEN_API_KEY in sidebar.' : await res.text();
        setError(msg);
        return;
      }
      const data = await res.json();
      setResult(data);
    } catch (e: any) {
      setError(String(e?.message || e));
    } finally {
      setLoading(false);
    }
  };

  // Load built-in sample tiles on mount and auto-populate the 3D scene
  useEffect(() => {
    apiFetch('/3d/samples')
      .then((r) => (r.ok ? r.json() : { samples: [] }))
      .then((d) => {
        const list: SampleItem[] = Array.isArray(d.samples) ? d.samples : [];
        setSamples(list);
        if (list.length > 0 && !autoRanRef.current) {
          autoRanRef.current = true;
          const preferred =
            list.find((s) => s.name.includes('denseresidential')) ||
            list.find((s) => s.name.includes('buildings')) ||
            list[0];
          const nextWard = `Pune 3D Site (${preferred.label})`;
          setSelectedSample(preferred.name);
          setWardName(nextWard);
          run3DInference({ sampleName: preferred.name, fileOverride: null, wardOverride: nextWard });
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrl && previewUrl.startsWith('blob:')) {
        try { URL.revokeObjectURL(previewUrl); } catch {}
      }
    };
  }, [previewUrl]);

  const handleFileChange = (f: File | null) => {
    if (!f) return;
    const nextWard = `Uploaded 3D Site (${f.name.replace(/\.[^.]+$/, '')})`;
    setUploadedFile(f);
    setSelectedSample('');
    setPreviewUrl((prev) => {
      if (prev && prev.startsWith('blob:')) {
        try { URL.revokeObjectURL(prev); } catch {}
      }
      return URL.createObjectURL(f);
    });
    setWardName(nextWard);
    run3DInference({ fileOverride: f, sampleName: '', wardOverride: nextWard });
  };

  const handleSelectSample = (s: SampleItem) => {
    const nextWard = `Pune 3D Site (${s.label})`;
    setUploadedFile(null);
    setPreviewUrl((prev) => {
      if (prev && prev.startsWith('blob:')) {
        try { URL.revokeObjectURL(prev); } catch {}
      }
      return null;
    });
    setSelectedSample(s.name);
    setWardName(nextWard);
    run3DInference({ sampleName: s.name, fileOverride: null, wardOverride: nextWard });
  };

  const dim = result?.sustainable_plan?.site_dimensions_and_scale;
  const lc = result?.sustainable_plan?.measured_land_cover;
  const zon = result?.sustainable_plan?.zoning_and_engineering_envelope;
  const env = result?.sustainable_plan?.environmental_metrics;
  const parsed = parseParcelFootprint(dim?.parcel_footprint_m, dim?.total_area_m2 ?? 16384);

  return (
    <div>
      {/* Hero Banner */}
      <div className="hero-banner" style={{ marginBottom: 22 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16 }}>
          <div style={{ maxWidth: 820 }}>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  fontSize: '0.74rem',
                  fontFamily: 'var(--font-mono)',
                  color: 'var(--badge-blue-text)',
                  border: '1px solid var(--badge-blue-border)',
                  borderRadius: 999,
                  padding: '4px 11px',
                  background: 'var(--badge-blue-bg)',
                  fontWeight: 700,
                }}
              >
                <Box size={13} /> DEDICATED 3D ENDPOINT · POST /infer/3d
              </span>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  fontSize: '0.74rem',
                  fontFamily: 'var(--font-mono)',
                  color: 'var(--badge-green-text)',
                  border: '1px solid var(--badge-green-border)',
                  borderRadius: 999,
                  padding: '4px 11px',
                  background: 'var(--badge-green-bg)',
                  fontWeight: 700,
                }}
              >
                <Cpu size={13} /> ALL 6 NEURAL MODELS UNIFIED IN 3D
              </span>
            </div>
            <h1 className="panel-title" style={{ marginBottom: 6 }}>
              3D Urban Digital Twin Studio
            </h1>
            <div className="panel-desc">
              Interactive 360° 3D visualization uniting all 6 neural pipelines: U-Net DAE ground texture restoration,
              ResNet-18 30-class zoning envelopes, Spatial β-VAE 3D anomaly relief terrain, cDCGAN/DDIM counterfactual
              surfaces, biophysical building massing, rooftop Solar PV, green canopy, and RWH hydrology.
            </div>
          </div>
        </div>
      </div>

      <div style={{ marginBottom: 18 }}>
        <TransparencyBanner compact />
      </div>

      {/* Top Controls: Sample Tiles + Upload + 3D Parameters */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-title" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            <ImageIcon size={17} style={{ color: 'var(--accent)' }} />
            1. Select Aerial Tile or Upload Site Photo
          </span>
          {result && (
            <span style={{ fontSize: '0.78rem', fontFamily: 'var(--font-mono)', color: 'var(--success)' }}>
              ✓ 6-Model 3D Inference Ready ({result.pipeline_latency_ms} ms)
            </span>
          )}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16, alignItems: 'start' }}>
          {/* Built-in Samples + Upload */}
          <div>
            <div style={{ fontSize: '0.78rem', color: 'var(--muted)', marginBottom: 8 }}>
              One-click built-in satellite parcels (zero setup required):
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
              {samples.map((s) => (
                <button
                  key={s.name}
                  type="button"
                  onClick={() => handleSelectSample(s)}
                  disabled={loading}
                  style={{
                    padding: '6px 10px',
                    borderRadius: 6,
                    fontSize: '0.76rem',
                    cursor: 'pointer',
                    border: selectedSample === s.name ? '1px solid var(--accent)' : '1px solid var(--border)',
                    background: selectedSample === s.name ? 'var(--active-tint)' : 'var(--bg)',
                    color: selectedSample === s.name ? 'var(--accent)' : 'var(--text)',
                    fontWeight: selectedSample === s.name ? 600 : 400,
                  }}
                >
                  {s.label}
                </button>
              ))}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              hidden
              onChange={(e) => {
                const picked = e.target.files?.[0] || null;
                e.target.value = '';
                handleFileChange(picked);
              }}
            />
            <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn"
                style={{ width: 'auto', margin: 0, padding: '8px 14px', fontSize: '0.82rem', display: 'inline-flex', alignItems: 'center', gap: 6 }}
                onClick={() => fileInputRef.current?.click()}
                disabled={loading}
              >
                <Upload size={14} /> Upload Custom Image
              </button>
              <button
                type="button"
                className="btn"
                style={{
                  width: 'auto',
                  margin: 0,
                  padding: '8px 16px',
                  fontSize: '0.82rem',
                  background: '#10b981',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                }}
                onClick={() => run3DInference()}
                disabled={loading || (!uploadedFile && !selectedSample)}
              >
                {loading ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
                {loading ? 'Building 3D Twin…' : 'Rebuild 3D Digital Twin'}
              </button>
            </div>
            {previewUrl && (
              <div style={{ marginTop: 10, display: 'flex', alignItems: 'center', gap: 10 }}>
                <img
                  src={previewUrl}
                  alt="Custom upload"
                  style={{ width: 56, height: 56, borderRadius: 6, objectFit: 'cover', border: '1px solid var(--border)' }}
                />
                <span style={{ fontSize: '0.76rem', color: 'var(--muted)' }}>{uploadedFile?.name}</span>
              </div>
            )}
          </div>

          {/* Scale & Mode */}
          <div style={{ display: 'grid', gap: 10 }}>
            <div>
              <label style={{ fontSize: '0.78rem', color: 'var(--muted)', display: 'block', marginBottom: 4 }}>
                Ground Sample Distance (Scale): <strong style={{ color: 'var(--text)' }}>{gsd.toFixed(1)} m/px</strong>
              </label>
              <input
                type="range"
                min={0.3}
                max={5.0}
                step={0.1}
                value={gsd}
                onChange={(e) => setGsd(parseFloat(e.target.value))}
                style={{ width: '100%' }}
              />
            </div>
            <div>
              <label style={{ fontSize: '0.78rem', color: 'var(--muted)', display: 'block', marginBottom: 4 }}>
                Counterfactual 3D Texture Generator
              </label>
              <select
                value={scenarioMode}
                onChange={(e) => setScenarioMode(e.target.value as any)}
                style={{
                  width: '100%',
                  padding: '7px 10px',
                  borderRadius: 6,
                  border: '1px solid var(--border)',
                  background: 'var(--bg)',
                  color: 'var(--text)',
                  fontSize: '0.82rem',
                }}
              >
                <option value="fast">Fast Edge Mode (Residual cDCGAN)</option>
                <option value="photorealistic">Photorealistic Mode (20-Step DDIM)</option>
                <option value="both">Dual Comparison (cDCGAN + DDIM)</option>
              </select>
            </div>
          </div>

          {/* Live 3D Sustainable Retrofit Sliders */}
          <div style={{ display: 'grid', gap: 8 }}>
            <div style={{ fontSize: '0.78rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
              <Sliders size={14} style={{ color: 'var(--accent)' }} /> Live 3D Intervention Controls
            </div>
            <label style={{ fontSize: '0.74rem', color: 'var(--muted)', display: 'flex', justifyContent: 'space-between', gap: 8 }}>
              <span>Green Canopy (+{(greenAdd * 100).toFixed(0)}%)</span>
              <input type="range" min={0} max={0.3} step={0.02} value={greenAdd} onChange={(e) => setGreenAdd(parseFloat(e.target.value))} />
            </label>
            <label style={{ fontSize: '0.74rem', color: 'var(--muted)', display: 'flex', justifyContent: 'space-between', gap: 8 }}>
              <span>Solar PV Roofs ({(solarRoof * 100).toFixed(0)}%)</span>
              <input type="range" min={0} max={1} step={0.05} value={solarRoof} onChange={(e) => setSolarRoof(parseFloat(e.target.value))} />
            </label>
            <label style={{ fontSize: '0.74rem', color: 'var(--muted)', display: 'flex', justifyContent: 'space-between', gap: 8 }}>
              <span>Cool Roof SRI≥78 ({(coolRoof * 100).toFixed(0)}%)</span>
              <input type="range" min={0} max={1} step={0.05} value={coolRoof} onChange={(e) => setCoolRoof(parseFloat(e.target.value))} />
            </label>
            <label style={{ fontSize: '0.74rem', color: 'var(--muted)', display: 'flex', justifyContent: 'space-between', gap: 8 }}>
              <span>RWH &amp; Bioswales ({(rwhRatio * 100).toFixed(0)}%)</span>
              <input type="range" min={0} max={1} step={0.05} value={rwhRatio} onChange={(e) => setRwhRatio(parseFloat(e.target.value))} />
            </label>
            <label style={{ fontSize: '0.74rem', color: 'var(--muted)', display: 'flex', justifyContent: 'space-between', gap: 8 }}>
              <span>Permeable Paving ({(permPave * 100).toFixed(0)}%)</span>
              <input type="range" min={0} max={1} step={0.05} value={permPave} onChange={(e) => setPermPave(parseFloat(e.target.value))} />
            </label>
          </div>
        </div>

        {error && (
          <div
            style={{
              marginTop: 12,
              padding: '10px 14px',
              borderRadius: 8,
              background: 'rgba(225,29,72,0.1)',
              border: '1px solid rgba(225,29,72,0.35)',
              color: '#fb7185',
              fontSize: '0.84rem',
            }}
          >
            {error}
          </div>
        )}
      </div>

      {/* Live 6-Stage Neural-to-3D Execution Flow (Generated from Uploaded Image) */}
      {result?.flow_steps && (
        <div className="card" style={{ marginBottom: 20 }}>
          <div className="card-title" style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
            <span>Generated 6-Stage Image-to-3D Pipeline Flow</span>
            <span style={{ fontSize: '0.76rem', fontFamily: 'var(--font-mono)', color: 'var(--muted)' }}>
              Total: {result.pipeline_latency_ms} ms
            </span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: 10 }}>
            {result.flow_steps.map((fs: any) => (
              <div
                key={fs.step}
                style={{
                  padding: '10px 12px',
                  borderRadius: 8,
                  background: 'var(--bg)',
                  border: '1px solid var(--border)',
                  borderLeft: `3px solid ${fs.status === 'warn' ? '#f59e0b' : '#10b981'}`,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', color: 'var(--muted)', marginBottom: 3 }}>
                  <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: fs.status === 'warn' ? '#fbbf24' : 'var(--accent)' }}>
                    STAGE 0{fs.step}
                  </span>
                  {fs.latency_ms != null && <span>{fs.latency_ms} ms</span>}
                </div>
                <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text)', marginBottom: 4 }}>{fs.stage}</div>
                <div style={{ fontSize: '0.73rem', color: 'var(--muted)', lineHeight: 1.4 }}>{fs.detail}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Main 3D Viewport */}
      <Urban3DDigitalTwin
        title="3D Urban Digital Twin — Extruded Massing, Solar PV, Hydrology & VAE Anomaly Relief"
        wardName={wardName}
        predictedClass={result?.neural_telemetry?.classifier?.predicted_class}
        widthMeters={parsed.width}
        heightMeters={parsed.height}
        maxHeightMeters={zon?.max_building_height_m ?? 24}
        maxFloors={zon?.max_floors ?? 8}
        fsi={zon?.recommended_sustainable_fsi ?? 2.4}
        setbacks={zon?.setbacks_m ?? { front: 6, side: 3, rear: 4.5 }}
        greenRatio={lc ? lc.green_canopy_pct / 100 : 0.14}
        roofRatio={lc ? lc.built_roof_pct / 100 : 0.38}
        pavedRatio={lc ? lc.paved_impervious_pct / 100 : 0.36}
        waterRatio={lc ? lc.water_or_open_pct / 100 : 0.04}
        greenAdditionRatio={greenAdd}
        coolRoofRatio={coolRoof}
        solarRoofRatio={solarRoof}
        permeablePavementRatio={permPave}
        rainwaterRatio={rwhRatio}
        rwhTankM3={zon?.recommended_rwh_retention_tank_m3 ?? 120}
        bioswaleLengthM={zon?.recommended_bioswale_length_m ?? 115}
        solarKwp={zon?.recommended_solar_pv_kwp ?? 420}
        spatialGrid={result?.spatial_3d_grid ?? null}
        textures={{
          original: result?.visuals?.original,
          noisy: result?.visuals?.noisy_input,
          dae: result?.visuals?.dae_restored,
          vae: result?.visuals?.vae_reconstructed,
          heatmap: result?.visuals?.vae_anomaly_heatmap,
          cdcgan: result?.scenarios?.cdcgan?.image,
          ddim: result?.scenarios?.ddim?.image,
        }}
        viewportHeight={500}
      />

      {/* Live 6-Model Telemetry & Engineering Output */}
      {result && (
        <div style={{ display: 'grid', gap: 18 }}>
          {result.sustainable_plan?.edge_cases_and_guardrails?.length > 0 && (
            <div className="card" style={{ borderLeft: '4px solid #f59e0b', background: 'rgba(245,158,11,0.08)' }}>
              <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#fbbf24' }}>
                <AlertTriangle size={17} /> Active Statutory &amp; OOD Guardrails
              </div>
              <ul style={{ margin: 0, paddingLeft: 18, fontSize: '0.83rem', lineHeight: 1.5 }}>
                {result.sustainable_plan.edge_cases_and_guardrails.map((msg: string, i: number) => (
                  <li key={i}>{msg}</li>
                ))}
              </ul>
            </div>
          )}

          {/* All 6 Neural Visual Stages */}
          <div className="card">
            <div className="card-title">All Neural Outputs Projected into the 3D Twin</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(155px, 1fr))', gap: 10 }}>
              {[
                { label: 'Noisy Input (σ=0.15)', src: result.visuals?.noisy_input },
                { label: `DAE Restored (${result.neural_telemetry?.dae?.psnr_db} dB)`, src: result.visuals?.dae_restored },
                { label: 'Spatial β-VAE Recon', src: result.visuals?.vae_reconstructed },
                { label: 'VAE Anomaly Heatmap', src: result.visuals?.vae_anomaly_heatmap },
                result.scenarios?.cdcgan
                  ? { label: `cDCGAN (${result.scenarios.target_class})`, src: result.scenarios.cdcgan.image }
                  : null,
                result.scenarios?.ddim
                  ? { label: `DDIM-20 (${result.scenarios.target_class})`, src: result.scenarios.ddim.image }
                  : null,
              ]
                .filter(Boolean)
                .map((item: any, idx: number) => (
                  <div key={idx}>
                    <div style={{ fontSize: '0.73rem', fontWeight: 600, marginBottom: 4, color: 'var(--muted)' }}>
                      {item.label}
                    </div>
                    <img
                      src={item.src}
                      alt={item.label}
                      style={{ width: '100%', borderRadius: 6, border: '1px solid var(--border)' }}
                    />
                  </div>
                ))}
            </div>
          </div>

          {/* 3D Dimensional & Environmental KPIs */}
          <div className="grid-2">
            <div className="card">
              <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Ruler size={17} style={{ color: 'var(--accent)' }} /> 3D Zoning &amp; DCPR Envelope
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, fontSize: '0.82rem' }}>
                <div style={{ padding: 10, borderRadius: 6, border: '1px solid var(--border)' }}>
                  <div style={{ fontSize: '0.72rem', color: 'var(--muted)' }}>Detected Class</div>
                  <strong>
                    {result.neural_telemetry?.classifier?.predicted_class} (
                    {result.neural_telemetry?.classifier?.confidence_pct}%)
                  </strong>
                </div>
                <div style={{ padding: 10, borderRadius: 6, border: '1px solid var(--border)' }}>
                  <div style={{ fontSize: '0.72rem', color: 'var(--muted)' }}>Parcel Dimensions</div>
                  <strong>
                    {dim?.parcel_footprint_m} ({dim?.total_area_hectares} ha)
                  </strong>
                </div>
                <div style={{ padding: 10, borderRadius: 6, border: '1px solid var(--border)' }}>
                  <div style={{ fontSize: '0.72rem', color: 'var(--muted)' }}>Max Height / Floors</div>
                  <strong>
                    {zon?.max_building_height_m} m ({zon?.max_floors} floors) · FSI {zon?.recommended_sustainable_fsi}
                  </strong>
                </div>
                <div style={{ padding: 10, borderRadius: 6, border: '1px solid var(--border)' }}>
                  <div style={{ fontSize: '0.72rem', color: 'var(--muted)' }}>Setbacks (F / S / R)</div>
                  <strong>
                    {zon?.setbacks_m?.front}m / {zon?.setbacks_m?.side}m / {zon?.setbacks_m?.rear}m
                  </strong>
                </div>
              </div>
            </div>

            <div className="card">
              <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <ShieldCheck size={17} style={{ color: 'var(--accent-green)' }} /> Sustainability Impact (MSI{' '}
                {result.sustainable_plan?.sustainability_index_score}/100)
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, fontSize: '0.82rem' }}>
                <div style={{ padding: 10, borderRadius: 6, border: '1px solid var(--border)' }}>
                  <div style={{ fontSize: '0.72rem', color: 'var(--muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
                    <Sun size={12} /> UHI Cooling &amp; Solar
                  </div>
                  <strong>
                    -{env?.temperature_reduction_celsius} °C · {env?.annual_solar_clean_mwh} MWh/yr
                  </strong>
                </div>
                <div style={{ padding: 10, borderRadius: 6, border: '1px solid var(--border)' }}>
                  <div style={{ fontSize: '0.72rem', color: 'var(--muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
                    <Droplets size={12} /> Stormwater &amp; RWH
                  </div>
                  <strong>
                    {env?.annual_stormwater_retained_m3?.toLocaleString()} m³/yr · {zon?.recommended_rwh_retention_tank_m3} m³ tank
                  </strong>
                </div>
                <div style={{ padding: 10, borderRadius: 6, border: '1px solid var(--border)' }}>
                  <div style={{ fontSize: '0.72rem', color: 'var(--muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
                    <Leaf size={12} /> Carbon &amp; Canopy
                  </div>
                  <strong>
                    {env?.annual_carbon_offset_tons} tCO₂/yr · {lc?.green_canopy_pct}% green
                  </strong>
                </div>
                <div style={{ padding: 10, borderRadius: 6, border: '1px solid var(--border)' }}>
                  <div style={{ fontSize: '0.72rem', color: 'var(--muted)' }}>Grade</div>
                  <strong>{result.sustainable_plan?.sustainability_grade}</strong>
                </div>
              </div>
            </div>
          </div>

          {result.minigpt_policy && (
            <div className="card">
              <div className="card-title">Stage 6 · MiniGPT Grounded Municipal Planning Directive</div>
              <pre style={{ whiteSpace: 'pre-wrap', fontSize: '0.82rem', lineHeight: 1.55, margin: 0, fontFamily: 'inherit' }}>
                {result.minigpt_policy.generated_text}
              </pre>
            </div>
          )}

          {result.sustainable_plan?.policy_action_plan && (
            <div className="card">
              <div className="card-title">Phased Municipal Implementation Plan (Generated for This Image)</div>
              <p style={{ fontSize: '0.84rem', color: 'var(--muted)', lineHeight: 1.55, marginTop: 0, marginBottom: 12 }}>
                {result.sustainable_plan.executive_summary}
              </p>
              <div style={{ display: 'grid', gap: 8 }}>
                {result.sustainable_plan.policy_action_plan.map((item: any, idx: number) => (
                  <div key={idx} style={{ padding: '10px 12px', borderRadius: 8, border: '1px solid var(--border)' }}>
                    <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--accent)' }}>
                      {item.phase} ({item.timeline}) — {item.title}
                    </div>
                    <div style={{ fontSize: '0.81rem', marginTop: 3 }}>{item.recommendation}</div>
                    <div style={{ fontSize: '0.76rem', color: 'var(--muted)', marginTop: 2 }}>
                      Impact: {item.expected_impact}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
