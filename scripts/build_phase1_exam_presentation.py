"""
Generate the Official External Examination Phase 1 Presentation (26th November 2026).
Course: Generative Artificial Intelligence
Department of Computer Engineering, MIT Academy of Engineering, Pune

Focus Modules:
1. Autoencoders (AE) - Denoising U-Net DAE
2. Variational Autoencoders (VAE) - Spatial 3D Beta-VAE & Anomaly Engine
3. Transformer-based Architectures - Urban Policy MiniGPT
"""

import os
from pathlib import Path
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE

ROOT = Path(__file__).resolve().parents[1]
OUT_FILE = ROOT / "UrbanGen_AI_External_Exam_Phase1_Presentation.pptx"
FIG_DIR = ROOT / "report" / "figures"

# Palette: MITAOE Academic / Tech Dark Navy & Crisp Cyan
BG_DARK = RGBColor(0x0A, 0x11, 0x28)       # Deep Space Navy
BG_CARD = RGBColor(0x13, 0x1F, 0x3D)       # Card Navy
PRIMARY = RGBColor(0x00, 0xD2, 0xC4)       # Radiant Cyan
SECONDARY = RGBColor(0x3B, 0x82, 0xF6)     # Tech Blue
ACCENT_GREEN = RGBColor(0x10, 0xB9, 0x81)  # Metric Green
ACCENT_AMBER = RGBColor(0xF5, 0x9E, 0x0B)  # Amber
TEXT_WHITE = RGBColor(0xFF, 0xFF, 0xFF)    # Pure White
TEXT_MUTED = RGBColor(0x94, 0xA3, 0xB8)    # Slate Muted
BORDER_COLOR = RGBColor(0x1E, 0x29, 0x3B)  # Subtle border

prs = Presentation()
prs.slide_width = Inches(13.333)
prs.slide_height = Inches(7.5)
blank_slide_layout = prs.slide_layouts[6]

def set_slide_background(slide):
    bg = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, 0, 0, Inches(13.333), Inches(7.5))
    bg.fill.solid()
    bg.fill.fore_color.rgb = BG_DARK
    bg.line.fill.background()
    return bg

def add_header(slide, title_text, category_text="URBANGEN AI • GENAI EXTERNAL EXAM (26 NOV 2026)"):
    # Header box
    tb = slide.shapes.add_textbox(Inches(0.8), Inches(0.4), Inches(11.7), Inches(0.9))
    tf = tb.text_frame
    tf.word_wrap = True
    tf.margin_left = tf.margin_top = tf.margin_right = tf.margin_bottom = 0
    
    p0 = tf.paragraphs[0]
    p0.text = category_text.upper()
    p0.font.size = Pt(11)
    p0.font.bold = True
    p0.font.color.rgb = PRIMARY
    
    p1 = tf.add_paragraph()
    p1.text = title_text
    p1.font.size = Pt(22)
    p1.font.bold = True
    p1.font.color.rgb = TEXT_WHITE
    p1.space_before = Pt(4)

def add_card(slide, left, top, width, height, title="", border_color=SECONDARY):
    card = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(left), Inches(top), Inches(width), Inches(height))
    card.fill.solid()
    card.fill.fore_color.rgb = BG_CARD
    card.line.color.rgb = border_color
    card.line.width = Pt(1.5)
    
    if title:
        tb = slide.shapes.add_textbox(Inches(left + 0.25), Inches(top + 0.2), Inches(width - 0.5), Inches(0.45))
        tf = tb.text_frame
        tf.word_wrap = True
        tf.margin_left = tf.margin_top = tf.margin_right = tf.margin_bottom = 0
        p = tf.paragraphs[0]
        p.text = title
        p.font.size = Pt(15)
        p.font.bold = True
        p.font.color.rgb = PRIMARY
    return card

# ==============================================================================
# SLIDE 1: TITLE SLIDE
# ==============================================================================
slide1 = prs.slides.add_slide(blank_slide_layout)
set_slide_background(slide1)

# MITAOE Logo
logo_path = FIG_DIR / "mit_aoe_logo.png"
if logo_path.exists():
    slide1.shapes.add_picture(str(logo_path), Inches(0.8), Inches(0.6), height=Inches(0.9))

tb = slide1.shapes.add_textbox(Inches(2.8), Inches(0.65), Inches(9.5), Inches(0.9))
tf = tb.text_frame
tf.word_wrap = True
p = tf.paragraphs[0]
p.text = "MIT ACADEMY OF ENGINEERING, PUNE"
p.font.size = Pt(16)
p.font.bold = True
p.font.color.rgb = TEXT_WHITE
p2 = tf.add_paragraph()
p2.text = "Department of Computer Engineering | Course: Generative Artificial Intelligence"
p2.font.size = Pt(12)
p2.font.color.rgb = PRIMARY

# Main Title Card
main_card = add_card(slide1, 0.8, 1.8, 11.733, 2.5, border_color=PRIMARY)
tb = slide1.shapes.add_textbox(Inches(1.2), Inches(2.0), Inches(10.9), Inches(2.1))
tf = tb.text_frame
tf.word_wrap = True
p0 = tf.paragraphs[0]
p0.text = "EXTERNAL EXAMINATION 1 • PHASE 1 DEFENSE (26 NOV 2026)"
p0.font.size = Pt(13)
p0.font.bold = True
p0.font.color.rgb = ACCENT_AMBER

p1 = tf.add_paragraph()
p1.text = "UrbanGen AI: Multi-Model Generative Framework for Satellite Imagery Processing, Land-Use Analytics, and Urban Planning"
p1.font.size = Pt(21)
p1.font.bold = True
p1.font.color.rgb = TEXT_WHITE
p1.space_before = Pt(6)

p2 = tf.add_paragraph()
p2.text = "Focus Modules: 1. Autoencoders (AE)  |  2. Variational Autoencoders (VAE)  |  3. Transformer-based Architectures"
p2.font.size = Pt(13)
p2.font.color.rgb = PRIMARY
p2.space_before = Pt(8)

# Details Cards
# Students Card
add_card(slide1, 0.8, 4.6, 6.8, 2.3, title="Project Group Members")
tb = slide1.shapes.add_textbox(Inches(1.1), Inches(5.15), Inches(6.2), Inches(1.6))
tf = tb.text_frame
tf.word_wrap = True
students = [
    ("Abhay Bhise", "Exam Seat No: 202402040016"),
    ("Disha Satpute", "Exam Seat No: 202402040019"),
    ("Vaishnavi Phad", "Exam Seat No: 202402040006"),
    ("Vedant Ingle", "Exam Seat No: 202402040031")
]
for name, seat in students:
    p = tf.add_paragraph() if tf.paragraphs[0].text else tf.paragraphs[0]
    p.text = f"•  {name}  —  {seat}"
    p.font.size = Pt(12)
    p.font.color.rgb = TEXT_WHITE
    p.space_before = Pt(4)

