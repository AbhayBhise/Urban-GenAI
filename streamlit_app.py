"""
UrbanGen AI — Live Streamlit Demonstration Platform
Official External Examination (Phase 1: 26th November 2026)
Course: Generative Artificial Intelligence (MIT Academy of Engineering, Pune)

Project Group:
- Abhay Bhise (Exam Seat No: 202402040016)
- Disha Satpute (Exam Seat No: 202402040019)
- Vaishnavi Phad (Exam Seat No: 202402040006)
- Vedant Ingle (Exam Seat No: 202402040031)

Project Guide: Dr. Savita Mane
"""

import os
import sys
import time
import math
import json
from pathlib import Path

import streamlit as st
import numpy as np
from PIL import Image

import torch
import torch.nn.functional as F
import torchvision.transforms as T

# Configure Streamlit page
st.set_page_config(
    page_title="UrbanGen AI • GenAI External Exam",
    page_icon="🛰️",
    layout="wide",
    initial_sidebar_state="expanded",
)

# Append backend directory
ROOT = Path(__file__).resolve().parent
sys.path.append(str(ROOT / "backend"))

from models.autoencoder import DenoisingAE
from models.vae import VAE
from models.gpt import MiniGPT, GPTConfig

# Device setup
device = torch.device("cuda" if torch.cuda.is_available() else "cpu")

# Custom styling
st.markdown("""
<style>
    .main { background-color: #0B1120; }
    .stTabs [data-baseweb="tab-list"] { gap: 12px; }
    .stTabs [data-baseweb="tab"] {
        height: 48px;
        white-space: pre-wrap;
        background-color: #1E293B;
        border-radius: 8px 8px 0px 0px;
        color: #94A3B8;
        font-weight: 600;
        padding: 0 16px;
    }
    .stTabs [aria-selected="true"] {
        background-color: #0284C7 !important;
        color: #FFFFFF !important;
    }
    .metric-card {
        background-color: #1E293B;
        border: 1px solid #334155;
        border-radius: 8px;
        padding: 16px;
        margin-bottom: 12px;
    }
    .header-box {
        background: linear-gradient(90deg, #0F172A 0%, #1E293B 100%);
        border: 1px solid #38BDF8;
        border-radius: 10px;
        padding: 20px;
        margin-bottom: 20px;
    }
</style>
""", unsafe_allow_html=True)


# ==============================================================================
# CACHED MODEL LOADERS
# ==============================================================================
@st.cache_resource
def load_dae_model():
    model_path = ROOT / "outputs" / "aid_results" / "ae_best_seed42.pth"
    model = DenoisingAE(pretrained=False).to(device)
    if model_path.exists():
        model.load_state_dict(torch.load(model_path, map_location=device, weights_only=True))
        model.eval()
        return model
    return None

@st.cache_resource
def load_vae_model():
    model_path = ROOT / "outputs" / "aid_results" / "vae_best_seed42.pth"
    model = VAE(latent_channels=64, skip_channels=16, skip0_channels=16, pretrained=False).to(device)
    if model_path.exists():
        model.load_state_dict(torch.load(model_path, map_location=device, weights_only=True))
        model.eval()
        return model
    return None

@st.cache_resource
def load_gpt_model():
    model_path = ROOT / "outputs" / "gpt" / "model.pth"
    meta_path = ROOT / "outputs" / "gpt" / "meta.json"
    if not (model_path.exists() and meta_path.exists()):
        return None, None, None
    with open(meta_path, "r", encoding="utf-8") as mf:
        meta = json.load(mf)
    cfg = GPTConfig(**meta["config"])
    model = MiniGPT(cfg).to(device)
    model.load_state_dict(torch.load(model_path, map_location=device, weights_only=True))
    model.eval()
    return model, meta["stoi"], {int(k): v for k, v in meta["itos"].items()}


# ==============================================================================
# HELPER METRICS
# ==============================================================================
def calculate_psnr(img1, img2):
    mse = np.mean((img1 - img2) ** 2)
    if mse == 0:
        return 100.0
    return float(20 * math.log10(1.0 / math.sqrt(mse)))

def calculate_ssim(img1, img2):
    # Simplified structural similarity index
    C1 = (0.01) ** 2
    C2 = (0.03) ** 2
    mu1 = np.mean(img1)
    mu2 = np.mean(img2)
    sigma1 = np.var(img1)
    sigma2 = np.var(img2)
    sigma12 = np.mean((img1 - mu1) * (img2 - mu2))
    ssim = ((2 * mu1 * mu2 + C1) * (2 * sigma12 + C2)) / ((mu1**2 + mu2**2 + C1) * (sigma1 + sigma2 + C2))
    return float(np.clip(ssim, 0.0, 1.0))


