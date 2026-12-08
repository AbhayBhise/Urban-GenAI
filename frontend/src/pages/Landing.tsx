import { useEffect, useState } from 'react';
import {
  Layers,
  FileText,
  Image as ImageIcon,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  Cpu,
  ShieldCheck,
  Zap,
  Activity,
  Compass,
  BarChart3,
  HardDrive,
  BookOpen,
  Box,
} from 'lucide-react';
import { apiFetch } from '../lib/api';

// 6 Pipeline Stages aligned with the AID 30-class benchmark & MiniGPT
const PIPELINE_STAGES = [
  {
    id: 'ae',
    stage: 'Stage 01',
    role: 'Restoration',
    title: 'U-Net Denoising Autoencoder',
    model: 'U-Net Architecture',
    metric: 'AID 30-Class Restoration (σ=0.15)',
    icon: Layers,
    color: '#00D4FF',
    accentVar: 'var(--accent)',
    desc: 'Removes atmospheric scattering and Gaussian sensor noise with skip-connected convolutional encoder-decoder.',
  },
  {
    id: 'vae',
    stage: 'Stage 02',
    role: 'Manifold & Anomaly',
    title: 'Spatial β-VAE',
    model: '64×8×8 Spatial Latent',
    metric: 'Latent Manifold Interpolation',
    icon: Compass,
    color: '#8B5CF6',
    accentVar: 'var(--accent-violet)',
    desc: 'Learns spatial latent representations across 30 scene categories; evaluates clean reconstruction and morphing.',
  },
  {
    id: 'classifier',
    stage: 'Stage 03',
    role: 'Semantic Audit',
    title: 'Land-Use Evaluation Probe',
    model: '18-Layer Residual CNN (30 AID Classes)',
    metric: 'Frozen Semantic Auditor',
    icon: Cpu,
    color: '#10B981',
    accentVar: 'var(--text-success)',
    desc: 'Categorizes aerial tiles across 30 AID scene categories and audits synthetic tile class recognizability.',
  },
  {
    id: 'gan',
    stage: 'Stage 04',
    role: 'Single-Pass Gen',
    title: 'Projection cDCGAN',
    model: 'Projection Discriminator + EMA',
    metric: 'Fast Conditional Synthesis',
    icon: ImageIcon,
    color: '#F59E0B',
    accentVar: 'var(--warn)',
    desc: 'Generates class-conditioned 128×128 aerial tiles in a single forward pass using EMA generator weights.',
  },
  {
    id: 'diffusion',
    stage: 'Stage 05',
    role: 'Iterative Gen',
    title: 'Conditional DDPM',
    model: 'Pure FP32 DDIM-50 Sampler',
    metric: 'Stochastic Score-Based Diffusion',
    icon: Sparkles,
    color: '#EC4899',
    accentVar: '#EC4899',
    desc: 'Score-based synthesis with 50-step deterministic DDIM reverse diffusion in FP32 with x₀ clamping.',
  },
  {
    id: 'plan-generator',
    stage: 'Stage 06',
    role: 'Policy Generation',
    title: 'Urban Policy MiniGPT',
    model: 'Causal Decoder Transformer',
    metric: 'Statutory Directive Drafting',
    icon: FileText,
    color: '#06B6D4',
    accentVar: 'var(--accent)',
    desc: 'Translates municipal ward statistics into structured sustainability directives and engineering evaluations.',
  },
];

