import { Box, Arrow, ArrowheadDef, EvidenceTable, ProvenanceNote, DiagramBackground, COLORS } from '../lib/archDiagram';
import { WorkflowAnimation } from '../lib/WorkflowAnimation';
import { TrainingCurveCard } from '../components/TrainingCurveCard';

export default function ClassifierArchitecture() {
  return (
    <div style={{ marginBottom: 30 }}>
      <div style={{
        display: 'flex', alignItems: 'flex-start', gap: 10, marginBottom: 20,
        padding: '12px 16px', borderRadius: 6, background: 'rgba(255, 184, 77, 0.06)',
        border: '1px solid rgba(255, 184, 77, 0.3)', fontSize: '0.85rem',
      }}>
        <strong style={{ color: 'var(--warn)', flexShrink: 0 }}>Supporting model:</strong>
        <span style={{ color: 'var(--text)' }}>
          This is a discriminative CNN, kept because automated zoning classification is genuinely
          useful project work — it is <strong>not</strong> a substitute for the transformer
          requirement, which is satisfied separately by MiniGPT (see the Urban Plan Generator page).
          We label it honestly rather than calling a CNN a transformer.
        </span>
      </div>

      <ProvenanceNote>
        Trained end-to-end on AID (30 classes, 7,000 train tiles) by our own <code>probe_resnet18.pth</code> pipeline (50 epochs, batch size 32). Attains 96.73% held-out test accuracy (1,449/1,498, Macro F1: 0.9659, Validation Accuracy: 96.14%, chance: 3.33%).
        The ResNet18 backbone starts from ImageNet-pretrained weights but is fine-tuned entirely on
        our data; the final classification layer (512 → 30) is trained from scratch by us.
      </ProvenanceNote>

      <WorkflowAnimation
        title="Data flow — land tile in, zoning label out"
        stages={[
          { label: 'Input tile', sub: '224²×3' },
          { label: 'ResNet18 backbone', sub: 'fine-tuned' },
          { label: 'Global avg pool', sub: '→ 512-d' },
          { label: 'Linear head', sub: '512 → 30' },
          { label: 'Zoning label', sub: 'softmax, 1 of 30' },
        ]}
        note="A discriminative pass: the fine-tuned backbone extracts a 512-d feature vector, the from-scratch
        linear head maps it to 30 land-use logits, and softmax gives the predicted zoning class. This label is
        what the VAE and MiniGPT stages downstream act on. Measured performance is shown in the live Evaluation view."
      />

      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-title">Architecture — Fine-Tuned ResNet18 Classifier</div>
        <div style={{ width: '100%', overflowX: 'auto' }}>
          <svg viewBox="0 0 820 100" style={{ width: '100%', minWidth: 720, height: 'auto' }}>
            <defs><ArrowheadDef /></defs>
            <DiagramBackground />
            <Box x={20} y={20} w={130} h={56} fill={COLORS.surface} stroke={COLORS.border} label="Input Tile" sub="224×224×3" />
            <Arrow x1={150} y1={48} x2={182} y2={48} />
            <Box x={182} y={20} w={220} h={56} fill={COLORS.surface} stroke={COLORS.accent2} label="ResNet18 (fine-tuned)" sub="ImageNet-pretrained backbone" labelColor={COLORS.accent2} />
            <Arrow x1={402} y1={48} x2={434} y2={48} />
            <Box x={434} y={20} w={170} h={56} fill={COLORS.surface} stroke={COLORS.accent} label="FC Head" sub="512 → 30 classes" labelColor={COLORS.accent} />
            <Arrow x1={604} y1={48} x2={636} y2={48} />
            <Box x={636} y={20} w={160} h={56} fill={COLORS.surface} stroke={COLORS.success} label="Softmax" sub="top-5 predictions" labelColor={COLORS.success} />
          </svg>
        </div>
      </div>

      <div className="grid-2" style={{ marginBottom: 20 }}>
        <div className="card">
          <div className="card-title">How to Use / Contribution</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: '0.85rem', color: 'var(--text)' }}>
            <div>Upload any AID-style aerial tile and click <strong>Run Classification</strong> — the top-5 predicted zoning categories with confidence percentages appear immediately.</div>
            <div>This is the first stage of the project's pipeline: it labels what a parcel currently is, before the VAE checks whether that pattern looks typical and MiniGPT drafts a recommendation.</div>
          </div>
        </div>
        <div className="card">
          <div className="card-title">Result &amp; Why ResNet18</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: '0.85rem', color: 'var(--text)' }}>
            <div>Held-out split test accuracy (96.73% on 1,498 tiles) and live diagnostic sampling on Evaluation use separate protocols and are reported distinctly.</div>
            <div>Transfer learning from ImageNet is standard practice for remote-sensing datasets (10,000 tiles across 30 AID classes, 7,000 train) — providing strong multi-scale texture priors for 96.73% test accuracy.</div>
          </div>
        </div>
      </div>

      <TrainingCurveCard
        modelKey="transformer"
        title="ResNet-18 Land-Use Probe — 30-Class AID Accuracy & Error Rate"
        description="Verified 50-epoch ResNet-18 probe metrics from outputs/aid_results/results_probe.json: Best Val 96.14%, Held-Out Test 96.73% (1,449/1,498), Macro F1 96.59%, compared against 3.33% 30-class random chance."
      />

      <EvidenceTable rows={[
        ['Supporting model boundary', 'Discriminative CNN used for land-use verification and GAN recognition evaluation'],
        ['Supporting role in the pipeline', 'Provides the initial land-use label that the VAE and MiniGPT stages build on'],
      ]} />
    </div>
  );
}