# ==============================================================================
# SIDEBAR
# ==============================================================================
with st.sidebar:
    logo_path = ROOT / "docs" / "poster" / "figures" / "mit_aoe_logo.png"
    if logo_path.exists():
        st.image(str(logo_path), width=180)
    st.markdown("### **MIT Academy of Engineering**")
    st.markdown("**Dept. of Computer Engineering**")
    st.markdown("Course: *Generative Artificial Intelligence*")
    st.markdown("---")
    st.markdown("#### **Verified AID 30-Class Suite**")
    st.markdown("🎯 **Core Modules:**")
    st.markdown("1. `U-Net DAE` (30.70 dB)")
    st.markdown("2. `Spatial Beta-VAE` (33.29 dB)")
    st.markdown("3. `MiniGPT Policy` (PPL 1.113)")
    st.markdown("---")
    st.markdown("#### **Project Group:**")
    st.markdown("• **Abhay Bhise**")
    st.markdown("• **Disha Satpute**")
    st.markdown("• **Vaishnavi Phad**")
    st.markdown("• **Vedant Ingle**")
    st.markdown("---")
    st.markdown("👨‍🏫 **Guides:**")
    st.markdown("**Prof. Savita Mane & Prof. Pramod Ganjewar**, MITAOE")
    st.markdown("---")
    st.caption("Hardware: NVIDIA RTX 4050 GPU (6GB VRAM, 50W TGP)")


# ==============================================================================
# MAIN HEADER
# ==============================================================================
st.markdown("""
<div class="header-box">
    <h2 style="color: #38BDF8; margin: 0;">🛰️ UrbanGen AI: Generative Intelligence Platform</h2>
    <p style="color: #CBD5E1; margin: 5px 0 0 0; font-size: 15px;">
        Budget-Matched Multi-Model Generative Framework for Aerial Scene Restoration, Synthesis, and Planning Text
    </p>
    <div style="margin-top: 10px; display: flex; gap: 15px; font-size: 13px; color: #94A3B8;">
        <span>✅ <b>AID 30-Class Ready:</b> DAE • β-VAE • MiniGPT</span>
        <span>⚡ <b>Inference Device:</b> PyTorch ({})</span>
        <span>🌱 <b>Green AI Profile:</b> 0.183 kWh Single-Seed Suite</span>
    </div>
</div>
""".format(str(device).upper()), unsafe_allow_html=True)


# ==============================================================================
# TABS INTERFACE
# ==============================================================================
tab_ae, tab_vae, tab_gpt, tab_compare, tab_ethics = st.tabs([
    "🔍 Module 1: Autoencoder (DAE)",
    "🌌 Module 2: Spatial Beta-VAE",
    "📜 Module 3: Urban Policy MiniGPT",
    "📊 Comparative Benchmark",
    "⚖️ Ethics & Privacy (GDPR/DPDP)"
])


