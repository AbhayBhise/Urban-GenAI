// ModelExplorer component
import { Layers, FileText, Cpu, ArrowRight, Sparkles, Grid3X3 } from 'lucide-react';
import { useAppStore } from '../store';

interface ModelExplorerProps {
  setActiveView: (view: any) => void;
}

export default function ModelExplorer({ setActiveView }: ModelExplorerProps) {
  const status = useAppStore((s) => s.status);
  const statusError = useAppStore((s) => s.statusError);
  const liveBadge = (key: string) => {
    if (statusError) return { status: 'Offline', color: 'var(--danger)', bg: 'var(--danger-wash)' };
    const val = status[key];
    if (!val) return { status: 'Checking…', color: 'var(--muted)', bg: 'var(--surface-inset)' };
    return val === 'Trained'
      ? { status: '✓ Trained', color: 'var(--success)', bg: 'var(--success-wash)' }
      : { status: 'Not trained', color: 'var(--warn)', bg: 'var(--warn-wash)' };
  };
  return (
    <div className="panel-header">
      <h1 className="panel-title">Model Explorer Hub</h1>
      <div className="panel-desc">
        Select a model architecture below to explore its internal mechanics, layers, and processing pipeline.
      </div>
      
      <div className="grid-2" style={{ marginTop: '30px' }}>
        <div className="card" style={{ cursor: 'pointer', transition: 'all 0.2s' }} onClick={() => setActiveView('ae')}>
          <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Layers size={24} color="var(--accent)" />
            Autoencoder (AE)
          </div>
          <p style={{ color: 'var(--muted)', fontSize: '0.9rem', marginBottom: '20px' }}>
            Learn how the autoencoder compresses urban imagery into a dense latent representation and reconstructs it.
          </p>
          <button className="btn" style={{ background: 'transparent', border: '1px solid var(--accent)', color: 'var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px' }}>
            Explore Autoencoder <ArrowRight size={16} />
          </button>
        </div>

        <div className="card" style={{ cursor: 'pointer', transition: 'all 0.2s' }} onClick={() => setActiveView('vae')}>
          <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <FileText size={24} color="var(--accent2)" />
            Variational Autoencoder (VAE)
          </div>
          <p style={{ color: 'var(--muted)', fontSize: '0.9rem', marginBottom: '20px' }}>
            Explore the probabilistic latent space used for generating smooth interpolations of urban features.
          </p>
          <button className="btn" style={{ background: 'transparent', border: '1px solid var(--accent2)', color: 'var(--accent2)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px' }}>
            Explore VAE <ArrowRight size={16} />
          </button>
        </div>

        <div className="card" style={{ cursor: 'pointer', transition: 'all 0.2s' }} onClick={() => setActiveView('plan-generator')}>
          <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Cpu size={24} color="var(--success)" />
            Transformer (Urban Plan Generator)
          </div>
          <p style={{ color: 'var(--muted)', fontSize: '0.9rem', marginBottom: '20px' }}>
            A from-scratch decoder-only Transformer: causal self-attention + positional embeddings, generating urban-planning recommendations from land-use statistics.
          </p>
          <button className="btn" style={{ background: 'transparent', border: '1px solid var(--success)', color: 'var(--success)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px' }}>
            Explore Transformer <ArrowRight size={16} />
          </button>
        </div>

        <div className="card" style={{ cursor: 'pointer', transition: 'all 0.2s' }} onClick={() => setActiveView('classifier')}>
          <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Cpu size={24} color="var(--accent)" />
            Land-Use Classifier (30-Class CNN)
          </div>
          <p style={{ color: 'var(--muted)', fontSize: '0.9rem', marginBottom: '20px' }}>
            Transfer-learned CNN that classifies aerial tiles into 30 AID zoning categories for automated land-use auditing.
          </p>
          <button className="btn" style={{ background: 'transparent', border: '1px solid var(--accent)', color: 'var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px' }}>
            Explore Classifier <ArrowRight size={16} />
          </button>
        </div>

        <div className="card" style={{ cursor: 'pointer', transition: 'all 0.2s' }} onClick={() => setActiveView('gan')}>
          <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Grid3X3 size={24} color="var(--accent2)" />
            Projection cDCGAN (30 AID Classes)
          </div>
          <p style={{ color: 'var(--muted)', fontSize: '0.9rem', marginBottom: '20px' }}>
            Spectral-normalized Projection Discriminator + EMA Generator synthesizing rapid class-conditioned aerial tiles (3.71 ms GPU).
          </p>
          <button className="btn" style={{ background: 'transparent', border: '1px solid var(--accent2)', color: 'var(--accent2)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px' }}>
            Explore cDCGAN <ArrowRight size={16} />
          </button>
        </div>

        <div className="card" style={{ cursor: 'pointer', transition: 'all 0.2s' }} onClick={() => setActiveView('diffusion')}>
          <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Sparkles size={24} color="var(--accent)" />
            Conditional DDPM (DDIM-50 FP32)
          </div>
          <p style={{ color: 'var(--muted)', fontSize: '0.9rem', marginBottom: '20px' }}>
            2.80M-parameter residual U-Net reversing a 1,000-step noise schedule in pure FP32 for high-fidelity AID synthesis and SDEdit planning.
          </p>
          <button className="btn" style={{ background: 'transparent', border: '1px solid var(--accent)', color: 'var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px' }}>
            Explore Diffusion <ArrowRight size={16} />
          </button>
        </div>
      </div>

      {/* Research Progress Cockpit Integration */}
      <div
        className="card"
        style={{
          marginTop: '30px',
          background: 'linear-gradient(135deg, var(--accent-wash-light) 0%, var(--accent2-wash) 100%)',
          border: '1px solid var(--accent)',
          padding: '24px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px', marginBottom: '16px' }}>
          <div>
            <div style={{ fontSize: '0.8rem', color: 'var(--accent)', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 600, marginBottom: '4px' }}>
              Academic &amp; Systems Roadmap
            </div>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 600, color: 'var(--text)' }}>
              Research &amp; Innovation Progress
            </h2>
          </div>
          <button
            className="btn"
            onClick={() => setActiveView('research')}
            style={{
              width: 'auto',
              margin: 0,
              padding: '10px 22px',
              fontSize: '0.88rem',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            Explore Research &amp; Innovation <ArrowRight size={16} />
          </button>
        </div>

        <p style={{ color: 'var(--muted)', fontSize: '0.88rem', lineHeight: 1.6, marginBottom: '18px' }}>
          UrbanGen AI connects multi-source Earth observation with generative AI models for urban planning decision support. Real models are verified against committed checkpoints and empirical loss curves:
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '10px' }}>
          {[
            { label: 'Autoencoder (DAE)', ...liveBadge('ae') },
            { label: 'Spatial β-VAE', ...liveBadge('vae') },
            { label: 'Projection cDCGAN', ...liveBadge('gan') },
            { label: 'Land-Use Probe', ...liveBadge('transformer') },
            { label: 'Conditional DDPM', ...liveBadge('diffusion') },
            { label: 'MiniGPT Planner', ...liveBadge('gpt') },
          ].map((item, idx) => (
            <div
              key={idx}
              style={{
                background: item.bg,
                border: `1px solid ${item.color}`,
                borderRadius: '6px',
                padding: '10px 12px',
                textAlign: 'center',
              }}
            >
              <div style={{ fontSize: '0.74rem', color: 'var(--text)', marginBottom: '4px' }}>{item.label}</div>
              <div style={{ fontSize: '0.82rem', fontWeight: 600, color: item.color, fontFamily: 'var(--font-mono)' }}>
                {item.status}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