export default function Landing({ onEnter }: { onEnter: (view: string) => void }) {
  const [allTrained, setAllTrained] = useState<boolean | null>(null);
  const [liveStats, setLiveStats] = useState<{
    classifier?: number;
    aePsnr?: number;
    ddpmFid?: number;
    gptPerplexity?: number;
    tiles?: number;
    modelsLoaded?: number;
  }>({});

  useEffect(() => {
    apiFetch('/status')
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((d) => {
        const vals = Object.values(d);
        const trainedCount = vals.filter((v) => v === 'Trained').length;
        setAllTrained(vals.length > 0 && trainedCount === vals.length);
        setLiveStats((prev) => ({ ...prev, modelsLoaded: trainedCount }));
      })
      .catch(() => setAllTrained(false));
  }, []);

  useEffect(() => {
    Promise.allSettled([
      apiFetch('/aid/benchmark').then((r) => (r.ok ? r.json() : null)),
      apiFetch('/evaluate/gpt').then((r) => (r.ok ? r.json() : null)),
      apiFetch('/datasets').then((r) => (r.ok ? r.json() : null)),
    ]).then(([aidRes, gptRes, dsRes]) => {
      const aid = aidRes.status === 'fulfilled' ? aidRes.value : null;
      const gpt = gptRes.status === 'fulfilled' ? gptRes.value : null;
      const ds = dsRes.status === 'fulfilled' ? dsRes.value : null;
      setLiveStats((prev) => ({
        ...prev,
        classifier: typeof aid?.probe?.test_acc_pct === 'number' ? aid.probe.test_acc_pct / 100.0 : prev.classifier,
        aePsnr: Array.isArray(aid?.dae?.psnr) ? aid.dae.psnr[0] : prev.aePsnr,
        ddpmFid: Array.isArray(aid?.ddpm?.fid) ? aid.ddpm.fid[0] : prev.ddpmFid,
        gptPerplexity: typeof gpt?.perplexity === 'number' ? gpt.perplexity : prev.gptPerplexity,
        tiles: typeof ds?.aid?.tiles === 'number' ? ds.aid.tiles : prev.tiles,
      }));
    });
  }, []);

  return (
    <div style={{ position: 'relative' }}>
      {/* =========================================================================
          HERO BANNER: 100% Flicker-Free CSS-Composited Backdrop & High-Contrast Typography
          ========================================================================= */}
      <div className="hero-banner">
        <div style={{ position: 'relative', zIndex: 1, maxWidth: 840 }}>
          {/* Metadata Badges with Theme-Aware WCAG AA Contrast */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 20 }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                fontSize: '0.74rem',
                fontFamily: 'var(--font-mono)',
                color: 'var(--badge-blue-text)',
                letterSpacing: '0.06em',
                border: '1px solid var(--badge-blue-border)',
                borderRadius: '999px',
                padding: '4px 12px',
                background: 'var(--badge-blue-bg)',
                fontWeight: 600,
              }}
            >
              <Zap size={13} /> EDGE-NATIVE AI · NVIDIA RTX 4050 6GB
            </span>

            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                fontSize: '0.74rem',
                fontFamily: 'var(--font-mono)',
                color: 'var(--badge-green-text)',
                letterSpacing: '0.06em',
                border: '1px solid var(--badge-green-border)',
                borderRadius: '999px',
                padding: '4px 12px',
                background: 'var(--badge-green-bg)',
                fontWeight: 700,
              }}
            >
              <ShieldCheck size={13} /> IEEE VERIFIED PROTOCOL (100e AID / 32b)
            </span>

            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                fontSize: '0.74rem',
                fontFamily: 'var(--font-mono)',
                color: 'var(--badge-purple-text)',
                letterSpacing: '0.06em',
                border: '1px solid var(--badge-purple-border)',
                borderRadius: '999px',
                padding: '4px 12px',
                background: 'var(--badge-purple-bg)',
                fontWeight: 600,
              }}
            >
              GREEN AI · 0.183 kWh
            </span>
          </div>

          {/* Main Title with High-Contrast Adaptive Gradient */}
          <h1
            style={{
              fontSize: '2.7rem',
              fontWeight: 800,
              fontFamily: 'var(--font-display)',
              lineHeight: 1.15,
              margin: '0 0 16px',
              color: 'var(--text)',
              letterSpacing: '-0.03em',
            }}
          >
            Multi-Model Generative Framework for{' '}
            <span
              style={{
                background: 'var(--hero-title-gradient)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}
            >
              Satellite Imagery & Urban Planning
            </span>
          </h1>

          {/* Subtitle */}
          <p
            style={{
              fontSize: '1rem',
              color: 'var(--text-secondary)',
              lineHeight: 1.65,
              margin: '0 0 32px',
              maxWidth: 720,
            }}
          >
            UrbanGen AI integrates 6 specialized deep neural models deployed at the edge. From atmospheric
            signal denoising (U-Net) and latent structural anomaly detection (β-VAE), to 30-category AID zoning
            (Residual CNN), generative augmentation (Projection cDCGAN), class-conditional synthesis (DDPM), and grounded municipal
            planning directive generation (MiniGPT).
          </p>

          {/* Action CTAs */}
          <div style={{ display: 'flex', gap: 14, alignItems: 'center', flexWrap: 'wrap' }}>
            <button
              className="btn"
              style={{
                width: 'auto',
                margin: 0,
                padding: '12px 24px',
                fontSize: '0.92rem',
                boxShadow: '0 0 24px rgba(0, 212, 255, 0.35)',
              }}
              onClick={() => onEnter('model-explorer')}
            >
              Enter Model Dashboard <ArrowRight size={17} />
            </button>

            <button
              className="btn"
              style={{
                width: 'auto',
                margin: 0,
                padding: '12px 20px',
                fontSize: '0.92rem',
                background: 'linear-gradient(135deg, #0ea5e9 0%, #10b981 100%)',
                color: '#ffffff',
              }}
              onClick={() => onEnter('3d-view')}
            >
              <Box size={16} /> Open 3D Digital Twin
            </button>

            <button
              className="btn btn-secondary"
              style={{ width: 'auto', margin: 0, padding: '12px 20px', fontSize: '0.92rem' }}
              onClick={() => onEnter('evaluation')}
            >
              <BarChart3 size={16} /> Evaluation Benchmarks
            </button>

            <button
              className="btn btn-secondary"
              style={{ width: 'auto', margin: 0, padding: '12px 20px', fontSize: '0.92rem' }}
              onClick={() => onEnter('glossary')}
            >
              <BookOpen size={16} /> Urban AI Glossary
            </button>

            {allTrained === true && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 7,
                  fontSize: '0.85rem',
                  color: 'var(--text-success)',
                  fontFamily: 'var(--font-mono)',
                  fontWeight: 600,
                  marginLeft: 6,
                }}
              >
                <CheckCircle2 size={16} />
                <span>All {liveStats.modelsLoaded ?? 6} models synchronized & live</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* =========================================================================
          KEY BENCHMARK METRICS STRIP (Verified Empirical Results)
          ========================================================================= */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: 16,
          marginBottom: 36,
        }}
      >
        <div className="card" style={{ padding: '20px 22px', position: 'relative', overflow: 'hidden' }}>
          <div style={{ fontSize: '0.72rem', color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 6 }}>
            Probe Accuracy (30-Class CNN)
          </div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.9rem', fontWeight: 800, color: 'var(--accent)', lineHeight: 1.1 }}>
            {typeof liveStats.classifier === 'number' ? `${(liveStats.classifier * 100).toFixed(2)}%` : '—'}
          </div>
          <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', marginTop: 6 }}>
            AID Held-Out Test · 30 Classes
          </div>
        </div>

        <div className="card" style={{ padding: '20px 22px', position: 'relative', overflow: 'hidden' }}>
          <div style={{ fontSize: '0.72rem', color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 6 }}>
            Restoration PSNR (Denoising AE)
          </div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.9rem', fontWeight: 800, color: 'var(--text-success)', lineHeight: 1.1 }}>
            {typeof liveStats.aePsnr === 'number' ? `${Number(liveStats.aePsnr).toFixed(2)} dB` : '—'}
          </div>
          <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', marginTop: 6 }}>
            σ=0.15 Gaussian · 100 Epochs
          </div>
        </div>

        <div className="card" style={{ padding: '20px 22px', position: 'relative', overflow: 'hidden' }}>
          <div style={{ fontSize: '0.72rem', color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 6 }}>
            Diffusion FID (DDIM-50)
          </div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.9rem', fontWeight: 800, color: '#EC4899', lineHeight: 1.1 }}>
            {typeof liveStats.ddpmFid === 'number' ? Number(liveStats.ddpmFid).toFixed(2) : '—'}
          </div>
          <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', marginTop: 6 }}>
            Pure FP32 · 50-Step DDIM
          </div>
        </div>

        <div className="card" style={{ padding: '20px 22px', position: 'relative', overflow: 'hidden' }}>
          <div style={{ fontSize: '0.72rem', color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 6 }}>
            Policy Perplexity (MiniGPT)
          </div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.9rem', fontWeight: 800, color: 'var(--accent-violet)', lineHeight: 1.1 }}>
            {typeof liveStats.gptPerplexity === 'number' ? Number(liveStats.gptPerplexity).toFixed(3) : '—'}
          </div>
          <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', marginTop: 6 }}>
            Causal Transformer · Live Eval
          </div>
        </div>
      </div>

      {/* =========================================================================
          INTERACTIVE 6-STAGE PIPELINE WORKFLOW (Academic Exam Showcase)
          ========================================================================= */}
      <div style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: 10 }}>
          <div>
            <h2 style={{ fontSize: '1.35rem', fontWeight: 700, fontFamily: 'var(--font-display)', color: 'var(--text)', marginBottom: 4 }}>
              The 6-Stage End-to-End Pipeline
            </h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
              Click any stage below to launch its live interactive neural workspace and inspect weights.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              className="btn btn-secondary"
              style={{ width: 'auto', margin: 0, padding: '6px 12px', fontSize: '0.8rem' }}
              onClick={() => onEnter('system-architecture')}
            >
              <Activity size={14} /> View Data Flow
            </button>
            <button
              className="btn btn-secondary"
              style={{ width: 'auto', margin: 0, padding: '6px 12px', fontSize: '0.8rem' }}
              onClick={() => onEnter('model-comparison')}
            >
              <HardDrive size={14} /> Compare All 6
            </button>
          </div>
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: 20,
        }}
      >
        {PIPELINE_STAGES.map((step) => {
          const Icon = step.icon;
          return (
            <div
              key={step.id}
              className="card"
              style={{
                cursor: 'pointer',
                position: 'relative',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                padding: '24px',
                border: '1px solid var(--border)',
                background: 'var(--surface)',
                transition: 'all 0.2s ease',
              }}
              onClick={() => onEnter(step.id)}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = step.accentVar;
                e.currentTarget.style.transform = 'translateY(-3px)';
                e.currentTarget.style.boxShadow = `0 12px 28px -6px rgba(0, 0, 0, 0.4), 0 0 16px rgba(0, 212, 255, 0.15)`;
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = 'var(--border)';
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = 'var(--card-shadow)';
              }}
            >
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                  <span
                    style={{
                      fontFamily: 'var(--font-mono)',
                      fontSize: '0.72rem',
                      color: step.accentVar,
                      fontWeight: 700,
                      background: 'var(--hover-overlay)',
                      padding: '3px 8px',
                      borderRadius: 4,
                      border: '1px solid var(--border)',
                    }}
                  >
                    {step.stage} · {step.role}
                  </span>
                  <div
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: 8,
                      background: 'var(--hover-overlay)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: step.accentVar,
                    }}
                  >
                    <Icon size={18} />
                  </div>
                </div>

                <div
                  style={{
                    fontWeight: 700,
                    fontSize: '1.15rem',
                    fontFamily: 'var(--font-display)',
                    marginBottom: 4,
                    color: 'var(--text)',
                  }}
                >
                  {step.title}
                </div>

                <div
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.74rem',
                    color: 'var(--text-secondary)',
                    marginBottom: 10,
                  }}
                >
                  {step.model}
                </div>

                <p
                  style={{
                    fontSize: '0.86rem',
                    color: 'var(--text-secondary)',
                    lineHeight: 1.55,
                    marginBottom: 16,
                  }}
                >
                  {step.desc}
                </p>
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingTop: 12,
                  borderTop: '1px solid var(--border)',
                  fontSize: '0.76rem',
                  fontFamily: 'var(--font-mono)',
                  color: 'var(--text)',
                }}
              >
                <span>{step.metric}</span>
                <span style={{ color: step.accentVar, display: 'flex', alignItems: 'center', gap: 4, fontWeight: 600 }}>
                  Inspect <ArrowRight size={13} />
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
