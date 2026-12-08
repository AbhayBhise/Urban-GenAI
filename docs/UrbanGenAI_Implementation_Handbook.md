# UrbanGenAI Implementation Handbook

## Primary Engineering and Research-Maintenance Reference

This handbook is the primary technical reference for the UrbanGenAI multi-model research prototype. It documents repository architecture, reproducible setup commands, layer-by-layer tensor shapes, objective functions, evaluation protocols, API contracts, frontend routes, and empirical results.

---

## 1. Executive Project Overview

UrbanGenAI connects Earth observation imagery with multi-paradigm generative artificial intelligence to support urban analysis and planning workflows:

1. **Denoising Autoencoder (AE)**: Unsupervised feature extraction and aerial tile reconstruction with U-Net skip connections.
2. **Spatial Variational Autoencoder (VAE)**: Probabilistic latent modeling ($8 \times 8 \times 64 = 4{,}096$ spatial dimensions) for structural interpolation and reconstruction-error anomaly localization.
3. **Land-Use Classifier**: 30-class AID aerial zoning classification probe (fine-tuned ResNet-18, `96.73%` test accuracy) providing automated parcel audit and class-conditional recognition.
4. **Conditional DCGAN**: Projection class-conditional aerial tile synthesis with spectral normalization, hinge + AC loss, and EMA generator (`15.80M` combined params).
5. **Urban Scenario Diffusion (DDPM / DDIM-50)**: Pure FP32 class-conditional DDPM (`2.80M` params, `FID 163.47`) paired with ResNet-18 classifier-guided SDEdit in UrbanVisualStudio.
6. **MiniGPT Urban Plan Generator**: 4-layer character-level causal Transformer trained from scratch (`1,000` steps × 3 seeds) to synthesize structured planning policies alongside deterministic glass-box Pune sustainability metrics.

---

## 2. Complete Directory Structure