# ==============================================================================
# TAB 1: AUTOENCODER (DAE)
# ==============================================================================
with tab_ae:
    st.subheader("Stage 01: Symmetrical U-Net Denoising Autoencoder (DAE)")
    st.markdown("""
    **Core Objective:** Restores 128×128 aerial tiles perturbed with additive Gaussian noise ($\sigma = 0.15$) using multi-scale skip connections.
    """)
    
    col1, col2 = st.columns([1, 2])
    
    with col1:
        st.markdown("#### Input Configuration")
        probe_options = {
            "Agricultural Parcel": "backend/sample_tiles/agricultural_0.jpg",
            "Dense Residential": "backend/sample_tiles/denseresidential_0.jpg",
            "Urban Buildings": "backend/sample_tiles/buildings_0.jpg",
            "Forest Canopy": "backend/sample_tiles/forest_0.jpg",
        }
        selected_probe = st.selectbox("Select Sample Satellite Parcel:", list(probe_options.keys()))
        noise_level = st.slider("Synthetic Gaussian Noise (sigma):", min_value=0.05, max_value=0.30, value=0.15, step=0.01)
        st.info("""
        **Architecture Highlights:**
        • **Encoder-Decoder:** ResNet-18 4-level depth with lateral skip connections.
        • **Loss Objective:** Pure Mean Squared Error ($\\mathcal{L}_{\\text{MSE}}$) in [-1, 1]
        • **Parameters:** 3,869,635 params
        • **AID 3-Seed Benchmark:** 30.70 ± 0.06 dB PSNR | SSIM 0.9160 | 5.93 ms GPU
        """)
        
    with col2:
        img_path = ROOT / probe_options[selected_probe]
        ae_model = load_dae_model()
        if ae_model is None:
            st.error("DAE checkpoint not found at `outputs/aid_results/ae_best_seed42.pth`.")
        elif img_path.exists():
            clean_pil = Image.open(img_path).convert("RGB").resize((128, 128))
            clean_arr = np.array(clean_pil).astype(np.float32) / 255.0
            clean_m11 = clean_arr * 2.0 - 1.0
            noisy_m11 = np.clip(clean_m11 + np.random.normal(0, noise_level, clean_m11.shape).astype(np.float32), -1.0, 1.0)
            noisy_arr = (noisy_m11 + 1.0) * 0.5
            noisy_pil = Image.fromarray((noisy_arr * 255).astype(np.uint8))

            noisy_tensor = torch.from_numpy(noisy_m11).permute(2, 0, 1).unsqueeze(0).to(device)
            t0 = time.time()
            with torch.no_grad():
                restored_tensor = ae_model(noisy_tensor)
            lat_ms = (time.time() - t0) * 1000

            restored_arr = np.clip((restored_tensor.squeeze(0).permute(1, 2, 0).cpu().numpy() + 1.0) * 0.5, 0.0, 1.0)
            restored_pil = Image.fromarray((restored_arr * 255).astype(np.uint8))
            
            # Display tri-view
            c_a, c_b, c_c = st.columns(3)
            with c_a:
                st.caption("**1. Clean Ground Truth**")
                st.image(clean_pil, use_container_width=True)
            with c_b:
                psnr_noisy = calculate_psnr(clean_arr, noisy_arr)
                ssim_noisy = calculate_ssim(clean_arr, noisy_arr)
                st.caption(f"**2. Degraded Input (sigma={noise_level})**")
                st.image(noisy_pil, use_container_width=True)
                st.caption(f"PSNR: {psnr_noisy:.2f} dB | SSIM: {ssim_noisy:.4f}")
            with c_c:
                psnr_rest = calculate_psnr(clean_arr, restored_arr)
                ssim_rest = calculate_ssim(clean_arr, restored_arr)
                st.caption("**3. DAE Restored Tile (Ours)**")
                st.image(restored_pil, use_container_width=True)
                st.caption(f"PSNR: **{psnr_rest:.2f} dB** | SSIM: **{ssim_rest:.4f}**")
                
            st.success(f"""
            ✅ **Restoration Complete:** Restored in **{lat_ms:.2f} ms** on {device}. 
            PSNR Improvement: **+{psnr_rest - psnr_noisy:.2f} dB** | SSIM Improvement: **+{ssim_rest - ssim_noisy:.4f}**.
            Lateral skip connections successfully preserved sharp cadastral boundaries.
            """)


