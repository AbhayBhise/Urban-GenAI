import { useEffect, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import { apiFetch } from '../lib/api';
import { TrainingCurveCard } from '../components/TrainingCurveCard';

interface TelemetryRow {
  model: string;
  epochs: number;
  energy_wh: number;
  wall_min: number;
}

export default function Training() {
  const [aidBench, setAidBench] = useState<any>(null);
  const [benchError, setBenchError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch('/aid/benchmark')
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((b) => setAidBench(b))
      .catch((err) => setBenchError(err?.message || 'Unable to load /aid/benchmark'));
  }, []);

  const telemetryData: TelemetryRow[] = aidBench
    ? [
        {
          model: 'U-Net DAE',
          epochs: aidBench.dae?.epochs ?? 100,
          energy_wh: Number((aidBench.dae?.energy_wh?.[0] ?? 0).toFixed(2)),
          wall_min: Number((aidBench.dae?.wall_min?.[0] ?? 0).toFixed(1)),
        },
        {
          model: 'Spatial β-VAE',
          epochs: aidBench.vae?.epochs ?? 100,
          energy_wh: Number((aidBench.vae?.energy_wh?.[0] ?? 0).toFixed(2)),
          wall_min: Number((aidBench.vae?.wall_min?.[0] ?? 0).toFixed(1)),
        },
        {
          model: 'ResNet-18 Probe',
          epochs: aidBench.probe?.epochs ?? 50,
          energy_wh: Number((aidBench.probe?.telemetry?.energy_wh ?? 0).toFixed(2)),
          wall_min: Number((aidBench.probe?.telemetry?.wall_min ?? 0).toFixed(1)),
        },
        {
          model: 'Projection cDCGAN',
          epochs: aidBench.cdcgan?.epochs ?? 100,
          energy_wh: Number((aidBench.cdcgan?.energy_wh?.[0] ?? 0).toFixed(2)),
          wall_min: Number((aidBench.cdcgan?.wall_min?.[0] ?? 0).toFixed(1)),
        },
        {
          model: 'DDPM (DDIM-50)',
          epochs: aidBench.ddpm?.epochs ?? 100,
          energy_wh: Number((aidBench.ddpm?.energy_wh?.[0] ?? 0).toFixed(2)),
          wall_min: Number((aidBench.ddpm?.wall_min?.[0] ?? 0).toFixed(1)),
        },
        ...(aidBench.minigpt
          ? [{
              model: 'MiniGPT (1k)',
              epochs: aidBench.minigpt.steps ?? 1000,
              energy_wh: Number((aidBench.minigpt.energy_wh?.[0] ?? 0).toFixed(2)),
              wall_min: Number((aidBench.minigpt.wall_min?.[0] ?? 0).toFixed(1)),
            }]
          : []),
      ]
    : [];

  const tooltipStyle = {
    backgroundColor: 'var(--surface)',
    border: '1px solid var(--border)',
    borderRadius: '6px',
    fontSize: '0.78rem',
  };

  return (
    <div>
      <div className="panel-header">
        <h1 className="panel-title">Model Training &amp; Verified 30-Class AID Benchmark</h1>
        <div className="panel-desc">
          Live 3-seed AID benchmark metrics, error curves, checkpoint progression, and NVML GPU telemetry read directly
          from <code>outputs/aid_results/*.json</code> and <code>outputs/paper_results/results_text_summary.json</code>.
        </div>
      </div>

      {benchError && (
        <div className="card" style={{ marginBottom: 20, borderLeft: '3px solid var(--danger)', color: 'var(--danger)' }}>
          Failed to fetch live AID benchmark summary: {benchError}
        </div>
      )}

      {aidBench && (
        <div className="card" style={{ marginBottom: 24, borderTop: '3px solid var(--success)' }}>
          <div className="card-title">
            Verified 30-Class AID Benchmark Summary ({aidBench.protocol})
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 14, fontSize: '0.82rem' }}>
            <div style={{ padding: 12, borderRadius: 6, background: 'var(--bg)', border: '1px solid var(--border)' }}>
              <div style={{ color: 'var(--muted)', fontSize: '0.72rem', textTransform: 'uppercase' }}>U-Net DAE (100e · 3 seeds)</div>
              <div style={{ fontWeight: 700, fontSize: '1.05rem', color: 'var(--accent)', margin: '4px 0' }}>
                {aidBench.dae?.psnr?.[0]?.toFixed(2)} ± {aidBench.dae?.psnr?.[1]?.toFixed(2)} dB
              </div>
              <div style={{ color: 'var(--muted)' }}>
                SSIM {aidBench.dae?.ssim?.[0]?.toFixed(4)} · MSE {aidBench.dae?.mse_01?.[0]?.toFixed(5)}
              </div>
            </div>

            <div style={{ padding: 12, borderRadius: 6, background: 'var(--bg)', border: '1px solid var(--border)' }}>
              <div style={{ color: 'var(--muted)', fontSize: '0.72rem', textTransform: 'uppercase' }}>Spatial β-VAE (100e · 3 seeds)</div>
              <div style={{ fontWeight: 700, fontSize: '1.05rem', color: 'var(--accent)', margin: '4px 0' }}>
                {aidBench.vae?.psnr?.[0]?.toFixed(2)} ± {aidBench.vae?.psnr?.[1]?.toFixed(2)} dB
              </div>
              <div style={{ color: 'var(--muted)' }}>
                SSIM {aidBench.vae?.ssim?.[0]?.toFixed(4)} · AUROC {aidBench.vae?.anom_auroc?.[0]?.toFixed(4)}
              </div>
            </div>

            <div style={{ padding: 12, borderRadius: 6, background: 'var(--bg)', border: '1px solid var(--border)' }}>
              <div style={{ color: 'var(--muted)', fontSize: '0.72rem', textTransform: 'uppercase' }}>ResNet-18 Probe (50e · 30 classes)</div>
              <div style={{ fontWeight: 700, fontSize: '1.05rem', color: 'var(--success)', margin: '4px 0' }}>
                {aidBench.probe?.test_acc_pct?.toFixed(2)}% Test Acc
              </div>
              <div style={{ color: 'var(--muted)' }}>
                Val {aidBench.probe?.best_val_acc_pct?.toFixed(2)}% · Macro F1 {(aidBench.probe?.test_macro_f1 * 100)?.toFixed(2)}%
              </div>
            </div>

            <div style={{ padding: 12, borderRadius: 6, background: 'var(--bg)', border: '1px solid var(--border)' }}>
              <div style={{ color: 'var(--muted)', fontSize: '0.72rem', textTransform: 'uppercase' }}>Projection cDCGAN (100e · 3 seeds)</div>
              <div style={{ fontWeight: 700, fontSize: '1.05rem', color: 'var(--accent2)', margin: '4px 0' }}>
                FID {aidBench.cdcgan?.fid?.[0]?.toFixed(2)} ± {aidBench.cdcgan?.fid?.[1]?.toFixed(2)}
              </div>
              <div style={{ color: 'var(--muted)' }}>
                KID {aidBench.cdcgan?.kid?.[0]?.toFixed(4)} · Probe Rec {aidBench.cdcgan?.probe_rec_pct?.[0]?.toFixed(2)}%
              </div>
            </div>

            <div style={{ padding: 12, borderRadius: 6, background: 'var(--bg)', border: '1px solid var(--border)' }}>
              <div style={{ color: 'var(--muted)', fontSize: '0.72rem', textTransform: 'uppercase' }}>DDPM DDIM-50 FP32 (100e · 3 seeds)</div>
              <div style={{ fontWeight: 700, fontSize: '1.05rem', color: 'var(--accent2)', margin: '4px 0' }}>
                FID {aidBench.ddpm?.fid?.[0]?.toFixed(2)} ± {aidBench.ddpm?.fid?.[1]?.toFixed(2)}
              </div>
              <div style={{ color: 'var(--muted)' }}>
                KID {aidBench.ddpm?.kid?.[0]?.toFixed(4)} · Probe Rec {aidBench.ddpm?.probe_rec_pct?.[0]?.toFixed(2)}%
              </div>
            </div>
          </div>
        </div>
      )}

      {telemetryData.length > 0 && (
        <div className="card" style={{ marginBottom: 24 }}>
          <div className="card-title">
            NVML Training Compute &amp; GPU Energy Budget (Mean per Seed on RTX 4050 6GB)
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 18 }}>
            <div style={{ height: 250 }}>
              <div style={{ fontSize: '0.78rem', fontWeight: 600, marginBottom: 6 }}>
                Training Energy Consumed (Wh per Run)
              </div>
              <ResponsiveContainer width="100%" height="90%">
                <BarChart data={telemetryData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="model" stroke="var(--muted)" fontSize={11} />
                  <YAxis stroke="var(--muted)" fontSize={11} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend />
                  <Bar dataKey="energy_wh" name="Energy (Wh)" fill="var(--warn)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div style={{ height: 250 }}>
              <div style={{ fontSize: '0.78rem', fontWeight: 600, marginBottom: 6 }}>
                Training Wall-Clock Duration (Minutes per Run)
              </div>
              <ResponsiveContainer width="100%" height="90%">
                <BarChart data={telemetryData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="model" stroke="var(--muted)" fontSize={11} />
                  <YAxis stroke="var(--muted)" fontSize={11} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend />
                  <Bar dataKey="wall_min" name="Wall Time (min)" fill="var(--accent)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      <TrainingCurveCard
        modelKey="ae"
        title="1. U-Net Denoising Autoencoder — 3-Seed PSNR & MSE Error (100 Epochs)"
        description="Per-seed PSNR restoration gain vs. Gaussian-degraded inputs and pixel MSE reconstruction error measured on the 1,498-tile AID test split across Seeds 42, 43, and 44."
      />

      <TrainingCurveCard
        modelKey="vae"
        title="2. Spatial β-VAE — 3-Seed PSNR, KL Divergence & Anomaly AUROC (100 Epochs)"
        description="Latent bottleneck (64×8×8) reconstruction fidelity, KL regularization, pixel MSE error, and held-out out-of-distribution anomaly AUROC across Seeds 42, 43, and 44."
      />

      <TrainingCurveCard
        modelKey="transformer"
        title="3. ResNet-18 Land-Use Probe — 30-Class Accuracy & Error Rate (50 Epochs)"
        description="Validation accuracy (96.14%), held-out 1,498-tile AID test accuracy (96.73%), Macro F1 (96.59%), and complementary error rates against 30-class random chance (3.33%)."
      />

      <TrainingCurveCard
        modelKey="gan"
        title="4. Projection cDCGAN — 3-Seed FID, KID Error & Probe Recognition (100 Epochs)"
        description="1,500-tile Fréchet Inception Distance (FID), Kernel Inception Distance (KID), and ResNet-18 probe class-recognition accuracy evaluated across Seeds 42, 43, and 44."
      />

      <TrainingCurveCard
        modelKey="diffusion"
        title="5. Conditional DDPM — Epoch Progression (50 → 100 → 150) & 3-Seed DDIM-50"
        description="Checkpoint FID trajectory from outputs/aid_results/pilot_ddpm.json showing convergence from Epoch 50 (FID 185.14) to optimal Epoch 100 (FID 164.10) vs. 3-seed pure FP32 DDIM-50."
      />

      <TrainingCurveCard
        modelKey="gpt"
        title="6. MiniGPT Transformer — 1,000-Step Loss & Sequence Model Comparison"
        description="Live 1,000-step train/validation cross-entropy curve from outputs/gpt/history.json alongside Bigram, 5-Gram, CharLSTM, and MiniGPT benchmarks on the Pune planning corpus."
      />
    </div>
  );
}