```text
Urban-GenAI/
├── backend/
│   ├── corpus/
│   │   ├── build_corpus.py             # Compiles urban planning text corpus
│   │   └── urban_planning.txt          # Domain corpus for MiniGPT training
│   ├── models/
│   │   ├── autoencoder.py              # DenoisingAE with U-Net skip connections
│   │   ├── classifier.py               # UrbanClassifier (fine-tuned ResNet18)
│   │   ├── diffusion.py                # DiffusionUNet and DDPM / DDIM Sampler
│   │   ├── gan.py                      # Residual Generator & Projection Discriminator
│   │   ├── gpt.py                      # MiniGPT causal decoder-only Transformer
│   │   ├── perceptual_loss.py          # VGG-based perceptual feature loss
│   │   ├── transformer.py              # Backward-compatible shim and re-exports
│   │   └── vae.py                      # Spatial VAE with compact skip pathways
│   ├── api.py                          # FastAPI REST application & inference handlers
│   ├── dataset.py                      # PyTorch Dataset wrappers & augmentations
│   ├── evaluate.py                     # Standalone classifier evaluation script
│   ├── generate.py                     # Batch generator for evaluation
│   ├── rag_pipeline.py                 # Grounded retrieval and indicator scoring
│   ├── splits.py                       # Reproducible stratified train/val/test splits
│   ├── train_ae.py                     # Autoencoder training script
│   ├── train_classifier.py             # Classifier fine-tuning script
│   ├── train_diffusion.py              # Scenario diffusion training with GPU telemetry
│   ├── train_gan.py                    # Conditional DCGAN training script
│   ├── train_gpt.py                    # MiniGPT training script
│   ├── train_vae.py                    # Spatial VAE training script
│   ├── Dockerfile                      # Production container deployment definition
│   └── requirements.txt                # Python backend dependencies
├── demo_prompts/                       # Sample planning prompt text files
├── docs/
│   ├── figures/                        # High-resolution paper and evaluation figures
│   │   ├── fig_ae_convergence.png
│   │   ├── fig_ae_crisp_restoration.png
│   │   ├── fig_classifier_metrics.png
│   │   ├── fig_diffusion_training.png
│   │   ├── fig_energy_carbon.png
│   │   ├── fig_gan_diverse_generation.png
│   │   ├── fig_gan_dynamics.png
│   │   ├── fig_gan_synthetic_tiles.png
│   │   ├── fig_psnr_comparison.png
│   │   ├── fig_vae_interpolation.png
│   │   ├── fig_vae_matched_sampling.png
│   │   ├── fig_vae_multi_interpolation.png
│   │   ├── fig_vae_real_interpolation.png
│   │   ├── fig_vae_samples.png
│   │   └── fig_vae_tradeoff.png
│   ├── IEEE_Conference_Paper.md        # Formatted conference manuscript
│   ├── IEEE_Conference_Paper.tex       # Camera-ready IEEEtran LaTeX manuscript
│   ├── MODEL_CARD.md                   # Formal Model Card and empirical boundaries
│   └── UrbanGenAI_Implementation_Handbook.md # This operational handbook
├── frontend/
│   ├── src/
│   │   ├── components/                 # Shared UI components (charts, headers, badges)
│   │   ├── lib/
│   │   │   └── api.ts                  # Fetch client with API key and error handling
│   │   ├── pages/
│   │   │   ├── research/               # Gap analysis, literature survey, decision support
│   │   │   ├── AEArchitecture.tsx      # Interactive Autoencoder diagram
│   │   │   ├── ClassifierArchitecture.tsx # Interactive Classifier diagram
│   │   │   ├── DatasetExplorer.tsx     # AID 30-class dataset visual explorer
│   │   │   ├── Diffusion.tsx           # Conditional DDPM/DDIM-50 interactive generator
│   │   │   ├── DiffusionArchitecture.tsx # Interactive Diffusion U-Net diagram
│   │   │   ├── Evaluation.tsx          # Multi-tab empirical 3-seed AID metrics dashboard
│   │   │   ├── FutureScope.tsx         # Academic & systems roadmap
│   │   │   ├── GANArchitecture.tsx     # Interactive GAN architecture diagram
│   │   │   ├── Glossary.tsx            # Comprehensive notation and parameter glossary
│   │   │   ├── Governance.tsx          # Safety, privacy, and regulatory documentation
│   │   │   ├── Landing.tsx             # Interactive platform overview and workflow
│   │   │   ├── ModelComparison.tsx     # Side-by-side trade-off matrix
│   │   │   ├── ModelExplorer.tsx       # 6-model Architecture & status hub
│   │   │   ├── PlanGenerator.tsx       # Pune Glass-Box Sustainability + MiniGPT Cockpit
│   │   │   ├── SystemArchitecture.tsx  # Full end-to-end dataflow diagram
│   │   │   ├── SystemInformation.tsx   # Server runtime and hardware diagnostics
│   │   │   ├── Training.tsx            # Real persisted AID loss & NVML telemetry charts
│   │   │   └── VAEArchitecture.tsx     # Interactive Spatial VAE diagram
│   │   ├── components/
│   │   │   └── UrbanVisualStudio.tsx   # Live 5-Model chained urban transformation pipeline
│   │   ├── App.tsx                     # Main layout, router, navigation, and inference UI
│   │   └── index.css                   # Theme-aware CSS design system
│   ├── index.html                      # HTML5 root with metadata
│   ├── package.json                    # Frontend dependencies and build scripts
│   ├── tsconfig.json                   # TypeScript compiler configuration
│   └── vite.config.ts                  # Vite bundler configuration
├── outputs/
│   ├── aid_results/                    # Verified 3-seed AID checkpoints, JSON summaries & grids
│   ├── gpt/                            # Trained MiniGPT model.pth, meta.json & history.json
│   ├── paper_results/                  # 3-seed sequence summary JSON (results_text_summary.json)
│   └── splits/                         # Deterministic aid_seed42.json split manifest
├── scratch/                            # Reproducible AID benchmark, latency & E2E proofs
├── data/
│   └── AID/                            # 30 classes = 10,000 aerial .jpg tiles
├── pune_datasets/                      # Pune OpenStreetMap GIS shapefiles (9 wards)
├── CONTRIBUTING.md                     # Contribution and benchmark setup guide
├── HOW_TO_RUN.md                       # Local startup instructions
├── LICENSE                             # Proprietary All Rights Reserved License
└── README.md                           # Repository README
```

---

## 3. Environment Setup & Execution Commands