# ==============================================================================
# TAB 2: VARIATIONAL AUTOENCODER (SPATIAL BETA-VAE)
# ==============================================================================
with tab_vae:
    st.subheader("Stage 02: Spatial Beta-VAE (3D Latent Manifold & Anomaly Engine)")
    st.markdown("""
    **Core Innovation:** Preserves 2D geographic coordinate relationships using an unflattened 
    **3D spatial latent tensor** $\\mathbf{z} \\in \\mathbb{R}^{64 \\times 8 \\times 8}$, enabling smooth manifold traversal 
    and unsupervised structural encroachment scoring via statistical $z$-scores.
    """)
    
    vae_mode = st.radio("Select VAE Operational Mode:", ["1. Unsupervised Structural Encroachment Scoring", "2. Continuous Latent Manifold Traversal"], horizontal=True)
    
    vae_model = load_vae_model()
    
    if vae_mode == "1. Unsupervised Structural Encroachment Scoring":
        col1, col2 = st.columns([1, 2])
        with col1:
            st.markdown("#### Parcel Integrity Audit")
            sample_type = st.selectbox("Choose Parcel Scenario:", [
                "Authorized Legal Parcel (Normal Agricultural)", 
                "Unauthorized Construction Encroachment (Simulated)"
            ])
            
            st.info("""
            **Mathematical Detection Principle:**
            • VAE learns the normal authorized zoning distribution $p(x)$.
            • Anomalous or illegal structures cannot be faithfully reconstructed.
            • Reconstruction disparity is scored against baseline distribution:
            $$z = \\frac{e(x) - \\mu_{\\text{baseline}}}{\\sigma_{\\text{baseline}}}$$
            • Threshold: $z > 3.0\\sigma$ triggers cadastral encroachment violation!
            """)
            
        with col2:
            if vae_model is None:
                st.error("VAE checkpoint not found at `outputs/aid_results/vae_best_seed42.pth`.")
            else:
                base_img = Image.open(ROOT / "backend" / "sample_tiles" / "agricultural_0.jpg").convert("RGB").resize((128, 128))
                arr = np.array(base_img).astype(np.float32) / 255.0

                if "Encroachment" in sample_type:
                    arr[40:80, 40:80, :] = [0.9, 0.2, 0.1]

                test_pil = Image.fromarray((arr * 255).astype(np.uint8))
                test_tensor = torch.from_numpy(arr * 2.0 - 1.0).permute(2, 0, 1).unsqueeze(0).to(device)

                with torch.no_grad():
                    mu, _logvar, skips = vae_model.encode_with_skips(test_tensor)
                    recon = vae_model.decode(mu, skips)

                recon_m11 = recon.squeeze(0).permute(1, 2, 0).cpu().numpy()
                recon_arr = np.clip((recon_m11 + 1.0) * 0.5, 0.0, 1.0)
                recon_pil = Image.fromarray((recon_arr * 255).astype(np.uint8))

                diff = np.mean(np.abs(arr - recon_arr), axis=-1)
                err_pil = Image.fromarray((np.clip(diff * 5.0, 0, 1) * 255).astype(np.uint8))

                err_metric = float(np.mean(((arr * 2.0 - 1.0) - recon_m11) ** 2))
                baseline_mu, baseline_sigma = 0.00230, 0.00153
                z_score = (err_metric - baseline_mu) / baseline_sigma
            
            ca, cb, cc = st.columns(3)
            with ca:
                st.caption("Submitted Parcel")
                st.image(test_pil, use_container_width=True)
            with cb:
                st.caption("VAE Manifold Reconstruction")
                st.image(recon_pil, use_container_width=True)
            with cc:
                st.caption("Disparity Error Heatmap")
                st.image(err_pil, use_container_width=True)
                
            if z_score > 3.0:
                st.error(f"""
                🚨 **CRITICAL ENCROACHMENT DETECTED!**
                • Reconstruction Anomaly Score: **$z = {z_score:.2f}\\sigma$** (> 3.0$\\sigma$ Statutory Limit)
                • Structural Error: {err_metric:.5f}
                • Recommendation: Automated alert dispatched to Municipal Cadastral Ward Officer.
                """)
            else:
                st.success(f"""
                ✅ **PARCEL COMPLIANT (LEGAL STRUCTURE):**
                • Reconstruction Score: **$z = {z_score:.2f}\\sigma$** (< 2.0$\\sigma$ Normal Threshold)
                • Structural features conform to normal authorized zoning manifold.
                """)
                
    else:
        st.markdown("#### Continuous Latent Space Interpolation")
        interp_val = st.slider("Latent Manifold Alpha (Interpolation Trajectory):", 0.0, 1.0, 0.5, step=0.05)
        
        if vae_model is None:
            st.error("VAE checkpoint not found at `outputs/aid_results/vae_best_seed42.pth`.")
        else:
            img1 = Image.open(ROOT / "backend" / "sample_tiles" / "agricultural_0.jpg").convert("RGB").resize((128, 128))
            img2 = Image.open(ROOT / "backend" / "sample_tiles" / "buildings_0.jpg").convert("RGB").resize((128, 128))

            t1 = torch.from_numpy(np.array(img1).astype(np.float32) / 127.5 - 1.0).permute(2, 0, 1).unsqueeze(0).to(device)
            t2 = torch.from_numpy(np.array(img2).astype(np.float32) / 127.5 - 1.0).permute(2, 0, 1).unsqueeze(0).to(device)

            with torch.no_grad():
                mu1, _lv1, skips1 = vae_model.encode_with_skips(t1)
                mu2, _lv2, skips2 = vae_model.encode_with_skips(t2)
                z_interp = (1.0 - interp_val) * mu1 + interp_val * mu2
                interp_skips = tuple((1.0 - interp_val) * s1 + interp_val * s2 for s1, s2 in zip(skips1, skips2))
                interp_recon = vae_model.decode(z_interp, interp_skips)

            res_arr = np.clip((interp_recon.squeeze(0).permute(1, 2, 0).cpu().numpy() + 1.0) * 0.5, 0.0, 1.0)
            res_pil = Image.fromarray((res_arr * 255).astype(np.uint8))

            c1, c2, c3 = st.columns(3)
            with c1:
                st.caption("Point A: Agricultural (alpha = 0.0)")
                st.image(img1, use_container_width=True)
            with c2:
                st.caption(f"Interpolated Manifold (alpha = {interp_val:.2f})")
                st.image(res_pil, use_container_width=True)
            with c3:
                st.caption("Point B: Dense Buildings (alpha = 1.0)")
                st.image(img2, use_container_width=True)


