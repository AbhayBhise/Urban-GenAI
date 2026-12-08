<div align="center">

# 🏙️ UrbanGen AI
### Budget-Matched Comparative Study of Edge-Trainable Generative Models for Aerial Scene Restoration, Synthesis, and Planning Text

**MIT Academy of Engineering, Pune** · **Live Application:** https://urbangen-ai.vercel.app · **Cloud API:** https://urban-genai.onrender.com

[![Python 3.10+](https://img.shields.io/badge/python-3.10+-blue.svg)](https://www.python.org/downloads/)
[![PyTorch 2.x](https://img.shields.io/badge/PyTorch-2.x-EE4C2C.svg)](https://pytorch.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.100+-009688.svg)](https://fastapi.tiangolo.com)
[![React Vite](https://img.shields.io/badge/React-18.x%20%7C%20Vite-61DAFB.svg)](https://vitejs.dev)
[![Hardware](https://img.shields.io/badge/Edge%20Hardware-NVIDIA%20RTX%204050%20(6GB)-76B900.svg)](https://www.nvidia.com/)
[![Green AI](https://img.shields.io/badge/Green%20AI-0.183%20kWh%20%7C%20129%20gCO₂e-brightgreen.svg)](#-computational-efficiency--green-ai-audit)
[![License: Proprietary](https://img.shields.io/badge/License-All%20Rights%20Reserved-lightgrey.svg)](LICENSE)

<p align="center">
  <b>UrbanGen AI</b> is a reproducible multi-model generative benchmark and edge decision-support platform for aerial remote sensing and municipal urban planning. Operating strictly on a single consumer laptop GPU (NVIDIA RTX 4050, 6 GB VRAM, 50 W TGP), it evaluates denoising restoration, continuous latent manifolds, 30-class scene auditing, adversarial and diffusion synthesis, and statutory planning text modeling with continuous NVML telemetry.
</p>

[System Architecture](#-system-architecture--the-aid-30-class-pipeline) •
[Benchmark Results](#-standardized-100-epoch-aid-benchmark) •
[Green AI Audit](#-computational-efficiency--green-ai-audit) •
[Quickstart](#-quickstart--installation) •
[Repository Layout](#-repository-layout) •
[Project History](docs/PROJECT_HISTORY_AND_CHANGELOG.md) •
[Paper & Submission](#-research-publication--overleaf-package)

---
</div>

## 📌 Executive Summary

Traditional municipal urban planning relies on labor-intensive, manual photointerpretation of satellite imagery and static Geographic Information System (GIS) layers. This conventional paradigm suffers from high latency, expensive contractor overhead, and an inability to simulate counterfactual spatial interventions or proactively draft zoning policies.

**UrbanGen AI** bridges raw Earth observation telemetry and urban planning governance. Evaluating **five vision and sequence model families** under a matched **100-epoch benchmark protocol** on the 30-class **Aerial Image Dataset (AID)** (`7,000 train / 1,502 val / 1,498 test`) alongside a curated statutory planning corpus, UrbanGen AI delivers:

1. **High-Frequency Restoration (U-Net DAE)**: Multi-scale skip connections restore aerial tiles perturbed by Gaussian noise ($\sigma=0.15$) from $22.57$ dB to **$30.70 \pm 0.06$ dB PSNR** ($+8.13$ dB gain, SSIM $0.9160$) at $5.93$ ms median GPU latency.
2. **Spatial Representation Auditing ($\beta$-VAE)**: Achieves **$33.29 \pm 0.85$ dB** clean PSNR ($0.9724$ SSIM) across 30 classes while empirically quantifying how 16-channel lateral skips bias latent morphing toward linear blends ($34.09$ dB PSNR across 50 held-out pairs).
3. **30-Class Semantic Auditing (ResNet-18 Probe)**: Achieves **$96.73\%$** held-out test accuracy (**$0.9659$ Macro F1**) across 30 AID scene categories, auditing synthetic tiles independently.
4. **Adversarial & Score-Based Synthesis (cDCGAN vs. DDIM-50)**: Under equal compute, Conditional DDPM with pure-FP32 50-step DDIM (`x0` clamped) improves distributional quality over Projection cDCGAN (**KID $0.1002$ vs. $0.1294$; FID $163.47$ vs. $222.82$**), while single-pass cDCGAN offers $176.9\times$ lower latency ($3.71$ ms vs. $656.24$ ms).
5. **Planning Sequence Modeling (CharLSTM & MiniGPT)**: Evaluates character-level autoregressive policy drafting ($0.0914$ CE / $1.096$ perplexity for 1L CharLSTM; $0.1071$ CE / $1.113$ perplexity for 4L MiniGPT) paired with template-memorization checks.
6. **Hardware Footprint & NVML Telemetry**: Continuous `0.5s` NVML profiling on a single consumer laptop GPU (NVIDIA GeForce RTX 4050, 6 GB VRAM, 50 W TGP) quantifies runtime, active wattage, and cumulative Wh across all seeds (`ddof=1`).

---

## 🏛️ System Architecture — The AID 30-Class Pipeline

```text
                                     +-------------------------------------------+
                                     |   AID Aerial Imagery (10k Tiles, 30 Cls)  |
                                     |           (128 x 128 x 3 RGB)             |
                                     +---------------------+---------------------+
                                                           |
                                                           v
                                     +-------------------------------------------+
                                     |   1. U-Net Denoising Autoencoder (DAE)    |
                                     |   Gaussian sigma=0.15 | 4-Stage Skip U-Net|
                                     |     PSNR: 30.70 dB | SSIM: 0.9160         |
                                     +---------------------+---------------------+
                                                           |
                         +---------------------------------+---------------------------------+
                         |                                 |                                 |
                         v                                 v                                 v
+-----------------------------------+ +-----------------------------------+ +-----------------------------------+
|   2. ResNet-18 Evaluation Probe   | |      3. Spatial Beta-VAE          | |     4. Projection cDCGAN (EMA)    |
|    224 x 224 | 30 AID Classes     | |   64 x 8 x 8 Spatial Latent + Skip| |  Hinge Loss + AC Guidance (15.8M) |
|   Test Acc: 96.73% | F1: 0.9659   | |   Clean: 33.29 dB | KL: 45.44 nats| |  FID: 222.82 | KID: 0.1294        |
+-----------------+-----------------+ +-----------------+-----------------+ +-----------------+-----------------+
                  |                                     |                                     |
                  +-------------------------------------+-------------------------------------+
                                                        |
                                                        v
                                     +-------------------------------------------+
                                     |   5. Conditional DDPM / DDIM-50 (PureFP32)|
                                     |   EMA 0.999 | x0 Clamped [-1, 1] (2.80M)  |
                                     |     FID: 163.47 | KID: 0.1002             |
                                     +---------------------+---------------------+
                                                           |
                                                           v
                                     +-------------------------------------------+
                                     |   6. Statutory Planning Sequence Models   |
                                     |  CharLSTM (1L): PPL 1.096 | CE: 0.0914    |
                                     |  MiniGPT (4L):  PPL 1.113 | BPC: 0.1546   |
                                     +---------------------+---------------------+
                                                           |
                                                           v
                                     +-------------------------------------------+
                                     |   NVML Power Telemetry & Municipal Brief  |
                                     |  (6.89 - 94.71 Wh | Latency Median/IQR)   |
                                     +-------------------------------------------+
```

### Detailed Pipeline Components

1. **U-Net Denoising Autoencoder (`ae`)**:
   - *Architecture*: ResNet-18 encoder with multi-scale lateral skip connections bridging stem and residual stages to transposed convolutional decoder blocks (`3.87M` params).
   - *Task*: Restores AID tiles perturbed with $\sigma=0.15$ Gaussian noise in $[-1, 1]$ from $22.57$ dB to **$30.70 \pm 0.06$ dB PSNR** ($+8.13$ dB gain, SSIM $0.9160$) at $5.93$ ms median GPU latency.
2. **ResNet-18 Evaluation Probe (`transformer` / `classifier` route)**:
   - *Architecture*: Frozen ResNet-18 classifier (`11.19M` params) trained at $224 \times 224$ exclusively on the 7,000-tile AID training split across 30 scene classes.
   - *Task*: Achieves **$96.73\%$** test accuracy (**$0.9659$ Macro F1**; $96.14\%$ val accuracy) and acts as an independent semantic auditor for synthesized imagery (random chance: $3.33\%$).
3. **Spatial $\beta$-VAE (`vae`)**:
   - *Architecture*: Continuous convolutional VAE (`3.75M` params) mapping clean tiles to a $64 \times 8 \times 8$ spatial latent tensor with 16-channel lateral skip connections ($\beta=10^{-4}$).
   - *Task*: Achieves **$33.29 \pm 0.85$ dB** clean PSNR ($0.9724$ SSIM, KL $45.44$) and empirically quantifies skip-connection dominance during 50-pair latent morphing ($34.09 \pm 2.30$ dB PSNR vs. linear pixel blends).
4. **Projection Class-Conditional DCGAN (`gan`)**:
   - *Architecture*: Residual transposed-conv Generator + spectral-normalized Projection Discriminator (`15.80M` combined params, EMA decay `0.999`, hinge + AC loss).
   - *Task*: Synthesizes 30-class $128 \times 128$ aerial parcels in $3.71$ ms median latency (**FID $222.82 \pm 5.61$**, **KID $0.1294 \pm 0.0132$**, Probe $15.91 \pm 4.35\%$).
5. **Conditional DDPM / DDIM-50 (`diffusion`)**:
   - *Architecture*: Time- and 30-class-conditioned U-Net (`2.80M` params, EMA decay `0.999`, $T=1000$ linear schedule) evaluated via 50-step deterministic DDIM in **pure FP32** with explicit $\hat{\mathbf{x}}_0 \in [-1, 1]$ clamping.
   - *Task*: Improves perceptual alignment over cDCGAN (**FID $163.47 \pm 1.09$**, **KID $0.1002 \pm 0.0005$**, Probe $18.60 \pm 0.52\%$) at $656.24$ ms median GPU latency ($176.9\times$ slower than cDCGAN).
6. **Planning Sequence Models — CharLSTM & MiniGPT (`gpt`)**:
   - *Architecture*: 1-layer CharLSTM (`0.42M` params) and 4-layer causal decoder-only MiniGPT (`3.23M` params, 4 attention heads, block size $T=192$) evaluated on 43 held-out statutory documents (`24,456` chars).
   - *Task*: Generates ward sustainability directives ($1.096$ perplexity for CharLSTM; $1.113$ perplexity, $0.1546$ BPC, and $95.0\%$ format compliance for MiniGPT), audited explicitly for template memorization.

---

## 📊 Standardized 100-Epoch AID Benchmark

All four vision generative models were trained from scratch and audited across 3 random seeds (`42, 43, 44`) for **100 epochs** (`batch size 32`, `21,900` steps) on the **30-class Aerial Image Dataset (AID)** (`7,000 train / 1,502 val / 1,498 test`, resized to `128×128`), with identical flip/90° rotation augmentations and continuous NVML power/energy telemetry on an NVIDIA GeForce RTX 4050 Laptop GPU (`50 W TGP`).

### Vision & Sequence Evaluation Summary (Mean ± Sample Std, `ddof=1`)
| Model Pipeline | Parameters | Primary Benchmark Metric | Secondary Verification Metric | Inference Latency [Median (IQR)] | Energy (Wh) |
|:---|:---:|:---|:---|:---:|:---:|
| **U-Net Denoising AE** ($\sigma=0.15$) | $3.87\text{ M}$ | **30.70 ± 0.06 dB** (+8.13 dB) | SSIM: **0.9160 ± 0.0006** (MSE: `0.000852`) | **5.93 (0.95) ms** | $6.89 \pm 0.37$ |
| **Spatial β-VAE** ($64\times 8\times 8$) | $3.75\text{ M}$ | **33.29 ± 0.85 dB** (Clean) | SSIM: **0.9724 ± 0.0026** (KL: $45.44$) | **7.01 (1.43) ms** | $7.48 \pm 1.20$ |
| **ResNet-18 Probe** (30 Classes) | $11.19\text{ M}$ | **96.73% Test Acc** ($96.14\%$ Val) | Macro F1: **0.9659** | — | $9.90$ (1 run) |
| **Projection cDCGAN** (EMA) | $15.80\text{ M}$ | KID: $0.1294 \pm 0.0132$ | FID: $222.82 \pm 5.61$ · Probe: $15.91\%$ | **3.71 (1.40) ms** | $62.75 \pm 0.06$ |
| **Cond. DDPM / DDIM-50** (FP32) | $2.80\text{ M}$ | KID: **0.1002 ± 0.0005** | FID: **163.47 ± 1.09** · Probe: **18.60%** | **656.24 (75.00) ms** | $94.71 \pm 13.10$ |
| **CharLSTM (1L)** (Planning Text) | $0.42\text{ M}$ | Cross-Entropy: **0.0914 ± 0.0011** | Perplexity: **1.096 ± 0.001** | — | $0.11 \pm 0.02$ |
| **MiniGPT (4L)** (Planning Text) | $3.23\text{ M}$ | Cross-Entropy: $0.1071 \pm 0.0013$ | Perplexity: $1.113 \pm 0.001$ | — | $0.72 \pm 0.02$ |

---

## 🌿 Computational Efficiency & Green AI Audit

Continuous NVML hardware telemetry was sampled at `0.5s` intervals strictly sequentially on a single consumer laptop GPU (**NVIDIA GeForce RTX 4050 Laptop GPU, 6 GB VRAM, 50 W TGP**):

| Model Architecture | Budget | Wall-Clock Time (min) | Mean Active Power (W) | Energy Consumed (Wh) | Carbon Emissions (per Run)$^\dagger$ |
|:---|:---:|:---:|:---:|:---:|:---:|
| **U-Net Denoising AE** | 100 epochs | $9.39 \pm 0.29$ | $44.02 \pm 1.06$ | $6.89 \pm 0.37$ | $4.88\,\text{gCO}_2\text{e}$ |
| **Spatial $\beta$-VAE** | 100 epochs | $10.93 \pm 1.82$ | $41.10 \pm 0.25$ | $7.48 \pm 1.20$ | $5.30\,\text{gCO}_2\text{e}$ |
| **Projection cDCGAN** | 100 epochs | $76.43 \pm 0.53$ | $49.26 \pm 0.36$ | $62.75 \pm 0.06$ | $44.43\,\text{gCO}_2\text{e}$ |
| **Conditional DDPM / DDIM-50** | 100 epochs | $136.38 \pm 26.58$ | $41.95 \pm 2.23$ | $94.71 \pm 13.10$ | $67.05\,\text{gCO}_2\text{e}$ |
| **CharLSTM (1L)** | 1k steps | $0.53 \pm 0.18$ | $13.78 \pm 6.18$ | $0.11 \pm 0.02$ | $0.08\,\text{gCO}_2\text{e}$ |
| **MiniGPT (4L)** | 1k steps | $0.91 \pm 0.06$ | $47.26 \pm 1.37$ | $0.72 \pm 0.02$ | $0.51\,\text{gCO}_2\text{e}$ |
| **ResNet-18 Evaluation Probe** | 50 epochs (1 run) | $23.13$ | $25.67$ | $9.90$ | $7.01\,\text{gCO}_2\text{e}$ |
| **Single-Seed Full Suite** | **1-Seed Sum + Probe** | **$257.70\text{ min}$** | **$50\text{ W TGP}$** | **$182.56\text{ Wh}$ (`0.183 kWh`)** | **$129.3\,\text{gCO}_2\text{e}$** |
| **Full 3-Seed Benchmark** | **Seeds 42/43/44 + Probe** | **$726.84\text{ min}$** | **$50\text{ W TGP}$** | **$527.88\text{ Wh}$ (`0.528 kWh`)** | **$373.7\,\text{gCO}_2\text{e}$** |

*($^\dagger$Mean ± sample std (`ddof=1`) across 3 seeds (`42, 43, 44`). Carbon emissions computed using the Central Electricity Authority national grid average factor of $0.708\,\text{kg CO}_2/\text{kWh} = 0.708\,\text{gCO}_2\text{e}/\text{Wh}$).*

---

## 📂 Repository Layout

```text
UrbanGenAI/
├── backend/                      # FastAPI inference & evaluation backend (zero fallbacks)
│   ├── models/                   # PyTorch architectures (AE, VAE, ResNet-18, cDCGAN, DDPM, MiniGPT)
│   ├── corpus/                   # Statutory municipal urban planning corpus
│   ├── api.py                    # REST API loading outputs/aid_results/*.pth & outputs/gpt/model.pth
│   ├── dataset.py                # Dataset loaders (AID & UCMerced)
│   ├── splits.py                 # Deterministic class-stratified splits (AID 30-class & UCMerced)
│   ├── sustainability.py         # Glass-box microclimate, hydrology, solar, carbon & SDG 11 decision provenance
│   └── security.py               # API key auth, rate limiting & middleware
├── frontend/                     # React / TypeScript / Vite UI (strictly connected to live API)
│   └── src/                      # UI pages, UrbanPlanReport.tsx, live benchmark views, API client
├── tests/                        # Standardized E2E integration & stress test suite
│   └── test_urbangenai_e2e.py    # FastAPI TestClient suite covering all 6 real models & planner
├── scratch/                      # Reproducible AID benchmark, latency & verification suite
│   ├── run_full_aid_benchmark.py # Sequential 3-seed AID training & continuous NVML logging
│   ├── bench_latency_aid.py      # Standalone idle-GPU batch=1 latency benchmark (median/IQR)
│   ├── verify_real_inference.py  # Zero-mock end-to-end checkpoint & API verification proof
│   └── build_aid_vector_figs.py  # Vector PDF figure generator for the IEEE paper
├── docs/                         # Paper source, complete history & governance documentation
│   ├── PROJECT_HISTORY_AND_CHANGELOG.md # Complete chronological log, decisions & commit history
│   ├── IEEE_Conference_Paper.tex # Identical mirror of paper_package/main.tex
│   ├── MODEL_CARD.md             # Model cards & evaluation protocols
│   ├── ETHICS.md / PRIVACY.md    # Governance & data sovereignty safeguards
│   └── figures/                  # 3 publication-ready vector PDF figures
├── paper_package/                # Self-contained IEEE Overleaf submission package
│   ├── main.tex                  # Double-column IEEE source (6 pages, 0 Overfull boxes)
│   ├── main.pdf                  # Compiled 6-page IEEE camera-ready PDF
│   ├── UrbanGenAI_Paper_Overleaf.zip # Ready-to-upload Overleaf archive (POSIX paths)
│   └── figures/                  # 3 vector PDF figures (pipeline, Fig. 2 manifold, Fig. 3 synthesis)
├── archive/                      # Legacy presentations, old submissions, external docs & tools
└── outputs/
    ├── aid_results/              # Verified AID 3-seed checkpoints, JSON summaries & sample grids
    ├── gpt/                      # Trained MiniGPT checkpoint (model.pth) & meta.json
    └── splits/                   # Deterministic aid_seed42.json manifest (7,000 / 1,502 / 1,498)
```

---

## 🚀 Quickstart & Installation

### Prerequisites
- **Python**: 3.10 or newer
- **Node.js**: v18.0 or newer (npm included)
- **CUDA-compatible GPU**: Recommended (e.g., RTX 3050/4050+), though CPU execution is supported for inference.
- **Git LFS**: Required to clone model weights.

### 1. Clone Repository & Pull Checkpoints
```bash
git clone https://github.com/AbhayBhise/Urban-GenAI.git
cd Urban-GenAI
git lfs install
git lfs pull
```

### 2. Backend Setup
Create and activate a virtual environment:
```bash
# Windows PowerShell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r backend\requirements.txt

# Linux / macOS
python3 -m venv .venv
source .venv/bin/activate
pip install -r backend/requirements.txt
```

Start the FastAPI REST backend:
```bash
cd backend
python api.py
```
*The API will start at `http://127.0.0.1:8000` (interactive documentation available at `/docs`).*

### 3. Frontend Setup
In a separate terminal:
```bash
cd frontend
npm install
npm run dev
```
*Open `http://localhost:5173` in your browser.*

### 4. Live Model Usage & Verified Checkpoints

| Model | Purpose | API Endpoint | Active Checkpoint |
| :--- | :--- | :--- | :--- |
| **U-Net Denoising AE** (`DenoisingAE`) | Cleans noisy/grainy AID tiles (`128×128`) and reports live MSE & PSNR | `POST /infer/ae` | `outputs/aid_results/ae_best_seed42.pth` |
| **Spatial β-VAE** (`VAE`) | Reconstructs `128×128` tiles, computes live KL/z-score anomalies & latent morphing | `POST /infer/vae`, `/infer/vae/interpolate`, `/generate/vae/random` | `outputs/aid_results/vae_best_seed42.pth` |
| **ResNet-18 Probe** (`UrbanClassifier`) | Classifies 30 AID scene categories (`224×224`, ImageNet norm) | `POST /infer/classifier` | `outputs/aid_results/probe_resnet18.pth` |
| **Projection cDCGAN** (`Generator`) | Synthesizes 30-class `128×128` aerial tiles using EMA generator weights | `POST /infer/gan`, `GET /infer/gan/grid` | `outputs/aid_results/gan_best_ema_seed42.pth` |
| **Conditional DDPM** (`DDPM` / `DDIM-50`) | Generates `128×128` 30-class aerial tiles in **pure FP32** (50 DDIM steps, `x0` clamped) | `POST /infer/diffusion` | `outputs/aid_results/ddpm_best_seed42.pth` |
| **Urban Plan MiniGPT** (`MiniGPT`) | Autoregressively drafts sustainability directives from Pune ward stats | `POST /generate/plan` | `outputs/gpt/model.pth` |
| **AID Benchmark Contract** | Serves live verified multi-seed JSONs directly from disk | `GET /aid/benchmark` | `outputs/aid_results/*.json` |

---

## 🔬 Reproducibility: Training, Benchmarking & Zero-Mock Verification

### 1. Reproducing 3-Seed AID Training & Telemetry
Ensure the **Aerial Image Dataset (AID)** (30 classes, 10,000 `.jpg` tiles) is extracted under `data/AID/<ClassName>/*.jpg` and use the deterministic split `outputs/splits/aid_seed42.json`:
```bash
# 1. Run full sequential 3-seed AID vision benchmark (100 epochs, NVML logging)
python scratch/run_full_aid_benchmark.py --model all

# 2. Run standalone idle-GPU latency benchmark (50 warmup, 500/100 timed runs, batch size 1)
python scratch/bench_latency_aid.py
```

### 2. Reproducing Text Sequence Training
```bash
cd backend
python train_gpt.py
```

### 3. Zero-Mock Live Inference Proof
To verify all 6 production `.pth` checkpoints load real weights (file size, parameter count, L2 norm), execute genuine `torch.no_grad()` forward passes on held-out AID test tiles & prompts, and confirm FastAPI routes operate with zero fallbacks:
```bash
python scratch/verify_real_inference.py
```

### 4. Standardized End-to-End Suite & Glass-Box Urban Planning Report
Run the full FastAPI `TestClient` suite verifying all 6 models, invalid-class/upload guards, and the Glass-Box Sustainable Urban Planning engine (`MSI` breakdown, land-budget feasibility, UN SDG 11 alignment, and live AID vision audit):
```bash
python -m unittest tests/test_urbangenai_e2e.py -v
```
For the complete chronological project history, commit log, and architectural decisions, see [`docs/PROJECT_HISTORY_AND_CHANGELOG.md`](docs/PROJECT_HISTORY_AND_CHANGELOG.md).

---

## 📄 Research Publication & Overleaf Package

The accompanying 6-page research paper is formatted in standard **IEEE double-column conference format** (`0` Overfull boxes) and cites **36 peer-reviewed references** arranged in strict ascending order `[1]` through `[36]`, with **3 vector PDF figures**:

- **Primary TeX Source**: [`paper_package/main.tex`](paper_package/main.tex)
- **Mirrored TeX Source**: [`docs/IEEE_Conference_Paper.tex`](docs/IEEE_Conference_Paper.tex)
- **Compiled Camera-Ready PDF**: [`paper_package/main.pdf`](paper_package/main.pdf)
- **1-Click Overleaf Zip**: [`paper_package/UrbanGenAI_Paper_Overleaf.zip`](paper_package/UrbanGenAI_Paper_Overleaf.zip)

### How to Compile in Overleaf
1. Go to [Overleaf](https://www.overleaf.com/).
2. Click **New Project** $\to$ **Upload Project**.
3. Select `paper_package/UrbanGenAI_Paper_Overleaf.zip`.
4. Click **Recompile** (uses `main.tex` and all 3 bundled vector PDF figures in `figures/`).

---

## 🛡️ Ethical Governance & Safeguards

Urban spatial interventions directly impact civic livelihood, infrastructure equity, and environmental resilience. UrbanGen AI is bound by three strict governance principles:

1. **Human-in-the-Loop Advisory**: UrbanGen AI is strictly an assistive drafting copilot. Automated zoning reclassification or regulatory enforcement without certified human urban planner validation is strictly prohibited.
2. **Domain Shift Awareness**: Models trained on Western aerial imagery exhibit distributional shift when applied to Global South topologies (e.g., informal settlements in Pune, India). The system surfaces explicit confidence intervals and regional drift advisories.
3. **Institutional Data Sovereignty**: By executing entirely on-premise on edge workstations (NVIDIA RTX 4050 6 GB), municipal GIS layers and high-resolution aerial datasets are protected against third-party telemetry and cloud exfiltration.

---

## 👥 Authors & Academic Affiliation

**UrbanGen AI** was developed at **MIT Academy of Engineering (MITAOE)**, Alandi, Pune, Maharashtra, India:

- **Abhay Bhise** (`bhiseabhay890@gmail.com`) — *Department of Computer Engineering, MIT Academy of Engineering*
- **Disha Satpute** (`dishasatpute44@gmail.com`) — *Department of Computer Engineering, MIT Academy of Engineering*
- **Vaishnavi Phad** (`phadvaishnavi1905@gmail.com`) — *Department of Computer Engineering, MIT Academy of Engineering*
- **Vedant Ingle** (`vedantingle05@gmail.com`) — *Department of Computer Engineering, MIT Academy of Engineering*
- **Prof. Savita Mane** (`savita.mane@mitaoe.ac.in`) — *Faculty Advisor, MIT Academy of Engineering*
- **Prof. Pramod D. Ganjewar** (`pdganjewar@mitaoe.ac.in`) — *Faculty Advisor, MIT Academy of Engineering*

---

## 📜 License

This work is protected under the proprietary All Rights Reserved terms specified in [`LICENSE`](LICENSE). Academic inspection is permitted; redistribution, unauthorized modification, commercialization, or misattribution is prohibited without prior written permission.
