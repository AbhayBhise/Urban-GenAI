# UrbanGen AI — Model Card

This unified Model Card documents every neural and generative model integrated into the **UrbanGen AI** aerial remote-sensing and municipal planning framework. Vision checkpoints were trained and evaluated under a standardized **100-epoch × 3-seed benchmark protocol** (`seeds 42, 43, 44`, batch size `32`) on the 30-class **Aerial Image Dataset (AID)** (`7,000 train / 1,502 val / 1,498 held-out test` at `128×128`), with a 50-epoch ResNet-18 semantic probe and 1,000-step sequence models evaluated with continuous `0.5s` NVML power telemetry.

### Common Hardware & Operational Specifications
- **Framework:** PyTorch 2.x, Torchvision, CUDA 12.x
- **Hardware Platform:** Single NVIDIA GeForce RTX 4050 Laptop GPU (6 GB VRAM, 50 W TGP)
- **Training Protocol:** 100 epochs × 3 seeds for vision models (`ae`, `vae`, `gan`, `diffusion`); 50 epochs (`224×224`) for the ResNet-18 evaluation probe; 1,000 optimization steps × 3 seeds for `MiniGPT` / `CharLSTM`
- **Intended Use:** Assistive research prototype and decision-support tool for aerial scene restoration, latent morphology inspection, zoning auditing, and grounded advisory policy drafting
- **Out-of-Scope Use:** Autonomous regulatory zoning enforcement, punitive municipal policing, unverified real-estate valuation, or individual surveillance (see [`docs/ETHICS.md`](ETHICS.md))
- **Shared Domain Limitation:** Vision weights are trained on 128×128 AID aerial scenes and paired in the UI with Pune OpenStreetMap vectors (`pune_datasets/`); domain shift across Global South building morphologies is explicitly surfaced in the interface.

---

## 1. U-Net Denoising Autoencoder (`ae`)

| Specification | Details |
|:---|:---|
| **Checkpoint** | `outputs/aid_results/ae_best_seed42.pth` (`3,869,635` parameters) |
| **Core Architecture** | Pre-trained ResNet-18 Encoder (stem, layer1, layer2, layer3) with **multi-scale transposed convolutional skip connections** (U-Net style) across stem (`64×64`), Layer 1 (`32×32`), Layer 2 (`16×16`), and Layer 3 (`8×8`). |
| **Input / Output** | Input: `128 × 128 × 3` RGB corrupted by additive Gaussian noise ($\sigma = 0.15$ in `[-1, 1]`). Output: `128 × 128 × 3` restored clean tile. |
| **Training Objective** | Mean Squared Error: $\mathcal{L}_{\text{AE}} = \frac{1}{N} \sum_{i=1}^N \|x^{(i)} - \hat{x}^{(i)}\|_2^2$ |
| **Training Horizon** | 100 epochs × 3 seeds (`42, 43, 44`), batch size `32` |
| **Measured Performance** | **Test PSNR:** $\mathbf{30.70 \pm 0.06\,\text{dB}}$ ($+8.13\,\text{dB}$ gain over $22.57\,\text{dB}$ noisy input) <br> **Test SSIM:** $\mathbf{0.9160 \pm 0.0006}$ <br> **Test MSE:** `0.000852 ± 0.000011` <br> **GPU Latency:** `5.93 (IQR 0.95) ms` · **Energy:** `6.89 ± 0.37 Wh` |
| **Role in Pipeline** | Front-end optical restoration; denoises noisy aerial tiles prior to downstream inspection and analysis. |
| **Limitations** | Trained on synthetic additive Gaussian noise ($\sigma=0.15$); not calibrated for thick cloud removal or super-resolution. |

---

## 2. Spatial $\beta$-Variational Autoencoder (`vae`)

| Specification | Details |
|:---|:---|
| **Checkpoint** | `outputs/aid_results/vae_best_seed42.pth` (`3,752,771` parameters) |
| **Core Architecture** | ResNet-18 Encoder projecting to parametric spatial latent tensors $\boldsymbol{\mu}, \log\boldsymbol{\sigma}^2 \in \mathbb{R}^{64 \times 8 \times 8}$ (`4,096` latent dims) with compact 16-channel lateral skip connections (`skip_dropout = 0.2`) and transposed-conv decoder. |
| **Training Objective** | $\mathcal{L}_{\text{VAE}} = (0.7\mathcal{L}_1 + 0.3\mathcal{L}_{\text{MSE}}) + \beta \cdot D_{\text{KL}}(q_\phi(z|x) \| p(z))$ with $\beta = 10^{-4}$ |
| **Training Horizon** | 100 epochs × 3 seeds (`42, 43, 44`), batch size `32` |
| **Measured Performance** | **Test PSNR:** $\mathbf{33.29 \pm 0.85\,\text{dB}}$ · **Test SSIM:** $\mathbf{0.9724 \pm 0.0026}$ · **Test MSE:** `0.000475 ± 0.000087` <br> **KL Divergence:** `45.44 ± 1.95 nats` <br> **Anomaly AUROC:** `0.6340 ± 0.0110` (calibrated on 300 held-out AID tiles: `mean = 0.00230, std = 0.00153`) <br> **GPU Latency:** `7.01 (IQR 1.43) ms` · **Energy:** `7.48 ± 1.20 Wh` |
| **Role in Pipeline** | Spatial latent interpolation between encoded parcels, reconstruction-error z-score anomaly gating, and learned-manifold visual exploration. |
| **Limitations** | With $\beta = 10^{-4}$ and lateral skips, unconstrained prior sampling is smooth/blurred and morphing tracks linear blends (`34.09 dB` over 50 held-out pairs). Unconditional novel image synthesis is delegated to cDCGAN and DDPM. |

