import { Box, Arrow, ArrowheadDef, EvidenceTable, ProvenanceNote, DiagramBackground, COLORS } from '../lib/archDiagram';
import { WorkflowAnimation } from '../lib/WorkflowAnimation';
import { TrainingCurveCard } from '../components/TrainingCurveCard';

export default function GANArchitecture() {
  return (
    <div style={{ marginBottom: 30 }}>
      <ProvenanceNote>
        This Projection cDCGAN was trained end-to-end on AID (30 classes, 7,000 train tiles) by our
        standardized 100-epoch benchmark (batch size 32, 3 seeds), from a random initialization (unlike the AE/VAE/
        Classifier, a GAN generator has no equivalent "ImageNet head start" to build on).
        We trained it, verified 3-seed FID (222.82 ± 5.61) and KID (0.1294 ± 0.0132), and committed the EMA weights (<code>outputs/aid_results/gan_best_ema_seed42.pth</code>).
      </ProvenanceNote>

      <WorkflowAnimation
        title="Data flow — class label + noise in, synthetic tile out"
        stages={[
          { label: 'Noise z', sub: '128-dim' },
          { label: 'Class label', sub: '1 of 30 → embed' },
          { label: 'Generator', sub: '4× ResUpBlock' },
          { label: 'Synthetic tile', sub: '128²×3' },
          { label: 'Classifier check', sub: 'ResNet-18 probe' },
        ]}
        note="A random vector and a chosen land-use class are fed to the generator, which paints a
        128×128 tile of that class. At inference we use the EMA generator only — the discriminator is a
        training-time critic. Generated tiles are scored by running them back through the Land-Use Classifier
         (recognition rate and per-class results are measured live on the Evaluation page)."
      />

      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-title">Architecture — Class-Conditional Deep Convolutional GAN (cDCGAN)</div>
        <div style={{ padding: '0 16px 12px', color: 'var(--muted)', fontSize: '0.85rem', lineHeight: 1.6 }}>
          <strong style={{ color: 'var(--accent)' }}>Architecture clarification: is it a DCGAN or a Conditional GAN?</strong> It is <strong>both</strong>.
          The <em>convolutional &amp; residual upsampling backbone</em> (spectral-normalized strided convolutions in D, 4 Residual Upsampling blocks in G) builds on the <strong>DCGAN</strong> lineage (Radford et al., 2015).
          The <em>class-conditioning mechanism</em> (embedding concatenation in G, projection conditioning + AC-GAN head in D) combines <strong>Conditional &amp; Projection GAN</strong> design (Mirza &amp; Osindero, 2014; Miyato &amp; Koyama, 2018). Combining them produces our <strong>Projection cDCGAN</strong>.
        </div>
        <div style={{ width: '100%', overflowX: 'auto' }}>
          <svg viewBox="0 0 940 420" style={{ width: '100%', minWidth: 840, height: 'auto' }}>
            <defs><ArrowheadDef /></defs>
            <DiagramBackground />

            {/* ---- Generator (top) ---- */}
            <text x={20} y={12} fontSize="11" fontWeight={700} fill={COLORS.accent}>GENERATOR</text>
            <Box x={20} y={20} w={110} h={40} fill="#12181f" stroke={COLORS.accent} label="Noise z" sub="128-dim" labelColor={COLORS.accent} />
            <Box x={20} y={68} w={110} h={40} fill="#12181f" stroke={COLORS.accent} label="Class Embed" sub="64-dim" labelColor={COLORS.accent} />
            <Arrow x1={130} y1={40} x2={162} y2={55} color={COLORS.accent} />
            <Arrow x1={130} y1={88} x2={162} y2={65} color={COLORS.accent} />
            <Box x={162} y={38} w={160} h={50} fill={COLORS.surface} stroke={COLORS.accent2} label="Linear + Reshape" sub="8×8×512" labelColor={COLORS.accent2} />
            <Arrow x1={322} y1={63} x2={354} y2={63} />
            <Box x={354} y={38} w={210} h={50} fill={COLORS.surface} stroke={COLORS.accent2} label="4× ResUpBlock (Conv2d+BN+Res)" sub="8→16→32→64→128" labelColor={COLORS.accent2} />
            <Arrow x1={564} y1={63} x2={596} y2={63} />
            <Box x={596} y={38} w={170} h={50} fill={COLORS.surface} stroke={COLORS.success} label="Tanh → Fake Tile" sub="128×128×3" labelColor={COLORS.success} />

            <Arrow x1={681} y1={88} x2={681} y2={150} color={COLORS.success} />
            <text x={695} y={125} fontSize="9.5" fill={COLORS.success}>feeds D as "fake"</text>

            {/* ---- Discriminator (bottom) ---- */}
            <text x={20} y={144} fontSize="11" fontWeight={700} fill={COLORS.danger}>DISCRIMINATOR — spectral-normalized every layer</text>
            <Box x={20} y={152} w={150} h={40} fill="#1f0a0a" stroke={COLORS.danger} label="Real Tile" sub="from AID" labelColor={COLORS.danger} />
            <Box x={190} y={152} w={150} h={40} fill="#1f0a0a" stroke={COLORS.success} label="Fake Tile" sub="from Generator" labelColor={COLORS.success} />
            <Box x={20} y={195} w={170} h={50} fill="#12181f" stroke={COLORS.warn} label="3-ch RGB Input" sub="from AID or G" labelColor={COLORS.warn} />
            <Arrow x1={190} y1={220} x2={220} y2={220} />
            <Box x={220} y={195} w={215} h={50} fill={COLORS.surface} stroke={COLORS.accent2} label="5× SN-Conv2d (LeakyReLU)" sub="128→64→32→16→8→4→512d" labelColor={COLORS.accent2} />
            <Arrow x1={435} y1={220} x2={465} y2={220} />
            <Box x={465} y={195} w={215} h={50} fill="#12181f" stroke={COLORS.warn} label="Projection (yᵀVφ(x))" sub="+ AC-GAN fc_cls head" labelColor={COLORS.warn} />
            <Arrow x1={680} y1={220} x2={710} y2={220} />
            <Box x={710} y={195} w={175} h={50} fill={COLORS.surface} stroke={COLORS.border} label="Real/Fake + Class Logit" sub="hinge + CE objective" />

            {/* Loss annotation */}
            <line x1={490} y1={251} x2={490} y2={286} stroke={COLORS.warn} strokeWidth={1.25} strokeDasharray="3,3" />
            <Box x={130} y={286} w={720} h={60} fill="#1a1408" stroke={COLORS.warn}
          label="Hinge Adversarial Loss + AC-GAN Auxiliary Cross-Entropy (0.5·CE in D, 0.8·CE in G)"
          sub="1:1 D/G step ratio · G's weights EMA-averaged (decay 0.999) — used for all inference" labelColor={COLORS.warn} />
          </svg>
        </div>
      </div>

      <div className="grid-2" style={{ marginBottom: 20 }}>
        <div className="card">
          <div className="card-title">What Each Component Does</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: '0.85rem', color: 'var(--text)' }}>
            <div><strong style={{ color: 'var(--accent)' }}>Class embedding</strong> — a learned 64-dim vector per land-use class, concatenated into G and projected in D. This is what lets one Generator produce 30 visually distinct classes instead of one blurry average.</div>
            <div><strong style={{ color: 'var(--accent2)' }}>Residual Generator</strong> — projects noise+class to an 8×8×512 seed, then 4 Residual Upsampling stages (nearest-neighbor upsample + dual 3×3 convolutions with 1×1 residual skip) scale smoothly to 128×128 without transposed-conv checkerboard blur.</div>
            <div><strong style={{ color: 'var(--danger)' }}>Projection Discriminator</strong> — applies Miyato &amp; Koyama projection conditioning (yᵀVφ(x)) with spectral normalization across every convolutional layer, judging "is this real <em>for this specific class</em>".</div>
            <div><strong style={{ color: 'var(--accent2)' }}>Spectral normalization</strong> — applied to every Discriminator layer; constrains its Lipschitz constant, which stabilizes adversarial training and helps prevent mode collapse across the 30 AID classes.</div>
            <div><strong style={{ color: 'var(--success)' }}>EMA generator</strong> — an exponential moving average of the Generator's weights is kept separately and used for all inference/sample generation — smoother, higher-quality outputs than the raw, noisier training-time weights.</div>
          </div>
        </div>

        <div className="card">
          <div className="card-title">How to Use This Page</div>
          <ol style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 8, fontSize: '0.85rem', color: 'var(--text)' }}>
            <li>Pick any of the 30 AID classes from the dropdown/grid.</li>
            <li>Click <strong>Generate N Synthetic Tiles</strong> — no input image needed, this is unconditional-on-content generation from noise.</li>
            <li>Use <strong>Explore All 30 Classes Grid</strong> to inspect one sample per AID class at once.</li>
            <li>Compare distinct classes (<code>Port</code>, <code>Airport</code>) against fine geometric classes (<code>Viaduct</code>, <code>MediumResidential</code>) — see the honest limitation note below.</li>
          </ol>
        </div>
      </div>

      <div className="grid-2" style={{ marginBottom: 20 }}>
        <div className="card">
          <div className="card-title">Contribution to UrbanGenAI</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: '0.85rem', color: 'var(--text)' }}>
            <div>The GAN generates <strong>synthetic tiles for any of the 30 AID classes on demand</strong> (at 3.71 ms/tile) — a data-augmentation and scenario-exploration tool distinct from the VAE (which only reconstructs/interpolates real, encoded tiles).</div>
            <div><strong>Honest limitation:</strong> across 100 epochs (3 seeds) on 7,000 AID training tiles, cDCGAN achieves FID 222.82 ± 5.61, KID 0.1294 ± 0.0132, and 15.91 ± 4.35% ResNet-18 probe accuracy (vs. 18.60% for DDIM-50) — fast for prototyping, but DDPM/DDIM-50 yields substantially higher sample fidelity.</div>
          </div>
        </div>

        <div className="card">
          <div className="card-title">Improvement Over the Standard Baseline</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: '0.85rem', color: 'var(--text)' }}>
            <div>The original GAN (Goodfellow et al., 2014) has no class conditioning and is notoriously unstable to train. We build on two specific, well-established extensions rather than the vanilla recipe: the DCGAN convolutional architecture (Radford et al., 2015) and class-conditioning via label embedding (Mirza &amp; Osindero, 2014, Conditional GANs).</div>
            <div>On top of that base recipe, three additions specifically target mode collapse across 30 visually diverse AID classes: <strong>spectral normalization</strong> on every Discriminator layer, <strong>projection conditioning</strong> (Miyato &amp; Koyama), and an <strong>EMA-averaged Generator</strong> (decay 0.999) for inference.</div>
          </div>
        </div>
      </div>

      <TrainingCurveCard
        modelKey="gan"
        title="Projection cDCGAN — 3-Seed AID Sample Quality & Error (100 Epochs)"
        description="Verified 1,500-tile FID, Kernel Inception Distance (KID), and ResNet-18 probe class-recognition accuracy across Seeds 42, 43, and 44 (FID 222.82 ± 5.61, KID 0.1294 ± 0.0132, Probe Rec 15.91 ± 4.35%)."
      />

      <EvidenceTable rows={[
        ['Generator / Discriminator structure', '4× ResUpBlock Generator + 5× SN-Conv2d Projection + AC-GAN Discriminator'],
        ['Adversarial loss, minimax optimization', 'Hinge adversarial loss + AC-GAN auxiliary cross-entropy; 1 D step per G step'],
        ['Type: Residual DCGAN', 'Convolutional spectral-normalized discriminator + residual nearest-neighbor generator'],
        ['Type: Conditional + Projection GAN', 'Class-conditioning via G embeddings and D projection + AC-GAN head'],
        ['Training scale & stability', 'Spectral normalization + hinge objective + EMA decay 0.999 across 10,000 AID tiles (~333 images/class)'],
      ]} />
    </div>
  );
}