### Prerequisites
- Python 3.10+ (tested on Python 3.11.9)
- Node.js v18+ (tested on Node v24.14.1, npm 11.11.0)
- Git & Git LFS (for large model weights)

### Step 1: Install Backend Dependencies
```powershell
# In repository root
pip install -r backend/requirements.txt
```

### Step 2: Verify AID Dataset & Live Inference
Ensure the 30-class **AID** dataset is extracted under `data/AID/<ClassName>/*.jpg` (`10,000` `.jpg` images across 30 classes). Pune OSM shapefiles live under `pune_datasets/`.

```powershell
# Confirm all 6 checkpoints load and execute real forward passes
python scratch/verify_real_inference.py
python -m unittest tests/test_urbangenai_e2e.py -v
```

### Step 3: Start FastAPI Backend
```powershell
# Run from repository root
uvicorn backend.api:app --host 0.0.0.0 --port 8000 --reload
```
*Backend runs on `http://127.0.0.1:8000` with Swagger docs at `http://127.0.0.1:8000/docs`.*

### Step 4: Start Frontend Development Server
```powershell
cd frontend
npm install
npm run dev
```
*Frontend runs on `http://localhost:5173`.*

### Step 5: Build Production Frontend
```powershell
cd frontend
npm run build
```

---

## 4. Model Architecture & Mathematical Formulations

### 4.1 Denoising Autoencoder (AE)
- **File**: `backend/models/autoencoder.py`
- **Checkpoint**: `outputs/aid_results/ae_best_seed42.pth` (`3,869,635` parameters)
- **Architecture**: Modified ResNet-18 encoder with U-Net skip connections (`stem 64×64`, `layer1 32×32`, `layer2 16×16`, `layer3 8×8`) to 4 transposed-conv decoder stages.
- **Loss Function**:
  $$\mathcal{L}_{\text{AE}} = \frac{1}{HW} \sum_{i,j} \|x_{i,j} - \hat{x}_{i,j}\|^2$$
- **Empirical Results (100 epochs × 3 seeds on AID)**:
  - Test PSNR: `30.70 ± 0.06 dB` (`+8.13 dB` over `22.57 dB` noisy input), SSIM `0.9160 ± 0.0006`, Test MSE `0.000852 ± 0.000011`.
  - GPU Latency / Energy: `5.93 ms` median · `6.89 ± 0.37 Wh`.

### 4.2 Spatial Variational Autoencoder (VAE)
- **File**: `backend/models/vae.py`
- **Checkpoint**: `outputs/aid_results/vae_best_seed42.pth` (`3,752,771` parameters)
- **Architecture**: Spatial latent mapping preserving `64 × 8 × 8` (`4,096` latent dimensions) with compact 16-channel lateral skips (`skip_dropout = 0.2`) bridging the ResNet-18 encoder and transposed-conv decoder.
- **Loss Function**:
  $$\mathcal{L}_{\text{VAE}} = (0.7\mathcal{L}_1 + 0.3\mathcal{L}_{\text{MSE}}) + \beta D_{\text{KL}}\left(q(z|x) \parallel \mathcal{N}(0, I)\right), \quad \beta = 10^{-4}$$
- **Empirical Results (100 epochs × 3 seeds on AID)**:
  - Test PSNR: `33.29 ± 0.85 dB`, SSIM `0.9724 ± 0.0026`, Test MSE `0.000475 ± 0.000087`, KL `45.44 ± 1.95 nats`.
  - Anomaly AUROC: `0.6340 ± 0.0110` (calibrated on 300 held-out AID tiles: `mean = 0.00230, std = 0.00153`).

### 4.3 Land-Use Classifier Probe
- **File**: `backend/models/classifier.py`
- **Checkpoint**: `outputs/aid_results/probe_resnet18.pth` (`11,191,902` parameters)
- **Architecture**: ResNet-18 fine-tuned on 30-class AID (`224 × 224 × 3`, ImageNet norm, `Linear(512 → 30)`).
- **Loss Function**: Categorical Cross-Entropy across 30 classes (`50 epochs`).
- **Empirical Results**:
  - Held-out Test Accuracy: `96.73%` (`1,449 / 1,498`), Macro F1 `0.9659`, Best Validation Accuracy `96.14%`.

