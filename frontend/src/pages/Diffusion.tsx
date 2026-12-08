import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, ArrowRight, CheckCircle2, Image as ImageIcon, Loader2, Sparkles, Upload } from 'lucide-react';
import { apiFetch } from '../lib/api';
import ModelUseCaseCard from '../components/ModelUseCaseCard';
import DiffusionArchitecture from './DiffusionArchitecture';

const CLASSES = [
  'Airport', 'BareLand', 'BaseballField', 'Beach', 'Bridge',
  'Center', 'Church', 'Commercial', 'DenseResidential', 'Desert',
  'Farmland', 'Forest', 'Industrial', 'Meadow', 'MediumResidential',
  'Mountain', 'Park', 'Parking', 'Playground', 'Pond',
  'Port', 'RailwayStation', 'Resort', 'River', 'School',
  'SparseResidential', 'Square', 'Stadium', 'StorageTanks', 'Viaduct',
];

type DiffusionMetrics = {
  status: 'trained' | 'unavailable' | string;
  model: string;
  dataset: string;
  timesteps: number;
  sampling_steps: number;
  final_loss?: number | null;
  best_loss?: number | null;
  fid?: [number, number];
  kid?: [number, number];
  probe_rec_pct?: [number, number];
  epochs: number;
  architecture: string;
  parameters_millions: number;
};

type DiffusionResult = {
  image: string;
  class_name: string;
  verified_class_name: string;
  verified_class_confidence: number;
  mode?: 'sdedit' | 'noise' | string;
  strength?: number;
  dae_polished?: boolean;
  source_class_name?: string | null;
  source_class_confidence?: number | null;
  conditioning_mode?: string;
  dataset_novelty?: {
    reference_count: number;
    nearest_tile_mse_32x32: number;
    is_exact_or_near_duplicate: boolean;
  } | null;
  target_class_confidence?: number;
  candidates_evaluated?: number;
  selected_seed?: number;
  selection_method?: string;
};

const QUICK_CLASSES = ['Park', 'Forest', 'DenseResidential', 'Airport', 'Bridge', 'Farmland', 'Industrial', 'River'];