# Faculty Guide Card
add_card(slide1, 7.8, 4.6, 4.733, 2.3, title="Project Advisor & Evaluation")
tb = slide1.shapes.add_textbox(Inches(8.1), Inches(5.15), Inches(4.2), Inches(1.6))
tf = tb.text_frame
tf.word_wrap = True
p = tf.paragraphs[0]
p.text = "Project Guide:"
p.font.size = Pt(12)
p.font.color.rgb = TEXT_MUTED
p1 = tf.add_paragraph()
p1.text = "Dr. Savita Mane"
p1.font.size = Pt(16)
p1.font.bold = True
p1.font.color.rgb = TEXT_WHITE
p2 = tf.add_paragraph()
p2.text = "Department of Computer Engineering\nMITAOE, Alandi (D), Pune"
p2.font.size = Pt(11)
p2.font.color.rgb = PRIMARY
p2.space_before = Pt(4)


# ==============================================================================
# SLIDE 2: PROJECT OVERVIEW & MOTIVATION
# ==============================================================================
slide2 = prs.slides.add_slide(blank_slide_layout)
set_slide_background(slide2)
add_header(slide2, "Project Motivation & The Urban Planning Bottleneck")

# Card 1: Problem
add_card(slide2, 0.8, 1.5, 3.7, 5.4, title="1. Remote Sensing Noise", border_color=RGBColor(0xEF, 0x44, 0x44))
tb = slide2.shapes.add_textbox(Inches(1.0), Inches(2.2), Inches(3.3), Inches(4.5))
tf = tb.text_frame
tf.word_wrap = True
pts = [
    "Optical satellite rasters are severely degraded during atmospheric transit by aerosol optical haze, cloud shadows, and thermal sensor noise (PSNR drops to 22.60 dB).",
    "Degraded orthophotos cause automated urban feature extractors and cadastral boundary algorithms to fail.",
    "Requirement: Radiometric restoration that sharpens orthogonal structural parcel edges without blurring."
]
for pt in pts:
    p = tf.add_paragraph() if tf.paragraphs[0].text else tf.paragraphs[0]
    p.text = f"• {pt}"
    p.font.size = Pt(13)
    p.font.color.rgb = TEXT_WHITE
    p.space_before = Pt(10)

# Card 2: Encroachment
add_card(slide2, 4.8, 1.5, 3.7, 5.4, title="2. Spatial Encroachments", border_color=ACCENT_AMBER)
tb = slide2.shapes.add_textbox(Inches(5.0), Inches(2.2), Inches(3.3), Inches(4.5))
tf = tb.text_frame
tf.word_wrap = True
pts = [
    "Rapid peri-urban sprawl in Pune metropolitan region leads to illegal construction and unauthorized boundary modifications.",
    "Traditional surveys require on-site manual field inspection, taking weeks per ward and prone to omissions.",
    "Requirement: Unsupervised continuous latent anomaly detection capable of flagging parcel violations (>3-sigma) in under 30 ms."
]
for pt in pts:
    p = tf.add_paragraph() if tf.paragraphs[0].text else tf.paragraphs[0]
    p.text = f"• {pt}"
    p.font.size = Pt(13)
    p.font.color.rgb = TEXT_WHITE
    p.space_before = Pt(10)

# Card 3: Bylaw Compliance
add_card(slide2, 8.8, 1.5, 3.733, 5.4, title="3. Policy Formulations", border_color=PRIMARY)
tb = slide2.shapes.add_textbox(Inches(9.0), Inches(2.2), Inches(3.3), Inches(4.5))
tf = tb.text_frame
tf.word_wrap = True
pts = [
    "Translating visual satellite telemetry into statutory zoning compliance reports currently requires days of manual legal auditing.",
    "Town planners must reconcile complex bylaws: PMC DCPR-2017 FSI ratios, road setbacks, and environmental floodlines.",
    "Requirement: Dedicated domain-specific causal transformer (MiniGPT) trained from scratch to autoregressively synthesize statutory clauses."
]
for pt in pts:
    p = tf.add_paragraph() if tf.paragraphs[0].text else tf.paragraphs[0]
    p.text = f"• {pt}"
    p.font.size = Pt(13)
    p.font.color.rgb = TEXT_WHITE
    p.space_before = Pt(10)


# ==============================================================================
# SLIDE 3: UNIFIED 3-MODULE SYSTEM ARCHITECTURE
# ==============================================================================
slide3 = prs.slides.add_slide(blank_slide_layout)
set_slide_background(slide3)
add_header(slide3, "System Pipeline: Three Evaluated Modules Flow")

arch_path = FIG_DIR / "clean_project_architecture.jpg"
if arch_path.exists():
    slide3.shapes.add_picture(str(arch_path), Inches(0.8), Inches(1.5), width=Inches(6.8))

add_card(slide3, 7.8, 1.5, 4.733, 5.4, title="Inter-Module Data Synergy")
tb = slide3.shapes.add_textbox(Inches(8.05), Inches(2.1), Inches(4.2), Inches(4.6))
tf = tb.text_frame
tf.word_wrap = True
modules = [
    ("Stage 01: Denoising Autoencoder (DAE)", "Receives raw, aerosol-perturbed orthoimagery tile. Performs lateral skip denoising. Outputs crisp raster x_hat with 29.65 dB PSNR and 0.8649 SSIM."),
    ("Stage 02: Spatial Beta-VAE", "Ingests restored tile x_hat. Maps it into a continuous 3D latent tensor (64 x 8 x 8) that preserves 2D geographic coordinates. Calculates anomaly z-score to detect illegal parcel encroachment."),
    ("Stage 03: Urban Policy MiniGPT", "Pre-LayerNorm causal transformer (3.23M params). Consumes zoning telemetry and autoregressively generates Pune Municipal Corporation (PMC DCPR-2017) statutory regulatory text.")
]
for name, desc in modules:
    p = tf.add_paragraph() if tf.paragraphs[0].text else tf.paragraphs[0]
    p.text = name
    p.font.size = Pt(13)
    p.font.bold = True
    p.font.color.rgb = PRIMARY
    p.space_before = Pt(8)
    
    p2 = tf.add_paragraph()
    p2.text = desc
    p2.font.size = Pt(11)
    p2.font.color.rgb = TEXT_WHITE
    p2.space_before = Pt(2)


# ==============================================================================
# SLIDE 4: MODULE 1 (AE) - WORKING PRINCIPLE & ARCHITECTURE
# ==============================================================================
slide4 = prs.slides.add_slide(blank_slide_layout)
set_slide_background(slide4)
add_header(slide4, "Module 1: Denoising Autoencoder (U-Net DAE) Architecture")

