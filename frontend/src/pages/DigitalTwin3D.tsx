import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Box,
  Cpu,
  Droplets,
  GitBranch,
  Image as ImageIcon,
  Leaf,
  Loader2,
  RotateCcw,
  Ruler,
  ShieldCheck,
  Sliders,
  Sparkles,
  Sun,
  Upload,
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

const DEFAULT_AID_CLASSES = [
  'Airport', 'BareLand', 'BaseballField', 'Beach', 'Bridge', 'Center', 'Church', 'Commercial',
  'DenseResidential', 'Desert', 'Farmland', 'Forest', 'Industrial', 'Meadow', 'MediumResidential',
  'Mountain', 'Park', 'Parking', 'Playground', 'Pond', 'Port', 'RailwayStation', 'Resort', 'River',
  'School', 'SparseResidential', 'Square', 'Stadium', 'StorageTanks', 'Viaduct',
];

export default function DigitalTwin3D() {
  const [samples, setSamples] = useState<SampleItem[]>([]);
  const [targetClasses, setTargetClasses] = useState<string[]>(DEFAULT_AID_CLASSES);
  const [selectedSample, setSelectedSample] = useState<string>('');
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [wardName, setWardName] = useState('Pune TOD 3D Digital Twin Parcel');
  const [gsd, setGsd] = useState(1.0);
  const [scenarioMode, setScenarioMode] = useState<'fast' | 'photorealistic' | 'both'>('fast');
  const [targetClass, setTargetClass] = useState<string>('auto');

  // Synchronized 3D intervention sliders (populated from backend site-adaptive optimal on inference)
  const [greenAdd, setGreenAdd] = useState<number>(0.1);
  const [coolRoof, setCoolRoof] = useState<number>(0.45);
  const [solarRoof, setSolarRoof] = useState<number>(0.4);
  const [permPave, setPermPave] = useState<number>(0.35);
  const [rwhRatio, setRwhRatio] = useState<number>(0.55);
  const [customSliders, setCustomSliders] = useState<boolean>(false);

  const [loading, setLoading] = useState(false);
  const [simulatingPhysics, setSimulatingPhysics] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<any>(null);
  const [liveReport, setLiveReport] = useState<any>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const autoRanRef = useRef(false);
  const debounceRef = useRef<number | null>(null);

  const run3DInference = async (opts?: {
    sampleName?: string;
    fileOverride?: File | null;
    wardOverride?: string;
    forceAdaptive?: boolean;
    targetClassOverride?: string;
  }) => {
    const targetFile = opts?.fileOverride !== undefined ? opts.fileOverride : uploadedFile;
    const targetSample = opts?.sampleName ?? selectedSample;
    const targetWard = opts?.wardOverride ?? wardName;
    const targetBuildClass = opts?.targetClassOverride ?? targetClass;
    const useAdaptive = opts?.forceAdaptive ? true : !customSliders;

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
      fd.append('target_scenario_class', targetBuildClass);
      fd.append('grid_size', '20');
      if (!useAdaptive) {
        fd.append('target_green_expansion_ratio', String(greenAdd));
        fd.append('cool_roof_adoption_ratio', String(coolRoof));
        fd.append('solar_rooftop_adoption_ratio', String(solarRoof));
        fd.append('permeable_pavement_ratio', String(permPave));
        fd.append('rainwater_harvesting_ratio', String(rwhRatio));
      }

      const res = await apiFetch('/infer/3d', { method: 'POST', body: fd, timeoutMs: 180000 });
      if (!res.ok) {
        const msg = res.status === 401 ? 'API key required — configure URBANGEN_API_KEY in sidebar.' : await res.text();
        setError(msg);
        return;
      }
      const data = await res.json();
      setResult(data);
      setLiveReport(null);
      const applied = data?.sustainable_plan?.applied_interventions;
      if (applied && useAdaptive) {
        setGreenAdd(applied.target_green_expansion_ratio ?? 0.1);
        setCoolRoof(applied.cool_roof_adoption_ratio ?? 0.45);
        setSolarRoof(applied.solar_rooftop_adoption_ratio ?? 0.4);
        setPermPave(applied.permeable_pavement_ratio ?? 0.35);
        setRwhRatio(applied.rainwater_harvesting_ratio ?? 0.55);
        setCustomSliders(false);
      }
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
        if (Array.isArray(d.target_classes) && d.target_classes.length > 0) {
          setTargetClasses(d.target_classes);
        }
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
          run3DInference({ sampleName: preferred.name, fileOverride: null, wardOverride: nextWard, forceAdaptive: true });
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrl && previewUrl.startsWith('blob:')) {
        try { URL.revokeObjectURL(previewUrl); } catch {}
      }
      if (debounceRef.current) window.clearTimeout(debounceRef.current);
    };
  }, [previewUrl]);

  // Synchronize sliders with genuine backend sustainability physics (/sustainability/evaluate)
  const triggerLivePhysicsSync = (next: {
    greenAdd: number;
    coolRoof: number;
    solarRoof: number;
    permPave: number;
    rwhRatio: number;
  }) => {
    if (!result?.sustainable_plan) return;
    const sp = result.sustainable_plan;
    const dimS = sp.site_dimensions_and_scale;
    const lcS = sp.measured_land_cover;
    const cls = result.neural_telemetry?.classifier;
    const vae = result.neural_telemetry?.vae;
    if (!dimS || !lcS) return;

    if (debounceRef.current) window.clearTimeout(debounceRef.current);
    debounceRef.current = window.setTimeout(async () => {
      setSimulatingPhysics(true);
      try {
        const areaHa = Math.max(Number(dimS.total_area_hectares || 1), 0.01);
        const scaleFactor = areaHa >= 1.0 ? 1.0 : areaHa / 1.0;
        const reqAreaHa = Math.max(1.0, areaHa);
        const estPop = Number(dimS.estimated_population || 100);
        const reqPop = areaHa < 1.0 ? Math.max(100, Math.round(estPop / Math.max(scaleFactor, 1e-4))) : estPop;

        const payload = {
          ward_name: `${wardName} (${cls?.predicted_class || 'Parcel'})`,
          total_area_hectares: Math.min(10000, reqAreaHa),
          population: Math.min(2000000, reqPop),
          baseline_green_ratio: Math.min(0.9, (lcS.green_canopy_pct || 0) / 100),
          baseline_built_roof_ratio: Math.min(0.9, (lcS.built_roof_pct || 0) / 100),
          baseline_paved_ratio: Math.min(0.9, (lcS.paved_impervious_pct || 0) / 100),
          target_green_expansion_ratio: next.greenAdd,
          cool_roof_adoption_ratio: next.coolRoof,
          solar_rooftop_adoption_ratio: next.solarRoof,
          permeable_pavement_ratio: next.permPave,
          rainwater_harvesting_ratio: next.rwhRatio,
          detected_aid_class: cls?.predicted_class || null,
          classifier_confidence: cls?.confidence_pct != null ? cls.confidence_pct / 100 : null,
          vae_anomaly_level: vae?.anomaly_level || null,
          vae_z_score: vae?.anomaly_score ?? null,
        };

        const r = await apiFetch('/sustainability/evaluate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (!r.ok) return;
        const report = await r.json();
        if (areaHa < 1.0 && report?.environmental_metrics) {
          for (const k of [
            'annual_stormwater_retained_m3',
            'annual_clean_solar_kwh',
            'annual_solar_clean_mwh',
            'annual_carbon_offset_tons',
            'net_carbon_sequestration_tons',
            'avoided_grid_emissions_tons',
          ]) {
            if (typeof report.environmental_metrics[k] === 'number') {
              report.environmental_metrics[k] = Number((report.environmental_metrics[k] * scaleFactor).toFixed(2));
            }
          }
        }
        setLiveReport(report);
      } catch {
      } finally {
        setSimulatingPhysics(false);
      }
    }, 250);
  };

  const updateSlider = (
    key: 'greenAdd' | 'coolRoof' | 'solarRoof' | 'permPave' | 'rwhRatio',
    val: number
  ) => {
    setCustomSliders(true);
    const next = { greenAdd, coolRoof, solarRoof, permPave, rwhRatio, [key]: val };
    if (key === 'greenAdd') setGreenAdd(val);
    if (key === 'coolRoof') setCoolRoof(val);
    if (key === 'solarRoof') setSolarRoof(val);
    if (key === 'permPave') setPermPave(val);
    if (key === 'rwhRatio') setRwhRatio(val);
    triggerLivePhysicsSync(next);
  };

  const handleFileChange = (f: File | null) => {
    if (!f) return;
    const nextWard = `Uploaded 3D Site (${f.name.replace(/\.[^.]+$/, '')})`;
    setUploadedFile(f);
    setSelectedSample('');
    setCustomSliders(false);
    setPreviewUrl((prev) => {
      if (prev && prev.startsWith('blob:')) {
        try { URL.revokeObjectURL(prev); } catch {}
      }
      return URL.createObjectURL(f);
    });
    setWardName(nextWard);
    run3DInference({ fileOverride: f, sampleName: '', wardOverride: nextWard, forceAdaptive: true });
  };

  const handleSelectSample = (s: SampleItem) => {
    const nextWard = `Pune 3D Site (${s.label})`;
    setUploadedFile(null);
    setCustomSliders(false);
    setPreviewUrl((prev) => {
      if (prev && prev.startsWith('blob:')) {
        try { URL.revokeObjectURL(prev); } catch {}
      }
      return null;
    });
    setSelectedSample(s.name);
    setWardName(nextWard);
    run3DInference({ sampleName: s.name, fileOverride: null, wardOverride: nextWard, forceAdaptive: true });
  };

  const dim = result?.sustainable_plan?.site_dimensions_and_scale;
  const lc = result?.sustainable_plan?.measured_land_cover;
  const zon = result?.sustainable_plan?.zoning_and_engineering_envelope;
  const env = liveReport?.environmental_metrics || result?.sustainable_plan?.environmental_metrics;
  const activeMsiScore = liveReport?.sustainability_index_score ?? result?.sustainable_plan?.sustainability_index_score;
  const activeGrade = liveReport?.sustainability_grade ?? result?.sustainable_plan?.sustainability_grade;
  const parsed = parseParcelFootprint(dim?.parcel_footprint_m, dim?.total_area_m2 ?? 16384);

  // Compute exact engineering values synchronized with sliders when adjusted
  const liveSolarKwp =
    lc && customSliders
      ? Number(((lc.built_roof_m2 || 0) * solarRoof * 0.75 * 0.2).toFixed(1))
      : zon?.recommended_solar_pv_kwp ?? 0;
  const liveRwhTankM3 =
    zon && customSliders
      ? Number(Math.max(10, (zon.design_storm_50mm_runoff_m3 || 0) * 0.35 * Math.max(0.25, rwhRatio)).toFixed(1))
      : zon?.recommended_rwh_retention_tank_m3 ?? 0;
  const liveBioswaleM =
    zon && customSliders
      ? Number(Math.max(15, (parsed.width + parsed.height) * (0.25 + 0.35 * Math.max(permPave, rwhRatio))).toFixed(1))
      : zon?.recommended_bioswale_length_m ?? 0;

  return (
    <div>
      {/* Hero Banner */}
      <div className="hero-banner" style={{ marginBottom: 22 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16 }}>
          <div style={{ maxWidth: 860 }}>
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
                <Cpu size={13} /> 6 NEURAL MODELS · VERIFIED PHYSICS
              </span>
            </div>
            <h1 className="panel-title" style={{ marginBottom: 6 }}>
              3D Urban Digital Twin Studio
            </h1>
            <div className="panel-desc">
              Interactive 3D planning viewport uniting U-Net DAE ground restoration, 30-class DCPR zoning
              envelopes, Spatial β-VAE 3D anomaly relief terrain, cDCGAN/DDIM counterfactual surfaces, ExG biophysical
              massing, directional sun shadows, and live TR-55 / Oke UHI / PVWatts engineering calculations.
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
              {simulatingPhysics ? ' · Recalculating Physics…' : ''}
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
            <div>
              <label style={{ fontSize: '0.78rem', color: 'var(--muted)', display: 'block', marginBottom: 4 }}>
                What to Build (Target Redevelopment Class)
              </label>
              <select
                value={targetClass}
                disabled={loading}
                onChange={(e) => {
                  const next = e.target.value;
                  setTargetClass(next);
                  if (uploadedFile || selectedSample) {
                    run3DInference({ targetClassOverride: next });
                  }
                }}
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
                <option value="auto">Auto (Site-Optimal Sustainable Target)</option>
                {targetClasses.map((cls) => (
                  <option key={cls} value={cls}>
                    {cls}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Live 3D Sustainable Retrofit Sliders */}
          <div style={{ display: 'grid', gap: 8 }}>
            <div style={{ fontSize: '0.78rem', fontWeight: 600, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Sliders size={14} style={{ color: 'var(--accent)' }} /> Live 3D Intervention Controls
              </span>
              {customSliders && (
                <button
                  type="button"
                  onClick={() => {
                    setCustomSliders(false);
                    run3DInference({ forceAdaptive: true });
                  }}
                  style={{
                    fontSize: '0.68rem',
                    padding: '2px 7px',
                    borderRadius: 5,
                    border: '1px solid var(--border)',
                    background: 'var(--bg)',
                    color: 'var(--accent)',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                  }}
                >
                  <RotateCcw size={10} /> Auto Site-Optimal
                </button>
              )}
            </div>
            <label style={{ fontSize: '0.74rem', color: 'var(--muted)', display: 'flex', justifyContent: 'space-between', gap: 8 }}>
              <span>Green Canopy (+{(greenAdd * 100).toFixed(0)}%)</span>
              <input type="range" min={0} max={0.3} step={0.02} value={greenAdd} onChange={(e) => updateSlider('greenAdd', parseFloat(e.target.value))} />
            </label>
            <label style={{ fontSize: '0.74rem', color: 'var(--muted)', display: 'flex', justifyContent: 'space-between', gap: 8 }}>
              <span>Solar PV Roofs ({(solarRoof * 100).toFixed(0)}%)</span>
              <input type="range" min={0} max={1} step={0.05} value={solarRoof} onChange={(e) => updateSlider('solarRoof', parseFloat(e.target.value))} />
            </label>
            <label style={{ fontSize: '0.74rem', color: 'var(--muted)', display: 'flex', justifyContent: 'space-between', gap: 8 }}>
              <span>Cool Roof SRI≥78 ({(coolRoof * 100).toFixed(0)}%)</span>
              <input type="range" min={0} max={1} step={0.05} value={coolRoof} onChange={(e) => updateSlider('coolRoof', parseFloat(e.target.value))} />
            </label>
            <label style={{ fontSize: '0.74rem', color: 'var(--muted)', display: 'flex', justifyContent: 'space-between', gap: 8 }}>
              <span>RWH &amp; Bioswales ({(rwhRatio * 100).toFixed(0)}%)</span>
              <input type="range" min={0} max={1} step={0.05} value={rwhRatio} onChange={(e) => updateSlider('rwhRatio', parseFloat(e.target.value))} />
            </label>
            <label style={{ fontSize: '0.74rem', color: 'var(--muted)', display: 'flex', justifyContent: 'space-between', gap: 8 }}>
              <span>Permeable Paving ({(permPave * 100).toFixed(0)}%)</span>
              <input type="range" min={0} max={1} step={0.05} value={permPave} onChange={(e) => updateSlider('permPave', parseFloat(e.target.value))} />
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

      {/* Live 6-Stage Neural-to-3D Execution Flow */}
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
      {!result && loading ? (
        <div className="card" style={{ marginBottom: 20, padding: '64px 20px', textAlign: 'center', color: 'var(--muted)' }}>
          <Loader2 size={28} className="animate-spin" style={{ color: 'var(--accent)', marginBottom: 10 }} />
          <div style={{ fontWeight: 600, color: 'var(--text)' }}>Synthesizing 3D Urban Digital Twin from Real Neural &amp; Biophysical Data…</div>
          <div style={{ fontSize: '0.8rem', marginTop: 4 }}>Running U-Net DAE, Land-Use Classifier, Spatial β-VAE, and TR-55/PVWatts sizing.</div>
        </div>
      ) : (
        <Urban3DDigitalTwin
          title="3D Urban Digital Twin — Extruded Massing, Solar PV, Hydrology & VAE Anomaly Relief"
          wardName={wardName}
          predictedClass={result?.neural_telemetry?.classifier?.predicted_class}
          widthMeters={parsed.width}
          heightMeters={parsed.height}
          maxHeightMeters={zon?.max_building_height_m ?? 0}
          maxFloors={zon?.max_floors ?? 0}
          fsi={zon?.recommended_sustainable_fsi ?? 0}
          setbacks={zon?.setbacks_m ?? { front: 6, side: 3, rear: 4.5 }}
          greenRatio={lc ? lc.green_canopy_pct / 100 : 0}
          roofRatio={lc ? lc.built_roof_pct / 100 : 0}
          pavedRatio={lc ? lc.paved_impervious_pct / 100 : 0}
          waterRatio={lc ? lc.water_or_open_pct / 100 : 0}
          greenAdditionRatio={greenAdd}
          coolRoofRatio={coolRoof}
          solarRoofRatio={solarRoof}
          permeablePavementRatio={permPave}
          rainwaterRatio={rwhRatio}
          rwhTankM3={liveRwhTankM3}
          bioswaleLengthM={liveBioswaleM}
          solarKwp={liveSolarKwp}
          spatialGrid={result?.spatial_3d_grid ?? null}
          telemetry={{
            daePsnrDb: result?.neural_telemetry?.dae?.psnr_db ?? null,
            clsConfidencePct: result?.neural_telemetry?.classifier?.confidence_pct ?? null,
            vaeKlTotal: result?.neural_telemetry?.vae?.kl_total ?? null,
            vaeAnomalyScore: result?.neural_telemetry?.vae?.anomaly_score ?? null,
            vaeAnomalyLevel: result?.neural_telemetry?.vae?.anomaly_level ?? null,
            targetClass: result?.scenarios?.target_class ?? null,
            ddimConfidencePct: result?.scenarios?.ddim?.verified_confidence_pct ?? null,
          }}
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
      )}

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

          {/* Strengthened Quantitative Reasoning Chain */}
          {result.sustainable_plan?.spatial_reasoning && (
            <div className="card">
              <div className="card-title" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                  <GitBranch size={17} style={{ color: 'var(--accent)' }} />
                  Verifiable 3D Spatial &amp; Engineering Reasoning Chain
                </span>
                {result.spatial_3d_grid?.grid_stats && (
                  <span style={{ fontSize: '0.73rem', fontFamily: 'var(--font-mono)', color: 'var(--muted)' }}>
                    Built Clustering: {Math.round((result.spatial_3d_grid.grid_stats.built_clustering_ratio ?? 0) * 100)}% ·
                    Mean VAE Residual: {(result.spatial_3d_grid.grid_stats.mean_anomaly ?? 0).toFixed(3)}
                  </span>
                )}
              </div>
              <div style={{ display: 'grid', gap: 10 }}>
                {result.sustainable_plan.spatial_reasoning.map((item: any, idx: number) => (
                  <div
                    key={idx}
                    style={{
                      padding: '11px 14px',
                      borderRadius: 8,
                      background: 'var(--bg)',
                      border: '1px solid var(--border)',
                    }}
                  >
                    <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--accent)', marginBottom: 6 }}>
                      {item.step}
                    </div>
                    <div style={{ display: 'grid', gap: 4, fontSize: '0.78rem', lineHeight: 1.48 }}>
                      <div>
                        <strong style={{ color: 'var(--text)' }}>Measured Evidence:</strong>{' '}
                        <span style={{ color: 'var(--muted)' }}>{item.evidence}</span>
                      </div>
                      <div>
                        <strong style={{ color: 'var(--text)' }}>Physical / Model Mechanism:</strong>{' '}
                        <span style={{ color: 'var(--muted)' }}>{item.mechanism}</span>
                      </div>
                      <div>
                        <strong style={{ color: 'var(--accent-green)' }}>3D Twin Consequence:</strong>{' '}
                        <span style={{ color: 'var(--text)' }}>{item.twin_effect}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* All 6 Neural Visual Stages */}
          <div className="card" style={{ position: 'relative', opacity: loading ? 0.65 : 1, transition: 'opacity 150ms ease' }}>
            <div className="card-title" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
              <span>All Neural Outputs Projected into the 3D Twin</span>
              <span style={{ fontSize: '0.74rem', fontFamily: 'var(--font-mono)', color: 'var(--muted)' }}>
                {loading
                  ? 'Updating outputs for new input…'
                  : uploadedFile
                    ? `Input: ${uploadedFile.name}`
                    : selectedSample
                      ? `Input: ${selectedSample}`
                      : wardName}
              </span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(155px, 1fr))', gap: 10 }}>
              {[
                { label: 'Noisy Input (σ=0.08)', src: result.visuals?.noisy_input },
                { label: `DAE Restored (${result.neural_telemetry?.dae?.psnr_db} dB)`, src: result.visuals?.dae_restored },
                { label: 'Spatial β-VAE Recon', src: result.visuals?.vae_reconstructed },
                { label: 'VAE Anomaly Heatmap', src: result.visuals?.vae_anomaly_heatmap },
                result.scenarios?.cdcgan
                  ? { label: `Target: ${result.scenarios.target_class} (cDCGAN)`, src: result.scenarios.cdcgan.image }
                  : null,
                result.scenarios?.ddim
                  ? { label: `Target: ${result.scenarios.target_class} (DDIM-20)`, src: result.scenarios.ddim.image }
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
                  <div style={{ fontSize: '0.72rem', color: 'var(--muted)' }}>Detected Class &amp; Margin</div>
                  <strong>
                    {result.neural_telemetry?.classifier?.predicted_class} (
                    {result.neural_telemetry?.classifier?.confidence_pct}%)
                  </strong>
                  {result.neural_telemetry?.classifier?.top2_margin_pct != null && (
                    <div style={{ fontSize: '0.7rem', color: 'var(--muted)', marginTop: 2 }}>
                      Top-2 margin: +{result.neural_telemetry.classifier.top2_margin_pct}%
                    </div>
                  )}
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
                {activeMsiScore}/100{customSliders ? ' · Live Sliders' : ''})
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
                    {env?.annual_stormwater_retained_m3?.toLocaleString()} m³/yr · {liveRwhTankM3} m³ tank
                  </strong>
                </div>
                <div style={{ padding: 10, borderRadius: 6, border: '1px solid var(--border)' }}>
                  <div style={{ fontSize: '0.72rem', color: 'var(--muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
                    <Leaf size={12} /> Carbon &amp; Canopy
                  </div>
                  <strong>
                    {env?.annual_carbon_offset_tons} tCO₂/yr · {lc?.green_canopy_pct}% base green
                  </strong>
                </div>
                <div style={{ padding: 10, borderRadius: 6, border: '1px solid var(--border)' }}>
                  <div style={{ fontSize: '0.72rem', color: 'var(--muted)' }}>Grade</div>
                  <strong>{activeGrade}</strong>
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
