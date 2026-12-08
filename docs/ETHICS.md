# UrbanGen AI — Ethics Statement

_Course context: Generative AI (2304422T / 2304422L), Unit 6 — Ethical, Societal, and Legal Dimensions._

UrbanGen AI generates **advisory** urban-planning material — image reconstructions,
land-use classifications, latent-space explorations, and natural-language planning
recommendations. It is a teaching / research prototype, not a decision system.

## 1. Core principles

| Principle | How it is applied here |
|---|---|
| **Human oversight** | Every output is framed in the UI as *advisory only — requires review by qualified urban planners*. No output is auto-actioned. |
| **Transparency** | Model architecture, training data, and known limits are published (`docs/MODEL_CARD.md`) and surfaced in the app's Governance page. Generated content is labelled as AI-generated (EU AI Act transparency obligation). |
| **Accountability** | Single-repository, proprietary All Rights Reserved (`LICENSE`), versioned. Issues and model changes are tracked in git history. |
| **Fairness / bias mitigation** | See §2 — biases are disclosed rather than hidden, and the system is scoped to non–rights-affecting use. |
| **Privacy** | No personal data is collected or processed. See `docs/PRIVACY.md`. |
| **Sustainability** | Small models, single-GPU training. Approximate energy/carbon footprint is reported in `docs/MODEL_CARD.md`. |

## 2. Known biases and limitations

- **Geographic / distribution shift.** The Autoencoder, $\beta$-VAE, cDCGAN, DDPM, and
  ResNet-18 classifier are trained on the **30-class Aerial Image Dataset (AID)**
  (replacing earlier Western-only UCMerced prototypes). While AID spans broader global
  imagery, high-density Pune urban form, vernacular roofing materials, monsoon vegetation,
  and informal settlements differ systematically from generic aerial benchmarks, so
  reconstructions, anomaly scores, and generated tiles can misalign with local reality.
- **The Pune spatial RAG assistant is keyword- and shapefile-based**, not a learned
  semantic retrieval system, and answers from aggregated Pune OpenStreetMap (`pune_datasets/`)
  statistics and planning rules.
- **The planning-text generator is a small char-level model** trained from
  scratch on a limited corpus. It produces plausible-sounding planning prose but
  has no factual grounding, no citations, and can contradict itself. Treat every
  sentence as a prompt for a human expert, never as a finding.
- **Anomaly detection** flags *statistical* deviation from the training
  distribution, which conflates genuine land-use change with out-of-domain
  imagery and sensor artefacts.

## 3. Misuse boundaries

- No face, person, licence-plate, or other individual-level recognition.
- No deepfake or photo-realistic synthetic-media generation of real people or places.
- Not for regulatory approval, property valuation, insurance underwriting, law
  enforcement, or any use that materially affects an individual's rights or access
  to services.
- Generated plans must not be presented to the public or to authorities as
  professional planning advice.

## 4. Societal considerations (Unit 6)

- **Misinformation:** generated text is watermarked in-context as AI-generated and
  advisory; it is not publishable as fact.
- **Job displacement:** positioned as a drafting aid for planners, not a replacement.
- **Cultural diversity / Indian context:** the bias disclosure above is explicit
  precisely because the datasets are Western; extending to Indian geospatial data
  is listed as required future work.