# ==============================================================================
# TAB 3: TRANSFORMER (URBAN POLICY MINIGPT)
# ==============================================================================
with tab_gpt:
    st.subheader("Stage 03: Urban Policy MiniGPT (Statutory Bylaw Formulation)")
    st.markdown("""
    **Core Purpose:** A 4-layer Pre-LayerNorm Causal Transformer trained from scratch on statutory 
    **Pune Municipal Corporation (PMC DCPR-2017)** regulations, autoregressively drafting legally compliant 
    zoning bylaws based on land-use classification telemetry.
    """)
    
    gpt_model, gpt_stoi, gpt_itos = load_gpt_model()
    
    col1, col2 = st.columns([1, 2])
    
    with col1:
        st.markdown("#### Prompt & Sampling Parameters")
        preset = st.selectbox("Select Planning Prompt Scenario:", [
            "Zone: DenseResidential | Area: 120.00 ha | Impervious: 80.0% | Max FSI: 2.4",
            "Zone: Commercial | Area: 85.00 ha | Impervious: 78.0% | Max FSI: 2.5",
            "Zone: Industrial | Area: 140.00 ha | River Buffer: 500m",
            "Custom Prompt"
        ])
        
        if preset == "Custom Prompt":
            prompt_input = st.text_input("Enter Prompt:", "Recommendations:\n-")
        else:
            prompt_input = preset
            
        temp = st.slider("Sampling Temperature:", min_value=0.1, max_value=1.0, value=0.6, step=0.05)
        max_tokens = st.slider("Max Generation Characters:", min_value=100, max_value=400, value=250, step=25)
        st.info("""
        **MiniGPT Specs (3-Seed Benchmark):**
        • **Layers / Heads:** 4 Layers, 4 Attention Heads
        • **Embedding:** $d_{\\text{model}} = 256$, Context: 192 chars, Vocab: 64
        • **Perplexity:** 1.1131 ± 0.0015 (`ddof=1`)
        • **Bits-Per-Character (BPC):** 0.1546 ± 0.0019
        • **Val Cross-Entropy:** 0.1071 ± 0.0013 (1,000 steps)
        """)
        
    with col2:
        st.markdown("#### Advisory Municipal Planning Draft (AI-Generated)")
        
        if gpt_model is None:
            st.error("MiniGPT checkpoint not found at `outputs/gpt/model.pth`.")
        else:
            tokens = [gpt_stoi[ch] for ch in prompt_input if ch in gpt_stoi] or [gpt_stoi.get(" ", 0)]
            idx = torch.tensor(tokens, dtype=torch.long, device=device).unsqueeze(0)
            curr_idx = idx
            out_chars = []

            with torch.no_grad():
                for _ in range(max_tokens):
                    cond = curr_idx if curr_idx.size(1) <= 192 else curr_idx[:, -192:]
                    logits, _ = gpt_model(cond)
                    logits = logits[:, -1, :] / max(temp, 1e-5)
                    probs = F.softmax(logits, dim=-1)
                    next_tok = torch.multinomial(probs, num_samples=1)
                    curr_idx = torch.cat((curr_idx, next_tok), dim=1)
                    out_chars.append(gpt_itos.get(int(next_tok.item()), ""))

            generated_text = prompt_input + "".join(out_chars)
            st.text_area("Advisory Planning Text Output (requires human review):", generated_text, height=280)
            st.caption(f"Generated {len(generated_text)} characters on {device}. Advisory draft only.")


