import os
import shutil
import huggingface_hub
from pathlib import Path

ROOT = Path(__file__).resolve().parent
DEPLOY_DIR = ROOT / "hf_space_deploy"
if DEPLOY_DIR.exists():
    shutil.rmtree(DEPLOY_DIR)
DEPLOY_DIR.mkdir(parents=True, exist_ok=True)

# 1. Prepare README.md for Docker Space (Streamlit on HF Spaces)
readme_content = """---
title: UrbanGen AI
emoji: 🛰️
colorFrom: blue
colorTo: indigo
sdk: docker
app_port: 7860
pinned: false
license: mit
---

# 🛰️ UrbanGen AI: Generative Intelligence Platform
A Multi-Model Generative Framework for Satellite Imagery Processing, Land-Use Analytics, and Sustainable Urban Planning.

**MIT Academy of Engineering, Pune (Affiliated to SPPU)**
Department of Computer Engineering | Course: Generative Artificial Intelligence (Academic Year 2026-2027)

### Group Members:
- **Abhay Bhise** (Exam Seat No: 202402040016)
- **Disha Satpute** (Exam Seat No: 202402040019)
- **Vaishnavi Phad** (Exam Seat No: 202402040006)
- **Vedant Ingle** (Exam Seat No: 202402040031)

**Guided by:** Dr. Savita Mane
"""

with open(DEPLOY_DIR / "README.md", "w", encoding="utf-8") as f:
    f.write(readme_content)

# 2. Prepare Dockerfile for Streamlit
dockerfile_content = """FROM python:3.10-slim

WORKDIR /app

RUN apt-get update && apt-get install -y --no-install-recommends \\
    build-essential \\
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

EXPOSE 7860

CMD ["streamlit", "run", "app.py", "--server.port=7860", "--server.address=0.0.0.0", "--server.enableCORS=false", "--server.enableXsrfProtection=false"]
"""

with open(DEPLOY_DIR / "Dockerfile", "w", encoding="utf-8") as f:
    f.write(dockerfile_content)

# 3. Prepare requirements.txt
reqs_content = """torch
torchvision
streamlit
pillow
numpy
"""
with open(DEPLOY_DIR / "requirements.txt", "w", encoding="utf-8") as f:
    f.write(reqs_content)

# 4. Copy app.py (adapted from streamlit_app.py)
with open(ROOT / "streamlit_app.py", "r", encoding="utf-8") as f:
    app_code = f.read()

app_code = app_code.replace('ROOT / "backend"', 'ROOT')
with open(DEPLOY_DIR / "app.py", "w", encoding="utf-8") as f:
    f.write(app_code)

# 5. Copy models
models_dir = DEPLOY_DIR / "models"
models_dir.mkdir(parents=True, exist_ok=True)
for mod in ["autoencoder.py", "vae.py", "gpt.py"]:
    shutil.copy2(ROOT / "backend" / "models" / mod, models_dir / mod)
(models_dir / "__init__.py").touch()

# 6. Copy outputs needed for evaluation
out_deploy = DEPLOY_DIR / "outputs"
out_deploy.mkdir(parents=True, exist_ok=True)

# Probes
for probe in ["probe_agricultural.jpg", "probe_buildings.jpg", "probe_forest.jpg", "probe_harbor.jpg"]:
    p_src = ROOT / "outputs" / probe
    if p_src.exists():
        shutil.copy2(p_src, out_deploy / probe)

# Model weights
for sub in ["ae", "vae", "gpt"]:
    s_dir = out_deploy / sub
    s_dir.mkdir(parents=True, exist_ok=True)
    m_src = ROOT / "outputs" / sub / "model.pth"
    if m_src.exists():
        shutil.copy2(m_src, s_dir / "model.pth")
    if sub == "gpt":
        meta_src = ROOT / "outputs" / "gpt" / "meta.json"
        if meta_src.exists():
            shutil.copy2(meta_src, s_dir / "meta.json")

# Logo
fig_deploy = DEPLOY_DIR / "report" / "figures"
fig_deploy.mkdir(parents=True, exist_ok=True)
logo_src = ROOT / "report" / "figures" / "mit_aoe_logo.png"
if logo_src.exists():
    shutil.copy2(logo_src, fig_deploy / "mit_aoe_logo.png")

print(f"Staged files in {DEPLOY_DIR} successfully!")

# 7. Upload to Hugging Face
api = huggingface_hub.HfApi()
repo_id = "CBABHI/UrbanGen-AI"
print(f"Creating Space {repo_id} with Docker SDK...")
try:
    api.create_repo(repo_id=repo_id, repo_type="space", space_sdk="docker", exist_ok=True)
    print(f"Space {repo_id} created or verified!")
except Exception as e:
    print("create_repo note:", e)

print("Uploading files to Space...")
api.upload_folder(
    folder_path=str(DEPLOY_DIR),
    repo_id=repo_id,
    repo_type="space",
    commit_message="Deploy UrbanGen AI Streamlit app for MITAOE External Examination"
)
print(f"\n=======================================================")
print(f"SUCCESS! Hugging Face Space is live at:")
print(f"https://huggingface.co/spaces/{repo_id}")
print(f"=======================================================\n")