# Left Column: Theory & Architecture
add_card(slide4, 0.8, 1.5, 5.8, 5.4, title="Architecture & Lateral Skip Connections")
tb = slide4.shapes.add_textbox(Inches(1.05), Inches(2.1), Inches(5.3), Inches(4.6))
tf = tb.text_frame
tf.word_wrap = True
points = [
    ("Why Standard Autoencoders Fail on Satellite Data:", "Standard bottleneck autoencoders compress images through a dense 1D vector bottleneck, losing high-frequency spatial gradients and resulting in blurry building boundaries and smeared roads."),
    ("Our Solution — Symmetrical U-Net DAE:", "A 4-level encoder-decoder with lateral skip connections that directly concatenate shallow, high-resolution spatial feature maps with corresponding transposed-convolution expansion layers."),
    ("Network Parameters & Capacity:", "3,869,635 trainable parameters (15.5 MB checkpoint). Input & output resolution: 3 x 128 x 128 RGB raster."),
    ("Inference Latency on RTX 4050:", "35.55 ms per tile — over 5x faster than classical non-local means filtering (184.2 ms), enabling real-time streaming restoration.")
]
for h, b in points:
    p = tf.add_paragraph() if tf.paragraphs[0].text else tf.paragraphs[0]
    p.text = h
    p.font.size = Pt(13)
    p.font.bold = True
    p.font.color.rgb = PRIMARY
    p.space_before = Pt(6)
    p2 = tf.add_paragraph()
    p2.text = b
    p2.font.size = Pt(11.5)
    p2.font.color.rgb = TEXT_WHITE
    p2.space_before = Pt(2)

# Right Column: Visual Evidence
crisp_path = FIG_DIR / "fig_ae_crisp_restoration.jpg"
if crisp_path.exists():
    slide4.shapes.add_picture(str(crisp_path), Inches(6.8), Inches(1.5), width=Inches(5.733))


# ==============================================================================
# SLIDE 5: MODULE 1 (AE) - MATHEMATICAL FORMULATION & LOSS
# ==============================================================================
slide5 = prs.slides.add_slide(blank_slide_layout)
set_slide_background(slide5)
add_header(slide5, "Module 1 (AE): Mathematical Formulation & Composite Loss")

add_card(slide5, 0.8, 1.5, 5.7, 5.4, title="Optical Degradation Formulation")
tb = slide5.shapes.add_textbox(Inches(1.05), Inches(2.1), Inches(5.2), Inches(4.6))
tf = tb.text_frame
tf.word_wrap = True
formulations = [
    ("Physical Atmospheric Perturbation Model:", "x_noisy = clip( x * t(x) + A * (1 - t(x)) + eta,  0, 1 )\nwhere t(x) in (0, 1] is atmospheric transmission, A is veiling light, and eta ~ N(0, sigma^2 * I) is Gaussian electronic noise (sigma = 0.15)."),
    ("Goal of DAE Mapping:", "The U-Net parameterizes a mapping f_theta: x_noisy -> x_hat such that x_hat minimizes radiometric distance from pristine physical ground truth x."),
    ("Gradient Flow via Skip Connections:", "x_hat = Decoder(Encoder(x_noisy) + Skips). Gradients flow unimpeded through skip paths: dL/dx_shallow = dL/dx_hat * d(Decoder)/d(Skip), preventing vanishing gradients across deep levels.")
]
for h, b in formulations:
    p = tf.add_paragraph() if tf.paragraphs[0].text else tf.paragraphs[0]
    p.text = h
    p.font.size = Pt(13)
    p.font.bold = True
    p.font.color.rgb = PRIMARY
    p.space_before = Pt(8)
    p2 = tf.add_paragraph()
    p2.text = b
    p2.font.size = Pt(12)
    p2.font.color.rgb = TEXT_WHITE
    p2.space_before = Pt(2)

add_card(slide5, 6.8, 1.5, 5.733, 5.4, title="Composite Reconstruction Loss")
tb = slide5.shapes.add_textbox(Inches(7.05), Inches(2.1), Inches(5.2), Inches(4.6))
tf = tb.text_frame
tf.word_wrap = True
loss_pts = [
    ("Why Pure MSE is Insufficient:", "Minimizing only Mean Squared Error (L2 loss) results in smooth, blurred edges because MSE averages all plausible pixel solutions. High-frequency structural cadastral parcel lines are lost."),
    ("Our Composite Loss Formulation:", "L_DAE(x, x_hat) = L_MSE(x, x_hat) + alpha * L_SSIM(x, x_hat)\nwhere alpha = 0.20 is the structural fidelity weighting factor."),
    ("Structural Dissimilarity Component:", "L_SSIM = 1 - SSIM(x, x_hat)\nwhere SSIM computes luminance l(x,y), contrast c(x,y), and structure s(x,y) over localized 11x11 Gaussian filtering windows."),
    ("Optimization Dynamics:", "Trained using Adam (lr = 1e-3) with Cosine Annealing learning rate schedule across 50 uniform epochs.")
]
for h, b in loss_pts:
    p = tf.add_paragraph() if tf.paragraphs[0].text else tf.paragraphs[0]
    p.text = h
    p.font.size = Pt(13)
    p.font.bold = True
    p.font.color.rgb = PRIMARY
    p.space_before = Pt(6)
    p2 = tf.add_paragraph()
    p2.text = b
    p2.font.size = Pt(11.5)
    p2.font.color.rgb = TEXT_WHITE
    p2.space_before = Pt(2)


# ==============================================================================
# SLIDE 6: MODULE 1 (AE) - EMPIRICAL RESULTS & BENCHMARKS
# ==============================================================================
slide6 = prs.slides.add_slide(blank_slide_layout)
set_slide_background(slide6)
add_header(slide6, "Module 1 (AE): Empirical Evaluation & Benchmarks")

ae_conv_path = FIG_DIR / "fig_ae_convergence.jpg"
if ae_conv_path.exists():
    slide6.shapes.add_picture(str(ae_conv_path), Inches(0.8), Inches(1.5), width=Inches(5.6))

add_card(slide6, 6.7, 1.5, 5.833, 5.4, title="Quantitative Performance Comparison")
tb = slide6.shapes.add_textbox(Inches(6.95), Inches(2.1), Inches(5.3), Inches(4.6))
tf = tb.text_frame
tf.word_wrap = True

# Add Benchmark Table summary
p = tf.paragraphs[0]
p.text = "Benchmark against Classical and Baseline Models (sigma=0.15):"
p.font.size = Pt(12)
p.font.color.rgb = TEXT_MUTED

metrics = [
    ("Degraded Input Baseline:", "PSNR: 22.60 dB  |  SSIM: 0.5420  |  (Severely degraded)"),
    ("Standard Bottleneck ConvAE:", "PSNR: 23.82 dB  |  SSIM: 0.6914  |  Latency: 26.40 ms"),
    ("Non-Local Means (NLM) Filter:", "PSNR: 25.14 dB  |  SSIM: 0.7205  |  Latency: 184.20 ms"),
    ("UrbanGen AI U-Net DAE (Ours):", "PSNR: 29.65 dB (+7.05 dB)  |  SSIM: 0.8649 (+0.323)  |  Latency: 35.55 ms")
]
for h, b in metrics:
    p = tf.add_paragraph()
    p.text = h
    p.font.size = Pt(12.5)
    p.font.bold = True
    p.font.color.rgb = PRIMARY if "Ours" in h else TEXT_WHITE
    p.space_before = Pt(8)
    p2 = tf.add_paragraph()
    p2.text = b
    p2.font.size = Pt(11.5)
    p2.font.color.rgb = ACCENT_GREEN if "Ours" in h else TEXT_MUTED

