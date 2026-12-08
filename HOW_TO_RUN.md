# UrbanGen AI — Local Startup Guide

This guide starts the local, checkpoint-backed demonstration system. It uses the pre-trained checkpoints in `outputs/` and does not require re-training.

---

## 1. Prerequisites
- **Python**: 3.10 or newer
- **Node.js**: v18.0 or newer (with npm)
- **Git & Git LFS**: Required for repository and checkpoint retrieval
- **GPU**: NVIDIA CUDA GPU (e.g. RTX 3050/4050+) recommended for faster inference; CPU execution is supported.

---

## 2. Clone Repository & Download Checkpoints

```bash
git clone https://github.com/AbhayBhise/Urban-GenAI.git
cd Urban-GenAI
git lfs install
git lfs pull
```

---

## 3. Backend Setup

Create and activate a Python virtual environment:

### Windows PowerShell
```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r backend\requirements.txt
```

### Linux / macOS
```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r backend/requirements.txt
```

Start the FastAPI service:
```bash
cd backend
python api.py
```

The API starts on `http://127.0.0.1:8000`. You can inspect the interactive OpenAPI Swagger docs at `http://127.0.0.1:8000/docs`.

---

## 4. Frontend Setup

In a second terminal window:

```bash
cd frontend
npm install
npm run dev
```

Open your browser at `http://localhost:5173`.

By default, the frontend connects to `http://127.0.0.1:8000`. If running on a remote host, configure `frontend/.env.local`:
```text
VITE_API_URL=http://<your-host-ip>:8000
```

---

## 5. Optional: Dataset Setup & Training

The **30-class Aerial Image Dataset (AID)** (10,000 aerial tiles, resized to $128 \times 128$ RGB) and **Pune OSM GIS shapefiles** (`pune_datasets/`) power the live application and benchmark scripts:

1. Extract AID under `data/AID/<ClassName>/*.jpg` (`7,000 train / 1,502 val / 1,498 test` via `outputs/splits/aid_seed42.json`).
2. Run the reproducible 3-seed AID vision benchmark (`outputs/aid_results/*.json`):
   ```bash
   python scratch/run_full_aid_benchmark.py --model all
   python scratch/bench_latency_aid.py
   ```
3. Train or inspect MiniGPT policy sequence modeling (`outputs/gpt/model.pth`):
   ```bash
   cd backend
   python train_gpt.py
   ```
4. Verify live checkpoints and FastAPI E2E routes with zero mocks:
   ```bash
   python scratch/verify_real_inference.py
   python -m unittest tests/test_urbangenai_e2e.py -v
   ```

---

## 6. Research Paper & Overleaf Archive

The full IEEE conference paper and assets are in:
- TeX Source: [`docs/IEEE_Conference_Paper.tex`](docs/IEEE_Conference_Paper.tex)
- 1-Click Overleaf Zip: [`paper_package/UrbanGenAI_Paper_Overleaf.zip`](paper_package/UrbanGenAI_Paper_Overleaf.zip)