### 4.4 Projection Class-Conditional DCGAN
- **File**: `backend/models/gan.py`
- **Checkpoint**: `outputs/aid_results/gan_best_ema_seed42.pth` (`15,803,455` combined G+D parameters)
- **Architecture**: Class-conditional Generator with Self-Attention and EMA (`0.999`) paired with a spectral-normalized Projection Discriminator (`y^T V φ(x)`) + AC-GAN auxiliary head.
- **Empirical Results (100 epochs × 3 seeds on AID)**:
  - FID `222.82 ± 5.61`, KID `0.1294 ± 0.0132`, Probe Recognition `15.91 ± 4.35%`, Diversity L2 `12.11`, GPU Latency `3.71 ms`, Energy `62.75 ± 0.06 Wh`.

### 4.5 Conditional DDPM (Pure FP32 DDIM-50 + SDEdit)
- **File**: `backend/models/diffusion.py`
- **Checkpoint**: `outputs/aid_results/ddpm_best_seed42.pth` (`2,804,867` parameters)
- **Architecture**: Time- and 30-class-conditioned U-Net (`base_ch = 32`, `condition_channels = 0`, EMA `0.999`) with pure FP32 DDIM-50 sampling (`x0` clamped to `[-1, 1]`) and ResNet-18 classifier-guided SDEdit.
- **Measured Metrics (100 epochs × 3 seeds on AID)**:
  - FID `163.47 ± 1.09`, KID `0.1002 ± 0.0005`, Probe Recognition `18.60 ± 0.52%`, Diversity L2 `43.14`, GPU Latency `656.24 ms`, Energy `94.71 ± 13.10 Wh`.

### 4.6 MiniGPT Urban Plan Generator
- **File**: `backend/models/gpt.py`
- **Checkpoint**: `outputs/gpt/model.pth` (`3,225,088` parameters), `outputs/gpt/meta.json`
- **Architecture**: Character-level 4-layer, 4-head decoder-only causal Transformer (`vocab_size = 64`, `block_size = 192`, `n_embd = 256`).
- **Empirical Results (1,000 steps × 3 seeds, `outputs/paper_results/results_text_summary.json`)**:
  - Val Cross-Entropy `0.1071 ± 0.0011`, Perplexity `1.1131 ± 0.0012`, BPC `0.1546 ± 0.0016`, `format_pass_20 = 19.0 ± 0.82` (`95.0%`), `0.72 ± 0.02 Wh`.

---

## 5. API Reference & Contract Table

All guarded routes accept the `X-API-Key` header (default key configured in backend or `.env`).