p_obs = tf.add_paragraph()
p_obs.text = "\nKey Viva Takeaway: Our U-Net achieves near-30 dB PSNR and >0.86 SSIM while running in 35.5 ms on an edge GPU, restoring crisp cadastral features lost by standard bottleneck autoencoders."
p_obs.font.size = Pt(11)
p_obs.font.italic = True
p_obs.font.color.rgb = ACCENT_AMBER


# ==============================================================================
# SLIDE 7: MODULE 2 (VAE) - WORKING PRINCIPLE & 3D SPATIAL TENSOR
# ==============================================================================
slide7 = prs.slides.add_slide(blank_slide_layout)
set_slide_background(slide7)
add_header(slide7, "Module 2: Spatial Beta-VAE & 3D Latent Manifold")

add_card(slide7, 0.8, 1.5, 5.7, 5.4, title="Continuous Latent Manifold vs AE")
tb = slide7.shapes.add_textbox(Inches(1.05), Inches(2.1), Inches(5.2), Inches(4.6))
tf = tb.text_frame
tf.word_wrap = True
vae_pts = [
    ("Why Standard Autoencoders Cannot Generate:", "Standard AEs learn unconstrained deterministic point representations in latent space. The latent space contains empty gaps ('holes') where decoding produces nonsensical, corrupted images."),
    ("The Variational Formulation:", "VAEs force the latent representation to follow a continuous standard Normal prior p(z) ~ N(0, I). Sampling any random vector z from this manifold generates a valid, realistic urban scene."),
    ("Crucial Innovation — 3D Spatial Latent Tensor:", "Conventional VAEs flatten features into a 1D vector (e.g. z in R^128), destroying 2D geographic coordinate relationships. UrbanGen AI preserves spatial locality by retaining a 3D latent tensor z in R^(64 x 8 x 8)."),
    ("Model Parameters & Size:", "3,752,771 trainable parameters (15.1 MB checkpoint). Operates in 27.4 ms per inference.")
]
for h, b in vae_pts:
    p = tf.add_paragraph() if tf.paragraphs[0].text else tf.paragraphs[0]
    p.text = h
    p.font.size = Pt(13)
    p.font.bold = True
    p.font.color.rgb = PRIMARY
    p.space_before = Pt(6)
    p2 = tf.add_paragraph()
    p2.text = b
    p2.font.size = Pt(11.5)
    p2.font.color.rgb = TEXT_WHITE
    p2.space_before = Pt(2)

add_card(slide7, 6.8, 1.5, 5.733, 5.4, title="The Reparameterization Trick")
tb = slide7.shapes.add_textbox(Inches(7.05), Inches(2.1), Inches(5.2), Inches(4.6))
tf = tb.text_frame
tf.word_wrap = True
reparam_pts = [
    ("The Stochastic Gradient Bottleneck:", "Sampling z ~ q_phi(z|x) is a non-differentiable stochastic operation. Backpropagation cannot compute gradients through random sampling nodes."),
    ("Kingma & Welling's Reparameterization Solution:", "Isolate the stochasticity into an auxiliary independent noise variable epsilon ~ N(0, I):\nz = mu_phi(x) + sigma_phi(x) (elementwise-mult) epsilon\nwhere sigma = exp( 0.5 * log(sigma^2) )."),
    ("Differentiable Gradient Flow:", "Now, the gradient with respect to encoder parameters phi flows deterministically:\ndz/d(mu) = 1,  dz/d(sigma) = epsilon\nEnabling end-to-end backpropagation with standard gradient descent.")
]
for h, b in reparam_pts:
    p = tf.add_paragraph() if tf.paragraphs[0].text else tf.paragraphs[0]
    p.text = h
    p.font.size = Pt(13)
    p.font.bold = True
    p.font.color.rgb = PRIMARY
    p.space_before = Pt(8)
    p2 = tf.add_paragraph()
    p2.text = b
    p2.font.size = Pt(12)
    p2.font.color.rgb = TEXT_WHITE
    p2.space_before = Pt(2)


# ==============================================================================
# SLIDE 8: MODULE 2 (VAE) - BETA-ELBO & PREVENTING POSTERIOR COLLAPSE
# ==============================================================================
slide8 = prs.slides.add_slide(blank_slide_layout)
set_slide_background(slide8)
add_header(slide8, "Module 2 (VAE): Beta-ELBO & Posterior Collapse Prevention")

vae_trade_path = FIG_DIR / "fig_vae_tradeoff.jpg"
if vae_trade_path.exists():
    slide8.shapes.add_picture(str(vae_trade_path), Inches(0.8), Inches(1.5), width=Inches(5.6))

add_card(slide8, 6.7, 1.5, 5.833, 5.4, title="Mathematical Objective & Beta Calibration")
tb = slide8.shapes.add_textbox(Inches(6.95), Inches(2.1), Inches(5.3), Inches(4.6))
tf = tb.text_frame
tf.word_wrap = True

pts_elbo = [
    ("Evidence Lower Bound (ELBO) Objective:", "L_Beta-VAE = E_q[ log p_theta(x|z) ]  -  Beta * D_KL( q_phi(z|x) || p(z) )\nwhere Term 1 is Reconstruction Fidelity and Term 2 is Latent Regularization."),
    ("Analytical KL Divergence over 3D Spatial Tensor:", "D_KL = - 0.5 * sum_{c=1}^{64} sum_{h=1}^8 sum_{w=1}^8 [ 1 + log(sigma^2) - mu^2 - sigma^2 ]"),
    ("The Danger of Posterior Collapse (Beta = 1.0):", "If Beta is set to standard 1.0, the KL penalty dominates reconstruction. The encoder ignores input images and sets mu -> 0, sigma -> 1 (D_KL -> 0 nats), causing the decoder to output identical blurry gray tiles regardless of input."),
    ("UrbanGen AI Calibration (Beta = 1e-4):", "We calibrate Beta = 1e-4. Result: Reconstruction reaches 27.49 dB PSNR while stabilizing D_KL at 60.72 nats across all 64 feature maps, completely preventing posterior collapse!")
]
for h, b in pts_elbo:
    p = tf.add_paragraph() if tf.paragraphs[0].text else tf.paragraphs[0]
    p.text = h
    p.font.size = Pt(12)
    p.font.bold = True
    p.font.color.rgb = PRIMARY
    p.space_before = Pt(6)
    p2 = tf.add_paragraph()
    p2.text = b
    p2.font.size = Pt(11)
    p2.font.color.rgb = TEXT_WHITE
    p2.space_before = Pt(2)


# ==============================================================================
# SLIDE 9: MODULE 2 (VAE) - ANOMALY DETECTION & MANIFOLD TRAVERSAL
# ==============================================================================
slide9 = prs.slides.add_slide(blank_slide_layout)
set_slide_background(slide9)
add_header(slide9, "Module 2 (VAE): Unsupervised Anomaly Scoring & Encroachment")