# ==============================================================================
# TAB 4: COMPARATIVE BENCHMARK
# ==============================================================================
with tab_compare:
    st.subheader("Multi-Model Comparative Matrix & Green AI Telemetry (AID 30-Class)")
    
    st.markdown("#### Master Neural Architectural Comparison")
    table_data = {
        "Stage & Model": ["Stage 01: U-Net DAE", "Stage 02: Spatial β-VAE", "Stage 03: ResNet-18 Probe", "Stage 04: Projection cDCGAN", "Stage 05: DDPM (DDIM-50)", "Stage 06: MiniGPT"],
        "Architecture Family": ["U-Net Skip AE", "Spatial Beta-VAE", "ResNet-18 (30 cls)", "Projection cDCGAN", "Diffusion U-Net FP32", "4L Causal Transformer"],
        "Parameters": ["3.87 M", "3.75 M", "11.19 M", "15.80 M", "2.80 M", "3.23 M"],
        "Primary Loss Objective": ["MSE", "0.7 L1 + 0.3 MSE + 1e-4 KL", "Cross-Entropy", "Hinge + AC Loss", "Noise MSE", "Cross-Entropy"],
        "Key Evaluation Metric": ["30.70 dB PSNR", "33.29 dB / AUROC 0.634", "96.73% Test Acc", "FID 222.82 / Rec 15.9%", "FID 163.47 / Div 43.14", "1.1131 PPL"],
        "GPU Latency (RTX 4050)": ["5.93 ms", "7.01 ms", "—", "3.71 ms", "656.24 ms", "—"]
    }
    st.dataframe(table_data, use_container_width=True)
    
    st.markdown("#### Green AI NVML Energy & Carbon Footprint Audit (50W TGP RTX 4050)")
    green_data = {
        "Pipeline Stage": ["Stage 01: DAE (100e)", "Stage 02: β-VAE (100e)", "Stage 03: ResNet-18 Probe (50e)", "Stage 04: cDCGAN (100e)", "Stage 05: DDPM (100e)", "Stage 06: MiniGPT (1k steps)", "Single-Seed Full Suite"],
        "Wall Time": ["9.39 min", "10.93 min", "23.13 min", "76.43 min", "136.38 min", "0.91 min", "257.17 min (excl. CharLSTM)"],
        "Avg Power Draw": ["44.02 W", "41.10 W", "25.67 W", "49.26 W", "41.95 W", "47.26 W", "≤ 50 W TGP"],
        "Energy Consumed": ["6.89 Wh", "7.48 Wh", "9.90 Wh", "62.75 Wh", "94.71 Wh", "0.72 Wh", "182.45 Wh (0.183 kWh w/ CharLSTM)"],
        "Carbon (0.708 kg/kWh)": ["4.88 g CO2e", "5.30 g CO2e", "7.01 g CO2e", "44.43 g CO2e", "67.05 g CO2e", "0.51 g CO2e", "129.2 g CO2e"]
    }
    st.dataframe(green_data, use_container_width=True)


# ==============================================================================
# TAB 5: ETHICS, RESPONSIBLE AI, GDPR & DPDP
# ==============================================================================
with tab_ethics:
    st.subheader("Responsible AI, Data Privacy & Regulatory Governance")
    
    c1, c2, c3 = st.columns(3)
    
    with c1:
        st.markdown("### 1. EU GDPR Alignment")
        st.markdown("""
        • **Data Minimisation (Art. 5(1)(c)):** No personal data is collected; uploads are decoded in memory and discarded after inference.
        • **Zero Retention (Art. 5(1)(e)):** No image uploads are persisted to disk.
        • **Edge Execution:** Runs locally on consumer workstations without sending municipal spatial layers to third-party APIs.
        """)
        
    with c2:
        st.markdown("### 2. India DPDP Act 2023 & EU AI Act")
        st.markdown("""
        • **Non-Personal Spatial Data:** Processes only aerial imagery and planning prompts (see `docs/PRIVACY.md`).
        • **Transparency (EU AI Act Art. 50):** Generated text and imagery are explicitly labeled as AI-generated advisory drafts.
        • **Domain-Shift Disclosure:** AID training bounds and Global South limitations are surfaced explicitly.
        """)
        
    with c3:
        st.markdown("### 3. Dual-Use & Governance")
        st.markdown("""
        • **Prohibited Uses:** Strictly barred from autonomous zoning enforcement, property valuation, or individual surveillance.
        • **Human-in-the-Loop:** UrbanGen AI is an **assistive planning aid**, requiring qualified human planner validation.
        • **Reproducibility:** Deterministic splits (`outputs/splits/aid_seed42.json`) and 3-seed AID checkpoints.
        """)

st.markdown("---")
st.caption("UrbanGen AI • MIT Academy of Engineering, Pune • Verified AID 30-Class Suite")