| Route | Method | Purpose | Input / Parameters | Response Contract |
|---|---|---|---|---|
| `/status` | `GET` | System checkpoint readiness | None | `{"models": {...}, "overall": str}` |
| `/history/gpt` | `GET` | MiniGPT step history (`gpt`) | `gpt` (or AID endpoints via `/aid/charts/{model_key}`) | Array of step metric dicts |
| `/evaluate/summary` | `GET` | Aggregated model metrics | None | Keyed summary of all validated metrics |
| `/evaluate/ae` | `GET` | Autoencoder evaluation metrics | None | `{status, psnr, mse, ssim}` |
| `/evaluate/vae` | `GET` | VAE evaluation metrics | None | `{status, psnr, mse, ssim, kl}` |
| `/evaluate/classifier` | `GET` | Classifier evaluation metrics | None | `{status, accuracy, val_loss}` |
| `/evaluate/gan` | `GET` | GAN evaluation metrics | None | `{status, epochs, generator_params}` |
| `/evaluate/diffusion` | `GET` | Scenario diffusion metrics | None | `{status, final_loss, best_loss, parameters_millions}` |
| `/evaluate/gpt` | `GET` | MiniGPT evaluation metrics | None | `{status, val_loss, perplexity}` |
| `/infer/ae` | `POST` | Denoising AE reconstruction | `file` (UploadFile) | `{"reconstructed": b64, "mse": float, "psnr": float, "ssim": float}` |
| `/infer/vae` | `POST` | Spatial VAE reconstruction & anomaly score | `file` (UploadFile) | `{"reconstructed": b64, "anomaly_score": float, "z_score": float, "is_anomaly": bool}` |
| `/infer/vae/interpolate` | `POST` | Latent space interpolation | `file` (UploadFile), `steps` (int) | `{"frames": [b64, ...]}` |
| `/infer/vae/urbanize` | `POST` | Latent urbanization morphology shift + classification | `file` (UploadFile), `intensity` (float) | `{"urbanized": b64, "classification": ...}` |
| `/generate/vae/random` | `POST` | Learned-manifold & diffusion prior sampling | `temperature` (float) | `{"generated": b64}` |
| `/infer/classifier` | `POST` | 30-class AID aerial land-use classification | `file` (UploadFile) | `{"predictions": [{"class": str, "confidence": float}, ...]}` |
| `/infer/transformer` | `POST` | Backward-compatible alias for `/infer/classifier` | `file` (UploadFile) | `{"predictions": [...]}` |
| `/infer/gan` | `POST` | Class-conditional cDCGAN generation | `class_index` (int), `seed` (int) | `{"image": b64, "class": str}` |
| `/infer/diffusion` | `POST` | Class-conditional DDPM / DDIM generation (optional source SDEdit) | `file` (optional UploadFile), `class_name` (str), `steps` (int), `eta` (float), `seed` (int) | `{"image": b64, "class": str, "steps": int, "eta": float}` |
| `/generate/plan` | `POST` | MiniGPT urban policy synthesis | `prompt` (str), `file` (optional text prompt) | `{"recommendation": str, "source": "MiniGPT"}` |
| `/system` | `GET` | Hardware & memory diagnostics | None | `{os, python, pytorch, cuda, vram}` |
| `/datasets` | `GET` | Dataset & Pune OSM folder audit | None | `{aid: {...}, pune_osm: {...}}` |
| `/aid/benchmark` | `GET` | Live 3-seed AID + MiniGPT JSON summaries | None | `{dae, vae, probe, cdcgan, ddpm, minigpt}` |
| `/aid/charts/{model_key}` | `GET` | Epoch-wise 3-seed / pilot curves | `ae`, `vae`, `gan`, `diffusion`, `gpt` | JSON telemetry array |
| `/urban-studio/analyze` | `POST` | 5-model chained urban transformation pipeline | `file` (UploadFile), `target_class` (str), `guidance_scale` (float), `ward_id` (str) | Multi-stage images + classifier + Pune sustainability |
| `/pune/wards` | `GET` | List of 9 analyzed Pune municipal wards | None | Ward list & summary metadata |
| `/pune/ward/{ward_id}/spatial` | `GET` | Real GeoPandas ward OSM breakdown | `ward_id` | Areas, roads, waterways, green ratios |
| `/sustainability/evaluate` | `POST` | Deterministic MSI & SDG 11 scoring | Parcel & intervention parameters | MSI score, cooling, runoff, solar, carbon |
| `/sustainability/report/pdf` | `POST` | Downloadable PDF municipal sustainability brief | Analysis payload | `application/pdf` stream |

---

## 6. Frontend Navigation & Page Mapping

The frontend is a theme-aware single-page application with deep-link hash routing:

| Navigation Item | View ID | Primary Component | Backend Dependency |
|---|---|---|---|
| Overview | `landing` | `Landing.tsx` | Static overview & workflow animations |
| Model Explorer | `model-explorer` | `ModelExplorer.tsx` | Links to individual architecture views |
| Model Comparison | `model-comparison` | `ModelComparison.tsx` | Cross-model trade-off matrix |
| Autoencoder | `ae` | `App.tsx` + `AEArchitecture.tsx` | `/infer/ae`, `/aid/charts/ae` |
| Spatial VAE | `vae` | `App.tsx` + `VAEArchitecture.tsx` | `/infer/vae`, `/infer/vae/interpolate`, `/generate/vae/random`, `/aid/charts/vae` |
| Diffusion Generator | `diffusion` | `Diffusion.tsx` + `DiffusionArchitecture.tsx` | `/infer/diffusion`, `/evaluate/diffusion`, `/aid/charts/diffusion` |
| Urban Plan Generator | `plan-generator` | `PlanGenerator.tsx` + `UrbanVisualStudio.tsx` | `/generate/plan`, `/generate/plan/presets`, `/urban-studio/analyze`, `/pune/*` |
| Land-Use Classifier | `classifier` | `App.tsx` + `ClassifierArchitecture.tsx` | `/infer/classifier`, `/evaluate/classifier` |
| GAN Generator | `gan` | `GAN.tsx` + `GANArchitecture.tsx` | `/infer/gan`, `/infer/gan/classes`, `/infer/gan/grid`, `/aid/charts/gan` |
| Training | `training` | `Training.tsx` | `/aid/charts/{model_key}` |
| Evaluation | `evaluation` | `Evaluation.tsx` | `/evaluate/summary`, `/evaluate/{model}` |
| Research & Innovation | `research` | `pages/research/*` | Literature survey & planner decision support |
| System Architecture | `system-architecture` | `SystemArchitecture.tsx` | Full-pipeline dataflow diagrams |
| Dataset Explorer | `dataset-explorer` | `DatasetExplorer.tsx` | `/datasets`, `/sample/aid` |
| System Hardware | `system-info` | `SystemInformation.tsx` | `/system`, `/status` |