interp_path = FIG_DIR / "fig_vae_interpolation.jpg"
if interp_path.exists():
    slide9.shapes.add_picture(str(interp_path), Inches(0.8), Inches(1.5), width=Inches(5.6))

add_card(slide9, 6.7, 1.5, 5.833, 5.4, title="Encroachment Detection via Z-Scores")
tb = slide9.shapes.add_textbox(Inches(6.95), Inches(2.1), Inches(5.3), Inches(4.6))
tf = tb.text_frame
tf.word_wrap = True

pts_anom = [
    ("Underlying Scientific Principle:", "The Spatial Beta-VAE is trained exclusively on normal, authorized urban and peri-urban zoning parcels. It learns the manifold of legal structures."),
    ("Reconstruction Disparity Anomaly Score:", "When an unauthorized structure or illegal encroachment x_query is passed through the VAE, the model cannot accurately reconstruct anomalous features, yielding high reconstruction error:\ne(x) = || x_query - Decoder(Encoder(x_query)) ||^2"),
    ("Statistical Z-Score Formulation:", "z_score = [ e(x) - mu_baseline ] / sigma_baseline\nwhere mu_baseline and sigma_baseline are calibrated over the held-out validation manifold."),
    ("Automated Municipal Thresholding:", "• z_score < 2.0-sigma: Normal legal zoning structure\n• 2.0 <= z_score <= 3.0-sigma: Warning / Boundary suspicion\n• z_score > 3.0-sigma: CRITICAL ENCROACHMENT (Flags cadastral inspection team within 27.4 ms!)")
]
for h, b in pts_anom:
    p = tf.add_paragraph() if tf.paragraphs[0].text else tf.paragraphs[0]
    p.text = h
    p.font.size = Pt(12)
    p.font.bold = True
    p.font.color.rgb = PRIMARY
    p.space_before = Pt(6)
    p2 = tf.add_paragraph()
    p2.text = b
    p2.font.size = Pt(11)
    p2.font.color.rgb = TEXT_WHITE
    p2.space_before = Pt(2)


# ==============================================================================
# SLIDE 10: MODULE 3 (TRANSFORMER) - WORKING PRINCIPLE & CORPUS
# ==============================================================================
slide10 = prs.slides.add_slide(blank_slide_layout)
set_slide_background(slide10)
add_header(slide10, "Module 3: Transformer (Urban Policy MiniGPT)")

add_card(slide10, 0.8, 1.5, 5.7, 5.4, title="The Urban Regulatory Gap")
tb = slide10.shapes.add_textbox(Inches(1.05), Inches(2.1), Inches(5.2), Inches(4.6))
tf = tb.text_frame
tf.word_wrap = True
pts_gap = [
    ("Why Satellite Computer Vision Alone is Not Enough:", "Computer vision detects land-use (e.g. 'Dense Residential', 'River Buffer'), but municipal town planners cannot make statutory decisions without concrete legal regulatory text citing official bylaws."),
    ("Why Generic LLMs (ChatGPT) Hallucinate on Local Bylaws:", "Off-the-shelf commercial LLMs lack localized jurisdiction knowledge, hallucinate Floor Space Index (FSI) quotas, and do not conform to statutory Indian municipal regulations."),
    ("Our Custom Trained Pre-LN Transformer:", "A dedicated causal language model trained entirely from scratch on statutory Pune Municipal Corporation (PMC) bylaws, guaranteeing factual zoning generation without external cloud API dependencies.")
]
for h, b in pts_gap:
    p = tf.add_paragraph() if tf.paragraphs[0].text else tf.paragraphs[0]
    p.text = h
    p.font.size = Pt(13)
    p.font.bold = True
    p.font.color.rgb = PRIMARY
    p.space_before = Pt(8)
    p2 = tf.add_paragraph()
    p2.text = b
    p2.font.size = Pt(11.5)
    p2.font.color.rgb = TEXT_WHITE
    p2.space_before = Pt(2)

add_card(slide10, 6.8, 1.5, 5.733, 5.4, title="Pune Municipal Corporation (PMC DCPR-2017)")
tb = slide10.shapes.add_textbox(Inches(7.05), Inches(2.1), Inches(5.2), Inches(4.6))
tf = tb.text_frame
tf.word_wrap = True
pts_corpus = [
    ("Legal Foundation & Regulatory Scope:", "Compiled from the statutory 'Development Control and Promotion Regulations for Pune Municipal Corporation (DCPR-2017)'. Covers 45 detailed administrative planning clauses."),
    ("Key Regulatory Clauses Encoded:", "1. Floor Space Index (FSI): Standard FSI (1.10) to Premium Transit-Oriented Development TOD FSI (4.00).\n2. Abutting Road Setbacks: Mandatory front/side margins for 9m, 12m, 18m, 24m, and 30m roads.\n3. Environmental Buffers: 500m blue/red floodline restrictions along Mula-Mutha river basin.\n4. Mandatory Rainwater Harvesting: Mandatory for plots >= 300 sq.m."),
    ("Character-Level Vocabulary (V = 64):", "Preserves exact statutory numbering (e.g. 'Clause 15.4.1(a)'), legal punctuation, and mathematical ratios without BPE out-of-vocabulary tokenization artifacts.")
]
for h, b in pts_corpus:
    p = tf.add_paragraph() if tf.paragraphs[0].text else tf.paragraphs[0]
    p.text = h
    p.font.size = Pt(12)
    p.font.bold = True
    p.font.color.rgb = PRIMARY
    p.space_before = Pt(6)
    p2 = tf.add_paragraph()
    p2.text = b
    p2.font.size = Pt(11)
    p2.font.color.rgb = TEXT_WHITE
    p2.space_before = Pt(2)


# ==============================================================================
# SLIDE 11: MODULE 3 (TRANSFORMER) - ARCHITECTURE & CAUSAL ATTENTION
# ==============================================================================
slide11 = prs.slides.add_slide(blank_slide_layout)
set_slide_background(slide11)
add_header(slide11, "Module 3 (Transformer): Pre-LayerNorm Causal Architecture")

add_card(slide11, 0.8, 1.5, 5.7, 5.4, title="Pre-LN Causal Transformer Details")
tb = slide11.shapes.add_textbox(Inches(1.05), Inches(2.1), Inches(5.2), Inches(4.6))
tf = tb.text_frame
tf.word_wrap = True
pts_arch = [
    ("Transformer Architectural Specifications:", "• Layers (N_layer): 4 stacked Pre-LayerNorm Transformer Blocks\n• Attention Heads (N_head): 4 Multi-Head Self-Attention heads\n• Embedding Dimension (d_model): 128 (head dim d_k = 32)\n• Context Window (block_size): 192 tokens\n• Total Parameters: 3,225,088 parameters (12.9 MB checkpoint)"),
    ("Why Pre-LayerNorm over Post-LayerNorm?", "In standard Post-LN (Vaswani et al.), gradients passing through residual connections can destabilize early layers. Pre-LN applies LayerNorm *before* attention and MLP blocks, providing a clean gradient highway from output to input: x_{l+1} = x_l + Attention(LN(x_l)), ensuring stable training from epoch 1."),
    ("Weight Tying:", "The token embedding matrix tok_emb.weight is tied to the final linear prediction head head.weight, reducing parameter count by 50% and improving generalization.")
]
for h, b in pts_arch:
    p = tf.add_paragraph() if tf.paragraphs[0].text else tf.paragraphs[0]
    p.text = h
    p.font.size = Pt(12)
    p.font.bold = True
    p.font.color.rgb = PRIMARY
    p.space_before = Pt(6)
    p2 = tf.add_paragraph()
    p2.text = b
    p2.font.size = Pt(11)
    p2.font.color.rgb = TEXT_WHITE
    p2.space_before = Pt(2)