---

## 3. Territorial Land-Use Classifier Probe (`classifier` / `transformer` route)

| Specification | Details |
|:---|:---|
| **Checkpoint** | `outputs/aid_results/probe_resnet18.pth` (`11,191,902` parameters) |
| **Core Architecture** | ImageNet pre-trained ResNet-18 backbone fine-tuned on the 30-class AID training split (`224 × 224` input, ImageNet normalization) with a 30-way linear head. *(Also served at `/infer/transformer` for route compatibility).* |
| **Training Objective** | Categorical Cross-Entropy Loss (`50 epochs`, batch size `32`) |
| **Measured Performance** | **Held-out Test Accuracy:** $\mathbf{96.73\%}$ (`1,449 / 1,498`) <br> **Best Validation Accuracy:** $\mathbf{96.14\%}$ <br> **Test Macro F1:** $\mathbf{0.9659}$ <br> **Wall Time / Energy:** `23.13 min` · `9.90 Wh` |
| **Role in Pipeline** | 30-class land-use auditing of uploaded/sample tiles, independent semantic verification of cDCGAN/DDPM generations, and classifier-guided SDEdit target selection in UrbanVisualStudio. |
| **Limitations** | Single-label scene classifier (`30` AID classes); does not emit pixel-wise segmentation masks. |

---

## 4. Projection Class-Conditional DCGAN (`gan`)

| Specification | Details |
|:---|:---|
| **Checkpoint** | `outputs/aid_results/gan_best_ema_seed42.pth` (`15,803,455` combined G+D parameters) |
| **Core Architecture** | **Generator ($G$):** $\mathbf{z} \in \mathbb{R}^{128}$ + 64-d class embedding + residual upsampling blocks with Self-Attention and EMA weights (`decay = 0.999`) outputting `128 × 128 × 3`. <br> **Discriminator ($D$):** Spectral-normalized residual downsampler with Projection conditioning ($D(x,y) = \psi(\phi(x)) + y^T V \phi(x)$) and AC-GAN auxiliary classifier head (`1:1` D/G step ratio). |
| **Training Objective** | Hinge adversarial loss + AC-GAN auxiliary classification loss ($\mathcal{L}_G = \mathcal{L}_{\text{hinge}} + \lambda_{\text{AC}}\mathcal{L}_{\text{AC}}$) |
| **Training Horizon** | 100 epochs × 3 seeds (`42, 43, 44`), batch size `32` |
| **Measured Performance** | **FID (3 seeds):** `222.82 ± 5.61` <br> **KID (3 seeds):** `0.1294 ± 0.0132` <br> **ResNet-18 Probe Recognition:** `15.91 ± 4.35%` (vs. `3.33%` random baseline across 30 classes) <br> **Diversity L2:** `12.11` · **GPU Latency:** `3.71 (IQR 1.40) ms` · **Energy:** `62.75 ± 0.06 Wh` |
| **Role in Pipeline** | Real-time (`3.71 ms`) single-pass class-conditional aerial tile synthesis and 30-class showcase grids. |
| **Limitations** | Exhibits higher FID/lower structural diversity (`L2 = 12.11`) than DDPM (`FID 163.47`, `L2 = 43.14`), particularly on fine geometric street grids. |

---

## 5. Conditional Denoising Diffusion Probabilistic Model (`diffusion`)

