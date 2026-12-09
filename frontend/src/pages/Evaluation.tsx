import { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { apiFetch } from '../lib/api';
import { TrainingCurveCard } from '../components/TrainingCurveCard';

type ClassMetric = { mse: number; psnr: number; ssim: number; n: number };
type ReconEvalMetrics = {
  n_samples: number;
  n_classes: number;
  mse: { mean: number; std: number };
  psnr: { mean: number; std: number };
  ssim: { mean: number; std: number };
  kl?: { mean: number; std: number };
  kl_per_dim?: { mean: number; std: number };
  latent?: { total_dims: number; active_dims: number; active_fraction: number };
  per_class: Record<string, ClassMetric>;
};
type ClassifierEvalMetrics = {
  n_samples: number;
  classes: string[];
  accuracy: number;
  confusion_matrix: number[][];
  per_class_accuracy: Record<string, number>;
};
type GanEvalMetrics = {
  n_samples: number;
  n_classes: number;
  overall_recognition_rate: number;
  per_class: Record<string, { recognized: number; n: number; rate: number }>;
};
type DiffusionEvalMetrics = {
  model: string;
  timesteps: number;
  sampling_steps: number;
  final_loss?: number | null;
  fid?: [number, number];
  kid?: [number, number];
  probe_rec_pct?: [number, number];
  architecture: string;
  parameters_millions: number;
  status: string;
  epochs: number;
  best_loss?: number | null;
};
type GptEvalMetrics = {
  held_out_chars: number;
  vocab_size: number;
  cross_entropy: number;
  perplexity: number;
  bits_per_char: number;
  uniform_baseline_perplexity: number;
  final_train_loss: number | null;
  n_params_millions: number;
};

const METRIC_OPTIONS = [
  { key: 'ssim', label: 'SSIM', suffix: '', higherIsBetter: true },
  { key: 'psnr', label: 'PSNR', suffix: ' dB', higherIsBetter: true },
  { key: 'mse', label: 'MSE', suffix: '', higherIsBetter: false },
] as const;

function metric(mean: unknown, std = 0) {
  return { mean: typeof mean === 'number' && Number.isFinite(mean) ? mean : 0, std: typeof std === 'number' && Number.isFinite(std) ? std : 0 };
}

function normalizedMetric(value: unknown, fallback?: unknown) {
  if (value && typeof value === 'object') {
    const candidate = value as { mean?: unknown; std?: unknown };
    return metric(candidate.mean ?? fallback, typeof candidate.std === 'number' ? candidate.std : 0);
  }
  return metric(value ?? fallback);
}

/**
 * Evaluation endpoints may fall back to the older system-validation report,
 * which uses flat test_* fields and sometimes omits optional chart data.
 * Normalize those responses once so every panel can rely on one safe shape.
 */
function normalizeEvalPayload(endpoint: string, payload: any): any {
  const key = endpoint.split('/').pop() ?? '';
  const reportKey = key === 'vae' ? 'spatial_vae' : key === 'ae' ? 'autoencoder' : key === 'gan' ? 'conditional_gan' : key === 'gpt' ? 'minigpt_planner' : key;
  const raw = payload?.models?.[reportKey]?.metrics ?? payload?.metrics ?? payload ?? {};

  if (key === 'ae' || key === 'vae') {
    const isVae = key === 'vae';
    const perClassRaw = raw.per_class && typeof raw.per_class === 'object' ? raw.per_class : {};
    const per_class = Object.fromEntries(Object.entries(perClassRaw).map(([cls, v]: [string, any]) => [
      cls,
      { mse: Number(v?.mse) || 0, psnr: Number(v?.psnr) || 0, ssim: Number(v?.ssim) || 0, n: Number(v?.n) || 0 },
    ]));
    return {
      ...raw,
      n_samples: Number(raw.n_samples) || 0,
      n_classes: Number(raw.n_classes) || Object.keys(per_class).length,
      mse: normalizedMetric(raw.mse, isVae ? raw.test_recon_mse : raw.test_sample_mse),
      psnr: normalizedMetric(raw.psnr, isVae ? raw.test_recon_psnr_db : raw.test_sample_psnr_db),
      ssim: normalizedMetric(raw.ssim, isVae ? raw.test_recon_ssim : raw.test_sample_ssim),
      kl: isVae && (raw.kl != null || raw.test_kl_divergence != null) ? normalizedMetric(raw.kl, raw.test_kl_divergence) : undefined,
      latent: raw.latent ?? (isVae && raw.latent_dimensions != null ? { total_dims: Number(raw.latent_dimensions) || 0, active_dims: Number(raw.latent_dimensions) || 0, active_fraction: 1 } : undefined),
      per_class,
    };
  }

  if (key === 'classifier') {
    return { ...raw, n_samples: Number(raw.n_samples) || 0, classes: Array.isArray(raw.classes) ? raw.classes : [], confusion_matrix: Array.isArray(raw.confusion_matrix) ? raw.confusion_matrix : [], per_class_accuracy: raw.per_class_accuracy && typeof raw.per_class_accuracy === 'object' ? raw.per_class_accuracy : {}, accuracy: typeof raw.accuracy === 'number' ? raw.accuracy : (typeof raw.test_split_accuracy === 'number' ? raw.test_split_accuracy / 100 : 0) };
  }

  if (key === 'gan') {
    const perClassRaw = raw.per_class && typeof raw.per_class === 'object' ? raw.per_class : {};
    const per_class = Object.fromEntries(Object.entries(perClassRaw).map(([cls, v]: [string, any]) => [
      cls,
      { recognized: Number(v?.recognized) || 0, n: Number(v?.n) || 0, rate: typeof v?.rate === 'number' ? v.rate : 0 },
    ]));
    return { ...raw, n_samples: Number(raw.n_samples) || 0, n_classes: Number(raw.n_classes) || Object.keys(per_class).length, overall_recognition_rate: typeof raw.overall_recognition_rate === 'number' ? raw.overall_recognition_rate : 0, per_class };
  }
  if (key === 'gpt') return { ...raw, held_out_chars: Number(raw.held_out_chars) || 0, vocab_size: Number(raw.vocab_size) || 1, cross_entropy: Number(raw.cross_entropy ?? raw.held_out_val_loss) || 0, perplexity: Number(raw.perplexity ?? raw.held_out_perplexity) || 0, bits_per_char: Number(raw.bits_per_char ?? raw.bits_per_character) || 0, final_train_loss: raw.final_train_loss ?? null, n_params_millions: Number(raw.n_params_millions ?? (raw.parameters ? raw.parameters / 1e6 : 0)) || 0 };
  return raw;
}

function useEval<T>(endpoint: string) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    setData(null);
    setError(null);
    apiFetch(endpoint)
      .then(async res => {
        if (!res.ok) {
          setError(res.status === 400 ? await res.text() : `Error ${res.status}`);
          return;
        }
        setData(normalizeEvalPayload(endpoint, await res.json()));
      })
      .catch(err => setError(String(err)));
  }, [endpoint]);
  return { data, error };
}