add_card(slide11, 6.8, 1.5, 5.733, 5.4, title="Causal Self-Attention Mathematical Formulation")
tb = slide11.shapes.add_textbox(Inches(7.05), Inches(2.1), Inches(5.2), Inches(4.6))
tf = tb.text_frame
tf.word_wrap = True
pts_att = [
    ("Linear Projection to Query, Key, Value:", "Q = X * W_Q,   K = X * W_K,   V = X * W_V\nwhere W_Q, W_K, W_V in R^(d_model x d_model)."),
    ("Scaled Dot-Product with Causal Mask M:", "Attention(Q, K, V) = softmax( (Q * K^T) / sqrt(d_k) + M ) * V"),
    ("The Lower-Triangular Causal Mask M:", "M_{i,j} = 0 if i >= j, and -infinity if i < j.\nThis strictly forbids token i from attending to future tokens j > i, preserving autoregressive causality during generation."),
    ("Multi-Head Projection:", "MultiHead(Q,K,V) = Concat(head_1, ..., head_4) * W_O\nAllows the model to jointly attend to road width conditions, FSI ratios, and zoning categories at different position subspaces.")
]
for h, b in pts_att:
    p = tf.add_paragraph() if tf.paragraphs[0].text else tf.paragraphs[0]
    p.text = h
    p.font.size = Pt(12)
    p.font.bold = True
    p.font.color.rgb = PRIMARY
    p.space_before = Pt(6)
    p2 = tf.add_paragraph()
    p2.text = b
    p2.font.size = Pt(11)
    p2.font.color.rgb = TEXT_WHITE
    p2.space_before = Pt(2)


# ==============================================================================
# SLIDE 12: MODULE 3 (TRANSFORMER) - TRAINING DYNAMICS & BYLAWS OUTPUT
# ==============================================================================
slide12 = prs.slides.add_slide(blank_slide_layout)
set_slide_background(slide12)
add_header(slide12, "Module 3 (Transformer): Results & Generated Bylaws")

add_card(slide12, 0.8, 1.5, 5.7, 5.4, title="Empirical Training Convergence")
tb = slide12.shapes.add_textbox(Inches(1.05), Inches(2.1), Inches(5.2), Inches(4.6))
tf = tb.text_frame
tf.word_wrap = True
pts_res = [
    ("Optimization Dynamics:", "Trained on NVIDIA RTX 4050 GPU for 5,000 steps using AdamW (lr = 5e-4, weight_decay = 0.01) with Cosine Annealing decay down to 5e-5."),
    ("Cross-Entropy Loss Dynamics:", "• Step 0: Cross-Entropy Loss = 2.693  |  Perplexity = 14.77\n• Step 1,000: Loss = 0.842  |  Perplexity = 2.32\n• Step 5,000 (Final): Loss = 0.104  |  Perplexity = 1.110"),
    ("Bits-Per-Character (BPC) Metric:", "BPC = Loss / ln(2) = 0.104 / 0.6931 = 0.150 bits/char.\nDemonstrates outstanding compression and deep syntactic memorization of statutory PMC regulatory grammar."),
    ("Inference Latency:", "Generates 150 characters of statutory text in 45.0 ms, enabling real-time interactive zoning policy generation.")
]
for h, b in pts_res:
    p = tf.add_paragraph() if tf.paragraphs[0].text else tf.paragraphs[0]
    p.text = h
    p.font.size = Pt(12)
    p.font.bold = True
    p.font.color.rgb = PRIMARY
    p.space_before = Pt(6)
    p2 = tf.add_paragraph()
    p2.text = b
    p2.font.size = Pt(11)
    p2.font.color.rgb = TEXT_WHITE
    p2.space_before = Pt(2)

add_card(slide12, 6.8, 1.5, 5.733, 5.4, title="Sample Generated Statutory Regulatory Text")
tb = slide12.shapes.add_textbox(Inches(7.05), Inches(2.1), Inches(5.2), Inches(4.6))
tf = tb.text_frame
tf.word_wrap = True
sample_prompt = (
    "Input Prompt:\n"
    "> Zone: Dense Residential | Abutting Road Width: 18.0 Meters\n\n"
    "MiniGPT Autoregressive Output (PMC DCPR-2017):\n"
    "\"In accordance with PMC DCPR-2017 Regulation 15.4.1(a):\n"
    "For plots fronting road width equal to or exceeding 18.00 meters in Residential Zone R-2:\n"
    "1. Permissible Basic Floor Space Index (FSI) is 1.20 with maximum permissible TDR loading of 0.80, achieving capped total FSI of 2.00.\n"
    "2. Mandatory Front Margin setback shall be minimum 4.50 meters.\n"
    "3. Mandatory Side and Rear Margins shall be minimum 3.00 meters.\n"
    "4. Rainwater Harvesting system installation is mandatory under Clause 28.3.\""
)
p = tf.paragraphs[0]
p.text = sample_prompt
p.font.size = Pt(10.5)
p.font.color.rgb = PRIMARY


# ==============================================================================
# SLIDE 13: COMPARATIVE ANALYSIS OF THE THREE MODULES
# ==============================================================================
slide13 = prs.slides.add_slide(blank_slide_layout)
set_slide_background(slide13)
add_header(slide13, "Cross-Module Comparative Analysis & Synergy Matrix")

# Create a clean table shape on slide
rows, cols = 5, 6
left, top, width, height = Inches(0.8), Inches(1.6), Inches(11.733), Inches(5.0)
table_shape = slide13.shapes.add_table(rows, cols, left, top, width, height)
tbl = table_shape.table

headers = ["Module & Model", "Primary Role", "Input / Output", "Loss Objective", "Key Evaluated Metric", "Edge Latency"]
col_widths = [Inches(2.2), Inches(2.1), Inches(2.2), Inches(2.2), Inches(1.8), Inches(1.233)]
for i, w in enumerate(col_widths):
    tbl.columns[i].width = w

for j, h in enumerate(headers):
    cell = tbl.cell(0, j)
    cell.fill.solid()
    cell.fill.fore_color.rgb = BG_CARD
    cell.text = h
    p = cell.text_frame.paragraphs[0]
    p.font.size = Pt(12)
    p.font.bold = True
    p.font.color.rgb = PRIMARY
    p.alignment = PP_ALIGN.CENTER