*Note: The unbacked "Prediction Engine" navigation item has been completely removed in accordance with project governance rules.*

---

## 7. Conference Paper Figure Mapping

The current 30-class AID camera-ready IEEE paper (`paper_package/main.tex` and `docs/IEEE_Conference_Paper.tex`) embeds three publication vector PDF figures built from verified `outputs/aid_results/*.json` telemetry by `scratch/build_aid_vector_figs.py`:

| Figure File | Content | Source |
|---|---|---|
| `paper_package/figures/fig_pipeline.pdf` | End-to-end AID 30-class + sequence modeling pipeline diagram | System architecture |
| `paper_package/figures/fig1_reconstruction_manifold.pdf` | U-Net DAE vs. Spatial $\beta$-VAE reconstruction & skip-dominance manifold comparison | `outputs/aid_results/results_dae_*.json`, `results_vae_*.json` |
| `paper_package/figures/fig2_generative_comparison.pdf` | Projection cDCGAN vs. Conditional DDPM/DDIM-50 visual & FID/KID/latency trade-off | `outputs/aid_results/results_gan_*.json`, `results_ddpm_*.json` |

*(Archived 50-epoch UCMerced exploratory PNGs remain under `docs/figures/` for historical reference only.)*

---

## 8. Common Failure Modes & Troubleshooting

1. **TIFF Uploads in Web Browsers**:
   - Web browsers cannot natively render TIFF format images.
   - Solution: The UI detects TIFF extensions and renders an informational file badge rather than attempting native preview; the backend PIL pipeline handles TIFF decoding natively and returns standard PNG/JPEG base64 data.
2. **DDIM Sampler Stochasticity ($\eta > 0$)**:
   - At the final reverse step where $\bar{\alpha}_{\text{prev}} = 1.0$, unclamped variance formulas evaluate $(1 - \bar{\alpha}_{\text{prev}} - \eta^2) < 0$, emitting `NaN`s that produce black images.
   - Solution: Handled by `direction_variance = torch.clamp(1.0 - alpha_bar_prev - eta**2, min=0.0)` in `backend/models/diffusion.py`.
3. **VAE Skip Channel Dimension Mismatch**:
   - The trained VAE checkpoint was trained with `skip_channels=64, skip0_channels=16`. Instantiating with default parameters will cause a state dictionary shape mismatch on `skip2.weight`.
   - Solution: Always instantiate with `VAE(latent_channels=64, skip_channels=64, skip0_channels=16)`.
4. **Git LFS Pointers**:
   - If large model files are cloned without Git LFS, PyTorch will fail with an invalid header error.
   - Solution: Run `git lfs pull` to replace pointer files with binary model weights.
5. **No Temporal Prediction Claims**:
   - The system performs single-frame land-use analysis, structural reconstruction, and class-guided SDEdit/diffusion visualization. It does not perform temporal future land-use forecasting because neither AID nor UCMerced contains paired longitudinal before/after imagery.

---

## 9. Verification Protocol Command

To execute the automated end-to-end verification and test suite:
```powershell
python scratch/verify_real_inference.py
python -m unittest tests/test_urbangenai_e2e.py -v
pytest tests/test_api_endpoints.py -v
```
