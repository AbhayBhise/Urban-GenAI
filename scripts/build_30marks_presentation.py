"""Generate the 14-slide 30-marks UrbanGen AI presentation (AE, Spatial VAE, MiniGPT).

Bespoke editorial layout (no default PowerPoint templates) modeled on the clean
visual hierarchy of Cognitive Mirror-3.pdf, with dedicated architecture slides for
each of the 3 implemented models, Research Gap, and Future Scope from the report.
"""

import json
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
from matplotlib.colors import LinearSegmentedColormap
from PIL import Image

from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import MSO_ANCHOR, PP_ALIGN
from pptx.util import Inches, Pt

ROOT = Path(__file__).resolve().parent.parent
OUT_PPTX = ROOT / "submission" / "UrbanGen_AI_30Marks_Presentation.pptx"
ASSETS_DIR = ROOT / "submission" / "_ppt_assets"
ASSETS_DIR.mkdir(parents=True, exist_ok=True)

# ---------------------------------------------------------------------------
# Color Palette (Editorial Navy + Crisp Off-White + Muted Domain Accents)
# ---------------------------------------------------------------------------
DARK_BG = RGBColor(22, 27, 64)       # #161B40
DARK_CARD = RGBColor(29, 36, 84)     # #1D2454
LIGHT_BG = RGBColor(244, 245, 252)   # #F4F5FC
WHITE = RGBColor(255, 255, 255)
NAVY_TEXT = RGBColor(30, 41, 89)     # #1E2959
BODY_TEXT = RGBColor(51, 65, 85)     # #334155
MUTED_TEXT = RGBColor(100, 116, 139) # #64748B
LIGHT_MUTED = RGBColor(203, 213, 225)

BLUE = RGBColor(37, 99, 235)         # #2563EB
TEAL = RGBColor(13, 148, 136)        # #0D9488
PURPLE = RGBColor(124, 58, 237)      # #7C3AED
AMBER = RGBColor(217, 119, 6)        # #D97706
GOLD = RGBColor(245, 158, 11)        # #F59E0B
ROSE = RGBColor(219, 39, 119)        # #DB2777
SLATE_BORDER = RGBColor(203, 213, 225)
ZEBRA_ROW = RGBColor(248, 250, 252)
ZEBRA_ALT = RGBColor(241, 245, 249)

FONT_FAMILY = "Segoe UI"


# ---------------------------------------------------------------------------
# Chart & Visual Asset Generation (from real repo data)
# ---------------------------------------------------------------------------
def build_assets():
    assets = {}

    # 1. Top spectrum bar
    bar_path = ASSETS_DIR / "top_bar.png"
    fig, ax = plt.subplots(figsize=(13.333, 0.12), dpi=150)
    grad = np.linspace(0, 1, 512).reshape(1, -1)
    cmap = LinearSegmentedColormap.from_list("spec", ["#2563EB", "#7C3AED", "#DB2777", "#D97706"])
    ax.imshow(grad, aspect="auto", cmap=cmap)
    ax.axis("off")
    plt.subplots_adjust(0, 0, 1, 1)
    fig.savefig(bar_path, dpi=150)
    plt.close(fig)
    assets["top_bar"] = str(bar_path)

    # 2. Load real training histories
    with open(ROOT / "outputs" / "ae" / "history.json", encoding="utf-8") as f:
        ae_hist = json.load(f)
    with open(ROOT / "outputs" / "vae" / "history.json", encoding="utf-8") as f:
        vae_hist = json.load(f)
    with open(ROOT / "outputs" / "gpt" / "history.json", encoding="utf-8") as f:
        gpt_hist = json.load(f)

    def _save_curve(xs, ys_list, labels, colors, styles, out_name, ylabel):
        p = ASSETS_DIR / out_name
        fig, ax = plt.subplots(figsize=(4.2, 1.75), dpi=180)
        for y_vals, lbl, col, ls in zip(ys_list, labels, colors, styles):
            ax.plot(xs, y_vals, color=col, lw=2.0, ls=ls, label=lbl)
        if any(labels):
            ax.legend(fontsize=7.5, frameon=False)
        ax.set_ylabel(ylabel, fontsize=7.5, color="#475569")
        ax.set_facecolor("#FFFFFF")
        ax.grid(True, linestyle=":", alpha=0.5)
        ax.tick_params(labelsize=7, colors="#475569")
        ax.spines["top"].set_visible(False)
        ax.spines["right"].set_visible(False)
        plt.tight_layout(pad=0.35)
        fig.savefig(p, dpi=180)
        plt.close(fig)
        return str(p)

    assets["ae_loss"] = _save_curve(
        [h["epoch"] for h in ae_hist],
        [[h["loss"] for h in ae_hist]],
        [""], ["#0D9488"], ["-"], "ae_loss.png", "MSE Loss"
    )
    assets["vae_psnr"] = _save_curve(
        [h["epoch"] for h in vae_hist],
        [[h["psnr"] for h in vae_hist], [h["val"]["psnr"] for h in vae_hist]],
        ["Train PSNR", "Val PSNR"], ["#7C3AED", "#2563EB"], ["-", "--"], "vae_psnr.png", "PSNR (dB)"
    )
    assets["gpt_loss"] = _save_curve(
        [h["step"] for h in gpt_hist],
        [[h["loss"] for h in gpt_hist], [h["val_loss"] for h in gpt_hist]],
        ["Train Loss", "Val Loss"], ["#2563EB", "#D97706"], ["-", "--"], "gpt_loss.png", "Cross-Entropy"
    )

    # 3. Sample UCMerced collage
    sample_names = [
        "ucmerced_sample.jpg", "buildings_sample.jpg", "forest_sample.jpg",
        "ucmerced_undeveloped.jpg", "ucmerced_noisy.jpg", "ucmerced_recon.jpg",
    ]
    existing = [ROOT / "frontend" / "public" / "samples" / n for n in sample_names if (ROOT / "frontend" / "public" / "samples" / n).exists()]
    if existing:
        collage_path = ASSETS_DIR / "ucmerced_collage.png"
        w, h = 150, 150
        canvas = Image.new("RGB", (3 * w + 16, 2 * h + 16), (255, 255, 255))
        for idx, p in enumerate(existing[:6]):
            im = Image.open(p).convert("RGB").resize((w, h))
            r, c = divmod(idx, 3)
            canvas.paste(im, (4 + c * (w + 4), 4 + r * (h + 4)))
        canvas.save(collage_path)
        assets["collage"] = str(collage_path)

    # 4. AE epoch 50 strip (top 2 rows: noisy -> recon)
    ae_ep50 = ROOT / "outputs" / "ae" / "samples" / "epoch_50.png"
    if ae_ep50.exists():
        im = Image.open(ae_ep50)
        W, H = im.size
        crop_ae = im.crop((0, 0, W, int(H * 0.67)))
        ae_strip = ASSETS_DIR / "ae_strip.png"
        crop_ae.save(ae_strip)
        assets["ae_strip"] = str(ae_strip)

    # 5. VAE strips
    vae_interp = ROOT / "outputs" / "vae" / "latent_interpolation_epoch_50.png"
    if vae_interp.exists():
        assets["vae_interp"] = str(vae_interp)
    vae_prior = ROOT / "outputs" / "vae" / "prior_samples_epoch_50.png"
    if vae_prior.exists():
        assets["vae_prior"] = str(vae_prior)

    # 6. Bar chart comparing AE vs VAE PSNR
    comp_chart = ASSETS_DIR / "ae_vs_vae_bars.png"
    fig, ax = plt.subplots(figsize=(4.4, 2.7), dpi=180)
    labels = ["Denoising AE\n(Val PSNR)", "Spatial VAE\n(Full Eval)", "Spatial VAE\n(Val Split)"]
    vals = [29.65, 29.75, 27.49]
    colors = ["#0D9488", "#7C3AED", "#2563EB"]
    y_pos = [2, 1, 0]
    bars = ax.barh(y_pos, vals, height=0.50, color=colors)
    ax.set_yticks(y_pos)
    ax.set_yticklabels(labels, fontsize=8.5, color="#1E2959", fontweight="bold")
    ax.set_xlim(0, 35)
    ax.set_xlabel("Reconstruction PSNR (dB) — Higher is Better", fontsize=8, color="#475569")
    for b, v in zip(bars, vals):
        ax.text(v + 0.6, b.get_y() + b.get_height() / 2, f"{v:.2f} dB",
                va="center", fontsize=8.5, fontweight="bold", color="#1E2959")
    ax.spines["top"].set_visible(False)
    ax.spines["right"].set_visible(False)
    ax.grid(axis="x", linestyle=":", alpha=0.5)
    plt.tight_layout(pad=0.5)
    fig.savefig(comp_chart, dpi=180)
    plt.close(fig)
    assets["comp_chart"] = str(comp_chart)

    return assets