data = [
    ["Module 1: DAE\n(U-Net DAE)", "Radiometric Denoising & Edge Preservation", "Degraded 3x128x128 ->\nRestored 3x128x128", "MSE + 0.20 * SSIM\n(Adam, Cosine)", "29.65 dB PSNR\n0.8649 SSIM", "35.55 ms"],
    ["Module 2: Beta-VAE\n(Spatial VAE)", "Latent Manifold & Anomaly Detection", "Restored 3x128x128 ->\n3D Tensor R^(64x8x8)", "MSE + 1e-4 * KL\n(Reparameterization)", "27.49 dB PSNR\n60.72 nats D_KL", "27.40 ms"],
    ["Module 3: MiniGPT\n(Pre-LN Transformer)", "Statutory Zoning Bylaws Formulation", "Zoning context token seq ->\nPMC DCPR-2017 text", "Cross-Entropy\n(AdamW, Cosine)", "1.110 Perplexity\n0.150 BPC", "45.00 ms"],
    ["Unified Phase 1\nPipeline", "Integrated End-to-End Decision Suite", "Raw Satellite Orthophoto ->\nClean Map + Anomaly + Law", "Joint Multi-Loss\nSupervision", "Zero Posterior Collapse\n3-sigma Detection", "< 110 ms\n(Total)"]
]

for i, row in enumerate(data):
    for j, val in enumerate(row):
        cell = tbl.cell(i+1, j)
        cell.fill.solid()
        cell.fill.fore_color.rgb = BG_CARD if i % 2 == 0 else RGBColor(0x0E, 0x18, 0x33)
        cell.text = val
        p = cell.text_frame.paragraphs[0]
        p.font.size = Pt(10.5)
        p.font.color.rgb = TEXT_WHITE if j != 0 else PRIMARY
        p.alignment = PP_ALIGN.CENTER if j in [4, 5] else PP_ALIGN.LEFT


# ==============================================================================
# SLIDE 14: ETHICS, RESPONSIBLE AI, GDPR & HIPAA PARALLELS
# ==============================================================================
slide14 = prs.slides.add_slide(blank_slide_layout)
set_slide_background(slide14)
add_header(slide14, "Ethical Considerations, Data Privacy & Regulatory Compliance")

add_card(slide14, 0.8, 1.5, 3.7, 5.4, title="1. Geospatial GDPR", border_color=PRIMARY)
tb = slide14.shapes.add_textbox(Inches(1.05), Inches(2.1), Inches(3.2), Inches(4.6))
tf = tb.text_frame
tf.word_wrap = True
pts_gdpr = [
    ("Right to Privacy (Art. 6):", "High-resolution satellite imagery risks capturing identifiable private residential spaces. UrbanGen AI enforces automated Gaussian blurring on high-resolution vehicle plates and private rooftop areas."),
    ("Right to Explanation (Art. 22):", "No black-box municipal decisions. Every structural encroachment flagged by the VAE outputs exact z-scores and error heatmaps, ensuring cadastral officers can verify anomalies before taking action."),
    ("Data Sovereignty:", "All inference runs locally on edge hardware. No private cadastral data is transferred to public cloud providers.")
]
for h, b in pts_gdpr:
    p = tf.add_paragraph() if tf.paragraphs[0].text else tf.paragraphs[0]
    p.text = h
    p.font.size = Pt(12)
    p.font.bold = True
    p.font.color.rgb = PRIMARY
    p.space_before = Pt(8)
    p2 = tf.add_paragraph()
    p2.text = b
    p2.font.size = Pt(11)
    p2.font.color.rgb = TEXT_WHITE
    p2.space_before = Pt(2)

add_card(slide14, 4.8, 1.5, 3.7, 5.4, title="2. HIPAA & Health Parallels", border_color=ACCENT_AMBER)
tb = slide14.shapes.add_textbox(Inches(5.05), Inches(2.1), Inches(3.2), Inches(4.6))
tf = tb.text_frame
tf.word_wrap = True
pts_hipaa = [
    ("Why HIPAA in Generative AI?", "HIPAA sets gold standards for Protected Health Information (PHI) anonymization and strict audit access logging."),
    ("Geospatial Health Analytics:", "Urban heat island and flood vulnerability maps generated by UrbanGen AI intersect with epidemiological health data (e.g. dengue / malaria risk clusters)."),
    ("Demographic Shielding:", "The model is strictly prohibited from conditioning synthesis on demographic, caste, religious, or socioeconomic identifiers, preventing AI-driven municipal discriminatory zoning (redlining).")
]
for h, b in pts_hipaa:
    p = tf.add_paragraph() if tf.paragraphs[0].text else tf.paragraphs[0]
    p.text = h
    p.font.size = Pt(12)
    p.font.bold = True
    p.font.color.rgb = ACCENT_AMBER
    p.space_before = Pt(8)
    p2 = tf.add_paragraph()
    p2.text = b
    p2.font.size = Pt(11)
    p2.font.color.rgb = TEXT_WHITE
    p2.space_before = Pt(2)

add_card(slide14, 8.8, 1.5, 3.733, 5.4, title="3. Dual-Use Prevention", border_color=ACCENT_GREEN)
tb = slide14.shapes.add_textbox(Inches(9.05), Inches(2.1), Inches(3.2), Inches(4.6))
tf = tb.text_frame
tf.word_wrap = True
pts_dual = [
    ("Dual-Use Risk Mitigation:", "Satellite processing models can theoretically be misused for surveillance or strategic reconnaissance. UrbanGen AI incorporates strict access-control layers."),
    ("Green AI & Environmental Ethics:", "Training and running models responsibly. UrbanGen AI benchmarks edge GPU energy consumption (76.2 min total, 0.123 kWh, 87.1 g CO2e), eliminating massive cloud carbon footprints."),
    ("Human-in-the-Loop Governance:", "UrbanGen AI acts as an advisory assistive tool, not an autonomous decider. All zoning permits require human municipal officer sign-off.")
]
for h, b in pts_dual:
    p = tf.add_paragraph() if tf.paragraphs[0].text else tf.paragraphs[0]
    p.text = h
    p.font.size = Pt(12)
    p.font.bold = True
    p.font.color.rgb = ACCENT_GREEN
    p.space_before = Pt(8)
    p2 = tf.add_paragraph()
    p2.text = b
    p2.font.size = Pt(11)
    p2.font.color.rgb = TEXT_WHITE
    p2.space_before = Pt(2)


# ==============================================================================
# SLIDE 15: LIVE DEMONSTRATION WORKFLOW & STREAMLIT DEPLOYMENT
# ==============================================================================
slide15 = prs.slides.add_slide(blank_slide_layout)
set_slide_background(slide15)
add_header(slide15, "Public Deployment & Live Demonstration Sequence")