export default function Diffusion() {
  const [metrics, setMetrics] = useState<DiffusionMetrics | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<'noise' | 'sdedit'>('noise');
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [className, setClassName] = useState('Park');
  const [steps, setSteps] = useState(30);
  const [eta, setEta] = useState(0);
  const [strength, setStrength] = useState(0.85);
  const [polishDae, setPolishDae] = useState(true);
  const [result, setResult] = useState<DiffusionResult | null>(null);
  const [generating, setGenerating] = useState(false);
  const [loadingSample, setLoadingSample] = useState(false);
  const [generationError, setGenerationError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch('/evaluate/diffusion')
      .then(async response => {
        if (!response.ok) throw new Error(await response.text());
        setMetrics(await response.json());
      })
      .catch(err => setError(String(err)));
  }, []);

  useEffect(() => {
    return () => {
      if (preview && preview.startsWith('blob:')) {
        try { URL.revokeObjectURL(preview); } catch {}
      }
    };
  }, [preview]);

  const statusText = metrics?.status === 'trained' ? 'Checkpoint ready' : 'GPU training required';
  const previewLabel = useMemo(() => file?.name ?? 'Choose a source tile', [file]);

  const selectFile = (next: File | null) => {
    setFile(next);
    setResult(null);
    setGenerationError(null);
    if (next) {
      setMode('sdedit');
    }
    const isTiff = next?.name.toLowerCase().endsWith('.tif') || next?.name.toLowerCase().endsWith('.tiff');
    setPreview((prev) => {
      if (prev && prev.startsWith('blob:')) {
        try { URL.revokeObjectURL(prev); } catch {}
      }
      return (next && next.type.startsWith('image/') && !isTiff) ? URL.createObjectURL(next) : null;
    });
  };

  const loadSampleTile = async () => {
    setLoadingSample(true);
    setGenerationError(null);
    try {
      const res = await apiFetch('/sample/aid');
      if (!res.ok) throw new Error(await res.text());
      const cls = res.headers.get('X-Class') || 'AID';
      const blob = await res.blob();
      const sampleFile = new File([blob], `${cls}.jpg`, { type: blob.type || 'image/jpeg' });
      selectFile(sampleFile);
    } catch (err) {
      setGenerationError(String(err));
    } finally {
      setLoadingSample(false);
    }
  };

  const selectClass = (nextClass: string) => {
    setClassName(nextClass);
    setResult(null);
    setGenerationError(null);
  };

  const generate = async () => {
    if (metrics?.status !== 'trained') return;
    if (mode === 'sdedit' && !file) {
      setGenerationError('Please upload an aerial tile or load a real AID sample for SDEdit image transformation.');
      return;
    }
    setGenerating(true);
    setGenerationError(null);
    setResult(null);
    try {
      const body = new FormData();
      if (mode === 'sdedit' && file) {
        body.append('file', file);
      }
      body.append('class_name', className);
      body.append('steps', String(steps));
      body.append('eta', String(eta));
      body.append('mode', mode);
      body.append('strength', String(strength));
      body.append('polish_dae', String(polishDae));
      const response = await apiFetch('/infer/diffusion', { method: 'POST', body, timeoutMs: 180000 });
      if (!response.ok) throw new Error(await response.text());
      const data = await response.json();
      setResult(data);
    } catch (err) {
      setGenerationError(String(err));
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div>
      <div className="panel-header">
        <h1 className="panel-title">Diffusion Generator — High-Detail Scenario Tile Creator</h1>
        <div className="panel-desc">
          Creates a new aerial photo for any of the 30 AID land-use classes you choose by denoising Gaussian noise
          across your selected DDIM steps ({steps} steps, Pure FP32 with x₀ clamping), then verifies the class with the ResNet-18 Land-Use Classifier.
        </div>
      </div>

      <ModelUseCaseCard
        datasetRole="Trained for 100 epochs (batch 32) on AID aerial photos conditioned on 30 land-use classes (7,000 train tiles)."
        inferenceAction="Starts from pure static noise and refines it in pure FP32 over your chosen DDIM steps toward the target class, then verifies with the 30-Class Land-Use Classifier."
        projectValue="Produces realistic synthetic land-use tiles (FID 163.47 ± 1.09, KID 0.1002 ± 0.0005) for visualizing city expansion scenarios without copying existing dataset images."
      />

      {error && <div className="card" style={{ borderColor: 'var(--danger)', color: 'var(--danger)', marginBottom: 20 }}>{error}</div>}

      <div className="metrics-strip">
        <div className="metric"><span className="metric-label">Model status</span><span className="metric-value" style={{ color: metrics?.status === 'trained' ? 'var(--success)' : 'var(--warn)' }}>{statusText}</span></div>
        <div className="metric"><span className="metric-label">{metrics?.fid ? 'FID (3-seed AID)' : 'Training loss'}</span><span className="metric-value">{metrics?.fid ? `${metrics.fid[0].toFixed(2)} ± ${metrics.fid[1].toFixed(2)}` : metrics?.final_loss == null ? '—' : metrics.final_loss.toFixed(5)}</span></div>
        <div className="metric"><span className="metric-label">Sampler</span><span className="metric-value">{metrics ? `${metrics.sampling_steps} DDIM (FP32)` : '—'}</span></div>
        <div className="metric"><span className="metric-label">Parameters</span><span className="metric-value">{metrics ? `${metrics.parameters_millions}M` : '—'}</span></div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-title">1. Choose conditioning source</div>
          <div style={{ display: 'flex', gap: 8, marginBottom: 14, flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => { setMode('noise'); setResult(null); setGenerationError(null); }}
              className="btn"
              style={{
                width: 'auto',
                margin: 0,
                padding: '7px 14px',
                fontSize: '0.82rem',
                background: mode === 'noise' ? 'var(--accent)' : 'var(--surface-inset)',
                color: mode === 'noise' ? 'var(--btn-text)' : 'var(--text)',
                border: '1px solid var(--border)',
              }}
            >
              Generate from Class Alone (Pure Noise)
            </button>
            <button
              type="button"
              onClick={() => { setMode('sdedit'); setResult(null); setGenerationError(null); }}
              className="btn"
              style={{
                width: 'auto',
                margin: 0,
                padding: '7px 14px',
                fontSize: '0.82rem',
                background: mode === 'sdedit' ? 'var(--accent)' : 'var(--surface-inset)',
                color: mode === 'sdedit' ? 'var(--btn-text)' : 'var(--text)',
                border: '1px solid var(--border)',
              }}
            >
              Transform Uploaded Tile (SDEdit Img2Img)
            </button>
          </div>

          {mode === 'noise' ? (
            <div style={{ padding: 16, borderRadius: 8, background: 'var(--surface-inset)', border: '1px solid var(--border)', fontSize: '0.86rem', color: 'var(--muted)', lineHeight: 1.6 }}>
              <div style={{ fontWeight: 700, color: 'var(--text)', marginBottom: 6 }}>
                Class-Conditional Synthesis from Gaussian Noise <code>z ~ N(0, I)</code>
              </div>
              No upload required. Picks the best of 3–4 independent random seeds denoised in pure FP32 toward your chosen target class ({className}) with frozen ResNet-18 classifier guidance.
            </div>
          ) : (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, gap: 8, flexWrap: 'wrap' }}>
                <span style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>
                  Forward-diffuses your uploaded tile (SDEdit) and denoises it toward <strong style={{ color: 'var(--accent)' }}>{className}</strong>.
                </span>
                <button
                  type="button"
                  onClick={loadSampleTile}
                  disabled={loadingSample}
                  className="btn"
                  style={{ width: 'auto', margin: 0, padding: '5px 12px', fontSize: '0.78rem', background: 'var(--surface-inset)', color: 'var(--text)', border: '1px solid var(--border)' }}
                >
                  {loadingSample ? 'Loading…' : 'Load Real AID Tile'}
                </button>
              </div>
              <label className="upload-zone" style={{ display: 'block' }}>
                <Upload className="upload-icon" />
                <p style={{ color: 'var(--text)' }}>{previewLabel}</p>
                <p style={{ color: 'var(--muted)', fontSize: '0.82rem', marginTop: 8 }}>PNG, JPG, JPEG, or TIFF · used as real SDEdit spatial anchor</p>
                <input type="file" accept="image/*,.tif,.tiff" hidden onChange={e => selectFile(e.target.files?.[0] ?? null)} />
              </label>
              {preview ? (
                <img src={preview} alt="Selected source tile" className="image-preview" style={{ marginTop: 14 }} />
              ) : file && (
                <div className="image-preview" style={{ marginTop: 14, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--muted)', fontSize: '0.85rem', textAlign: 'center', padding: 16 }}>
                  TIFF selected<br />Preview unavailable in browser<br /><strong style={{ color: 'var(--text)', marginTop: 6 }}>{file.name}</strong>
                </div>
              )}
              <label style={{ display: 'block', color: 'var(--muted)', fontSize: '0.82rem', marginTop: 14 }} htmlFor="diffusion-strength">
                Transformation strength (SDEdit): <strong style={{ color: 'var(--text)' }}>{strength.toFixed(2)}</strong>
              </label>
              <input
                id="diffusion-strength"
                type="range"
                min={0.45}
                max={0.95}
                step={0.05}
                value={strength}
                onChange={e => setStrength(Number(e.target.value))}
                style={{ width: '100%', accentColor: 'var(--accent)' }}
              />
            </>
          )}
        </div>

        <div className="card">
          <div className="card-title">2. Select target land-use class &amp; run</div>
          <label style={{ display: 'block', color: 'var(--muted)', fontSize: '0.82rem', marginBottom: 7 }} htmlFor="diffusion-class">
            Target land-use class (30 AID classes)
          </label>
          <select id="diffusion-class" value={className} onChange={e => selectClass(e.target.value)} style={{ width: '100%', padding: 11, background: 'var(--surface)', color: 'var(--text)', border: '1px solid var(--border)', borderRadius: 5, fontWeight: 600 }}>
            {CLASSES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>

          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 10 }}>
            {QUICK_CLASSES.map(qc => (
              <button
                key={qc}
                type="button"
                onClick={() => selectClass(qc)}
                style={{
                  padding: '3px 9px',
                  fontSize: '0.73rem',
                  borderRadius: 999,
                  cursor: 'pointer',
                  border: '1px solid var(--border)',
                  background: className === qc ? 'var(--accent)' : 'var(--surface-inset)',
                  color: className === qc ? 'var(--btn-text)' : 'var(--muted)',
                  fontWeight: className === qc ? 700 : 500,
                }}
              >
                {qc}
              </button>
            ))}
          </div>

          <div style={{ marginTop: 12, padding: '8px 12px', borderRadius: 6, background: 'var(--accent-wash-light)', border: '1px solid var(--border)', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <Sparkles size={14} style={{ color: 'var(--accent)' }} />
            <span style={{ color: 'var(--muted)' }}>
              {mode === 'sdedit' ? (file ? `Tile "${file.name}"` : 'Uploaded tile') : 'Gaussian noise z ~ N(0, I)'}
            </span>
            <ArrowRight size={13} style={{ color: 'var(--accent)' }} />
            <strong style={{ color: 'var(--accent)' }}>Target: {className}</strong>
          </div>

          <label style={{ display: 'block', color: 'var(--muted)', fontSize: '0.82rem', marginTop: 16 }} htmlFor="diffusion-steps">
            DDIM sampling steps: <strong style={{ color: 'var(--text)' }}>{steps}</strong>
          </label>
          <input id="diffusion-steps" type="range" min={5} max={50} value={steps} onChange={e => setSteps(Number(e.target.value))} style={{ width: '100%', accentColor: 'var(--accent)' }} />

          <label style={{ display: 'block', color: 'var(--muted)', fontSize: '0.82rem', marginTop: 14 }} htmlFor="diffusion-eta">
            Stochasticity (η): <strong style={{ color: 'var(--text)' }}>{eta.toFixed(2)}</strong>
          </label>
          <input id="diffusion-eta" type="range" min={0} max={1} step={0.05} value={eta} onChange={e => setEta(Number(e.target.value))} style={{ width: '100%', accentColor: 'var(--accent)' }} />

          <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 14, fontSize: '0.82rem', color: 'var(--muted)', cursor: 'pointer' }}>
            <input type="checkbox" checked={polishDae} onChange={e => setPolishDae(e.target.checked)} style={{ accentColor: 'var(--accent)' }} />
            <span>Apply Stage-1 U-Net DAE cleanup on DDPM output (removes diffusion grain)</span>
          </label>

          <button className="btn" style={{ marginTop: 16 }} onClick={generate} disabled={(mode === 'sdedit' && !file) || generating || metrics?.status !== 'trained'}>
            {generating ? (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <Loader2 size={15} className="animate-spin" />
                {mode === 'sdedit' ? `Transforming into ${className}…` : `Generating ${className} via DDIM-${steps}…`}
              </span>
            ) : metrics?.status === 'trained' ? (
              mode === 'sdedit' ? `Transform Tile → ${className}` : `Generate ${className} Tile`
            ) : (
              'Training required before generation'
            )}
          </button>
        </div>
      </div>

      {metrics?.status !== 'trained' && (
        <div className="card" style={{ borderColor: 'var(--warn)', background: 'var(--warn-wash)', marginBottom: 24 }}>
          <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
            <AlertCircle size={20} style={{ color: 'var(--warn)', flexShrink: 0 }} />
            <div>
              <strong>Diffusion checkpoint unavailable.</strong>
              <p style={{ color: 'var(--muted)', lineHeight: 1.55, marginTop: 7 }}>
                The page is connected to the real inference endpoint, but generation is disabled until the class-conditional diffusion model is trained on the GPU. No placeholder image is shown.
              </p>
              <code style={{ display: 'block', marginTop: 10, color: 'var(--text)' }}>python scratch/run_full_aid_benchmark.py</code>
              <p style={{ color: 'var(--muted)', fontSize: '0.8rem', marginTop: 6 }}>The training script selects CUDA automatically when it is available.</p>
            </div>
          </div>
        </div>
      )}

      {generationError && <div className="card" style={{ borderColor: 'var(--danger)', color: 'var(--danger)', marginBottom: 20 }}>{generationError}</div>}

      {result && (
        <div className="card">
          <div className="card-title">
            <span>
              {result.mode === 'sdedit'
                ? `Transformed Tile (${result.source_class_name ?? 'Input'} → ${result.class_name})`
                : `Generated Class-Conditional Tile (${result.class_name})`}
            </span>
            <span style={{ color: 'var(--success)', fontSize: '0.78rem' }}>
              <CheckCircle2 size={15} style={{ verticalAlign: 'middle', marginRight: 5 }} />real model output
            </span>
          </div>
          <div className="grid-2" style={{ marginBottom: 0 }}>
            <div>
              {result.mode === 'sdedit' && preview ? (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div>
                    <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--muted)', marginBottom: 6 }}>
                      INPUT TILE {result.source_class_name ? `(${result.source_class_name})` : ''}
                    </div>
                    <img src={preview} alt="Uploaded source tile" className="image-preview" />
                  </div>
                  <div>
                    <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--accent)', marginBottom: 6 }}>
                      DDPM + DAE ({result.verified_class_name})
                    </div>
                    <img src={result.image} alt={`Transformed ${result.class_name} tile`} className="image-preview" />
                  </div>
                </div>
              ) : (
                <img src={result.image} alt={`Generated ${result.class_name} tile`} className="image-preview" />
              )}
              <div style={{ marginTop: 10, padding: 10, borderRadius: 6, background: 'var(--warn-wash)', color: 'var(--muted)', fontSize: '0.8rem', lineHeight: 1.5 }}>
                <strong style={{ color: 'var(--warn)' }}>Visual-quality notice:</strong> Generated strictly by the 2.80M-param pixel DDPM checkpoint (+ Land-Use Classifier guidance{result.dae_polished ? ' + U-Net DAE cleanup' : ''}). Real 128×128 research model output, never dataset substitution.
              </div>
            </div>
            <div style={{ color: 'var(--muted)', fontSize: '0.88rem', lineHeight: 1.6 }}>
              <p><strong style={{ color: 'var(--text)' }}>Requested conditioning class:</strong> {result.class_name}</p>
              {result.source_class_name && (
                <p>
                  <strong style={{ color: 'var(--text)' }}>Input tile Land-Use classification:</strong>{' '}
                  {result.source_class_name}
                  {typeof result.source_class_confidence === 'number' ? ` (${(result.source_class_confidence * 100).toFixed(1)}%)` : ''}
                </p>
              )}
              <p><strong style={{ color: 'var(--text)' }}>Land-Use Classifier Audit (top-1):</strong> {result.verified_class_name} ({(result.verified_class_confidence * 100).toFixed(1)}%)</p>
              {result.target_class_confidence != null && (
                <p><strong style={{ color: 'var(--text)' }}>Classifier probability for "{result.class_name}":</strong> {(result.target_class_confidence * 100).toFixed(1)}%</p>
              )}
              <p><strong style={{ color: 'var(--text)' }}>Sampler:</strong> DDIM, {result.conditioning_mode ? `${steps} steps, η=${eta.toFixed(2)}` : `${steps} steps`}{result.mode === 'sdedit' && result.strength != null ? `, SDEdit strength=${result.strength.toFixed(2)}` : ''}</p>
              {result.candidates_evaluated != null && (
                <p><strong style={{ color: 'var(--text)' }}>Candidate search:</strong> {result.candidates_evaluated} real seeds evaluated in batch; selected seed {result.selected_seed}</p>
              )}
              {result.dataset_novelty && (
                <p>
                  <strong style={{ color: 'var(--text)' }}>Reference-tile distance:</strong>{' '}
                  nearest of {result.dataset_novelty.reference_count} AID tiles has
                  {' '}{result.dataset_novelty.nearest_tile_mse_32x32.toFixed(4)} MSE
                  {' '}at 32×32 comparison
                </p>
              )}
              {result.selection_method && (
                <p style={{ fontSize: '0.78rem' }}>
                  <strong style={{ color: 'var(--text)' }}>Selection:</strong>{' '}
                  {result.selection_method.replace(/frozen 30-class ResNet-18 probe/gi, '30-class Land-Use Classifier')}
                </p>
              )}
              <p style={{ marginTop: 12, paddingTop: 10, borderTop: '1px solid var(--border)' }}>
                <strong style={{ color: 'var(--text)' }}>Method:</strong>{' '}
                {(result.conditioning_mode ?? 'Class-conditional diffusion from Gaussian noise.').replace(/ResNet-18/gi, 'Land-Use Classifier')}
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="card" style={{ marginTop: 24 }}>
        <div className="card-title"><ImageIcon size={17} /> How this model works</div>
        <p style={{ color: 'var(--muted)', lineHeight: 1.6, fontSize: '0.88rem' }}>
          The model learns to predict noise added to real 128×128 AID tiles over a 1,000-step forward diffusion process (100 epochs, EMA decay 0.999). At inference, DDIM runs in pure FP32 with x₀ prediction clamping ([-1, 1]) over 50 steps using the selected land-use class. A restrained classifier-guidance signal and seeded candidates help target the requested class without using the uploaded tile.
        </p>
      </div>

      <DiffusionArchitecture />
    </div>
  );
}