# ---------------------------------------------------------------------------
# Slide Helper Primitives
# ---------------------------------------------------------------------------
def set_bg(slide, color):
    fill = slide.background.fill
    fill.solid()
    fill.fore_color.rgb = color


def add_top_bar(slide, bar_img_path):
    slide.shapes.add_picture(bar_img_path, Inches(0), Inches(0), width=Inches(13.333), height=Inches(0.08))


def add_header(slide, kicker, title, dark=False, kicker_color=BLUE):
    bar = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0.65), Inches(0.42), Inches(0.06), Inches(0.22))
    bar.fill.solid()
    bar.fill.fore_color.rgb = GOLD if dark else kicker_color
    bar.line.fill.background()

    tb = slide.shapes.add_textbox(Inches(0.78), Inches(0.37), Inches(11.5), Inches(0.30))
    tf = tb.text_frame
    tf.word_wrap = True
    tf.margin_left = tf.margin_top = tf.margin_right = tf.margin_bottom = 0
    p = tf.paragraphs[0]
    p.text = kicker.upper()
    p.font.name = FONT_FAMILY
    p.font.size = Pt(10.5)
    p.font.bold = True
    p.font.color.rgb = GOLD if dark else kicker_color

    tb2 = slide.shapes.add_textbox(Inches(0.65), Inches(0.70), Inches(12.0), Inches(0.64))
    tf2 = tb2.text_frame
    tf2.word_wrap = True
    tf2.margin_left = tf2.margin_top = tf2.margin_right = tf2.margin_bottom = 0
    p2 = tf2.paragraphs[0]
    p2.text = title
    p2.font.name = FONT_FAMILY
    p2.font.size = Pt(25)
    p2.font.bold = True
    p2.font.color.rgb = WHITE if dark else NAVY_TEXT


def add_footer(slide, section, page_num, dark=False):
    tb = slide.shapes.add_textbox(Inches(0.65), Inches(7.04), Inches(10.5), Inches(0.28))
    tf = tb.text_frame
    tf.margin_left = tf.margin_top = tf.margin_right = tf.margin_bottom = 0
    p = tf.paragraphs[0]
    p.text = f"MIT Academy of Engineering · UrbanGen AI · {section}"
    p.font.name = FONT_FAMILY
    p.font.size = Pt(9.5)
    p.font.color.rgb = LIGHT_MUTED if dark else MUTED_TEXT

    tb_n = slide.shapes.add_textbox(Inches(11.8), Inches(7.04), Inches(0.88), Inches(0.28))
    tf_n = tb_n.text_frame
    tf_n.margin_left = tf_n.margin_top = tf_n.margin_right = tf_n.margin_bottom = 0
    p_n = tf_n.paragraphs[0]
    p_n.alignment = PP_ALIGN.RIGHT
    p_n.text = f"{page_num} / 14"
    p_n.font.name = FONT_FAMILY
    p_n.font.size = Pt(9.5)
    p_n.font.color.rgb = LIGHT_MUTED if dark else MUTED_TEXT


def add_card(slide, x, y, w, h, border_color=BLUE, fill_color=WHITE, border_pt=1.25):
    card = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(x), Inches(y), Inches(w), Inches(h))
    card.adjustments[0] = 0.05
    card.fill.solid()
    card.fill.fore_color.rgb = fill_color
    card.line.color.rgb = border_color
    card.line.width = Pt(border_pt)
    return card


def add_pill(slide, x, y, w, h, text, fill_color, text_color=WHITE, font_size=10.5):
    pill = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(x), Inches(y), Inches(w), Inches(h))
    pill.adjustments[0] = 0.45
    pill.fill.solid()
    pill.fill.fore_color.rgb = fill_color
    pill.line.fill.background()
    tf = pill.text_frame
    tf.word_wrap = True
    tf.vertical_anchor = MSO_ANCHOR.MIDDLE
    p = tf.paragraphs[0]
    p.alignment = PP_ALIGN.CENTER
    p.text = text
    p.font.name = FONT_FAMILY
    p.font.size = Pt(font_size)
    p.font.bold = True
    p.font.color.rgb = text_color
    return pill


def add_text_in_box(slide, x, y, w, h, lines, align=PP_ALIGN.LEFT):
    tb = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = tb.text_frame
    tf.word_wrap = True
    tf.margin_left = tf.margin_top = tf.margin_right = tf.margin_bottom = 0
    for idx, item in enumerate(lines):
        txt, sz, bld, col, sp = item
        p = tf.paragraphs[0] if idx == 0 else tf.add_paragraph()
        p.alignment = align
        p.text = txt
        p.font.name = FONT_FAMILY
        p.font.size = Pt(sz)
        p.font.bold = bld
        p.font.color.rgb = col
        p.space_after = Pt(sp)
    return tb


def style_table(table, col_widths, headers, rows, font_size=10.0, header_bg=NAVY_TEXT):
    for i, w in enumerate(col_widths):
        table.columns[i].width = Inches(w)
    for c_idx, h_text in enumerate(headers):
        cell = table.cell(0, c_idx)
        cell.fill.solid()
        cell.fill.fore_color.rgb = header_bg
        cell.vertical_anchor = MSO_ANCHOR.MIDDLE
        cell.margin_left = Inches(0.09); cell.margin_right = Inches(0.07)
        cell.margin_top = Inches(0.05); cell.margin_bottom = Inches(0.05)
        p = cell.text_frame.paragraphs[0]
        p.text = h_text
        p.font.name = FONT_FAMILY; p.font.size = Pt(font_size); p.font.bold = True; p.font.color.rgb = WHITE

    for r_idx, row in enumerate(rows, start=1):
        bg = ZEBRA_ROW if r_idx % 2 == 1 else ZEBRA_ALT
        for c_idx, val in enumerate(row):
            cell = table.cell(r_idx, c_idx)
            cell.fill.solid()
            cell.fill.fore_color.rgb = bg
            cell.vertical_anchor = MSO_ANCHOR.MIDDLE
            cell.margin_left = Inches(0.09); cell.margin_right = Inches(0.07)
            cell.margin_top = Inches(0.04); cell.margin_bottom = Inches(0.04)
            p = cell.text_frame.paragraphs[0]
            p.text = val
            p.font.name = FONT_FAMILY
            p.font.size = Pt(font_size - 0.5)
            p.font.bold = (c_idx == 0)
            p.font.color.rgb = NAVY_TEXT if c_idx == 0 else BODY_TEXT


