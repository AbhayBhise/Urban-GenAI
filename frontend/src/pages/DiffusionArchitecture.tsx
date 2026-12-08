import { Arrow, ArrowheadDef, Box, COLORS, DiagramBackground, EvidenceTable, ProvenanceNote } from '../lib/archDiagram';
import { WorkflowAnimation } from '../lib/WorkflowAnimation';
import { TrainingCurveCard } from '../components/TrainingCurveCard';

export default function DiffusionArchitecture() {
  return (
    <div style={{ marginTop: 28, marginBottom: 30 }}>
      <ProvenanceNote>
        This diagram describes the actual class-conditional DDPM checkpoint loaded by the API: a 2.80M-parameter U-Net,
        1,000-step linear noise schedule, sinusoidal timestep embeddings, 30 AID land-use class embeddings, and a pure FP32 DDIM-50 sampler with x₀ prediction clamping.
        The checkpoint and 3-seed training measurements are persisted under <code>outputs/aid_results/ddpm_best_seed42.pth</code>.
      </ProvenanceNote>

      <WorkflowAnimation
        title="Data flow — Gaussian noise and class condition to scenario tile"
        stages={[
          { label: 'Gaussian noise', sub: 'x_T ~ N(0,I)' },
          { label: 'Class embed', sub: '1 of 30 AID' },
          { label: 'Conditioned U-Net', sub: 't + class c' },
          { label: 'Predict noise', sub: 'εθ(xₜ, t, c)' },
          { label: 'DDIM reverse', sub: 'FP32 + x₀ clamp' },
          { label: 'Verified tile', sub: 'ResNet-18 check' },
        ]}
        note="Training learns noise prediction εθ(xₜ, t, c) at randomly sampled timesteps. Standalone /infer/diffusion synthesis starts from pure Gaussian noise x_T ~ N(0, I) conditioned only on the requested AID class (condition_channels=0); UrbanVisualStudio separately runs SDEdit img2img via q_sample."
      />

      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-title">Architecture — Class-Conditioned DDPM U-Net (condition_channels=0)</div>
        <div style={{ width: '100%', overflowX: 'auto' }}>
          <svg viewBox="0 0 1180 410" style={{ width: '100%', minWidth: 900, height: 'auto' }} role="img" aria-label="Urban scenario diffusion architecture">
            <defs><ArrowheadDef /></defs>
            <DiagramBackground />

            <Box x={20} y={30} w={165} h={58} fill={COLORS.surface} stroke={COLORS.accent} label="Noisy tile xₜ" sub="128×128×3 (FP32)" labelColor={COLORS.accent} />
            <Arrow x1={185} y1={59} x2={235} y2={59} />
            <Box x={235} y={30} w={165} h={58} fill={COLORS.surface} stroke={COLORS.accent2} label="Init Conv2d" sub="3 → 32 ch (base_ch=32)" labelColor={COLORS.accent2} />
            <Arrow x1={400} y1={59} x2={440} y2={59} />
            <Box x={440} y={30} w={180} h={58} fill={COLORS.surface} stroke={COLORS.accent2} label="U-Net encoder" sub="128 → 64 → 32 → 16" labelColor={COLORS.accent2} />
            <Arrow x1={620} y1={59} x2={655} y2={59} />
            <Box x={655} y={30} w={145} h={58} fill={COLORS.surface} stroke={COLORS.accent2} label="U-Net bottleneck" sub="residual blocks" labelColor={COLORS.accent2} />
            <Arrow x1={800} y1={59} x2={835} y2={59} />
            <Box x={835} y={30} w={190} h={58} fill={COLORS.surface} stroke={COLORS.accent2} label="U-Net decoder" sub="16 → 32 → 64 → 128" labelColor={COLORS.accent2} />
            <Arrow x1={1025} y1={59} x2={1065} y2={59} />
            <Box x={1065} y={30} w={95} h={58} fill={COLORS.surface} stroke={COLORS.success} label="ε̂" sub="predicted noise" labelColor={COLORS.success} />

            <Box x={260} y={145} w={180} h={56} fill="#12181f" stroke={COLORS.warn} label="Timestep embedding" sub="sinusoidal → MLP" labelColor={COLORS.warn} />
            <Arrow x1={350} y1={145} x2={520} y2={92} />
            <Box x={500} y={145} w={180} h={56} fill="#12181f" stroke={COLORS.warn} label="Class embedding" sub="30 AID land-use labels" labelColor={COLORS.warn} />
            <Arrow x1={590} y1={145} x2={670} y2={92} />

            <Box x={180} y={260} w={190} h={58} fill={COLORS.surface} stroke={COLORS.border} label="Forward process" sub="βₜ linear, T=1000" />
            <Arrow x1={370} y1={289} x2={410} y2={289} />
            <Box x={410} y={260} w={230} h={58} fill="#1a1408" stroke={COLORS.warn} label="Noise MSE objective" sub="||ε − ε̂θ(xₜ,t,c)||²" labelColor={COLORS.warn} />
            <Arrow x1={640} y1={289} x2={680} y2={289} />
            <Box x={680} y={260} w={220} h={58} fill={COLORS.surface} stroke={COLORS.accent} label="DDIM sampler" sub="η-controlled, FP32 clamp" labelColor={COLORS.accent} />
            <Arrow x1={900} y1={289} x2={940} y2={289} />
            <Box x={940} y={260} w={170} h={58} fill={COLORS.surface} stroke={COLORS.success} label="Scenario output" sub="ResNet-18 verified" labelColor={COLORS.success} />
          </svg>
        </div>
      </div>

      <div className="grid-2" style={{ marginBottom: 20 }}>
        <div className="card">
          <div className="card-title">What each component does</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 11, fontSize: '0.85rem', color: 'var(--text)' }}>
            <div><strong style={{ color: 'var(--accent)' }}>Gaussian Prior / SDEdit Anchor</strong> — standalone sampling starts from pure N(0, I) noise; UrbanVisualStudio &amp; VAE Urbanize optionally forward-noise an anchor via <code>q_sample</code>.</div>
            <div><strong style={{ color: 'var(--warn)' }}>Timestep embedding</strong> — tells the residual blocks the current noise level t ∈ [0, 999].</div>
            <div><strong style={{ color: 'var(--accent2)' }}>Class embedding</strong> — injects one of 30 AID land-use conditions directly into every residual block.</div>
            <div><strong style={{ color: 'var(--accent2)' }}>U-Net (base_ch=32)</strong> — predicts noise residual ε̂θ via multi-scale encoder/decoder skip blocks (2.80M params).</div>
            <div><strong style={{ color: 'var(--success)' }}>DDIM + Classifier Guidance</strong> — reverses the process in pure FP32 with ResNet-18 spatial gradient guidance.</div>
          </div>
        </div>
        <div className="card">
          <div className="card-title">Measured checkpoint (3-Seed AID)</div>
          <div className="grid-2" style={{ fontSize: '0.83rem' }}>
            <div><span className="metric-label">Parameters</span><div className="metric-value">2.80M</div></div>
            <div><span className="metric-label">DDIM-50 FID (1,500 tiles)</span><div className="metric-value">163.47 ± 1.09</div></div>
            <div><span className="metric-label">KID / Probe Recognition</span><div className="metric-value">0.1002 / 18.60%</div></div>
          </div>
        </div>
      </div>

      <TrainingCurveCard
        modelKey="diffusion"
        title="Conditional DDPM — Epoch Progression & 3-Seed DDIM-50 Error"
        description="Checkpoint FID trajectory (DDIM-20 pilot at Epochs 50 → 100 → 150) alongside verified 3-seed pure FP32 DDIM-50 AID results (FID 163.47 ± 1.09, KID 0.1002 ± 0.0005, Probe Recognition 18.60 ± 0.52%)."
      />

      <EvidenceTable rows={[
        ['Conditioning', 'One of 30 AID land-use classes (pure FP32 DDIM-50 with x₀ clamping)'],
        ['Forward process', '1,000-step linear Gaussian noise schedule (100 epochs, EMA decay 0.999)'],
        ['Reverse model', '2.80M-parameter residual U-Net with timestep and class embeddings'],
        ['Training objective', 'Mean-squared error between injected and predicted noise'],
        ['Inference', 'Pure FP32 DDIM-50 (default 50 steps, 656.24 ms/tile); η=0 is deterministic, η>0 is stochastic'],
        ['Reproducibility artifacts', 'ddpm_best_seed42.pth, results_ddpm_summary.json, telemetry_seed42.json'],
      ]} />
    </div>
  );
}