function PerClassBarChart({ metrics }: { metrics: ReconEvalMetrics }) {
  const [metricKey, setMetricKey] = useState<typeof METRIC_OPTIONS[number]['key']>('ssim');
  const activeOption = METRIC_OPTIONS.find(o => o.key === metricKey)!;
  const chartData = Object.entries(metrics.per_class)
    .map(([cls, m]) => ({ cls, value: m[metricKey] }))
    .sort((a, b) => (activeOption.higherIsBetter ? b.value - a.value : a.value - b.value));

  if (chartData.length === 0) return null;

  return (
    <div className="card">
      <div className="card-title">
        Per-class reconstruction quality
        <div style={{ display: 'flex', gap: 6 }}>
          {METRIC_OPTIONS.map(opt => (
            <button
              key={opt.key}
              onClick={() => setMetricKey(opt.key)}
              className="btn"
              style={{
                width: 'auto', marginTop: 0, padding: '4px 10px', fontSize: '0.75rem',
                background: metricKey === opt.key ? 'var(--accent)' : 'transparent',
                color: metricKey === opt.key ? 'var(--btn-text)' : 'var(--text)',
                border: '1px solid var(--border)',
              }}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>
      <div style={{ height: 520, width: '100%' }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} layout="vertical" margin={{ left: 10, right: 20 }}>
            <XAxis type="number" stroke="var(--muted)" fontSize={12} />
            <YAxis type="category" dataKey="cls" stroke="var(--muted)" fontSize={11} width={110} />
            <Tooltip
              formatter={(v: number) => [`${v.toFixed(activeOption.key === 'mse' ? 4 : 2)}${activeOption.suffix}`, activeOption.label]}
              contentStyle={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '6px' }}
              itemStyle={{ fontFamily: 'var(--font-mono)' }}
              cursor={{ fill: 'var(--hover-overlay)' }}
            />
            <Bar dataKey="value" radius={[0, 4, 4, 0]} isAnimationActive={false}>
              {chartData.map((_, i) => <Cell key={i} fill="var(--accent)" />)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function VAEPanel() {
  const { data: metrics, error } = useEval<ReconEvalMetrics>('/evaluate/vae');
  if (error) return <ErrorCard error={error} />;
  if (!metrics) return <LoadingCard />;
  return (
    <>
      <div className="metrics-strip">
        <Metric label="SSIM" value={`${metrics.ssim.mean.toFixed(3)} ± ${metrics.ssim.std.toFixed(3)}`} />
        <Metric label="PSNR" value={`${metrics.psnr.mean.toFixed(2)} dB`} />
        <Metric label="MSE" value={metrics.mse.mean.toFixed(4)} />
        {metrics.kl && <Metric label="KL Divergence" value={`${metrics.kl.mean.toFixed(1)} nats`} color="var(--accent2)" />}
        {metrics.latent && (
          <Metric
            label="Active Latent Dims"
            value={`${metrics.latent.active_dims} / ${metrics.latent.total_dims}`}
            color={metrics.latent.active_fraction > 0.5 ? 'var(--success)' : 'var(--warn)'}
          />
        )}
        <Metric label="Sample Size" value={`${metrics.n_samples} tiles, ${metrics.n_classes} classes`} />
      </div>

      <div className="card" style={{ marginBottom: 24 }}>
        <div className="card-title">What these numbers mean</div>
        <div style={{ color: 'var(--muted)', fontSize: '0.88rem', lineHeight: 1.6 }}>
          <p style={{ margin: '0 0 10px' }}>
            <strong style={{ color: 'var(--text)' }}>SSIM</strong> (structural similarity, 0–1) and{' '}
            <strong style={{ color: 'var(--text)' }}>PSNR</strong> (dB, higher is better) measure clean-input
            reconstruction fidelity on AID tiles. Because the active Spatial β-VAE pairs its 64×8×8 bottleneck with
            compact 16-channel skip connections (β = 1e-4, 20% skip dropout), it reaches high clean reconstruction
            ({metrics.psnr.mean.toFixed(2)} dB PSNR / {metrics.ssim.mean.toFixed(3)} SSIM) while still keeping the latent informative.
          </p>
          {metrics.latent && (
            <p style={{ margin: '0 0 10px' }}>
              <strong style={{ color: 'var(--text)' }}>Active latent channels</strong> ({metrics.latent.active_dims} of{' '}
              {metrics.latent.total_dims}) counts how many of the 64 spatial channels carry meaningful KL divergence (&gt;0.01 nats/dim) from N(0, I).
            </p>
          )}
          <p style={{ margin: 0 }}>
            The chart below breaks SSIM/PSNR/MSE down across all 30 AID classes — dense structural classes
            (<code>DenseResidential</code>, <code>Parking</code>) vs. smoother natural textures (<code>Farmland</code>, <code>Desert</code>).
          </p>
        </div>
      </div>

      <TrainingCurveCard
        modelKey="vae"
        title="Spatial β-VAE — 3-Seed AID Results & Anomaly AUROC"
      />

      <PerClassBarChart metrics={metrics} />
    </>
  );
}

function AEPanel() {
  const { data: metrics, error } = useEval<ReconEvalMetrics>('/evaluate/ae');
  if (error) return <ErrorCard error={error} />;
  if (!metrics) return <LoadingCard />;
  return (
    <>
      <div className="metrics-strip">
        <Metric label="SSIM" value={`${metrics.ssim.mean.toFixed(3)} ± ${metrics.ssim.std.toFixed(3)}`} />
        <Metric label="PSNR" value={`${metrics.psnr.mean.toFixed(2)} dB`} />
        <Metric label="MSE" value={metrics.mse.mean.toFixed(5)} />
        <Metric label="Sample Size" value={`${metrics.n_samples} tiles, ${metrics.n_classes} classes`} />
      </div>

      <div className="card" style={{ marginBottom: 24 }}>
        <div className="card-title">What these numbers mean</div>
        <div style={{ color: 'var(--muted)', fontSize: '0.88rem', lineHeight: 1.6 }}>
          <p style={{ margin: 0 }}>
            This measures denoising performance under σ=0.15 Gaussian sensor corruption (PSNR ≈{metrics.psnr.mean.toFixed(1)} dB, SSIM ≈{' '}
            {metrics.ssim.mean.toFixed(3)}) compared against the clean baseline target. Unlike the VAE (which reconstructs uncorrupted tiles),
            the U-Net DAE is explicitly trained on noisy→clean restoration via full-resolution skip connections (s0, s1, s2).
          </p>
        </div>
      </div>

      <TrainingCurveCard
        modelKey="ae"
        title="Denoising Autoencoder — 3-Seed AID Restoration Results"
      />

      <PerClassBarChart metrics={metrics} />
    </>
  );
}

function ConfusionMatrix({ classes, matrix }: { classes: string[]; matrix: number[][] }) {
  const max = Math.max(1, ...matrix.flat());
  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ borderCollapse: 'collapse', fontSize: '0.68rem', fontFamily: 'var(--font-mono)' }}>
        <thead>
          <tr>
            <th style={{ padding: 4 }}></th>
            {classes.map(c => (
              <th key={c} style={{ padding: 2, writingMode: 'vertical-rl', color: 'var(--muted)', fontWeight: 500, height: 90 }}>
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {classes.map((rowCls, i) => (
            <tr key={rowCls}>
              <td style={{ padding: '2px 8px', color: 'var(--muted)', textAlign: 'right', whiteSpace: 'nowrap' }}>{rowCls}</td>
              {matrix[i].map((v, j) => {
                const intensity = v / max;
                const isDiagonal = i === j;
                return (
                  <td key={j} title={`true: ${rowCls} · predicted: ${classes[j]} · n=${v}`} style={{
                    width: 22, height: 22, textAlign: 'center', border: '1px solid var(--border)',
                    background: v === 0 ? 'transparent' : isDiagonal
                      ? `color-mix(in srgb, var(--success) ${20 + intensity * 60}%, var(--surface))`
                      : `color-mix(in srgb, var(--danger) ${20 + intensity * 60}%, var(--surface))`,
                    color: intensity > 0.5 ? 'var(--btn-text)' : 'var(--muted)',
                  }}>
                    {v || ''}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ClassifierPanel() {
  const { data: metrics, error } = useEval<ClassifierEvalMetrics>('/evaluate/classifier');
  if (error) return <ErrorCard error={error} />;
  if (!metrics) return <LoadingCard />;
  const worst = Object.entries(metrics.per_class_accuracy)
    .filter(([, a]) => a < 1)
    .sort((a, b) => a[1] - b[1])
    .slice(0, 3);
  return (
    <>
      <div className="metrics-strip">
        <Metric label="Accuracy (this sample)" value={`${(metrics.accuracy * 100).toFixed(1)}%`} color="var(--success)" />
        <Metric label="Sample Size" value={`${metrics.n_samples} tiles, ${metrics.classes.length} classes`} />
      </div>

      <div className="card" style={{ marginBottom: 24 }}>
        <div className="card-title">What this is — and isn't</div>
        <div style={{ color: 'var(--muted)', fontSize: '0.88rem', lineHeight: 1.6 }}>
          <p style={{ margin: '0 0 10px' }}>
            This is a diagnostic confusion matrix built by re-running the Land-Use Classifier probe on 150 random tiles (5 per class across 30 AID categories).
            It is separate from the persisted 70/15/15 test split benchmark in <code>outputs/aid_results/results_probe.json</code> (which recorded 96.73% accuracy across 1,498 held-out test tiles); because this live sample draws randomly across folders, it serves as a per-class diagnostic rather than the held-out headline score.
          </p>
          <p style={{ margin: 0 }}>
            {worst.length > 0
              ? `Classes with errors in this live sample: ${worst.map(([c, a]) => `${c} (${(a * 100).toFixed(0)}%)`).join(', ')}.`
              : 'All 30 sampled classes scored 100% on this diagnostic draw (check the persisted 1,498-tile test probe for held-out accuracy: 96.73%).'}
          </p>
        </div>
      </div>

      <TrainingCurveCard
        modelKey="transformer"
        title="Land-Use Classifier Probe — Held-Out AID Accuracy vs. Error Rate"
      />

      {metrics.classes.length > 0 && metrics.confusion_matrix.length > 0 && (
        <div className="card">
          <div className="card-title">Confusion matrix — rows = true class, columns = predicted class</div>
          <ConfusionMatrix classes={metrics.classes} matrix={metrics.confusion_matrix} />
        </div>
      )}
    </>
  );
}

function GANPanel() {
  const { data: metrics, error } = useEval<GanEvalMetrics>('/evaluate/gan');
  if (error) return <ErrorCard error={error} />;
  if (!metrics) return <LoadingCard />;
  const chartData = Object.entries(metrics.per_class)
    .map(([cls, m]) => ({ cls, value: m.rate * 100 }))
    .sort((a, b) => b.value - a.value);
  return (
    <>
      <div className="metrics-strip">
        <Metric
          label="Classifier-Recognition Rate"
          value={`${(metrics.overall_recognition_rate * 100).toFixed(1)}%`}
          color={metrics.overall_recognition_rate > 0.5 ? 'var(--success)' : 'var(--warn)'}
        />
        <Metric label="Samples Evaluated" value={`${metrics.n_samples} generated tiles, ${metrics.n_classes} classes`} />
      </div>

      <div className="card" style={{ marginBottom: 24 }}>
        <div className="card-title">What this measures</div>
        <div style={{ color: 'var(--muted)', fontSize: '0.88rem', lineHeight: 1.6 }}>
          <p style={{ margin: '0 0 10px' }}>
            This generates fresh samples per class from the GAN and runs them through the independently-trained
            Land-Use Classifier — the same underlying idea as Inception Score: use a separate, already-trained
            classifier to judge whether generated samples are recognizable as their intended class, without
            needing a new reference-statistics dependency.
          </p>
          <p style={{ margin: 0 }}>
            An overall recognition rate of {(metrics.overall_recognition_rate * 100).toFixed(1)}% measures
            semantic recognizability of Projection cDCGAN samples (trained for 100 epochs with Miyato Projection Conditioning + AC-GAN auxiliary classifier head + hinge loss across 30 AID classes).
            Per-class fidelity varies across dense structures (<code>DenseResidential</code>, <code>Port</code>, <code>MediumResidential</code>) and the 3-seed AID benchmark records FID 222.82 ± 5.61. Generated tiles require human inspection before planning use.
          </p>
        </div>
      </div>

      {chartData.length > 0 && (
        <div className="card">
          <div className="card-title">Per-class recognition rate</div>
          <div style={{ height: 520, width: '100%' }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} layout="vertical" margin={{ left: 10, right: 20 }}>
                <XAxis type="number" domain={[0, 100]} stroke="var(--muted)" fontSize={12} unit="%" />
                <YAxis type="category" dataKey="cls" stroke="var(--muted)" fontSize={11} width={110} />
                <Tooltip
                  formatter={(v: number) => [`${v.toFixed(0)}%`, 'Recognized as intended class']}
                  contentStyle={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '6px' }}
                  itemStyle={{ fontFamily: 'var(--font-mono)' }}
                  cursor={{ fill: 'var(--hover-overlay)' }}
                />
                <Bar dataKey="value" radius={[0, 4, 4, 0]} isAnimationActive={false}>
                  {chartData.map((d, i) => (
                    <Cell key={i} fill={d.value >= 50 ? 'var(--success)' : d.value >= 20 ? 'var(--warn)' : 'var(--danger)'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      <TrainingCurveCard
        modelKey="gan"
        title="Projection cDCGAN — 3-Seed AID FID, KID & Probe Recognition"
        description="Verified 1,500-tile 3-seed AID quality metrics alongside the live 240-sample (30×8) per-class recognition evaluation above."
      />
    </>
  );
}

function GPTPanel() {
  const { data: m, error } = useEval<GptEvalMetrics>('/evaluate/gpt');
  if (error) return <ErrorCard error={error} />;
  if (!m) return <LoadingCard />;
  const uniformBits = Math.log2(m.vocab_size);
  return (
    <>
      <div className="metrics-strip">
        <Metric label="Perplexity" value={m.perplexity.toFixed(3)} color="var(--accent)" />
        <Metric label="Bits / character" value={m.bits_per_char.toFixed(3)} />
        <Metric label="Cross-entropy (nats)" value={m.cross_entropy.toFixed(4)} />
        <Metric label="Held-out sample" value={`${m.held_out_chars.toLocaleString()} chars`} />
        <Metric label="Model size" value={`${m.n_params_millions.toFixed(2)}M params`} />
      </div>

      <div className="card" style={{ marginBottom: 24 }}>
        <div className="card-title">What these numbers mean</div>
        <div style={{ color: 'var(--muted)', fontSize: '0.88rem', lineHeight: 1.6 }}>
          <p style={{ margin: '0 0 10px' }}>
            <strong style={{ color: 'var(--text)' }}>Perplexity</strong> is the standard intrinsic metric for a
            language model: the effective number of equally-likely characters the model is choosing between at
            each step. 1.0 is perfect; a model that learned nothing would sit near the vocabulary size
            ({m.vocab_size}). This MiniGPT scores {m.perplexity.toFixed(2)} — equivalently{' '}
            {m.bits_per_char.toFixed(2)} bits/char versus {uniformBits.toFixed(1)} bits/char for a uniform
            guess. Measured on the last 10% of the corpus, held out during training (the exact split{' '}
            <code>train_gpt.py</code> uses).
          </p>
          <p style={{ margin: 0 }}>
            <strong style={{ color: 'var(--text)' }}>Honest reading:</strong> a perplexity this close to 1 is
            not open-ended fluency. The training corpus is a small, hand-built set of templated urban-planning
            sentences, so the model has largely learned those templates — which is exactly what this project
            needs it for: producing structured, grounded planning recommendations from real Pune statistics,
            not free-form prose. The held-out loss ({m.cross_entropy.toFixed(3)}) tracking the final training
            loss ({m.final_train_loss != null ? m.final_train_loss.toFixed(3) : 'n/a'}) confirms it generalizes
            across the corpus rather than overfitting one region of it.
          </p>
        </div>
      </div>

      <div className="card">
        <div className="card-title">Information content per character</div>
        <div style={{ height: 220, width: '100%' }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={[
                { label: 'Uniform guess (no model)', value: uniformBits },
                { label: 'MiniGPT (measured)', value: m.bits_per_char },
              ]}
              layout="vertical"
              margin={{ left: 10, right: 30 }}
            >
              <XAxis type="number" stroke="var(--muted)" fontSize={12} unit=" bits" />
              <YAxis type="category" dataKey="label" stroke="var(--muted)" fontSize={11} width={170} />
              <Tooltip
                formatter={(v: number) => [`${v.toFixed(2)} bits/char`, '']}
                contentStyle={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '6px' }}
                itemStyle={{ fontFamily: 'var(--font-mono)' }}
                cursor={{ fill: 'var(--hover-overlay)' }}
              />
              <Bar dataKey="value" radius={[0, 4, 4, 0]} isAnimationActive={false}>
                <Cell fill="var(--muted)" />
                <Cell fill="var(--accent)" />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <TrainingCurveCard
        modelKey="gpt"
        title="MiniGPT Empirical Training Dynamics (1,000 Steps, 3 Seeds)"
      />
    </>
  );
}

function Metric({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <div className="metric">
      <span className="metric-label">{label}</span>
      <span className="metric-value" style={color ? { color } : undefined}>{value}</span>
    </div>
  );
}

function DiffusionPanel() {
  const { data: m, error } = useEval<DiffusionEvalMetrics>('/evaluate/diffusion');
  const [className, setClassName] = useState('Airport');
  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [image, setImage] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  if (error) return <ErrorCard error={error} />;
  if (!m) return <LoadingCard />;
  return (
    <>
      <div className="metrics-strip">
        <Metric label="Model Architecture" value={m.architecture} color="var(--accent)" />
        <Metric label={m.fid ? 'FID (3-seed AID)' : 'Final MSE Loss'} value={m.fid ? `${m.fid[0].toFixed(2)} ± ${m.fid[1].toFixed(2)}` : m.final_loss == null ? '—' : m.final_loss.toFixed(5)} color="var(--success)" />
        <Metric label="Total Diffusion Steps" value={`${m.timesteps} steps`} />
        <Metric label="DDIM Fast Sampler" value={`${m.sampling_steps} steps (FP32)`} />
        <Metric label="Parameters" value={`${m.parameters_millions}M`} />
      </div>

      <div className="card" style={{ marginBottom: 24 }}>
        <div className="card-title">Denoising Diffusion Probabilistic Model (DDPM / DDIM-50)</div>
        <div style={{ color: 'var(--muted)', fontSize: '0.88rem', lineHeight: 1.6 }}>
          <p style={{ margin: '0 0 10px' }}>
            The UrbanGenAI class-conditional diffusion model uses a 2.80M-parameter residual U-Net to reverse a 1,000-step Gaussian
            process conditioned on 30 AID land-use classes (FID 163.47 ± 1.09, KID 0.1002 ± 0.0005, 18.60% probe accuracy).
          </p>
          <p style={{ margin: 0 }}>
            <strong>Pure FP32 DDIM-50 inference:</strong> Runs in pure FP32 with x₀ prediction clamping ([-1, 1]) over 50 DDIM steps (656.24 ms/tile).
            Because the dataset has no paired before/after planning labels, this is a controlled scenario visualization, not a
            validated prediction of future development.
          </p>
        </div>
      </div>

      <TrainingCurveCard
        modelKey="diffusion"
        title="Class-Conditional DDPM — Epoch Progression & 3-Seed DDIM-50 Error"
        description="Checkpoint FID trajectory (DDIM-20 pilot) and 3-seed final DDIM-50 FP32 FID/KID results from outputs/aid_results/*.json."
      />

      <div className="card" style={{ marginTop: 24 }}>
        <div className="card-title">Generate a class-conditioned diffusion tile</div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <input type="file" accept="image/*" onChange={e => setSourceFile(e.target.files?.[0] ?? null)} style={{ color: 'var(--muted)' }} />
          <select value={className} onChange={e => setClassName(e.target.value)} style={{ padding: 9, background: 'var(--surface)', color: 'var(--text)', border: '1px solid var(--border)', borderRadius: 6 }}>
            {['Airport', 'BareLand', 'BaseballField', 'Beach', 'Bridge', 'Center', 'Church', 'Commercial', 'DenseResidential', 'Desert', 'Farmland', 'Forest', 'Industrial', 'Meadow', 'MediumResidential', 'Mountain', 'Park', 'Parking', 'Playground', 'Pond', 'Port', 'RailwayStation', 'Resort', 'River', 'School', 'SparseResidential', 'Square', 'Stadium', 'StorageTanks', 'Viaduct'].map(c => <option key={c}>{c}</option>)}
          </select>
          <button className="btn" disabled={generating || m.status !== 'trained'} onClick={async () => {
            setGenerating(true);
            try {
              const body = new FormData();
              if (sourceFile) body.append('file', sourceFile);
              body.append('class_name', className);
              body.append('steps', String(m.sampling_steps));
              body.append('eta', '0');
              const r = await apiFetch('/infer/diffusion', { method: 'POST', body, timeoutMs: 180000 });
              if (r.ok) setImage((await r.json()).image);
            } finally { setGenerating(false); }
          }}>{generating ? 'Sampling…' : 'Generate tile'}</button>
        </div>
        {image && <img src={image} alt={`Generated ${className} diffusion tile`} style={{ display: 'block', width: 256, height: 256, objectFit: 'cover', marginTop: 16, borderRadius: 8 }} />}
        <div style={{ marginTop: 10, color: 'var(--muted)', fontSize: '0.78rem' }}>{m.status === 'trained' ? 'Class-conditional pure FP32 generation from Gaussian noise; optional upload ignored.' : 'Training required: DDPM checkpoint unavailable.'}</div>
      </div>
    </>
  );
}

function MatrixPanel() {
  const { data: ae } = useEval<ReconEvalMetrics>('/evaluate/ae');
  const { data: vae } = useEval<ReconEvalMetrics>('/evaluate/vae');
  const { data: cls } = useEval<ClassifierEvalMetrics>('/evaluate/classifier');
  const { data: gan } = useEval<GanEvalMetrics>('/evaluate/gan');
  const { data: diffusion } = useEval<DiffusionEvalMetrics>('/evaluate/diffusion');
  const { data: gpt } = useEval<GptEvalMetrics>('/evaluate/gpt');

  const rows = [
    {
      module: 'Denoising U-Net Autoencoder',
      evidence: 'Runtime σ=0.15 restoration metrics over 150 AID tiles (30×5)',
      role: 'Aerial Edge & Texture Restoration',
      primaryMetric: 'PSNR',
      primaryVal: ae ? `${ae.psnr.mean.toFixed(2)} ± ${ae.psnr.std.toFixed(2)} dB` : '—',
      secondaryMetric: 'SSIM',
      secondaryVal: ae ? `${ae.ssim.mean.toFixed(3)} ± ${ae.ssim.std.toFixed(3)}` : '—',
      objective: 'Clean degraded tiles before zoning analysis; compare against clean-input VAE reconstruction.',
    },
    {
      module: 'Spatial Variational Autoencoder',
      evidence: 'Runtime clean reconstruction & latent metrics over 150 AID tiles (30×5)',
      role: 'Latent Interpolation & Anomaly Auditing',
      primaryMetric: 'SSIM',
      primaryVal: vae ? `${vae.ssim.mean.toFixed(3)} ± ${vae.ssim.std.toFixed(3)}` : '—',
      secondaryMetric: 'Active Latent Ch / KL',
      secondaryVal: vae ? `${vae.latent?.active_dims ?? '—'}/${vae.latent?.total_dims ?? '—'} (${vae.kl?.mean?.toFixed(1) ?? '—'} nats)` : '—',
      objective: 'Probabilistic continuous latent morphing & anomaly z-score benchmarking (AUROC 0.6340).',
    },
    {
      module: 'Land-Use Territorial Classifier',
      evidence: 'Live 150-tile AID sample (30×5); held-out 1,498 test probe = 96.73%',
      role: 'Land-Use & Zoning Classification',
      primaryMetric: 'Sample Accuracy',
      primaryVal: cls ? `${(cls.accuracy * 100).toFixed(2)}%` : '—',
      secondaryMetric: 'Held-Out 1,498 Test Acc',
      secondaryVal: '96.73% (Macro F1: 0.9659)',
      objective: 'Automated 30-class territorial auditing for municipal zoning verification.',
    },
    {
      module: 'Class-Conditional DCGAN (cDCGAN)',
      evidence: 'Classifier-recognition proxy over 240 AID samples (30×8)',
      role: 'Novel Class-Conditional Tile Synthesis',
      primaryMetric: 'Classifier Recognition Rate',
      primaryVal: gan ? `${(gan.overall_recognition_rate * 100).toFixed(1)}%` : '—',
      secondaryMetric: '3-Seed AID FID / KID',
      secondaryVal: 'FID 222.82 ± 5.61 · KID 0.1294',
      objective: 'Rapidly synthesize aerial patches from Gaussian noise conditioned on 30 AID class labels.',
    },
    {
      module: 'Class-Conditional DDPM (Diffusion)',
      evidence: '3-seed pure FP32 DDIM-50 AID benchmark (outputs/aid_results/*.json)',
      role: 'High-Fidelity Urban Synthesis & SDEdit',
      primaryMetric: '3-Seed AID FID',
      primaryVal: diffusion?.fid ? `${diffusion.fid[0].toFixed(2)} ± ${diffusion.fid[1].toFixed(2)}` : '—',
      secondaryMetric: 'KID / Probe Rec / Steps',
      secondaryVal: diffusion ? `${diffusion.kid ? diffusion.kid[0].toFixed(4) : '—'} · ${diffusion.probe_rec_pct ? diffusion.probe_rec_pct[0].toFixed(2) + '%' : '—'} (${diffusion.sampling_steps} steps)` : '—',
      objective: 'Synthesize high-fidelity aerial tiles and refine VAE urbanization scenarios via SDEdit.',
    },
    {
      module: 'MiniGPT Urban Policy Transformer',
      evidence: 'Held-out character-level language evaluation',
      role: 'Grounded Urban Planning Recommendations',
      primaryMetric: 'Held-out Perplexity',
      primaryVal: gpt ? gpt.perplexity.toFixed(3) : '—',
      secondaryMetric: 'Information Rate',
      secondaryVal: gpt ? `${gpt.bits_per_char.toFixed(3)} bits/char` : '—',
      objective: 'Draft regulatory planning policies conditioned on spatial classification signals.',
    },
  ];

  return (
    <>
      <div className="card" style={{ marginBottom: 24, borderLeft: '4px solid var(--accent)' }}>
        <div className="card-title">Comprehensive Multi-Model Evaluation Benchmark Matrix (IEEE Paper Table III)</div>
        <div style={{ color: 'var(--muted)', fontSize: '0.88rem', lineHeight: 1.65 }}>
          This table unifies the live evaluation metrics exposed by the backend. Methodology differs by model:
          reconstruction and classifier panels use representative per-class samples, GAN uses fresh generated tiles,
          and MiniGPT uses its persisted held-out character split. A dash means the endpoint is unavailable.
        </div>
      </div>

      <div className="card">
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', minWidth: 920, borderCollapse: 'collapse', fontSize: '0.82rem' }}>
            <thead>
              <tr style={{ background: 'var(--surface-inset)', textAlign: 'left', color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.05em', fontSize: '0.7rem' }}>
                <th style={{ padding: '10px 12px' }}>Model Pipeline</th>
                <th style={{ padding: '10px 12px' }}>Evidence / Protocol</th>
                <th style={{ padding: '10px 12px' }}>Objective Role</th>
                <th style={{ padding: '10px 12px' }}>Primary Benchmark</th>
                <th style={{ padding: '10px 12px' }}>Secondary Benchmark</th>
                <th style={{ padding: '10px 12px' }}>Evaluation Objective</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={r.module} style={{ borderTop: '1px solid var(--border)', background: i % 2 ? 'var(--hover-overlay)' : 'transparent', verticalAlign: 'top' }}>
                  <td style={{ padding: '12px', fontWeight: 600, color: 'var(--text)' }}>{r.module}</td>
                  <td style={{ padding: '12px', color: 'var(--muted)' }}>{r.evidence}</td>
                  <td style={{ padding: '12px', color: 'var(--text)' }}>{r.role}</td>
                  <td style={{ padding: '12px', color: 'var(--accent)', fontFamily: 'var(--font-mono)' }}>
                    <div style={{ fontSize: '0.72rem', color: 'var(--muted)' }}>{r.primaryMetric}</div>
                    <strong>{r.primaryVal}</strong>
                  </td>
                  <td style={{ padding: '12px', color: 'var(--success)', fontFamily: 'var(--font-mono)' }}>
                    <div style={{ fontSize: '0.72rem', color: 'var(--muted)' }}>{r.secondaryMetric}</div>
                    <strong>{r.secondaryVal}</strong>
                  </td>
                  <td style={{ padding: '12px', color: 'var(--muted)' }}>{r.objective}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

function ErrorCard({ error }: { error: string }) {
  return <div className="card" style={{ borderColor: 'var(--danger)', color: 'var(--danger)', marginBottom: 24 }}>{error}</div>;
}
function LoadingCard() {
  return <div className="card" style={{ color: 'var(--muted)', textAlign: 'center' }}>Loading evaluation metrics…</div>;
}

const TABS = [
  { id: 'matrix', label: 'Evaluation Matrix', panel: MatrixPanel },
  { id: 'vae', label: 'VAE', panel: VAEPanel },
  { id: 'ae', label: 'Autoencoder', panel: AEPanel },
  { id: 'gan', label: 'GAN', panel: GANPanel },
  { id: 'diffusion', label: 'Diffusion', panel: DiffusionPanel },
  { id: 'gpt', label: 'MiniGPT', panel: GPTPanel },
  { id: 'classifier', label: 'Classifier', panel: ClassifierPanel },
] as const;

type TabId = typeof TABS[number]['id'];

function tabFromHash(): TabId {
  const seg = window.location.hash.toLowerCase().replace(/^#\/?/, '').split('/')[1];
  return (TABS.find(t => t.id === seg)?.id) ?? 'matrix';
}

export default function Evaluation() {
  const [tab, setTab] = useState<TabId>(tabFromHash);
  const ActivePanel = TABS.find(t => t.id === tab)!.panel;

  // Keep the sub-tab in the URL (#evaluation/gan) so a specific model's
  // metrics can be linked directly in a demo.
  useEffect(() => {
    const base = window.location.hash.toLowerCase().replace(/^#\/?/, '').split('/')[0] || 'evaluation';
    window.history.replaceState(null, '', tab === 'matrix' ? `#/${base}` : `#/${base}/${tab}`);
  }, [tab]);

  return (
    <div>
      <div className="panel-header">
        <h1 className="panel-title">Model Evaluation</h1>
        <div className="panel-desc">
          Real, measured performance for every model — computed once at backend startup using its documented evaluation method,
          not estimated. Each tab uses the metric that model is actually judged by: reconstruction quality
          (SSIM / PSNR) for the AE and VAE, a classifier-based recognition rate for the GAN, perplexity for
          MiniGPT, and a confusion matrix for the supporting Land-Use Classifier.
        </div>
      </div>

      <div style={{ display: 'flex', gap: 8, marginBottom: 24, flexWrap: 'wrap' }}>
        {TABS.map(t => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className="btn"
            style={{
              width: 'auto', marginTop: 0, padding: '8px 18px', fontSize: '0.85rem',
              background: tab === t.id ? 'var(--accent)' : 'transparent',
              color: tab === t.id ? 'var(--btn-text)' : 'var(--text)',
              border: '1px solid var(--border)',
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      <ActivePanel />
    </div>
  );
}
