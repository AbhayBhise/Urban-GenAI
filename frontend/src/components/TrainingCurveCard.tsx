import { useEffect, useState } from 'react';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import { apiFetch } from '../lib/api';

interface TrainingCurveProps {
  modelKey: 'ae' | 'vae' | 'gan' | 'gpt' | 'transformer' | 'classifier' | 'diffusion';
  title?: string;
  description?: string;
}

export function TrainingCurveCard({
  modelKey,
  title = 'Verified 30-Class AID Results & Error Metrics',
  description,
}: TrainingCurveProps) {
  const [payload, setPayload] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    apiFetch(`/aid/charts/${modelKey}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => setPayload(json))
      .catch(() => setPayload(null))
      .finally(() => setLoading(false));
  }, [modelKey]);

  const series: any[] = Array.isArray(payload?.series) ? payload.series : [];
  const progression: any[] = Array.isArray(payload?.progression) ? payload.progression : [];
  const steps: any[] = Array.isArray(payload?.steps) ? payload.steps : [];

  const tooltipStyle = {
    backgroundColor: 'var(--surface)',
    border: '1px solid var(--border)',
    borderRadius: '6px',
    fontSize: '0.78rem',
  };

  return (
    <div className="card" style={{ marginBottom: 20 }}>
      <div className="card-title">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span>📈</span>
          <span>
            {title}
            {payload?.dataset && (
              <span style={{ color: 'var(--muted)', fontWeight: 400, fontSize: '0.78rem', marginLeft: 8 }}>
                ({payload.dataset})
              </span>
            )}
          </span>
        </div>
      </div>

      {description && (
        <div style={{ padding: '0 0 14px', color: 'var(--muted)', fontSize: '0.84rem', lineHeight: 1.55 }}>
          {description}
        </div>
      )}

      {loading ? (
        <div style={{ padding: '36px 0', textAlign: 'center', color: 'var(--muted)', fontSize: '0.88rem' }}>
          Loading verified AID benchmark graphs…
        </div>
      ) : series.length === 0 ? (
        <div style={{ padding: '36px 0', textAlign: 'center', color: 'var(--muted)', fontSize: '0.88rem' }}>
          Unable to load <code>/aid/charts/{modelKey}</code> — ensure the backend service is running.
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 18 }}>
          {modelKey === 'ae' && (
            <>
              <div style={{ height: 260 }}>
                <div style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text)', marginBottom: 6 }}>
                  3-Seed PSNR Restoration Gain (dB, Higher = Better)
                </div>
                <ResponsiveContainer width="100%" height="90%">
                  <BarChart data={series}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                    <XAxis dataKey="label" stroke="var(--muted)" fontSize={11} />
                    <YAxis stroke="var(--muted)" fontSize={11} domain={[0, 36]} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend />
                    <Bar dataKey="degraded_psnr" name="Degraded Input (dB)" fill="var(--warn)" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="restored_psnr" name="U-Net DAE Restored (dB)" fill="var(--accent)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div style={{ height: 260 }}>
                <div style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text)', marginBottom: 6 }}>
                  3-Seed MSE Reconstruction Error (Lower = Better)
                </div>
                <ResponsiveContainer width="100%" height="90%">
                  <BarChart data={series}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                    <XAxis dataKey="label" stroke="var(--muted)" fontSize={11} />
                    <YAxis stroke="var(--muted)" fontSize={11} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend />
                    <Bar dataKey="degraded_mse" name="Noisy Input MSE" fill="var(--danger)" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="restored_mse" name="DAE Restored MSE" fill="var(--success)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </>
          )}

          {modelKey === 'vae' && (
            <>
              <div style={{ height: 260 }}>
                <div style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text)', marginBottom: 6 }}>
                  3-Seed PSNR (dB) &amp; KL Divergence (nats)
                </div>
                <ResponsiveContainer width="100%" height="90%">
                  <BarChart data={series}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                    <XAxis dataKey="label" stroke="var(--muted)" fontSize={11} />
                    <YAxis stroke="var(--muted)" fontSize={11} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend />
                    <Bar dataKey="psnr" name="Test PSNR (dB)" fill="var(--accent)" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="kl" name="KL Divergence (nats)" fill="var(--accent2)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div style={{ height: 260 }}>
                <div style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text)', marginBottom: 6 }}>
                  3-Seed MSE Error &amp; Anomaly Detection AUROC
                </div>
                <ResponsiveContainer width="100%" height="90%">
                  <BarChart data={series}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                    <XAxis dataKey="label" stroke="var(--muted)" fontSize={11} />
                    <YAxis stroke="var(--muted)" fontSize={11} domain={[0, 1]} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend />
                    <Bar dataKey="anom_auroc" name="Anomaly AUROC" fill="var(--success)" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="mse" name="Reconstruction MSE" fill="var(--danger)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </>
          )}

          {(modelKey === 'transformer' || modelKey === 'classifier') && (
            <>
              <div style={{ height: 260 }}>
                <div style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text)', marginBottom: 6 }}>
                  30-Class AID Probe Accuracy vs. Random Chance (%)
                </div>
                <ResponsiveContainer width="100%" height="90%">
                  <BarChart data={series}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                    <XAxis dataKey="label" stroke="var(--muted)" fontSize={11} />
                    <YAxis stroke="var(--muted)" fontSize={11} domain={[0, 100]} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend />
                    <Bar dataKey="accuracy_pct" name="Score (%)" fill="var(--success)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div style={{ height: 260 }}>
                <div style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text)', marginBottom: 6 }}>
                  Classification Error Rate (100% − Accuracy)
                </div>
                <ResponsiveContainer width="100%" height="90%">
                  <BarChart data={series}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                    <XAxis dataKey="label" stroke="var(--muted)" fontSize={11} />
                    <YAxis stroke="var(--muted)" fontSize={11} domain={[0, 100]} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend />
                    <Bar dataKey="error_pct" name="Error Rate (%)" fill="var(--danger)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </>
          )}

          {modelKey === 'gan' && (
            <>
              <div style={{ height: 260 }}>
                <div style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text)', marginBottom: 6 }}>
                  3-Seed Projection cDCGAN FID (Lower = Better)
                </div>
                <ResponsiveContainer width="100%" height="90%">
                  <BarChart data={series}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                    <XAxis dataKey="label" stroke="var(--muted)" fontSize={11} />
                    <YAxis stroke="var(--muted)" fontSize={11} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend />
                    <Bar dataKey="fid" name="FID (1,500 tiles)" fill="var(--accent)" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="probe_rec_pct" name="Probe Recognition (%)" fill="var(--success)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div style={{ height: 260 }}>
                <div style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text)', marginBottom: 6 }}>
                  3-Seed KID Distributional Error (Lower = Better)
                </div>
                <ResponsiveContainer width="100%" height="90%">
                  <BarChart data={series}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                    <XAxis dataKey="label" stroke="var(--muted)" fontSize={11} />
                    <YAxis stroke="var(--muted)" fontSize={11} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend />
                    <Bar dataKey="kid" name="Kernel Inception Distance" fill="var(--warn)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </>
          )}

          {modelKey === 'diffusion' && (
            <>
              <div style={{ height: 260 }}>
                <div style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text)', marginBottom: 6 }}>
                  DDIM-20 Validation FID Trajectory (Epochs 50 → 100 → 150)
                </div>
                <ResponsiveContainer width="100%" height="90%">
                  <LineChart data={progression.length > 0 ? progression : series}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                    <XAxis dataKey="label" stroke="var(--muted)" fontSize={11} />
                    <YAxis stroke="var(--muted)" fontSize={11} domain={['auto', 'auto']} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend />
                    <Line type="monotone" dataKey="fid" name="FID Error (lower better)" stroke="var(--accent)" strokeWidth={2.5} />
                    <Line type="monotone" dataKey="probe_rec_pct" name="Probe Recognition (%)" stroke="var(--success)" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <div style={{ height: 260 }}>
                <div style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text)', marginBottom: 6 }}>
                  3-Seed Final DDIM-50 Pure FP32 FID &amp; KID Error
                </div>
                <ResponsiveContainer width="100%" height="90%">
                  <BarChart data={series}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                    <XAxis dataKey="label" stroke="var(--muted)" fontSize={11} />
                    <YAxis yAxisId="l" stroke="var(--muted)" fontSize={11} />
                    <YAxis yAxisId="r" orientation="right" stroke="var(--warn)" fontSize={11} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend />
                    <Bar yAxisId="l" dataKey="fid" name="3-Seed FID" fill="var(--accent2)" radius={[4, 4, 0, 0]} />
                    <Bar yAxisId="r" dataKey="kid" name="3-Seed KID" fill="var(--warn)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </>
          )}

          {modelKey === 'gpt' && (
            <>
              <div style={{ height: 260 }}>
                <div style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text)', marginBottom: 6 }}>
                  MiniGPT 1,000-Step Cross-Entropy Training &amp; Validation Loss
                </div>
                <ResponsiveContainer width="100%" height="90%">
                  <LineChart data={steps}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                    <XAxis dataKey="step" stroke="var(--muted)" fontSize={11} />
                    <YAxis stroke="var(--muted)" fontSize={11} domain={['auto', 'auto']} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend />
                    <Line type="monotone" dataKey="loss" name="Train CE Loss" stroke="var(--accent)" strokeWidth={2} dot={false} />
                    <Line type="monotone" dataKey="val_loss" name="Val CE Loss" stroke="var(--accent2)" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <div style={{ height: 260 }}>
                <div style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text)', marginBottom: 6 }}>
                  Sequence Model Error Comparison (Cross-Entropy &amp; Perplexity)
                </div>
                <ResponsiveContainer width="100%" height="90%">
                  <BarChart data={series}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                    <XAxis dataKey="label" stroke="var(--muted)" fontSize={11} />
                    <YAxis stroke="var(--muted)" fontSize={11} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend />
                    <Bar dataKey="ce" name="Cross-Entropy (Lower Better)" fill="var(--danger)" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="ppl" name="Perplexity" fill="var(--accent)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