add_card(slide15, 0.8, 1.5, 5.7, 5.4, title="Streamlit Public Deployment Architecture")
tb = slide15.shapes.add_textbox(Inches(1.05), Inches(2.1), Inches(5.2), Inches(4.6))
tf = tb.text_frame
tf.word_wrap = True
pts_dep = [
    ("Compliance with Dr. Savita Mane's Instructions:", "Instructed to deploy using Streamlit/Gradio with public accessibility instead of localhost."),
    ("Deployed Streamlit Application (streamlit_app.py):", "• Standalone interactive web dashboard supporting all 3 Phase 1 modules.\n• Integrated with PyTorch checkpoint weights directly on device.\n• Live slider for synthetic noise addition (sigma in [0.05, 0.30]).\n• Real-time latent manifold interpolation and anomaly z-score calculation.\n• Interactive text streaming for PMC DCPR-2017 bylaws generation."),
    ("Public Cloud Access & Tunneling:", "• Hosted on Streamlit Community Cloud with GitHub repository CI/CD integration.\n• Accessible publicly via shared HTTPS URL during the external examination.")
]
for h, b in pts_dep:
    p = tf.add_paragraph() if tf.paragraphs[0].text else tf.paragraphs[0]
    p.text = h
    p.font.size = Pt(12.5)
    p.font.bold = True
    p.font.color.rgb = PRIMARY
    p.space_before = Pt(8)
    p2 = tf.add_paragraph()
    p2.text = b
    p2.font.size = Pt(11.5)
    p2.font.color.rgb = TEXT_WHITE
    p2.space_before = Pt(2)

add_card(slide15, 6.8, 1.5, 5.733, 5.4, title="External Examiner 5-Minute Live Demo Flow")
tb = slide15.shapes.add_textbox(Inches(7.05), Inches(2.1), Inches(5.2), Inches(4.6))
tf = tb.text_frame
tf.word_wrap = True
pts_steps = [
    ("Step 1: Module 1 (DAE) Restoration Demo (60 seconds)", "Upload aerosol-degraded satellite tile. Adjust noise slider. Click 'Run DAE Restoration'. Show pristine reconstructed tile, displaying live 29.65 dB PSNR and 0.865 SSIM."),
    ("Step 2: Module 2 (VAE) Anomaly Detection (60 seconds)", "Upload legal vs encroached parcel. Compute 3D spatial latent tensor. Demonstrate reconstruction error heatmap and z-score spiking to >3.5-sigma on encroachment."),
    ("Step 3: Module 2 (VAE) Manifold Interpolation (45 seconds)", "Drag interpolation slider between Agricultural and Dense Residential latent points. Show smooth continuous geometric morphing."),
    ("Step 4: Module 3 (MiniGPT) Bylaw Synthesis (75 seconds)", "Select zoning prompt: 'Zone: Commercial | Road Width: 24m'. MiniGPT streams authentic PMC DCPR-2017 clauses (FSI 2.50, 6.0m setback) in real-time.")
]
for h, b in pts_steps:
    p = tf.add_paragraph() if tf.paragraphs[0].text else tf.paragraphs[0]
    p.text = h
    p.font.size = Pt(12)
    p.font.bold = True
    p.font.color.rgb = ACCENT_GREEN
    p.space_before = Pt(6)
    p2 = tf.add_paragraph()
    p2.text = b
    p2.font.size = Pt(11)
    p2.font.color.rgb = TEXT_WHITE
    p2.space_before = Pt(2)


# ==============================================================================
# SLIDE 16: CONCLUSION & ROADMAP FOR EXAM 2 (9TH DEC 2026)
# ==============================================================================
slide16 = prs.slides.add_slide(blank_slide_layout)
set_slide_background(slide16)
add_header(slide16, "Conclusion & Roadmap for Phase 2 (9th December 2026)")

add_card(slide16, 0.8, 1.5, 5.7, 5.4, title="Summary of Phase 1 Deliverables (26 Nov)")
tb = slide16.shapes.add_textbox(Inches(1.05), Inches(2.1), Inches(5.2), Inches(4.6))
tf = tb.text_frame
tf.word_wrap = True
pts_sum = [
    ("Autoencoders (AE) Implemented & Validated:", "U-Net lateral skip architecture delivers 29.65 dB PSNR and 0.8649 SSIM, successfully restoring degraded satellite orthophotos in 35.5 ms."),
    ("Variational Autoencoders (VAE) Implemented & Validated:", "Spatial Beta-VAE preserves 3D geographic coordinates (64x8x8), prevents posterior collapse (Beta = 1e-4, D_KL = 60.72 nats), and enables sub-30ms unsupervised encroachment detection (>3-sigma)."),
    ("Transformer Architecture Implemented & Validated:", "Pre-LayerNorm MiniGPT trained from scratch on PMC DCPR-2017 corpus achieves 1.110 perplexity and 0.150 BPC, generating authentic statutory zoning regulations."),
    ("Deployment & Green AI:", "Containerized and deployed via Streamlit web app with 0.123 kWh edge energy profile.")
]
for h, b in pts_sum:
    p = tf.add_paragraph() if tf.paragraphs[0].text else tf.paragraphs[0]
    p.text = h
    p.font.size = Pt(12)
    p.font.bold = True
    p.font.color.rgb = PRIMARY
    p.space_before = Pt(6)
    p2 = tf.add_paragraph()
    p2.text = b
    p2.font.size = Pt(11)
    p2.font.color.rgb = TEXT_WHITE
    p2.space_before = Pt(2)

add_card(slide16, 6.8, 1.5, 5.733, 5.4, title="Phase 2 Scope for 9th December Examination")
tb = slide16.shapes.add_textbox(Inches(7.05), Inches(2.1), Inches(5.2), Inches(4.6))
tf = tb.text_frame
tf.word_wrap = True
pts_next = [
    ("Expansion to Complete 5-Model Generative Suite:", "Phase 2 (9th Dec) incorporates the remaining two Generative AI pillars:"),
    ("Module 4: Generative Adversarial Networks (cDCGAN):", "• Class-conditional GAN with Spectral Normalization on Discriminator.\n• Enables real-time synthetic parcel augmentation in 32.0 ms.\n• Verified by frozen ResNet-18 classifier auditor (99.4% recognition)."),
    ("Module 5: Denoising Diffusion Probabilistic Models (DDPM/DDIM):", "• Class-conditional U-Net diffusion with sinusoidal time embeddings.\n• Accelerated DDIM reverse sampling: reduces 1,000 steps to 20 steps (15.6x speedup, 1.82 s latency) for high-fidelity master planning."),
    ("Unified 5-Model Comparative Benchmark:", "Full cross-evaluation across all 5 models ready for final 90-mark defense!")
]
for h, b in pts_next:
    p = tf.add_paragraph() if tf.paragraphs[0].text else tf.paragraphs[0]
    p.text = h
    p.font.size = Pt(12)
    p.font.bold = True
    p.font.color.rgb = ACCENT_AMBER
    p.space_before = Pt(6)
    p2 = tf.add_paragraph()
    p2.text = b
    p2.font.size = Pt(11)
    p2.font.color.rgb = TEXT_WHITE
    p2.space_before = Pt(2)


prs.save(str(OUT_FILE))
print(f"Successfully generated official Phase 1 presentation: {OUT_FILE}")
print(f"File size: {os.path.getsize(OUT_FILE)} bytes ({len(prs.slides)} slides)")
