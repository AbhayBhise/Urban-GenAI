# Contributing to UrbanGen AI 🏙️

Welcome to **UrbanGen AI**! We welcome academic and open-source contributions to our edge-deployable multi-model urban spatial analytics platform. This guide explains how to set up your development environment, run the multi-model pipeline, and contribute effectively.

---

## 🚀 Quick Setup

### Prerequisites
- **Python**: 3.10+
- **Node.js**: 18+ (with npm)
- **Git & Git LFS**: Required for repository cloning and checkpoint management
- **GPU (Recommended)**: NVIDIA CUDA GPU (e.g. RTX 3050/4050+) for model training and high-throughput inference; CPU execution supported for testing.

### 1. Clone & Branch
```bash
git clone https://github.com/AbhayBhise/Urban-GenAI.git
cd Urban-GenAI
git lfs install
git lfs pull
git checkout -b feature/your-feature-name
```

### 2. Backend Environment
```bash
python -m venv .venv

# Windows PowerShell
.\.venv\Scripts\Activate.ps1
pip install -r backend\requirements.txt

# Linux / macOS
source .venv/bin/activate
pip install -r backend/requirements.txt
```

### 3. Frontend Environment
```bash
cd frontend
npm install
npm run dev       # Starts local development server at http://localhost:5173
```

### 4. Start the FastAPI REST Backend
```bash
cd backend
python api.py     # Listens at http://127.0.0.1:8000 (OpenAPI docs at /docs)
```

---

## 🤖 The 6 Core Model Checkpoints (`AID 30-Class`)

All vision checkpoints were trained under the standardized **100-epoch × 3-seed AID protocol** (plus a 50-epoch ResNet-18 probe and 1,000-step MiniGPT Transformer):

| Pipeline Route | Model Family | Primary Checkpoint |
|:---|:---|:---|
| `/infer/ae` | U-Net Denoising Autoencoder (`30.70 dB` PSNR) | `outputs/aid_results/ae_best_seed42.pth` |
| `/infer/vae` | Spatial $\beta$-VAE (`33.29 dB` PSNR, AUROC `0.6340`) | `outputs/aid_results/vae_best_seed42.pth` |
| `/infer/classifier` | ResNet-18 30-Class Land Probe (`96.73%` test acc) | `outputs/aid_results/probe_resnet18.pth` |
| `/infer/gan` | Projection Class-Conditional DCGAN (`FID 222.82`) | `outputs/aid_results/gan_best_ema_seed42.pth` |
| `/infer/diffusion` | Conditional DDPM / DDIM-50 (`FID 163.47`) | `outputs/aid_results/ddpm_best_seed42.pth` |
| `/generate/plan` | MiniGPT Planning Transformer (`PPL 1.1131`, 1k steps) | `outputs/gpt/model.pth` |

---

## 🔬 Dataset Structure (`AID 30-Class` + `Pune OSM`)

To re-train or benchmark vision models:
1. Place the Aerial Image Dataset (30 classes, 10,000 `.jpg` tiles) under `data/AID/<ClassName>/*.jpg`.
2. Municipal spatial vectors for Pune (`buildings`, `landuse`, `natural`, `places`, `roads`, `waterways`) reside in `pune_datasets/`.
```text
UrbanGenAI/
├── data/AID/<ClassName>/*.jpg    # 30 AID scene classes (7,000 / 1,502 / 1,498 split)
├── pune_datasets/                # Pune OpenStreetMap GIS shapefiles (9 analyzed wards)
└── outputs/
    ├── aid_results/              # 3-seed checkpoints, JSON summaries & latency logs
    └── gpt/                      # Trained MiniGPT model.pth, meta.json & history.json
```

---

## 📁 Repository Directory Structure

```text
UrbanGenAI/
├── backend/                  # FastAPI service, models, and training routines
├── frontend/                 # React / Vite / Tailwind web dashboard
├── docs/                     # IEEE paper source, figures, and governance docs
├── paper_package/            # Overleaf-ready submission archive and asset manifest
├── outputs/                  # Trained checkpoints, histories, and evaluation logs
├── scripts/                  # Packaging, slide building, and organization tools
├── archive/                  # Archived presentations, logs, and scratch assets
├── tests/                    # Automated API, sustainability & E2E tests
├── HOW_TO_RUN.md             # Local startup instructions
└── README.md                 # Primary project overview
```

---

## 🧪 Testing & Verification

Before submitting pull requests, run:

```bash
# Verify backend syntax
cd backend
python -m py_compile api.py dataset.py evaluate.py

# Verify frontend production build
cd ../frontend
npm run build

# Package research paper and verify asset sync
cd ..
python scripts/package_paper.py
```

---

## 📝 Commit Conventions

We follow Conventional Commits:
- `feat:` New features or pipeline modules
- `fix:` Bug fixes or metric adjustments
- `docs:` Documentation or paper updates
- `refactor:` Code improvements without behavioral changes
- `chore:` Repository maintenance, dependency updates