def draw_arch_pipeline(slide, y, stages, accent):
    """Draw a clean horizontal architecture block diagram across the slide."""
    n = len(stages)
    gap = 0.28
    total_w = 12.03
    box_w = (total_w - gap * (n - 1)) / n
    for i, (title, sub) in enumerate(stages):
        x = 0.65 + i * (box_w + gap)
        is_core = (i == n // 2)
        add_card(
            slide, x, y, box_w, 0.94,
            border_color=accent,
            fill_color=accent if is_core else WHITE,
            border_pt=1.5 if is_core else 1.2,
        )
        add_text_in_box(slide, x + 0.08, y + 0.14, box_w - 0.16, 0.70, [
            (title, 10.5, True, WHITE if is_core else NAVY_TEXT, 2),
            (sub, 9.0, False, LIGHT_MUTED if is_core else MUTED_TEXT, 0),
        ], align=PP_ALIGN.CENTER)
        if i < n - 1:
            add_text_in_box(slide, x + box_w + 0.02, y + 0.28, gap - 0.04, 0.32, [
                ("→", 13, True, accent, 0),
            ], align=PP_ALIGN.CENTER)


# ---------------------------------------------------------------------------
# Build 14-Slide Presentation
# ---------------------------------------------------------------------------
def build_presentation():
    assets = build_assets()
    prs = Presentation()
    prs.slide_width = Inches(13.333)
    prs.slide_height = Inches(7.5)
    blank = prs.slide_layouts[6]

    # =========================================================================
    # SLIDE 1 — Title (Dark Navy)
    # =========================================================================
    s1 = prs.slides.add_slide(blank)
    set_bg(s1, DARK_BG)
    add_top_bar(s1, assets["top_bar"])

    add_card(s1, 0.65, 0.42, 3.35, 0.60, border_color=RGBColor(71, 85, 145), fill_color=DARK_CARD, border_pt=1.0)
    add_text_in_box(s1, 0.80, 0.49, 3.10, 0.46, [
        ("MIT  |  Academy of Engineering", 12, True, WHITE, 1),
        ("Autonomous Institute · SPPU Pune · Course 2304422L", 8, False, LIGHT_MUTED, 0),
    ])

    bar = s1.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0.65), Inches(1.36), Inches(0.06), Inches(0.22))
    bar.fill.solid(); bar.fill.fore_color.rgb = GOLD; bar.line.fill.background()
    add_text_in_box(s1, 0.78, 1.32, 8.5, 0.30, [
        ("GENERATIVE AI PRACTICAL SUBMISSION · 30 MARKS", 11, True, GOLD, 0),
    ])
    add_text_in_box(s1, 0.65, 1.66, 11.8, 1.45, [
        ("UrbanGen AI", 48, True, WHITE, 4),
        ("Edge-Deployable Generative Framework for Aerial Remote Sensing\nand Municipal Urban Planning", 17, False, LIGHT_MUTED, 0),
    ])

    add_card(s1, 0.65, 3.60, 6.45, 1.92, border_color=GOLD, fill_color=DARK_CARD, border_pt=1.4)
    add_text_in_box(s1, 0.90, 3.76, 6.0, 1.65, [
        ("GROUP MEMBERS (PRN)", 10.5, True, GOLD, 6),
        ("Abhay Bhise · PRN 202402040016", 12.5, False, WHITE, 3),
        ("Vedant Ingle · PRN 202402040031", 12.5, False, WHITE, 3),
        ("Disha Satpute · PRN 202402040019", 12.5, False, WHITE, 3),
        ("Vaishnavi Phad · PRN 202402040006", 12.5, False, WHITE, 0),
    ])

    add_card(s1, 7.35, 3.60, 5.33, 1.92, border_color=BLUE, fill_color=DARK_CARD, border_pt=1.4)
    add_text_in_box(s1, 7.60, 3.76, 4.9, 1.65, [
        ("PROJECT GUIDE", 10.5, True, RGBColor(147, 197, 253), 6),
        ("Dr. Savita Mane", 15, True, WHITE, 4),
        ("Department of Computer Engineering", 12, False, LIGHT_MUTED, 4),
        ("MIT Academy of Engineering, Pune", 11.5, False, LIGHT_MUTED, 0),
    ])

    add_pill(s1, 0.65, 5.80, 2.20, 0.38, "Denoising Autoencoder", TEAL)
    add_pill(s1, 3.00, 5.80, 1.95, 0.38, "Spatial β-VAE", PURPLE)
    add_pill(s1, 5.10, 5.80, 2.20, 0.38, "MiniGPT Transformer", BLUE)

    add_text_in_box(s1, 0.65, 6.92, 9.0, 0.28, [
        ("MIT Academy of Engineering · Affiliated to Savitribai Phule Pune University", 10, False, LIGHT_MUTED, 0),
    ])
    add_text_in_box(s1, 10.0, 6.92, 2.68, 0.28, [
        ("Academic Year 2026-27", 10, False, LIGHT_MUTED, 0),
    ], align=PP_ALIGN.RIGHT)

    # =========================================================================
    # SLIDE 2 — Index (Light)
    # =========================================================================
    s2 = prs.slides.add_slide(blank)
    set_bg(s2, LIGHT_BG)
    add_top_bar(s2, assets["top_bar"])
    add_header(s2, "INDEX", "What this presentation covers (14 slides)")
    add_footer(s2, "Index", 2)

    idx_items = [
        ("01", "Problem statement & research gap", "Slide 3", BLUE),
        ("02", "Literature survey", "Slide 4", BLUE),
        ("03", "Objectives, outcomes & limits", "Slide 5", BLUE),
        ("04", "System design & datasets", "Slide 6", PURPLE),
        ("05", "Module 1–3 architectures", "Slides 7–9", PURPLE),
        ("06", "Testing, deployment & ethics", "Slide 10", PURPLE),
        ("07", "Comparative analysis & challenges", "Slides 11–12", AMBER),
        ("08", "Conclusion & future scope", "Slide 13", AMBER),
        ("09", "References", "Slide 14", AMBER),
    ]
    for i, (num, title, sl, col) in enumerate(idx_items):
        r, c = divmod(i, 3)
        x = 0.65 + c * 4.08
        y = 1.62 + r * 1.68
        add_card(s2, x, y, 3.85, 1.42, border_color=col, fill_color=WHITE, border_pt=1.35)
        add_text_in_box(s2, x + 0.22, y + 0.16, 3.4, 1.12, [
            (num, 20, True, col, 4),
            (title, 13, True, NAVY_TEXT, 2),
            (sl, 10.5, False, MUTED_TEXT, 0),
        ])

    # =========================================================================
    # SLIDE 3 — Problem Statement & Research Gap (Dark Navy)
    # =========================================================================
    s3 = prs.slides.add_slide(blank)
    set_bg(s3, DARK_BG)
    add_top_bar(s3, assets["top_bar"])
    add_header(s3, "PROBLEM STATEMENT & RESEARCH GAP", "Bridging noisy aerial telemetry, spatial anomalies,\nand statutory urban policy on edge hardware", dark=True)
    add_footer(s3, "Problem & research gap", 3, dark=True)

    add_card(s3, 0.65, 1.56, 12.03, 1.12, border_color=BLUE, fill_color=DARK_CARD, border_pt=1.2)
    add_text_in_box(s3, 0.88, 1.70, 11.55, 0.88, [
        ("PROBLEM STATEMENT", 10, True, RGBColor(147, 197, 253), 3),
        ("Municipal planners rely on manual satellite inspection and static GIS layers that cannot repair sensor noise, rank subtle spatial anomalies, or translate ward land-use statistics into statutory sustainability recommendations.", 12.5, False, WHITE, 0),
    ])

    gaps = [
        ("GAP 01 · FRAGMENTED PIPELINES", "Existing studies treat denoising, latent modeling, and policy text as isolated tasks rather than one cooperative pipeline."),
        ("GAP 02 · 1D SPATIAL FLATTENING", "Standard remote-sensing VAEs flatten 2D feature maps into 1D vectors, destroying parcel coordinate adjacency."),
        ("GAP 03 · VISION-TO-BYLAW DISCONNECT", "Legacy GIS workflows lack a grounded mechanism linking ward land-use counts to DCPR-2017 zoning & drainage rules."),
        ("GAP 04 · CLOUD & SOVEREIGNTY BARRIER", "Large foundation models require datacenter GPUs and cloud uploads, risking municipal cadastral data sovereignty."),
    ]
    for i, (head, desc) in enumerate(gaps):
        r, c = divmod(i, 2)
        x = 0.65 + c * 6.15
        y = 2.94 + r * 1.92
        add_card(s3, x, y, 5.88, 1.70, border_color=GOLD, fill_color=DARK_CARD, border_pt=1.35)
        add_text_in_box(s3, x + 0.22, y + 0.20, 5.44, 1.32, [
            (head, 11, True, GOLD, 6),
            (desc, 11.5, False, LIGHT_MUTED, 0),
        ])

    # =========================================================================
    # SLIDE 4 — Literature Survey (Light)
    # =========================================================================
    s4 = prs.slides.add_slide(blank)
    set_bg(s4, LIGHT_BG)
    add_top_bar(s4, assets["top_bar"])
    add_header(s4, "LITERATURE SURVEY", "Eight foundational works this project builds on")
    add_footer(s4, "Literature survey", 4)

    lit_headers = ["#", "Authors (Year)", "Technique", "Key Contribution", "Used in UrbanGen AI"]
    lit_rows = [
        ["1", "Yang & Newsam (2010)", "UCMerced LandUse", "21-class aerial remote sensing benchmark (2,100 tiles)", "Vision training & evaluation dataset"],
        ["2", "Ronneberger et al. (2015)", "U-Net Skip Connections", "Encoder-decoder skips preserve fine spatial edges", "Denoising AE & Spatial VAE decoder"],
        ["3", "He et al. (2016)", "ResNet-18 Backbone", "Residual blocks enable stable transfer learning", "Pretrained encoder (AE & VAE)"],
        ["4", "Kingma & Welling (2014)", "Variational Autoencoder", "Reparameterization trick + ELBO latent space", "Spatial β-VAE probabilistic latent"],
        ["5", "Higgins et al. (2017)", "β-VAE", "Weighted KL term balances fidelity & disentanglement", "Controlled β=1e-4 + free-bits training"],
        ["6", "Vaswani et al. (2017)", "Transformer", "Scaled dot-product self-attention replaces recurrence", "MiniGPT causal attention blocks"],
        ["7", "Radford et al. (2019)", "GPT (Decoder-Only)", "Autoregressive next-token LM with pre-norm blocks", "MiniGPT urban policy generator"],
        ["8", "Wang et al. (2004)", "PSNR & SSIM", "Quantitative fidelity benchmarking for restoration", "AE vs. VAE comparative evaluation"],
    ]
    tbl4 = s4.shapes.add_table(len(lit_rows) + 1, 5, Inches(0.65), Inches(1.56), Inches(12.03), Inches(5.10))
    style_table(tbl4.table, [0.45, 2.25, 2.25, 4.18, 2.90], lit_headers, lit_rows, font_size=10.5)

    # =========================================================================
    # SLIDE 5 — Objectives, Outcomes & Limitations (Light)
    # =========================================================================
    s5 = prs.slides.add_slide(blank)
    set_bg(s5, LIGHT_BG)
    add_top_bar(s5, assets["top_bar"])
    add_header(s5, "OBJECTIVES, OUTCOMES & LIMITATIONS", "Project goals, delivered results, and practical boundaries")
    add_footer(s5, "Objectives, outcomes & limits", 5)

    add_card(s5, 0.65, 1.56, 3.85, 5.15, border_color=BLUE, fill_color=WHITE, border_pt=1.35)
    add_text_in_box(s5, 0.85, 1.74, 3.45, 4.80, [
        ("OBJECTIVES", 11, True, BLUE, 8),
        ("01 Denoise Tiles", 11.5, True, NAVY_TEXT, 1),
        ("Restore noisy 128×128 aerial tiles via U-Net AE.", 10.5, False, BODY_TEXT, 8),
        ("02 Spatial Latent & Anomalies", 11.5, True, NAVY_TEXT, 1),
        ("Preserve 2D layout in 64×8×8 β-VAE for morphing & z-scores.", 10.5, False, BODY_TEXT, 8),
        ("03 Draft Urban Policy", 11.5, True, NAVY_TEXT, 1),
        ("Train MiniGPT from scratch on PMC bylaws.", 10.5, False, BODY_TEXT, 8),
        ("04 Ethical Edge App", 11.5, True, NAVY_TEXT, 1),
        ("Deploy React + FastAPI with advisory guardrails.", 10.5, False, BODY_TEXT, 0),
    ])

    add_card(s5, 4.74, 1.56, 3.85, 5.15, border_color=TEAL, fill_color=WHITE, border_pt=1.35)
    add_text_in_box(s5, 4.94, 1.74, 3.45, 2.35, [
        ("DELIVERED OUTCOMES", 11, True, TEAL, 8),
        ("• Denoising AE: 29.65 dB PSNR, 0.8649 SSIM (+7.05 dB gain)", 10.5, False, BODY_TEXT, 5),
        ("• Spatial β-VAE: 27.49 dB val PSNR, 60.72 nats KL (no collapse)", 10.5, False, BODY_TEXT, 5),
        ("• MiniGPT: 1.087–1.110 perplexity on PMC corpus", 10.5, False, BODY_TEXT, 5),
        ("• Edge Green AI: 6 GB RTX 4050, live Vercel + Render app", 10.5, False, BODY_TEXT, 0),
    ])
    if "collage" in assets:
        s5.shapes.add_picture(assets["collage"], Inches(4.94), Inches(4.22), width=Inches(3.45))

    add_card(s5, 8.83, 1.56, 3.85, 5.15, border_color=AMBER, fill_color=WHITE, border_pt=1.35)
    add_text_in_box(s5, 9.03, 1.74, 3.45, 4.80, [
        ("PRACTICAL LIMITATIONS", 11, True, AMBER, 8),
        ("• 128×128 Footprint", 11.5, True, NAVY_TEXT, 1),
        ("0.3 m GSD (38.4×38.4 m) requires tiling for whole cities.", 10.5, False, BODY_TEXT, 8),
        ("• RGB-Only Input", 11.5, True, NAVY_TEXT, 1),
        ("Lacks infrared NDVI bands and LiDAR 3D height data.", 10.5, False, BODY_TEXT, 8),
        ("• Jurisdictional Scope", 11.5, True, NAVY_TEXT, 1),
        ("MiniGPT is trained specifically on Pune DCPR-2017 rules.", 10.5, False, BODY_TEXT, 8),
        ("• 512 MB Cloud RAM", 11.5, True, NAVY_TEXT, 1),
        ("Render Free Tier swaps one model at a time via _MODEL_LOCK.", 10.5, False, BODY_TEXT, 0),
    ])

    # =========================================================================
    # SLIDE 6 — System Design & Datasets (Light)
    # =========================================================================
    s6 = prs.slides.add_slide(blank)
    set_bg(s6, LIGHT_BG)
    add_top_bar(s6, assets["top_bar"])
    add_header(s6, "SYSTEM DESIGN & DATA COLLECTION", "End-to-end multimodal workflow and curated datasets")
    add_footer(s6, "System design", 6)

    col_labels = [(0.65, "INPUT"), (2.95, "PREPROCESS"), (5.35, "3 CORE MODELS"), (7.85, "EVALUATE"), (10.25, "INTERFACE")]
    for lx, ltxt in col_labels:
        add_text_in_box(s6, lx, 1.48, 2.1, 0.25, [(ltxt, 9.5, True, MUTED_TEXT, 0)])

    add_card(s6, 0.65, 1.78, 2.0, 0.90, border_color=SLATE_BORDER, fill_color=WHITE, border_pt=1.0)
    add_text_in_box(s6, 0.75, 1.94, 1.8, 0.60, [("Pune GIS Stats\n& Corpus (241 KB)", 10.5, True, NAVY_TEXT, 0)], align=PP_ALIGN.CENTER)

    add_card(s6, 2.95, 1.78, 2.05, 0.90, border_color=SLATE_BORDER, fill_color=WHITE, border_pt=1.0)
    add_text_in_box(s6, 3.05, 1.94, 1.85, 0.60, [("Char Tokenize\nblock_size = 192", 10.5, True, NAVY_TEXT, 0)], align=PP_ALIGN.CENTER)

    add_pill(s6, 5.35, 1.83, 2.15, 0.80, "MiniGPT Transformer\n4 Layers · 4 Heads", BLUE, font_size=10.5)

    add_card(s6, 7.85, 1.78, 2.05, 0.90, border_color=SLATE_BORDER, fill_color=WHITE, border_pt=1.0)
    add_text_in_box(s6, 7.95, 1.94, 1.85, 0.60, [("Val Loss · PPL\nBPC (0.1199)", 10.5, True, NAVY_TEXT, 0)], align=PP_ALIGN.CENTER)

    add_card(s6, 0.65, 2.88, 2.0, 2.10, border_color=SLATE_BORDER, fill_color=WHITE, border_pt=1.0)
    add_text_in_box(s6, 0.75, 3.45, 1.8, 0.95, [("Aerial Tiles\nUCMerced\n2,100 RGB", 11, True, NAVY_TEXT, 0)], align=PP_ALIGN.CENTER)

    add_card(s6, 2.95, 2.88, 2.05, 2.10, border_color=SLATE_BORDER, fill_color=WHITE, border_pt=1.0)
    add_text_in_box(s6, 3.05, 3.40, 1.85, 1.05, [("Resize 128×128\nNorm [-1, 1]\nNoise σ=0.15", 10.5, True, NAVY_TEXT, 0)], align=PP_ALIGN.CENTER)

    add_pill(s6, 5.35, 2.96, 2.15, 0.88, "Denoising AE\nResNet18 + U-Net", TEAL, font_size=10.5)
    add_pill(s6, 5.35, 4.00, 2.15, 0.88, "Spatial β-VAE\n64×8×8 Latent", PURPLE, font_size=10.5)

    add_card(s6, 7.85, 2.88, 2.05, 2.10, border_color=SLATE_BORDER, fill_color=WHITE, border_pt=1.0)
    add_text_in_box(s6, 7.95, 3.40, 1.85, 1.05, [("MSE · PSNR · SSIM\nKL Divergence\nAnomaly z-score", 10.5, True, NAVY_TEXT, 0)], align=PP_ALIGN.CENTER)

    add_card(s6, 10.25, 1.78, 2.43, 3.20, border_color=NAVY_TEXT, fill_color=DARK_BG, border_pt=1.0)
    add_text_in_box(s6, 10.42, 2.05, 2.10, 2.75, [
        ("Live Web App", 13.5, True, WHITE, 5),
        ("React + FastAPI", 11, True, GOLD, 8),
        ("• Tile Denoising (AE)", 10, False, LIGHT_MUTED, 4),
        ("• Anomaly Map (VAE)", 10, False, LIGHT_MUTED, 4),
        ("• Latent Morph (VAE)", 10, False, LIGHT_MUTED, 4),
        ("• Plan Draft (MiniGPT)", 10, False, LIGHT_MUTED, 4),
        ("• Governance Docs", 10, False, LIGHT_MUTED, 0),
    ])

    for ax_x, ay_y in [(2.69, 2.20), (5.04, 2.20), (7.54, 2.20), (9.94, 2.20),
                       (2.69, 3.90), (5.04, 3.38), (5.04, 4.42), (7.54, 3.38), (7.54, 4.42), (9.94, 3.90)]:
        add_text_in_box(s6, ax_x, ay_y - 0.12, 0.28, 0.28, [("→", 12, True, MUTED_TEXT, 0)], align=PP_ALIGN.CENTER)

    ds_bottom = [
        ("UCMERCED LANDUSE · 2,100 TILES", "21 urban classes (100/class), stratified seed-42 split, 128×128 RGB.", BLUE),
        ("PUNE CORPUS · 241,400 CHARS", "Curated Pune DCPR-2017 & SuDS rules (90/10 train/val split).", AMBER),
        ("CALIBRATION · 294 VAL TILES", "Pre-computed VAE MSE baseline (μ=0.00675, σ=0.00450) for cloud z-scores.", PURPLE),
    ]
    for i, (dh, dd, dc) in enumerate(ds_bottom):
        x = 0.65 + i * 4.08
        add_card(s6, x, 5.28, 3.85, 1.42, border_color=dc, fill_color=WHITE, border_pt=1.25)
        add_text_in_box(s6, x + 0.18, 5.44, 3.48, 1.12, [
            (dh, 10, True, dc, 4),
            (dd, 10.5, False, BODY_TEXT, 0),
        ])

    # =========================================================================
    # SLIDE 7 — DEDICATED MODEL 1: Denoising Autoencoder (AE)
    # =========================================================================
    s7 = prs.slides.add_slide(blank)
    set_bg(s7, LIGHT_BG)
    add_top_bar(s7, assets["top_bar"])
    add_header(s7, "MODEL 1 OF 3 · DENOISING AUTOENCODER (U-NET AE)", "Restoring noisy aerial imagery with ResNet-18 + U-Net skips", kicker_color=TEAL)
    add_footer(s7, "Model 1 · Denoising AE", 7)

    draw_arch_pipeline(s7, 1.54, [
        ("Noisy Input", "128×128×3 (σ=0.15)"),
        ("ResNet-18 Stem–L2", "64×64 → 16×16"),
        ("Bottleneck (L3)", "8×8×256 Latent"),
        ("U-Net Decoder", "ConvT + Skip Concat"),
        ("Clean Output", "128×128×3 Tanh"),
    ], TEAL)

    add_card(s7, 0.65, 2.72, 5.85, 4.02, border_color=TEAL, fill_color=WHITE, border_pt=1.35)
    add_text_in_box(s7, 0.88, 2.90, 5.40, 3.70, [
        ("WHAT IT IS & WHY THIS ARCHITECTURE", 10.5, True, TEAL, 6),
        ("A deterministic denoising autoencoder trained to reconstruct clean satellite parcels from Gaussian-corrupted inputs (σ=0.15).", 11, False, BODY_TEXT, 8),
        ("• Encoder: ImageNet-pretrained ResNet-18 up to Layer 3 (3.87M total params; frozen first 5 epochs, unfrozen for 45 epochs).", 10.5, False, BODY_TEXT, 5),
        ("• Lateral U-Net Skips: Concatenates Stem (64×64), Layer 1 (32×32), and Layer 2 (16×16) into decoder blocks to bypass bottleneck blur.", 10.5, False, BODY_TEXT, 5),
        ("• Objective & Hyperparams: Pixel MSE loss, Adam (lr=1e-4), batch 32, grad clip 1.0.", 10.5, False, BODY_TEXT, 8),
        ("Measured Result: 29.65 dB PSNR (+7.05 dB over bottleneck), 0.8649 SSIM, 0.00585 MSE.", 11, True, NAVY_TEXT, 0),
    ])

    add_card(s7, 6.75, 2.72, 5.93, 1.95, border_color=SLATE_BORDER, fill_color=WHITE, border_pt=1.0)
    add_text_in_box(s7, 6.92, 2.82, 5.5, 0.25, [("Epoch 50 Output: Noisy Input (top) → Denoised Reconstruction (bottom)", 10, True, NAVY_TEXT, 0)])
    if "ae_strip" in assets:
        s7.shapes.add_picture(assets["ae_strip"], Inches(6.92), Inches(3.12), width=Inches(5.58))

    add_card(s7, 6.75, 4.82, 5.93, 1.92, border_color=SLATE_BORDER, fill_color=WHITE, border_pt=1.0)
    add_text_in_box(s7, 6.92, 4.90, 5.5, 0.25, [("50-Epoch Training MSE Convergence (outputs/ae/history.json)", 10, True, NAVY_TEXT, 0)])
    if "ae_loss" in assets:
        s7.shapes.add_picture(assets["ae_loss"], Inches(6.92), Inches(5.16), width=Inches(5.55), height=Inches(1.50))

    # =========================================================================
    # SLIDE 8 — DEDICATED MODEL 2: Spatial β-VAE
    # =========================================================================
    s8 = prs.slides.add_slide(blank)
    set_bg(s8, LIGHT_BG)
    add_top_bar(s8, assets["top_bar"])
    add_header(s8, "MODEL 2 OF 3 · SPATIAL β-VAE", "Topology-preserving probabilistic latent space & anomaly engine", kicker_color=PURPLE)
    add_footer(s8, "Model 2 · Spatial β-VAE", 8)

    draw_arch_pipeline(s8, 1.54, [
        ("Clean Tile", "128×128×3 RGB"),
        ("ResNet-18 + μ,σ", "Two 1×1 Conv Heads"),
        ("Spatial Latent z", "64×8×8 Tensor"),
        ("Compact Skips", "16-ch + 0.2 Dropout"),
        ("Recon + Anomaly", "Tile & MSE Map"),
    ], PURPLE)

    add_card(s8, 0.65, 2.72, 5.85, 4.02, border_color=PURPLE, fill_color=WHITE, border_pt=1.35)
    add_text_in_box(s8, 0.88, 2.90, 5.40, 3.70, [
        ("WHAT IT IS & WHY THIS ARCHITECTURE", 10.5, True, PURPLE, 6),
        ("A Variational Autoencoder that keeps its latent as an unflattened 3D spatial tensor (64×8×8) so parcel geometry stays intact.", 11, False, BODY_TEXT, 8),
        ("• Anti-Collapse Design: Narrow 16-channel projected skips + 20% skip dropout prevent the decoder from ignoring z.", 10.5, False, BODY_TEXT, 5),
        ("• Pareto ELBO Loss: 0.7·L1 + 0.3·MSE + β·KL (β=1e-4, 2-epoch KL warmup, free bits=0.01/dim).", 10.5, False, BODY_TEXT, 5),
        ("• Anomaly Engine: Flags structural outliers via z-score against 294-tile baseline (μ=0.00675, σ=0.00450).", 10.5, False, BODY_TEXT, 8),
        ("Measured Result: 27.49 dB Val PSNR (29.75 dB eval), 60.72 nats KL, smooth morphing.", 11, True, NAVY_TEXT, 0),
    ])

    add_card(s8, 6.75, 2.72, 5.93, 1.95, border_color=SLATE_BORDER, fill_color=WHITE, border_pt=1.0)
    add_text_in_box(s8, 6.92, 2.82, 5.5, 0.25, [("Epoch 50 Latent Interpolation (z₀ → z₁) & Prior Samples N(0, I)", 10, True, NAVY_TEXT, 0)])
    if "vae_interp" in assets:
        s8.shapes.add_picture(assets["vae_interp"], Inches(6.92), Inches(3.12), width=Inches(5.58))
    if "vae_prior" in assets:
        s8.shapes.add_picture(assets["vae_prior"], Inches(6.92), Inches(3.90), width=Inches(5.58))

    add_card(s8, 6.75, 4.82, 5.93, 1.92, border_color=SLATE_BORDER, fill_color=WHITE, border_pt=1.0)
    add_text_in_box(s8, 6.92, 4.90, 5.5, 0.25, [("50-Epoch Train vs. Validation PSNR (outputs/vae/history.json)", 10, True, NAVY_TEXT, 0)])
    if "vae_psnr" in assets:
        s8.shapes.add_picture(assets["vae_psnr"], Inches(6.92), Inches(5.16), width=Inches(5.55), height=Inches(1.50))

    # =========================================================================
    # SLIDE 9 — DEDICATED MODEL 3: MiniGPT Urban Policy Transformer
    # =========================================================================
    s9 = prs.slides.add_slide(blank)
    set_bg(s9, LIGHT_BG)
    add_top_bar(s9, assets["top_bar"])
    add_header(s9, "MODEL 3 OF 3 · MINIGPT URBAN POLICY TRANSFORMER", "From-scratch causal decoder-only Transformer for statutory planning", kicker_color=BLUE)
    add_footer(s9, "Model 3 · MiniGPT Transformer", 9)

    draw_arch_pipeline(s9, 1.54, [
        ("GIS Prompt", "Pune Ward Stats"),
        ("Tok + Pos Emb", "Char Vocab, T=192"),
        ("4× Causal Blocks", "4 Heads · d=256 · GELU"),
        ("Weight-Tied Head", "LayerNorm → Logits"),
        ("Policy Draft", "top-k=40 · Temp=0.8"),
    ], BLUE)

    add_card(s9, 0.65, 2.72, 5.85, 4.02, border_color=BLUE, fill_color=WHITE, border_pt=1.35)
    add_text_in_box(s9, 0.88, 2.90, 5.40, 3.70, [
        ("WHAT IT IS & WHY THIS ARCHITECTURE", 10.5, True, BLUE, 6),
        ("A compact autoregressive decoder-only Transformer trained from scratch on localized Pune urban planning & DCPR-2017 bylaws.", 11, False, BODY_TEXT, 8),
        ("• Pre-Norm Transformer: 4 blocks, 4 causal self-attention heads, 256-dim embeddings, 1,024-dim GELU MLP, 192-char window.", 10.5, False, BODY_TEXT, 5),
        ("• Grounded Prompting: Live Pune OSM land-use & waterway stats compose the prompt prefix to prevent statute hallucination.", 10.5, False, BODY_TEXT, 5),
        ("• Training: 1,000 steps, AdamW (lr=3e-4), grad clip 1.0, weight-tied embedding/output head.", 10.5, False, BODY_TEXT, 8),
        ("Measured Result: Val Loss 0.1043, Perplexity 1.087, BPC 0.1199.", 11, True, NAVY_TEXT, 0),
    ])

    add_card(s9, 6.75, 2.72, 5.93, 2.02, border_color=SLATE_BORDER, fill_color=WHITE, border_pt=1.0)
    add_text_in_box(s9, 6.92, 2.82, 5.5, 0.25, [("1,000-Step Train vs. Validation Loss (outputs/gpt/history.json)", 10, True, NAVY_TEXT, 0)])
    if "gpt_loss" in assets:
        s9.shapes.add_picture(assets["gpt_loss"], Inches(6.92), Inches(3.10), width=Inches(5.55), height=Inches(1.55))

    add_card(s9, 6.75, 4.88, 5.93, 1.86, border_color=BLUE, fill_color=DARK_BG, border_pt=1.2)
    add_text_in_box(s9, 6.95, 5.00, 5.55, 1.65, [
        ("LIVE POLICY OUTPUT SAMPLE (ADVISORY ONLY)", 9.5, True, GOLD, 4),
        ("Prompt: Context: a Pune ward where dominant land use is residential (62%) served by tertiary roads with natural drainage.", 9.5, False, LIGHT_MUTED, 4),
        ("Output: - Maintain 15 m SuDS green buffer along drainage; - Prioritize mixed-use FSI along arterial transit corridors.", 10, False, WHITE, 0),
    ])

    # =========================================================================
    # SLIDE 10 — Testing, Deployment, Ethics & Safety
    # =========================================================================
    s10 = prs.slides.add_slide(blank)
    set_bg(s10, LIGHT_BG)
    add_top_bar(s10, assets["top_bar"])
    add_header(s10, "IMPLEMENTATION · TESTING, DEPLOYMENT, ETHICS & SAFETY", "From Colab notebooks to a responsible live web application")
    add_footer(s10, "Testing, deployment & ethics", 10)

    q_cards = [
        ("TESTING AND ITERATION", BLUE, [
            "• Stratified seed-42 split guarantees zero overlap between train and validation tiles.",
            "• Pre-computed 294-tile VAE anomaly baseline (mean=0.00675, std=0.00450) for cloud parity.",
            "• Serialized model loading (_MODEL_LOCK) verified on 512 MB RAM without OOM crashes.",
        ]),
        ("DEPLOYMENT · REACT + FASTAPI + COLAB", PURPLE, [
            "• Live React/Vite UI (Vercel) + FastAPI/PyTorch API (Render) with /infer/ae, /infer/vae, /generate/plan.",
            "• Dedicated interactive Governance tab surfacing ETHICS.md, PRIVACY.md, SECURITY.md, MODEL_CARD.md.",
            "• 3 standalone Colab notebooks (.ipynb + .pdf) packaged in submission/ for Moodle reproducibility.",
        ]),
        ("ETHICS AND BIAS", AMBER, [
            "• Geographic bias: UCMerced reflects US urban layouts; results require local calibration for Indian cities.",
            "• Data sovereignty: public open-access tiles & aggregated ward stats only; zero personal or private PII.",
            "• Corpus transparency: MiniGPT trains only on curated municipal bylaws, never unverified web scrapes.",
        ]),
        ("RESPONSIBLE AI AND SAFETY", ROSE, [
            "• Every generated plan and anomaly score is explicitly tagged Advisory Only — Human Review Required.",
            "• Outputs assist municipal planners and never automate zoning approvals or demolition enforcement.",
            "• Input validation (8 MB upload cap, strict MIME checks) and rate limiting protect public endpoints.",
        ]),
    ]
    for i, (qtitle, qcol, bullets) in enumerate(q_cards):
        r, c = divmod(i, 2)
        x = 0.65 + c * 6.15
        y = 1.62 + r * 2.60
        add_card(s10, x, y, 5.88, 2.38, border_color=qcol, fill_color=WHITE, border_pt=1.4)
        lines = [(qtitle, 11, True, qcol, 7)] + [(b, 10.8, False, BODY_TEXT, 5) for b in bullets]
        add_text_in_box(s10, x + 0.24, y + 0.18, 5.40, 2.02, lines)

    # =========================================================================
    # SLIDE 11 — Comparative Analysis: 2 GenAI Models (AE vs Spatial β-VAE)
    # =========================================================================
    s11 = prs.slides.add_slide(blank)
    set_bg(s11, LIGHT_BG)
    add_top_bar(s11, assets["top_bar"])
    add_header(s11, "COMPARATIVE ANALYSIS · TWO GENAI MODELS", "Denoising Autoencoder vs. Spatial β-VAE, side by side")
    add_footer(s11, "Comparative analysis", 11)

    comp_headers = ["Evaluation Metric", "Denoising AE (U-Net)", "Spatial β-VAE"]
    comp_rows = [
        ["Generative family", "Deterministic Autoencoder", "Probabilistic Variational AE"],
        ["Encoder & Params", "ResNet-18 (3.87M)", "ResNet-18 + μ,σ heads (3.75M)"],
        ["Latent structure", "8×8×256 bottleneck", "8×8×64 spatial (μ, log σ²)"],
        ["Skip connections", "Full U-Net skips", "Compact 16-ch + 0.2 dropout"],
        ["Final train loss (ep 50)", "0.00617 (MSE)", "0.08220 (ELBO)"],
        ["Eval / Val MSE", "0.00585 (eval)", "0.00713 (val)"],
        ["Reconstruction PSNR", "29.65 dB (eval)", "27.49 dB (val) / 29.75 dB"],
        ["KL divergence", "not applicable", "60.72 nats (val)"],
        ["Prior sampling & morph", "not supported", "smooth N(0, I) & z₀→z₁"],
        ["Anomaly z-score", "uncalibrated residual", "calibrated (μ=0.00675)"],
    ]
    tbl11 = s11.shapes.add_table(len(comp_rows) + 1, 3, Inches(0.65), Inches(1.56), Inches(7.15), Inches(4.55))
    style_table(tbl11.table, [2.35, 2.40, 2.40], comp_headers, comp_rows, font_size=10.0)

    add_card(s11, 8.02, 1.56, 4.66, 4.55, border_color=SLATE_BORDER, fill_color=WHITE, border_pt=1.0)
    add_text_in_box(s11, 8.22, 1.72, 4.28, 0.62, [
        ("Reconstruction PSNR Comparison", 13.5, True, NAVY_TEXT, 2),
        ("Both models exceed 27 dB on 128×128 aerial tiles.", 10.5, False, MUTED_TEXT, 0),
    ])
    if "comp_chart" in assets:
        s11.shapes.add_picture(assets["comp_chart"], Inches(8.12), Inches(2.42), width=Inches(4.44))

    add_text_in_box(s11, 0.65, 6.26, 12.03, 0.45, [
        ("Takeaway: Denoising AE achieves the sharpest edge restoration under sensor noise, while Spatial β-VAE unlocks continuous latent interpolation and calibrated anomaly scoring.", 11.5, False, BODY_TEXT, 0),
    ])

    # =========================================================================
    # SLIDE 12 — 3-Module Comparison & Engineering Challenges
    # =========================================================================
    s12 = prs.slides.add_slide(blank)
    set_bg(s12, LIGHT_BG)
    add_top_bar(s12, assets["top_bar"])
    add_header(s12, "3-MODULE DEMONSTRATION & CHALLENGES", "Transformer vs. Autoencoder family and engineering fixes")
    add_footer(s12, "3-module summary & challenges", 12)

    fam_headers = ["Aspect", "Denoising AE", "Spatial β-VAE", "MiniGPT Transformer"]
    fam_rows = [
        ["Modality & Input", "Image (128×128 noisy, σ=0.15)", "Image (128×128 clean RGB)", "Text (≤192 chars, GIS stats)"],
        ["Core Mechanism", "ResNet-18 + Full U-Net Skips", "ResNet-18 + 64×8×8 Latent", "4-Layer Causal Self-Attention"],
        ["Loss & Schedule", "MSE · 50 epochs", "ELBO + KL Warmup · 50 epochs", "Cross-Entropy · 1,000 steps"],
        ["Headline Metric", "29.65 dB PSNR · 0.8649 SSIM", "27.49 dB Val PSNR · 60.72 nats", "1.087 Perplexity · 0.1199 BPC"],
    ]
    tbl12 = s12.shapes.add_table(5, 4, Inches(0.65), Inches(1.56), Inches(12.03), Inches(2.35))
    style_table(tbl12.table, [2.10, 3.31, 3.31, 3.31], fam_headers, fam_rows, font_size=10.5)

    add_text_in_box(s12, 0.65, 4.10, 6.0, 0.28, [("KEY ENGINEERING CHALLENGES & FIXES", 10.5, True, AMBER, 0)])
    chals = [
        ("BOTTLENECK BLUR IN AE", "Plain 8×8 bottleneck lost dense housing detail (~21 dB). Fix: multi-scale U-Net skips (+7.05 dB)."),
        ("VAE POSTERIOR COLLAPSE", "Full skips bypassed z. Fix: compact 16-ch skips, 0.2 dropout, β=1e-4 & free bits (0.01)."),
        ("CLOUD 512 MB OOM & CORS", "Multi-model RAM spike caused 502s. Fix: _MODEL_LOCK single-model swap + pretrained=False."),
        ("MISSING CLOUD BASELINE", "Render lacked raw UCMerced tiles. Fix: embedded 294-tile anomaly baseline in api.py."),
    ]
    for i, (ch, cd) in enumerate(chals):
        r, c = divmod(i, 2)
        x = 0.65 + c * 6.15
        y = 4.44 + r * 1.18
        add_card(s12, x, y, 5.88, 1.04, border_color=AMBER, fill_color=WHITE, border_pt=1.25)
        add_text_in_box(s12, x + 0.18, y + 0.12, 5.52, 0.82, [
            (ch, 10, True, AMBER, 2),
            (cd, 10.2, False, BODY_TEXT, 0),
        ])

    # =========================================================================
    # SLIDE 13 — Conclusion & Future Scope (Dark Navy)
    # =========================================================================
    s13 = prs.slides.add_slide(blank)
    set_bg(s13, DARK_BG)
    add_top_bar(s13, assets["top_bar"])
    add_header(s13, "CONCLUSION & FUTURE SCOPE", "Verdict across the 3 modules and roadmap ahead", dark=True)
    add_footer(s13, "Conclusion & future scope", 13, dark=True)

    conc = [
        ("DENOISING AE", "29.65 dB PSNR", "Restores noisy satellite tiles with +7.05 dB gain and crisp parcel edges."),
        ("SPATIAL β-VAE", "60.72 nats KL", "Preserves 8×8 spatial layout for morphing and calibrated z-score anomalies."),
        ("MINIGPT LM", "1.087 PPL", "Drafts DCPR-2017 sustainability policies grounded in live Pune GIS stats."),
    ]
    for i, (lbl, big, desc) in enumerate(conc):
        x = 0.65 + i * 4.08
        add_card(s13, x, 1.56, 3.85, 1.98, border_color=GOLD, fill_color=DARK_CARD, border_pt=1.35)
        add_text_in_box(s13, x + 0.22, 1.72, 3.42, 1.66, [
            (lbl, 10, True, GOLD, 3),
            (big, 24, True, WHITE, 4),
            (desc, 10.5, False, LIGHT_MUTED, 0),
        ])

    add_card(s13, 0.65, 3.78, 12.03, 2.92, border_color=BLUE, fill_color=DARK_CARD, border_pt=1.35)
    add_text_in_box(s13, 0.88, 3.94, 11.55, 2.62, [
        ("FUTURE RESEARCH SCOPE", 11, True, RGBColor(147, 197, 253), 6),
        ("1. Multi-Spectral Satellite Integration: Extend beyond RGB to Sentinel-2 13-band & thermal infrared for NDVI vegetation and NDBI heat-island modeling.", 11, False, WHITE, 5),
        ("2. Latent Diffusion Inpainting: Run cross-attention text-guided parcel editing directly inside the Spatial VAE's compressed 64×8×8 latent space.", 11, False, WHITE, 5),
        ("3. Multi-Jurisdiction LoRA Adaptation: Swap municipal bylaw adapters (PMC Pune → MCGM Mumbai, BBMP Bengaluru, DDA Delhi) without retraining base weights.", 11, False, WHITE, 5),
        ("4. 3D DEM & Volumetric FSI: Fuse stereo height estimation to audit building heights against statutory maximum FSI limits.", 11, False, WHITE, 5),
        ("5. Edge TensorRT INT8 Acceleration: Compile models to INT8 graphs for <10 ms inference under 2.5 GB VRAM.", 11, False, WHITE, 0),
    ])

    # =========================================================================
    # SLIDE 14 — References (Light)
    # =========================================================================
    s14 = prs.slides.add_slide(blank)
    set_bg(s14, LIGHT_BG)
    add_top_bar(s14, assets["top_bar"])
    add_header(s14, "REFERENCES", "Sources, papers, and project artifacts")
    add_footer(s14, "References", 14)

    refs_left = [
        '[1] Vaswani, A. et al. "Attention Is All You Need." NeurIPS, 2017.',
        '[2] Kingma, D. P., Welling, M. "Auto-Encoding Variational Bayes." ICLR, 2014.',
        '[3] Higgins, I. et al. "beta-VAE: Learning Basic Visual Concepts with a Constrained Variational Framework." ICLR, 2017.',
        '[4] Ronneberger, O., Fischer, P., Brox, T. "U-Net: Convolutional Networks for Biomedical Image Segmentation." MICCAI, 2015.',
        '[5] He, K. et al. "Deep Residual Learning for Image Recognition." CVPR, 2016.',
        '[6] Radford, A. et al. "Language Models are Unsupervised Multitask Learners (GPT-2)." OpenAI, 2019.',
    ]
    refs_right = [
        '[7] Yang, Y., Newsam, S. "Bag-of-Visual-Words and Spatial Extensions for Land-Use Classification (UCMerced)." ACM GIS, 2010.',
        '[8] Wang, Z. et al. "Image Quality Assessment: From Error Visibility to Structural Similarity." IEEE TIP, 2004.',
        '[9] Vincent, P. et al. "Extracting and Composing Robust Features with Denoising Autoencoders." ICML, 2008.',
        '[10] Schwartz, R. et al. "Green AI." Communications of the ACM, 2020.',
        '[11] GitHub Repository: https://github.com/AbhayBhise/Urban-GenAI',
        '[12] Submission Package: submission/notebooks/ (01_Denoising_Autoencoder_AE, 02_Spatial_VAE, 03_MiniGPT_Transformer).',
    ]
    add_text_in_box(s14, 0.65, 1.70, 5.75, 4.90, [(r, 11.5, False, BODY_TEXT, 14) for r in refs_left])
    add_text_in_box(s14, 6.85, 1.70, 5.83, 4.90, [(r, 11.5, False, BODY_TEXT, 14) for r in refs_right])

    OUT_PPTX.parent.mkdir(parents=True, exist_ok=True)
    prs.save(str(OUT_PPTX))
    print(f"Saved presentation ({len(prs.slides)} slides) -> {OUT_PPTX}")


if __name__ == "__main__":
    build_presentation()