| Specification | Details |
|:---|:---|
| **Checkpoint** | `outputs/aid_results/ddpm_best_seed42.pth` (`2,804,867` parameters) |
| **Core Architecture** | Timestep- and 30-class-conditioned U-Net (`base_ch = 32`, `condition_channels = 0`, EMA `decay = 0.999`, $T=1000$ linear $\beta$ schedule) evaluated via pure **FP32** deterministic DDIM (`50` benchmark steps, explicit $\hat{\mathbf{x}}_0 \in [-1, 1]$ clamping). Also supports **ResNet-18 Classifier-Guided SDEdit** (`ddim_edit_guided`) for land-use urban scenario transformations. |
| **Training Objective** | Simplified Noise MSE: $\mathcal{L}_{\text{simple}}(\boldsymbol{\theta}) = \mathbb{E}_{t, \mathbf{x}_0, \boldsymbol{\epsilon}, c}\big[\|\boldsymbol{\epsilon} - \boldsymbol{\epsilon}_{\boldsymbol{\theta}}(\mathbf{x}_t, t, c)\|_2^2\big]$ |
| **Training Horizon** | 100 epochs × 3 seeds (`42, 43, 44`), batch size `32` (plus epoch 50/100/150 `DDIM-20` ablation in `pilot_ddpm.json`) |
| **Measured Performance** | **FID (DDIM-50, 3 seeds):** $\mathbf{163.47 \pm 1.09}$ <br> **KID (DDIM-50, 3 seeds):** $\mathbf{0.1002 \pm 0.0005}$ <br> **ResNet-18 Probe Recognition:** `18.60 ± 0.52%` <br> **Diversity L2:** `43.14` · **GPU Latency:** `656.24 (IQR 75.00) ms` · **Energy:** `94.71 ± 13.10 Wh` |
| **Role in Pipeline** | Highest distributional fidelity among the pixel-space generators; powers stochastic class-conditional generation (`/infer/diffusion`) and UrbanVisualStudio SDEdit urban-conversion proposals. |
| **Limitations** | Sequential DDIM-50 sampling takes `~656 ms` on GPU (~`177×` slower than cDCGAN); 128×128 pixel-space architecture (`condition_channels = 0`) is intended for prototype visualization rather than photorealistic architectural CAD. |

---

## 6. Urban Plan Generator — MiniGPT & CharLSTM (`gpt`)

| Specification | Details |
|:---|:---|
| **Checkpoint** | `outputs/gpt/model.pth` (`3,225,088` parameters) + `outputs/gpt/meta.json` |
| **Core Architecture** | 4-layer, 4-head character-level causal decoder-only Transformer (`n_embd = 256`, `block_size = 192`, `vocab_size = 64`), benchmarked alongside a 1-layer CharLSTM (`0.42M` params) in `outputs/paper_results/results_text_summary.json`. |
| **Training Corpus & Horizon** | `backend/corpus/urban_planning.txt` (`build_corpus.py`), trained for **1,000 optimization steps** across 3 seeds (`42, 43, 44`). |
| **Measured Performance (3 Seeds)** | **MiniGPT (4L):** Val CE `0.1071 ± 0.0011`, Perplexity $\mathbf{1.1131 \pm 0.0012}$, BPC `0.1546 ± 0.0016`, `format_pass_20 = 19.0 ± 0.82` (`95.0%`), `0.72 ± 0.02 Wh` <br> **CharLSTM (1L):** Val CE `0.0914 ± 0.0011`, Perplexity `1.096 ± 0.001`, `0.11 ± 0.02 Wh` |
| **Role in Pipeline** | Translates Pune OSM ward statistics (`PUNE_STATS`), land-use detections, and planning prompts into structured advisory policy briefs alongside deterministic glass-box sustainability scoring (`backend/sustainability.py`). |
| **Limitations** | Small character-level domain model; checked for template memorization and explicitly gated as advisory text requiring qualified human urban planner review. |

---

## 🌿 Green AI NVML Telemetry Summary (`outputs/aid_results/*.json`)

All runs were logged at `0.5s` NVML intervals sequentially on a single **NVIDIA GeForce RTX 4050 Laptop GPU (6 GB VRAM, 50 W TGP)**:

| Model Architecture | Budget | Wall Time (min) | Mean Power (W) | Energy (Wh) | Carbon (gCO$_2$e @ 0.708 kg/kWh) |
|:---|:---:|:---:|:---:|:---:|:---:|
| U-Net Denoising Autoencoder | 100 epochs | 9.39 ± 0.29 | 44.02 ± 1.06 | 6.89 ± 0.37 | 4.88 |
| Spatial $\beta$-VAE | 100 epochs | 10.93 ± 1.82 | 41.10 ± 0.25 | 7.48 ± 1.20 | 5.30 |
| ResNet-18 Evaluation Probe | 50 epochs (1 run) | 23.13 | 25.67 | 9.90 | 7.01 |
| Projection cDCGAN | 100 epochs | 76.43 ± 0.53 | 49.26 ± 0.36 | 62.75 ± 0.06 | 44.43 |
| Conditional DDPM / DDIM-50 | 100 epochs | 136.38 ± 26.58 | 41.95 ± 2.23 | 94.71 ± 13.10 | 67.05 |
| CharLSTM (1L) | 1k steps | 0.53 ± 0.18 | 13.78 ± 6.18 | 0.11 ± 0.02 | 0.08 |
| MiniGPT (4L) | 1k steps | 0.91 ± 0.06 | 47.26 ± 1.37 | 0.72 ± 0.02 | 0.51 |
| **Single-Seed Full Suite** | **1-Seed Sum + Probe** | **257.70 min** | **≤ 50 W TGP** | **182.56 Wh (0.183 kWh)** | **129.3 gCO$_2$e** |
