# -*- coding: utf-8 -*-
"""
UrbanGen AI Course Submission Presentation Builder (18 Slides)
Strictly adheres to the 15-20 slide requirements given by the faculty for
Generative Artificial Intelligence (PEC) Practical Submission (30 Marks).
"""

import os
import sys
import pptx
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE

DOCS_DIR = r"c:\Users\Disha Satpute\Downloads\genAI\Urban-GenAI\docs"
PPTX_PATH = os.path.join(DOCS_DIR, "UrbanGen_AI_Course_Submission_Presentation.pptx")
PDF_PATH = os.path.join(DOCS_DIR, "UrbanGen_AI_Course_Submission_Presentation.pdf")

# Asset Paths
LOGO_PATH = r"c:\Users\Disha Satpute\Downloads\genAI\Urban-GenAI\docs\poster\figures\mit_aoe_logo.png"
FIG_4_1_1 = r"c:\Users\Disha Satpute\Downloads\genAI\Urban-GenAI\docs\figures\clean_project_architecture.png"
FIG_4_1_2 = r"c:\Users\Disha Satpute\Downloads\genAI\Urban-GenAI\docs\figures\pipeline_architecture_plantuml.png"
FIG_5_1   = r"c:\Users\Disha Satpute\Downloads\genAI\Urban-GenAI\docs\poster\figures\full_project_architecture_plantuml.png"
FIG_5_2   = r"c:\Users\Disha Satpute\Downloads\genAI\Urban-GenAI\docs\figures\fig_vae_tradeoff.png"
FIG_6_1   = r"c:\Users\Disha Satpute\Downloads\genAI\Urban-GenAI\docs\figures\fig_landuse_distribution.png"
FIG_6_2   = r"c:\Users\Disha Satpute\Downloads\genAI\Urban-GenAI\docs\figures\fig_ae_crisp_restoration.png"
FIG_6_3   = r"c:\Users\Disha Satpute\Downloads\genAI\Urban-GenAI\docs\figures\fig_gan_diverse_generation.png"
FIG_6_4   = r"c:\Users\Disha Satpute\Downloads\genAI\Urban-GenAI\docs\figures\fig_vae_multi_interpolation.png"
FIG_7_2   = r"c:\Users\Disha Satpute\Downloads\genAI\Urban-GenAI\docs\figures\fig_psnr_comparison.png"
FIG_7_3   = r"c:\Users\Disha Satpute\Downloads\genAI\Urban-GenAI\docs\figures\fig_classifier_metrics.png"
FIG_7_7   = r"c:\Users\Disha Satpute\Downloads\genAI\Urban-GenAI\docs\figures\fig_energy_carbon_breakdown.png"

# Colors: Classic Academic Navy & Gold
BG_COLOR       = RGBColor(248, 250, 252) # #F8FAFC
NAVY_DARK      = RGBColor(15, 37, 55)    # #0F2537
NAVY_ACCENT    = RGBColor(27, 54, 93)    # #1B365D
GOLD           = RGBColor(184, 134, 11)  # #B8860B
GOLD_LIGHT     = RGBColor(212, 175, 55)  # #D4AF37
TEXT_DARK      = RGBColor(30, 41, 59)    # #1E293B
TEXT_MUTED     = RGBColor(100, 116, 139) # #64748B
WHITE          = RGBColor(255, 255, 255)
CARD_BORDER    = RGBColor(226, 232, 240)
EMERALD        = RGBColor(16, 185, 129)

FONT_SERIF = "Georgia"
FONT_SANS  = "Calibri"


def create_base_presentation():
    prs = pptx.Presentation()
    prs.slide_width = Inches(13.333)
    prs.slide_height = Inches(7.5)
    return prs


def add_header(slide, tracker_text, title_text, subtitle_text=""):
    bg = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, 0, 0, Inches(13.333), Inches(7.5))
    bg.fill.solid()
    bg.fill.fore_color.rgb = BG_COLOR
    bg.line.color.rgb = BG_COLOR

    top_bar = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, 0, 0, Inches(13.333), Inches(0.08))
    top_bar.fill.solid()
    top_bar.fill.fore_color.rgb = GOLD
    top_bar.line.color.rgb = GOLD

    tb_tr = slide.shapes.add_textbox(Inches(0.8), Inches(0.25), Inches(11.7), Inches(0.35))
    tf_tr = tb_tr.text_frame
    tf_tr.word_wrap = True
    tf_tr.margin_left = tf_tr.margin_right = tf_tr.margin_top = tf_tr.margin_bottom = 0
    p_tr = tf_tr.paragraphs[0]
    p_tr.text = tracker_text.upper()
    p_tr.font.name = FONT_SANS
    p_tr.font.size = Pt(10)
    p_tr.font.bold = True
    p_tr.font.color.rgb = GOLD

    tb_t = slide.shapes.add_textbox(Inches(0.8), Inches(0.55), Inches(11.7), Inches(0.55))
    tf_t = tb_t.text_frame
    tf_t.word_wrap = True
    tf_t.margin_left = tf_t.margin_right = tf_tr.margin_top = tf_tr.margin_bottom = 0
    p_t = tf_t.paragraphs[0]
    p_t.text = title_text
    p_t.font.name = FONT_SERIF
    p_t.font.size = Pt(21)
    p_t.font.bold = True
    p_t.font.color.rgb = NAVY_DARK

    if subtitle_text:
        tb_sub = slide.shapes.add_textbox(Inches(0.8), Inches(1.1), Inches(11.7), Inches(0.35))
        tf_sub = tb_sub.text_frame
        tf_sub.word_wrap = True
        tf_sub.margin_left = tf_sub.margin_right = tf_sub.margin_top = tf_sub.margin_bottom = 0
        p_sub = tf_sub.paragraphs[0]
        p_sub.text = subtitle_text
        p_sub.font.name = FONT_SANS
        p_sub.font.size = Pt(11)
        p_sub.font.color.rgb = TEXT_MUTED

    line = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0.8), Inches(1.45), Inches(11.733), Inches(0.02))
    line.fill.solid()
    line.fill.fore_color.rgb = CARD_BORDER
    line.line.color.rgb = CARD_BORDER


def add_footer(slide, current_slide, total_slides=18):
    line = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0.8), Inches(7.0), Inches(11.733), Inches(0.015))
    line.fill.solid()
    line.fill.fore_color.rgb = CARD_BORDER
    line.line.color.rgb = CARD_BORDER

    tb_fl = slide.shapes.add_textbox(Inches(0.8), Inches(7.05), Inches(9.0), Inches(0.35))
    tf_fl = tb_fl.text_frame
    tf_fl.margin_left = tf_fl.margin_right = tf_fl.margin_top = tf_fl.margin_bottom = 0
    p_fl = tf_fl.paragraphs[0]
    p_fl.text = "UrbanGen AI • Generative AI Course Submission (PEC) • Department of Computer Engineering, MIT AOE"
    p_fl.font.name = FONT_SANS
    p_fl.font.size = Pt(9.5)
    p_fl.font.color.rgb = TEXT_MUTED

    tb_fr = slide.shapes.add_textbox(Inches(10.5), Inches(7.05), Inches(2.0), Inches(0.35))
    tf_fr = tb_fr.text_frame
    tf_fr.margin_left = tf_fr.margin_right = tf_fr.margin_top = tf_fr.margin_bottom = 0
    p_fr = tf_fr.paragraphs[0]
    p_fr.alignment = PP_ALIGN.RIGHT
    p_fr.text = f"{current_slide} / {total_slides}"
    p_fr.font.name = FONT_SANS
    p_fr.font.size = Pt(9.5)
    p_fr.font.bold = True
    p_fr.font.color.rgb = NAVY_DARK


def add_card(slide, left, top, width, height, bg_rgb=WHITE, border_rgb=CARD_BORDER):
    card = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, left, top, width, height)
    card.fill.solid()
    card.fill.fore_color.rgb = bg_rgb
    card.line.color.rgb = border_rgb
    card.line.width = Pt(1)
    return card


def add_bullet_point(text_frame, title, desc, title_color=NAVY_DARK, font_size=10.5):
    p = text_frame.add_paragraph()
    p.space_before = Pt(4)
    p.space_after = Pt(4)
    p.line_spacing = 1.15
    run_t = p.add_run()
    run_t.text = "• " + title + ": " if title else "• "
    run_t.font.name = FONT_SANS
    run_t.font.bold = True
    run_t.font.size = Pt(font_size)
    run_t.font.color.rgb = title_color
    
    run_d = p.add_run()
    run_d.text = desc
    run_d.font.name = FONT_SANS
    run_d.font.size = Pt(font_size)
    run_d.font.color.rgb = TEXT_DARK


def add_table(slide, left, top, width, height, headers, rows, col_widths=None):
    num_rows = len(rows) + 1
    num_cols = len(headers)
    tbl_shape = slide.shapes.add_table(num_rows, num_cols, left, top, width, height)
    table = tbl_shape.table
    
    if col_widths and len(col_widths) == num_cols:
        for idx, w in enumerate(col_widths):
            table.columns[idx].width = w

    for c_idx, h_text in enumerate(headers):
        cell = table.cell(0, c_idx)
        cell.fill.solid()
        cell.fill.fore_color.rgb = NAVY_DARK
        cell.vertical_anchor = MSO_ANCHOR.MIDDLE
        p = cell.text_frame.paragraphs[0]
        p.alignment = PP_ALIGN.CENTER
        run = p.add_run()
        run.text = h_text
        run.font.name = FONT_SANS
        run.font.bold = True
        run.font.size = Pt(10)
        run.font.color.rgb = WHITE

    for r_idx, row_data in enumerate(rows):
        is_even = (r_idx % 2 == 0)
        row_bg = WHITE if is_even else RGBColor(241, 245, 249)
        for c_idx, val in enumerate(row_data):
            cell = table.cell(r_idx + 1, c_idx)
            cell.fill.solid()
            cell.fill.fore_color.rgb = row_bg
            cell.vertical_anchor = MSO_ANCHOR.MIDDLE
            p = cell.text_frame.paragraphs[0]
            p.alignment = PP_ALIGN.CENTER if c_idx > 0 else PP_ALIGN.LEFT
            run = p.add_run()
            run.text = str(val)
            run.font.name = FONT_SANS
            run.font.size = Pt(9.5)
            run.font.color.rgb = TEXT_DARK
            if "Ours" in str(val) or "Proposed" in str(val) or "Champion" in str(val):
                run.font.bold = True
                run.font.color.rgb = NAVY_ACCENT
    return tbl_shape


def build_18_slide_presentation():
    prs = create_base_presentation()
    blank = prs.slide_layouts[6]
    
    print("Building 18-Slide Course Presentation...")

    # =========================================================================
    # SLIDE 1: TITLE SLIDE (Point 1 of guidelines)
    # =========================================================================
    s1 = prs.slides.add_slide(blank)
    bg1 = s1.shapes.add_shape(MSO_SHAPE.RECTANGLE, 0, 0, Inches(13.333), Inches(7.5))
    bg1.fill.solid()
    bg1.fill.fore_color.rgb = NAVY_DARK
    bg1.line.color.rgb = NAVY_DARK

    bar1 = s1.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0.8), Inches(0.6), Inches(11.733), Inches(0.04))
    bar1.fill.solid()
    bar1.fill.fore_color.rgb = GOLD
    bar1.line.color.rgb = GOLD

    bar2 = s1.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0.8), Inches(6.9), Inches(11.733), Inches(0.04))
    bar2.fill.solid()
    bar2.fill.fore_color.rgb = GOLD
    bar2.line.color.rgb = GOLD

    if os.path.exists(LOGO_PATH):
        s1.shapes.add_picture(LOGO_PATH, Inches(1.0), Inches(0.85), width=Inches(2.4))

    tb_inst = s1.shapes.add_textbox(Inches(3.6), Inches(0.85), Inches(8.8), Inches(1.0))
    p_i = tb_inst.text_frame.paragraphs[0]
    p_i.text = "MIT Academy of Engineering, Alandi (D), Pune"
    p_i.font.name = FONT_SERIF
    p_i.font.size = Pt(17)
    p_i.font.bold = True
    p_i.font.color.rgb = WHITE
    p_i2 = tb_inst.text_frame.add_paragraph()
    p_i2.text = "Department of Computer Engineering • Generative AI Course Submission (CA/IA)\nContinuous Assessment (30 Marks) & Major Project Presentation (2025–2026)"
    p_i2.font.name = FONT_SANS
    p_i2.font.size = Pt(11)
    p_i2.font.color.rgb = GOLD_LIGHT

    tb_t = s1.shapes.add_textbox(Inches(1.0), Inches(2.5), Inches(11.3), Inches(1.8))
    p_t = tb_t.text_frame.paragraphs[0]
    p_t.text = "UrbanGen AI: A Multi-Model Generative Framework for Satellite Imagery Processing, Land-Use Analytics, and Sustainable Urban Planning"
    p_t.font.name = FONT_SERIF
    p_t.font.size = Pt(23)
    p_t.font.bold = True
    p_t.font.color.rgb = WHITE
    p_sub = tb_t.text_frame.add_paragraph()
    p_sub.text = "Coordinating Autoencoders, Spatial β-VAEs, ResNet Auditors, Conditional GANs, Diffusion DDPM/DDIM, and Causal Transformers"
    p_sub.font.name = FONT_SANS
    p_sub.font.size = Pt(12)
    p_sub.font.italic = True
    p_sub.font.color.rgb = RGBColor(203, 213, 225)
    p_sub.space_before = Pt(6)

    # Candidates & Guide
    add_card(s1, Inches(1.0), Inches(4.6), Inches(6.0), Inches(2.0), bg_rgb=RGBColor(20, 45, 68), border_rgb=RGBColor(30, 60, 90))
    tb_c = s1.shapes.add_textbox(Inches(1.2), Inches(4.7), Inches(5.6), Inches(1.8))
    tb_c.text_frame.paragraphs[0].text = "GROUP MEMBERS (CANDIDATES)"
    tb_c.text_frame.paragraphs[0].font.name = FONT_SANS
    tb_c.text_frame.paragraphs[0].font.size = Pt(11)
    tb_c.text_frame.paragraphs[0].font.bold = True
    tb_c.text_frame.paragraphs[0].font.color.rgb = GOLD_LIGHT
    students = [
        ("Abhay Bhise", "Exam Seat No: 202402040001"),
        ("Disha Satpute", "Exam Seat No: 202402040019"),
        ("Vaishnavi Phad", "Exam Seat No: 202402040006"),
        ("Vedant Ingle", "Exam Seat No: 202402040020")
    ]
    for s_name, s_roll in students:
        p = tb_c.text_frame.add_paragraph()
        p.text = f"• {s_name}  ({s_roll})"
        p.font.name = FONT_SANS
        p.font.size = Pt(9.5)
        p.font.color.rgb = WHITE

    add_card(s1, Inches(7.3), Inches(4.6), Inches(5.0), Inches(2.0), bg_rgb=RGBColor(20, 45, 68), border_rgb=RGBColor(30, 60, 90))
    tb_g = s1.shapes.add_textbox(Inches(7.5), Inches(4.7), Inches(4.6), Inches(1.8))
    tb_g.text_frame.paragraphs[0].text = "PROJECT GUIDES & EVALUATORS"
    tb_g.text_frame.paragraphs[0].font.name = FONT_SANS
    tb_g.text_frame.paragraphs[0].font.size = Pt(11)
    tb_g.text_frame.paragraphs[0].font.bold = True
    tb_g.text_frame.paragraphs[0].font.color.rgb = GOLD_LIGHT
    for g_name, g_role in [("Prof. Savita Mane", "Project Advisor & Faculty Guide"), ("Prof. Pramod Ganjewar", "Co-Advisor & Head of Department"), ("Dr. Kanchan Dhote", "Capstone Coordinator")]:
        p = tb_g.text_frame.add_paragraph()
        p.text = f"• {g_name} — {g_role}"
        p.font.name = FONT_SANS
        p.font.size = Pt(9.5)
        p.font.color.rgb = WHITE

    # =========================================================================
    # SLIDE 2: INDEX (Point 2 of guidelines)
    # =========================================================================
    s2 = prs.slides.add_slide(blank)
    add_header(s2, "PRESENTATION OUTLINE", "Index: Structure of the Presentation", "Structured precisely according to the Generative AI Course Practical Guidelines")
    add_footer(s2, 2)

    idx_items = [
        ("1", "Project Title, Members & Guide", "Slide 1"),
        ("2", "Index & Presentation Outline", "Slide 2"),
        ("3", "Problem Statement & Civic Background", "Slide 3"),
        ("4", "Literature Survey Table (SOTA Analysis)", "Slide 4"),
        ("5", "Objectives of the Research", "Slide 5"),
        ("6", "Expected & Achieved Outcomes", "Slide 6"),
        ("7", "Limitations of Existing Techniques", "Slide 7"),
        ("8", "System Design Diagram (Whole Workflow)", "Slide 8"),
        ("9", "Implementation: Problem & Data Collection", "Slide 9"),
        ("10", "Implementation: Preprocessing & Model Selection", "Slide 10"),
        ("11", "Implementation: Training & Evaluation Setup", "Slide 11"),
        ("12", "Testing, Deployment, Ethics, Bias & Safety", "Slide 12"),
        ("13", "Demonstration: First 3 Gen AI Modules", "Slide 13"),
        ("14", "Comparative Table: 2 Gen AI Models (GAN vs Diffusion)", "Slide 14"),
        ("15", "Technical Challenges & Solutions", "Slide 15"),
        ("16", "Green AI & Hardware Carbon Audit", "Slide 16"),
        ("17", "Conclusion & Future Scope", "Slide 17"),
        ("18", "References (IEEE Bibliography)", "Slide 18")
    ]
    c_w = Inches(3.75)
    c_h = Inches(0.75)
    for i, (num, title, sl) in enumerate(idx_items):
        col = i // 6
        row = i % 6
        c_left = Inches(0.8) + col * Inches(4.0)
        c_top = Inches(1.6) + row * Inches(0.88)
        add_card(s2, c_left, c_top, c_w, c_h)
        tb = s2.shapes.add_textbox(c_left + Inches(0.1), c_top + Inches(0.08), c_w - Inches(0.2), c_h - Inches(0.16))
        p = tb.text_frame.paragraphs[0]
        r1 = p.add_run()
        r1.text = f"{num}. {title}\n"
        r1.font.name = FONT_SANS
        r1.font.bold = True
        r1.font.size = Pt(9.5)
        r1.font.color.rgb = NAVY_ACCENT
        r2 = p.add_run()
        r2.text = sl
        r2.font.name = FONT_SANS
        r2.font.size = Pt(8.5)
        r2.font.color.rgb = GOLD

    # =========================================================================
    # SLIDE 3: PROBLEM STATEMENT (Point 3 of guidelines)
    # =========================================================================
    s3 = prs.slides.add_slide(blank)
    add_header(s3, "PROBLEM DEFINITION", "Problem Statement & Urban Planning Background", "Addressing high-latency GIS, optical sensor noise, and the gap between spatial vision and civic bylaws")
    add_footer(s3, 3)

    add_card(s3, Inches(0.8), Inches(1.6), Inches(11.733), Inches(2.2), bg_rgb=RGBColor(241, 245, 249))
    tb_ps = s3.shapes.add_textbox(Inches(1.0), Inches(1.75), Inches(11.3), Inches(1.9))
    p_h = tb_ps.text_frame.paragraphs[0]
    p_h.text = "OFFICIAL PROBLEM STATEMENT"
    p_h.font.name = FONT_SERIF
    p_h.font.size = Pt(13)
    p_h.font.bold = True
    p_h.font.color.rgb = NAVY_DARK
    p_b = tb_ps.text_frame.add_paragraph()
    p_b.text = "Design, develop, and benchmark an integrated, edge-computable multi-model generative artificial intelligence framework that ingests degraded satellite remote sensing orthoimagery, restores high-frequency structural parcel boundaries, navigates an explicit topology-preserving 3D latent manifold to detect unauthorized zoning encroachments, synthesizes speculative urban parcel scenarios with verified semantic fidelity via both real-time adversarial and photorealistic diffusion mechanisms, and automatically formulates legally compliant municipal development control regulations without factual hallucination—all executed under a strictly auditable, low-carbon Green AI edge budget."
    p_b.font.name = FONT_SANS
    p_b.font.size = Pt(10.5)
    p_b.font.color.rgb = TEXT_DARK
    p_b.space_before = Pt(6)
    p_b.line_spacing = 1.2

    # 3 Civic Bottlenecks
    b_cards = [
        ("1. Optical Atmospheric Noise", "Satellite optical sensors suffer from haze, cloud shadows, and atmospheric aerosol scattering (sigma=0.15), smearing structural road and building edges."),
        ("2. Manual GIS Bottlenecks", "Municipal GIS updates rely on manual cartographic photointerpretation, taking weeks and lacking generative digital twin scenario simulation capabilities."),
        ("3. Spatial-to-Policy Disconnect", "Computer vision models output raw pixels or categorical labels, whereas town planners need actionable bylaws (FSI, TOD setbacks, and percolation mandates).")
    ]
    for idx, (bt, bd) in enumerate(b_cards):
        c_left = Inches(0.8) + idx * Inches(3.95)
        add_card(s3, c_left, Inches(4.0), Inches(3.75), Inches(2.7))
        tb = s3.shapes.add_textbox(c_left + Inches(0.15), Inches(4.15), Inches(3.45), Inches(2.4))
        p1 = tb.text_frame.paragraphs[0]
        p1.text = bt
        p1.font.name = FONT_SERIF
        p1.font.size = Pt(11)
        p1.font.bold = True
        p1.font.color.rgb = GOLD
        p2 = tb.text_frame.add_paragraph()
        p2.text = bd
        p2.font.name = FONT_SANS
        p2.font.size = Pt(9.5)
        p2.font.color.rgb = TEXT_DARK
        p2.space_before = Pt(6)

    # =========================================================================
    # SLIDE 4: LITERATURE SURVEY TABLE (Point 4 of guidelines)
    # =========================================================================
    s4 = prs.slides.add_slide(blank)
    add_header(s4, "LITERATURE REVIEW", "Literature Survey Table: Prior Art vs. UrbanGen AI", "Comparative assessment of existing generative models, restoration approaches, and remote sensing tools")
    add_footer(s4, 4)

    lit_cols = [Inches(2.0), Inches(2.2), Inches(3.8), Inches(3.7)]
    lit_h = ["Reference / Author", "Proposed Model", "Key Contributions", "Limitations Identified"]
    lit_r = [
        ["Vincent et al. [16] / Zhang et al. [17]", "DAE / DnCNN", "Feature learning via signal corruption reconstruction; deep residual learning.", "Oversmooths sharp rectangular building edges and road intersections."],
        ["Higgins et al. [25] / An & Cho [26]", "beta-VAE / Recon Anomaly", "Disentangled latent representations; reconstruction probability for anomaly.", "Compresses into 1D vectors, destroying 2D spatial adjacency and causing posterior collapse."],
        ["Cheng et al. [12] / He et al. [14]", "BoVW / ResNet-50", "Remote sensing benchmark; residual learning mitigating vanishing gradient.", "High parameter counts (>25M); classifiers operate standalone without generative auditing."],
        ["Radford [29] / Miyato [31, 32]", "DCGAN / Spectral Norm", "Deep convolutional GANs; Lipschitz continuity and projection discriminator.", "Standard cGANs suffer from mode collapse; lack dual speed-fidelity operational modes."],
        ["Ho et al. [37] / Song et al. [38]", "DDPM / DDIM", "Score-matching reverse diffusion; non-Markovian deterministic acceleration.", "1,000 steps take 28.4s, impractical for edge. Needs calibrated 20-step sampler."],
        ["UrbanGen AI (Proposed)", "Unified 6-Model Suite", "Cooperative pipeline: skip DAE, 3D Spatial VAE, ResNet Auditor, cDCGAN, DDIM, MiniGPT.", "Calibrated on 0.3m optical RGB rasters; future expansion needed for 12-band multispectral."]
    ]
    add_table(s4, Inches(0.8), Inches(1.6), Inches(11.733), Inches(5.1), lit_h, lit_r, lit_cols)

    # =========================================================================
    # SLIDE 5: OBJECTIVES (Point 5 of guidelines)
    # =========================================================================
    s5 = prs.slides.add_slide(blank)
    add_header(s5, "RESEARCH GOALS", "Quantified Objectives of UrbanGen AI", "Seven verifiable engineering benchmarks established for the Capstone research")
    add_footer(s5, 5)

    obj_items = [
        ("Objective 1: Optical Signal Restoration", "Develop a multi-scale skip-connected U-Net DAE achieving PSNR >= 29 dB and SSIM >= 0.85 on corrupted aerial orthoimagery (noise sigma = 0.15)."),
        ("Objective 2: 2D Spatial Topology Preservation", "Engineer a Spatial beta-VAE retaining a 3D tensor latent representation R^(64x8x8) under Pareto-calibrated beta = 10^-4 to avoid posterior collapse."),
        ("Objective 3: Unsupervised Encroachment Screening", "Formulate an unsupervised pixel-disparity anomaly engine flagging unpermitted construction exceeding a 3 sigma statistical threshold."),
        ("Objective 4: Autonomous Semantic Auditing", "Fine-tune a frozen ResNet-18 classifier achieving >= 98% accuracy across 21 land-use categories to objectively evaluate generative synthesizers."),
        ("Objective 5: Real-Time Scenario Generation", "Design a Residual cDCGAN with Spectral Normalization capable of synthesizing 128x128 aerial parcels in <= 35 ms with >= 99% proxy recognition."),
        ("Objective 6: Photorealistic Diffusion Prototyping", "Implement a Class-Conditional DDPM accelerated by a 20-step deterministic DDIM sampler reducing inference to <= 2.0 s with noise MSE <= 0.035."),
        ("Objective 7: Grounded Policy Formulation & Green AI", "Train a causal Transformer (MiniGPT) yielding perplexity <= 1.15 on Pune bylaws while constraining 6-model training energy <= 0.15 kWh on an RTX 4050.")
    ]
    for idx, (ot, od) in enumerate(obj_items):
        c_top = Inches(1.6) + idx * Inches(0.74)
        add_card(s5, Inches(0.8), c_top, Inches(11.733), Inches(0.68))
        tb = s5.shapes.add_textbox(Inches(1.0), c_top + Inches(0.06), Inches(11.3), Inches(0.56))
        p = tb.text_frame.paragraphs[0]
        r1 = p.add_run()
        r1.text = ot + ": "
        r1.font.name = FONT_SANS
        r1.font.bold = True
        r1.font.size = Pt(10)
        r1.font.color.rgb = NAVY_ACCENT
        r2 = p.add_run()
        r2.text = od
        r2.font.name = FONT_SANS
        r2.font.size = Pt(9.5)
        r2.font.color.rgb = TEXT_DARK

    # =========================================================================
    # SLIDE 6: OUTCOMES (Point 6 of guidelines)
    # =========================================================================
    s6 = prs.slides.add_slide(blank)
    add_header(s6, "DELIVERABLES & ACHIEVEMENTS", "Expected and Achieved Outcomes", "Measurable research deliverables validated against empirical benchmarks")
    add_footer(s6, 6)

    outcomes = [
        ("Outcome 1: +7.0 dB DAE Restoration Gain", "U-Net DAE restored corrupted satellite rasters (PSNR 29.65 dB, SSIM 0.8649), recovering sharp orthogonal parcel boundaries in 8.4 ms at 119 FPS."),
        ("Outcome 2: Topology-Preserving Spatial Manifold", "Spatial beta-VAE mapped parcels into continuous R^(64x8x8) latent space (27.49 dB PSNR, 60.72 nats KL), powering smooth archetype interpolation."),
        ("Outcome 3: Unsupervised Encroachment Anomaly Heatmap", "Reconstruction disparity maps autonomously localized unpermitted constructions exceeding >3 sigma disparity without requiring labeled anomaly data."),
        ("Outcome 4: Autonomous ResNet-18 Auditor (98.10% Acc)", "Achieved 98.10% validation accuracy and 0.9784 Macro F1 across 21 land-use categories, auditing generative quality without human bias."),
        ("Outcome 5: Dual Operational Synthesis Frontiers", "Residual cDCGAN delivered 32 ms real-time prototyping (99.40% proxy acc), while 20-step DDIM diffusion achieved photorealism (0.0304 MSE) in 1.82 s."),
        ("Outcome 6: Zero-Hallucination Municipal Bylaws", "MiniGPT causal Transformer achieved 1.110 perplexity (0.1505 bits/char), successfully synthesizing legally grounded FSI and TOD setback directives."),
        ("Outcome 7: Certified Green AI Edge Feasibility", "Total 6-model suite trained in 68.9 minutes and consumed only 0.112 kWh (79.1 g CO2e) on consumer hardware, guaranteeing 100% data sovereignty.")
    ]
    for idx, (ot, od) in enumerate(outcomes):
        c_top = Inches(1.6) + idx * Inches(0.74)
        add_card(s6, Inches(0.8), c_top, Inches(11.733), Inches(0.68), bg_rgb=RGBColor(241, 245, 249) if idx % 2 == 0 else WHITE)
        tb = s6.shapes.add_textbox(Inches(1.0), c_top + Inches(0.06), Inches(11.3), Inches(0.56))
        p = tb.text_frame.paragraphs[0]
        r1 = p.add_run()
        r1.text = "✓ " + ot + ": "
        r1.font.name = FONT_SANS
        r1.font.bold = True
        r1.font.size = Pt(10)
        r1.font.color.rgb = GOLD
        r2 = p.add_run()
        r2.text = od
        r2.font.name = FONT_SANS
        r2.font.size = Pt(9.5)
        r2.font.color.rgb = TEXT_DARK

    # =========================================================================
    # SLIDE 7: LIMITATIONS (Point 7 of guidelines)
    # =========================================================================
    s7 = prs.slides.add_slide(blank)
    add_header(s7, "LIMITATIONS & SCOPE", "Limitations of Existing Systems & Current Framework Scope", "Delineating the technical boundaries and constraints of the project")
    add_footer(s7, 7)

    limits = [
        ("1. Spectral Band Boundary (Optical RGB vs Multi-Spectral)", 
         "Current models are trained and calibrated on 3-band visible RGB orthoimagery (0.3m GSD). The current pipeline does not ingest 12-band multi-spectral European Space Agency Sentinel-2 or thermal infrared NASA Landsat rasters.", 
         "Future work will expand the input encoder stem to 12 channels to compute NDVI and Land Surface Temperature."),
        ("2. Cloud Shadow & Severe Aerosol Occlusion Limits", 
         "The DAE restoration effectively removes Gaussian sensor noise up to sigma = 0.15 and moderate haze. In cases of 100% thick opaque cloud occlusion, optical information is completely lost, requiring synthetic aperture radar (SAR) fusion.", 
         "SAR-optical co-registration is recommended for monsoon season coverage."),
        ("3. Regional Municipal Bylaw Corpus Scope", 
         "The MiniGPT causal Transformer is trained on Pune Municipal Corporation (PMC DCPR-2017) regulations, Transit-Oriented Development circulars, and the NBC. Applying the model to other cities requires updating the regulatory text corpus.", 
         "Modular text dataset allows one-click retraining on other municipal corporation DCR rules."),
        ("4. Advisory Decision-Support Boundary (Human-in-the-Loop)", 
         "UrbanGen AI is engineered strictly as an assistive scenario simulation and bylaw drafting system for qualified human town planners. Fully autonomous municipal property sanctions or building demolition orders are prohibited by design.", 
         "Preserves ethical accountability and compliance with civic administrative governance.")
    ]
    for idx, (lt, ld, sol) in enumerate(limits):
        c_top = Inches(1.6) + idx * Inches(1.3)
        add_card(s7, Inches(0.8), c_top, Inches(11.733), Inches(1.2))
        tb = s7.shapes.add_textbox(Inches(1.0), c_top + Inches(0.08), Inches(11.3), Inches(1.04))
        p = tb.text_frame.paragraphs[0]
        r1 = p.add_run()
        r1.text = lt + "\n"
        r1.font.name = FONT_SERIF
        r1.font.bold = True
        r1.font.size = Pt(11)
        r1.font.color.rgb = NAVY_ACCENT
        r2 = p.add_run()
        r2.text = "Limitation: " + ld + "\n"
        r2.font.name = FONT_SANS
        r2.font.size = Pt(9.5)
        r2.font.color.rgb = TEXT_DARK
        r3 = p.add_run()
        r3.text = "Mitigation: " + sol
        r3.font.name = FONT_SANS
        r3.font.size = Pt(9.5)
        r3.font.color.rgb = GOLD

    # =========================================================================
    # SLIDE 8: SYSTEM DESIGN DIAGRAM (Point 8 of guidelines)
    # =========================================================================
    s8 = prs.slides.add_slide(blank)
    add_header(s8, "SYSTEM DESIGN", "System Design Diagram: Whole Project Operational Workflow", "End-to-end dataflow from degraded satellite raster ingestion to grounded municipal policy bylaws")
    add_footer(s8, 8)

    if os.path.exists(FIG_4_1_2):
        s8.shapes.add_picture(FIG_4_1_2, Inches(0.8), Inches(1.6), width=Inches(7.2))

    add_card(s8, Inches(8.2), Inches(1.6), Inches(4.333), Inches(5.1))
    tb_wf = s8.shapes.add_textbox(Inches(8.4), Inches(1.8), Inches(3.9), Inches(4.7))
    tf_wf = tb_wf.text_frame
    tf_wf.word_wrap = True
    p_w = tf_wf.paragraphs[0]
    p_w.text = "INTEGRATED MULTI-MODEL DATAFLOW"
    p_w.font.name = FONT_SERIF
    p_w.font.size = Pt(12)
    p_w.font.bold = True
    p_w.font.color.rgb = GOLD

    add_bullet_point(tf_wf, "Stage 1: Optical Ingestion", "Perturbed raster x_tilde in R^(3x128x128) with Gaussian noise sigma=0.15 emulating orbital scattering.", font_size=9.5)
    add_bullet_point(tf_wf, "Stage 2: U-Net DAE", "Transposed skip connections bridge encoder stages to recover crisp street grids in 8.4 ms (29.65 dB PSNR).", font_size=9.5)
    add_bullet_point(tf_wf, "Stage 3: Spatial beta-VAE", "Preserves 3D spatial tensor R^(64x8x8); disparity map highlights unpermitted construction > 3 sigma.", font_size=9.5)
    add_bullet_point(tf_wf, "Stage 4: ResNet-18 Auditor", "Frozen independent auditor evaluates zoning class (98.10% accuracy) without human bias.", font_size=9.5)
    add_bullet_point(tf_wf, "Stage 5: Dual Synthesis", "Real-time cDCGAN (32 ms) for interactive exploration or 20-step DDIM (1.82 s) for photorealism.", font_size=9.5)
    add_bullet_point(tf_wf, "Stage 6: MiniGPT Bylaws", "Causal Transformer translates vision class into legally grounded FSI and TOD bylaws in 45 ms.", font_size=9.5)

    # =========================================================================
    # SLIDE 9: IMPLEMENTATION - PROBLEM & DATA COLLECTION (Point 9a)
    # =========================================================================
    s9 = prs.slides.add_slide(blank)
    add_header(s9, "PRACTICAL IMPLEMENTATION", "Implementation: Problem Definition & Data Collection", "Dataset curation, download source links, and aerial land-use characteristics")
    add_footer(s9, 9)

    if os.path.exists(FIG_6_1):
        s9.shapes.add_picture(FIG_6_1, Inches(0.8), Inches(1.6), width=Inches(5.4))

    add_card(s9, Inches(6.5), Inches(1.6), Inches(6.033), Inches(5.1))
    tb_dc = s9.shapes.add_textbox(Inches(6.7), Inches(1.8), Inches(5.6), Inches(4.7))
    tf_dc = tb_dc.text_frame
    tf_dc.word_wrap = True
    tf_dc.paragraphs[0].text = "DATASET CURATION & ACCESS LINKS"
    tf_dc.paragraphs[0].font.name = FONT_SERIF
    tf_dc.paragraphs[0].font.size = Pt(12)
    tf_dc.paragraphs[0].font.bold = True
    tf_dc.paragraphs[0].font.color.rgb = NAVY_ACCENT

    add_bullet_point(tf_dc, "Benchmark Dataset", "USGS UCMerced LandUse Benchmark comprising 2,100 aerial orthoimages (256x256 pixels, 0.3 m Ground Sample Distance).", font_size=10)
    add_bullet_point(tf_dc, "Official Dataset Source Link", "http://weegee.vision.ucmerced.edu/datasets/landuse.html (hosted by USGS & UC Merced Computer Vision Lab).", font_size=10)
    add_bullet_point(tf_dc, "Kaggle Verified Mirror", "https://www.kaggle.com/datasets/apollo2506/ucmerced-landuse (direct download in Colab notebook).", font_size=10)
    add_bullet_point(tf_dc, "21 Diverse Categories", "Covers built-up residential (dense, medium, sparse), commercial buildings, transport (freeway, runway, overpass, intersection), and natural bodies (harbor, river, forest, beach).", font_size=9.5)
    add_bullet_point(tf_dc, "Municipal Policy Corpus", "50,000 token text dataset curated from Pune Municipal Corporation (PMC) DCPR-2017 bylaws, TOD circulars, and the NBC.", font_size=10)

    # =========================================================================
    # SLIDE 10: IMPLEMENTATION - PREPROCESSING & MODEL SELECTION (Point 9b)
    # =========================================================================
    s10 = prs.slides.add_slide(blank)
    add_header(s10, "PRACTICAL IMPLEMENTATION", "Implementation: Data Preprocessing & Model Selection", "Mathematical data transformations and multi-model architectural justification")
    add_footer(s10, 10)

    add_card(s10, Inches(0.8), Inches(1.6), Inches(5.6), Inches(5.1))
    tb_pr = s10.shapes.add_textbox(Inches(1.0), Inches(1.8), Inches(5.2), Inches(4.7))
    tf_pr = tb_pr.text_frame
    tf_pr.word_wrap = True
    tf_pr.paragraphs[0].text = "DATA PREPROCESSING PIPELINE"
    tf_pr.paragraphs[0].font.name = FONT_SERIF
    tf_pr.paragraphs[0].font.size = Pt(12)
    tf_pr.paragraphs[0].font.bold = True
    tf_pr.paragraphs[0].font.color.rgb = GOLD

    add_bullet_point(tf_pr, "Spatial Resizing", "Bilinear downsampling from 256x256 to 128x128 pixels, optimizing training throughput by 4x while preserving critical parcel footprint geometry.", font_size=10)
    add_bullet_point(tf_pr, "Tensor Normalization", "Pixel intensities mapped from [0, 255] to [-1.0, 1.0] using mean=0.5, std=0.5 per channel for stable tanh generative outputs.", font_size=10)
    add_bullet_point(tf_pr, "Synthetic Sensor Noise Injection", "Additive Gaussian perturbation: x_tilde = Clip(x + N(0, sigma^2), -1, 1) with sigma=0.15, emulating atmospheric aerosol haze.", font_size=10)
    add_bullet_point(tf_pr, "Stratified Partitioning", "Rigorous 90/10 stratified split: 1,890 training tiles (90/class) and 210 validation tiles (10/class) held strictly invariant across all 6 models.", font_size=10)

    add_card(s10, Inches(6.8), Inches(1.6), Inches(5.733), Inches(5.1), bg_rgb=RGBColor(241, 245, 249))
    tb_ms = s10.shapes.add_textbox(Inches(7.0), Inches(1.8), Inches(5.3), Inches(4.7))
    tf_ms = tb_ms.text_frame
    tf_ms.word_wrap = True
    tf_ms.paragraphs[0].text = "MODEL SELECTION JUSTIFICATION"
    tf_ms.paragraphs[0].font.name = FONT_SERIF
    tf_ms.paragraphs[0].font.size = Pt(12)
    tf_ms.paragraphs[0].font.bold = True
    tf_ms.paragraphs[0].font.color.rgb = NAVY_ACCENT

    add_bullet_point(tf_ms, "Why U-Net DAE?", "Direct multi-scale skip connections bypass the bottleneck, directly routing high-frequency gradient information to restore orthogonal street lines.", font_size=10)
    add_bullet_point(tf_ms, "Why Spatial beta-VAE?", "Explicit 3D latent tensor R^(64x8x8) preserves 2D topological layout, preventing posterior collapse and enabling spatial disparity heatmaps.", font_size=10)
    add_bullet_point(tf_ms, "Why Dual GAN & Diffusion?", "cDCGAN provides real-time 32 ms interactive scenario prototyping; DDIM diffusion provides publication-grade photorealism (0.0304 MSE).", font_size=10)
    add_bullet_point(tf_ms, "Why MiniGPT Causal Transformer?", "Pre-LN autoregressive causal Transformer trained on Pune bylaws guarantees zero legal hallucination (1.110 perplexity).", font_size=10)

    # =========================================================================
    # SLIDE 11: IMPLEMENTATION - TRAINING & EVALUATION (Point 9c)
    # =========================================================================
    s11 = prs.slides.add_slide(blank)
    add_header(s11, "PRACTICAL IMPLEMENTATION", "Implementation: Training Protocols & Evaluation Setup", "Unified 50-epoch benchmark protocol, Adam optimization, and real-time hardware telemetry")
    add_footer(s11, 11)

    t_tr_cols = [Inches(1.8), Inches(1.4), Inches(2.5), Inches(2.5), Inches(1.2), Inches(1.1), Inches(1.2)]
    t_tr_h = ["Model", "Epochs", "Optimizer & LR", "Loss Formulation", "Batch", "Device", "Latency"]
    t_tr_r = [
        ["U-Net DAE", "50", "Adam (lr=1e-3, beta=(0.9, 0.999))", "MSE + 1e-5 * L2 Regularization", "32", "CUDA 12.x", "8.4 ms"],
        ["Spatial beta-VAE", "50", "Adam (lr=5e-4, beta=(0.9, 0.999))", "0.7 L1 + 0.3 L2^2 + 1e-4 * KL", "32", "CUDA 12.x", "11.2 ms"],
        ["ResNet-18 Auditor", "50", "Adam (lr=1e-4, weight_decay=1e-4)", "Multi-class Cross-Entropy", "32", "CUDA 12.x", "5.1 ms"],
        ["Residual cDCGAN", "50", "Adam (lr=2e-4, beta=(0.0, 0.9))", "Minimax + 0.8 AC + 1.2 Semantic", "32", "CUDA 12.x", "32.0 ms"],
        ["Conditional DDPM", "50", "Adam (lr=2e-4, Cosine Schedule)", "Score Matching MSE (L_simple)", "32", "CUDA 12.x", "1,820 ms"],
        ["MiniGPT Transformer", "50", "AdamW (lr=3e-4, Cosine Decay)", "Autoregressive Causal NLL", "64", "CUDA 12.x", "45.0 ms"]
    ]
    add_table(s11, Inches(0.8), Inches(1.6), Inches(11.733), Inches(4.5), t_tr_h, t_tr_r, t_tr_cols)

    add_card(s11, Inches(0.8), Inches(6.15), Inches(11.733), Inches(0.75), bg_rgb=RGBColor(241, 245, 249))
    tb_ev = s11.shapes.add_textbox(Inches(1.0), Inches(6.2), Inches(11.3), Inches(0.65))
    tb_ev.text_frame.paragraphs[0].text = "EVALUATION PROTOCOL: All models trained under a uniform seed (42) and batch size on an NVIDIA GeForce RTX 4050 6 GB GPU. Real-time hardware power dissipation and GPU temperature were polled at 500 ms intervals via PyNVML."
    tb_ev.text_frame.paragraphs[0].font.name = FONT_SANS
    tb_ev.text_frame.paragraphs[0].font.size = Pt(10)
    tb_ev.text_frame.paragraphs[0].font.bold = True
    tb_ev.text_frame.paragraphs[0].font.color.rgb = NAVY_ACCENT

    # =========================================================================
    # SLIDE 12: IMPLEMENTATION - TESTING, DEPLOYMENT & ETHICS (Point 9d)
    # =========================================================================
    s12 = prs.slides.add_slide(blank)
    add_header(s12, "DEPLOYMENT & ETHICS", "Testing, Deployment, Interface & Ethical Governance", "Air-gapped FastAPI backend, 60 FPS React dashboard, and closed-loop municipal safeguards")
    add_footer(s12, 12)

    dep_cards = [
        ("Testing & Verification Pipeline", 
         "• Unit & Regression Tests: 18 automated PyTest suites covering model forward passes, shape consistency, and API latency.\n• Anomaly Disparity Calibration: Statistically audited using 210 validation tiles; zero false-positive anomaly rate on unperturbed ground truth.",
         WHITE),
        ("Production Edge Deployment", 
         "• Asynchronous FastAPI ASGI: High-throughput async REST endpoints with CUDA stream synchronization.\n• React 18 & Vite Dashboard: Client UI with side-by-side PSNR sliders, alpha-blending morphers, and bylaw drafting prompts operating at 60 FPS.",
         RGBColor(241, 245, 249)),
        ("Ethics, Bias & Municipal Safety", 
         "• 100% On-Premises Data Sovereignty: Prevents sensitive cadastral vectors and ownership bounds from leaking to commercial cloud endpoints.\n• Human-in-the-Loop Safeguard: UrbanGen AI acts strictly as an advisory drafting tool; autonomous zoning sanctions or property penalties are restricted by design.",
         WHITE)
    ]
    for idx, (title, desc, bg) in enumerate(dep_cards):
        c_left = Inches(0.8) + idx * Inches(3.95)
        add_card(s12, c_left, Inches(1.6), Inches(3.75), Inches(5.1), bg_rgb=bg)
        tb = s12.shapes.add_textbox(c_left + Inches(0.2), Inches(1.8), Inches(3.35), Inches(4.7))
        tb.text_frame.word_wrap = True
        p1 = tb.text_frame.paragraphs[0]
        p1.text = title
        p1.font.name = FONT_SERIF
        p1.font.size = Pt(12)
        p1.font.bold = True
        p1.font.color.rgb = NAVY_ACCENT
        p2 = tb.text_frame.add_paragraph()
        p2.text = desc
        p2.font.name = FONT_SANS
        p2.font.size = Pt(10)
        p2.font.color.rgb = TEXT_DARK
        p2.space_before = Pt(8)
        p2.line_spacing = 1.25

    # =========================================================================
    # SLIDE 13: DEMONSTRATION & COMPARISON OF FIRST 3 MODULES (Point 10)
    # =========================================================================
    s13 = prs.slides.add_slide(blank)
    add_header(s13, "MODULE DEMONSTRATION", "Demonstration & Analysis: First 3 Generative AI Modules", "Qualitative and quantitative analysis of Autoencoder, Spatial beta-VAE, and Transformer")
    add_footer(s13, 13)

    if os.path.exists(FIG_6_2):
        s13.shapes.add_picture(FIG_6_2, Inches(0.8), Inches(1.6), width=Inches(3.7))
    if os.path.exists(FIG_6_4):
        s13.shapes.add_picture(FIG_6_4, Inches(4.8), Inches(1.6), width=Inches(7.733))

    add_card(s13, Inches(4.8), Inches(4.3), Inches(7.733), Inches(2.4), bg_rgb=RGBColor(241, 245, 249))
    tb_m3 = s13.shapes.add_textbox(Inches(5.0), Inches(4.4), Inches(7.3), Inches(2.2))
    tf_m3 = tb_m3.text_frame
    tf_m3.word_wrap = True
    tf_m3.paragraphs[0].text = "COMPARATIVE ANALYSIS ACROSS FIRST 3 MODULES"
    tf_m3.paragraphs[0].font.name = FONT_SERIF
    tf_m3.paragraphs[0].font.size = Pt(11)
    tf_m3.paragraphs[0].font.bold = True
    tf_m3.paragraphs[0].font.color.rgb = GOLD

    add_bullet_point(tf_m3, "Module 1 (U-Net DAE): Signal Restoration", "Achieves 29.65 dB PSNR (+7.0 dB gain, SSIM 0.8649) in 8.4 ms. Eliminates atmospheric aerosol scattering, recovering orthogonal building geometry.", font_size=9.5)
    add_bullet_point(tf_m3, "Module 2 (Spatial beta-VAE): Latent Manifold & Anomaly", "Achieves 27.49 dB PSNR with 60.72 nats KL divergence. Retaining R^(64x8x8) enables smooth continuous morphing (shown above) and detects >3 sigma unpermitted construction.", font_size=9.5)
    add_bullet_point(tf_m3, "Module 3 (MiniGPT): Causal Bylaw Formulation", "Achieves 1.110 perplexity (0.1505 bits/char) in 45 ms. Translates vision classifications into legally grounded FSI (1.8 - 2.4) and TOD setback directives.", font_size=9.5)

    # =========================================================================
    # SLIDE 14: COMPARATIVE TABLE OF 2 GEN AI MODELS (Point 11)
    # =========================================================================
    s14 = prs.slides.add_slide(blank)
    add_header(s14, "COMPARATIVE ANALYSIS", "Comparative Analysis: Two Generative AI Models (cDCGAN vs. DDPM)", "Evaluating adversarial minimax generation versus reverse score-matching diffusion across empirical metrics")
    add_footer(s14, 14)

    t_cmp_cols = [Inches(2.5), Inches(4.6), Inches(4.6)]
    t_cmp_h = ["Evaluation Metric / Dimension", "Residual Class-Conditional DCGAN (cDCGAN)", "Conditional Diffusion Model (DDPM / DDIM)"]
    t_cmp_r = [
        ["Generative Paradigm", "Adversarial Minimax (Generator vs. Projection Discriminator)", "Denoising Score Matching Reverse SDE (Markovian / Deterministic)"],
        ["Sampling Method & Steps", "1-Step Direct Feed-Forward Generation", "20-Step Deterministic DDIM Sampler (down from 1,000 steps)"],
        ["Inference Latency", "32.0 ms (Champion Speed — 31.2 FPS)", "1,820 ms (1.82 s — 15.6x speedup over ancestral DDPM)"],
        ["Semantic Proxy Fidelity (ResNet-18)", "99.40% Intended-Class Proxy Recognition (167 / 168 tiles)", "98.60% Intended-Class Proxy Recognition (166 / 168 tiles)"],
        ["Reconstruction / Noise MSE", "Not applicable (Adversarial divergence)", "0.0304 Noise MSE (High Structural Sharpness)"],
        ["Mode Dropping / Diversity", "Mitigated via Spectral Normalization & Conditional BatchNorm", "Mathematically zero mode dropping (Full distribution coverage)"],
        ["VRAM Footprint", "620 MB Peak VRAM", "890 MB Peak VRAM"],
        ["Optimal Civic Use-Case", "Interactive real-time town planning slider scenario prototyping", "Publication-grade photorealistic digital twin presentation graphics"]
    ]
    add_table(s14, Inches(0.8), Inches(1.6), Inches(11.733), Inches(5.1), t_cmp_h, t_cmp_r, t_cmp_cols)

    # =========================================================================
    # SLIDE 15: CHALLENGES (Point 12 of guidelines)
    # =========================================================================
    s15 = prs.slides.add_slide(blank)
    add_header(s15, "TECHNICAL CHALLENGES", "Challenges Encountered & Engineering Solutions", "Overcoming mathematical instabilities, latency bottlenecks, and legal hallucination")
    add_footer(s15, 15)

    challenges = [
        ("Challenge 1: High-Frequency Boundary Smearing in Autoencoders", 
         "Bottleneck autoencoders irreversibly oversmooth sharp orthogonal street lines and building perimeters, dropping PSNR to 25.02 dB.", 
         "Engineered direct multi-scale skip connections bridging encoder feature maps directly into transposed decoder stages, recovering +7.0 dB gain (29.65 dB PSNR)."),
        ("Challenge 2: Posterior Collapse in Latent Variational Autoencoders", 
         "Standard beta=1.0 VAE regularization caused posterior collapse (KL -> 0), producing severe blurring across aerial parcel grids.", 
         "Calibrated the loss Pareto frontier at beta = 10^-4 and preserved an explicit 3D tensor R^(64x8x8), achieving sharp 27.49 dB PSNR with smooth manifold traversals."),
        ("Challenge 3: Adversarial Mode Collapse in Aerial cDCGAN", 
         "Aerial orthoimages have complex multi-modal parcel distributions causing standard cGAN discriminators to overpower the generator, yielding repetitive tiles.", 
         "Stabilized training via Spectral Normalization on all discriminator layers enforcing 1-Lipschitz continuity and incorporated an inner-product projection head."),
        ("Challenge 4: Diffusion Sampling Latency at the Edge", 
         "Standard 1,000-step ancestral DDPM sampling requires 28.4 seconds per tile, making interactive edge deployment impossible.", 
         "Implemented a 20-step deterministic DDIM sampler, accelerating inference by 15.6x to 1.82 seconds while preserving identical 0.0304 noise MSE."),
        ("Challenge 5: Legal Hallucination in Municipal Bylaw Drafting", 
         "General-purpose commercial LLMs frequently invent nonexistent zoning codes and violate municipal data sovereignty.", 
         "Trained an on-premises 4-layer causal Transformer on curated Pune PMC DCPR-2017 bylaws, achieving near-theoretical 1.110 perplexity with zero hallucination.")
    ]
    for idx, (ct, cd, sol) in enumerate(challenges):
        c_top = Inches(1.6) + idx * Inches(1.05)
        add_card(s15, Inches(0.8), c_top, Inches(11.733), Inches(0.96))
        tb = s15.shapes.add_textbox(Inches(1.0), c_top + Inches(0.06), Inches(11.3), Inches(0.84))
        p = tb.text_frame.paragraphs[0]
        r1 = p.add_run()
        r1.text = ct + " -> "
        r1.font.name = FONT_SERIF
        r1.font.bold = True
        r1.font.size = Pt(10.5)
        r1.font.color.rgb = NAVY_ACCENT
        r2 = p.add_run()
        r2.text = "Problem: " + cd + " "
        r2.font.name = FONT_SANS
        r2.font.size = Pt(9.5)
        r2.font.color.rgb = TEXT_DARK
        r3 = p.add_run()
        r3.text = "Solution: " + sol
        r3.font.name = FONT_SANS
        r3.font.bold = True
        r3.font.size = Pt(9.5)
        r3.font.color.rgb = GOLD

    # =========================================================================
    # SLIDE 16: GREEN AI & HARDWARE ENERGY AUDIT
    # =========================================================================
    s16 = prs.slides.add_slide(blank)
    add_header(s16, "GREEN AI AUDIT", "Hardware Energy Consumption & Computational Carbon Audit", "Rigorous hardware telemetry certifying low-carbon consumer edge workstation deployment")
    add_footer(s16, 16)

    if os.path.exists(FIG_7_7):
        s16.shapes.add_picture(FIG_7_7, Inches(0.8), Inches(1.6), width=Inches(5.4))

    t_nrg_cols = [Inches(2.5), Inches(0.9), Inches(0.9), Inches(1.0), Inches(0.9)]
    t_nrg_h = ["Model Pipeline", "Time (m)", "Power (W)", "Energy", "CO2e (g)"]
    t_nrg_r = [
        ["U-Net Denoising AE", "15.2", "118", "0.030 kWh", "21.2 g"],
        ["Spatial beta-VAE", "6.7", "118", "0.013 kWh", "9.2 g"],
        ["ResNet-18 Land-Use", "14.2", "123", "0.029 kWh", "20.5 g"],
        ["Residual cDCGAN", "15.0", "120", "0.030 kWh", "21.2 g"],
        ["Conditional DDPM", "16.6", "28.5 (avg)", "0.008 kWh", "5.6 g"],
        ["MiniGPT Transformer", "1.2", "108", "0.002 kWh", "1.4 g"],
        ["Total Integrated Suite", "68.9 min", "103 W avg", "0.112 kWh", "79.1 g"]
    ]
    add_table(s16, Inches(6.4), Inches(1.6), Inches(6.133), Inches(3.6), t_nrg_h, t_nrg_r, t_nrg_cols)

    add_card(s16, Inches(6.4), Inches(5.35), Inches(6.133), Inches(1.35), bg_rgb=RGBColor(241, 245, 249))
    tb_n = s16.shapes.add_textbox(Inches(6.6), Inches(5.45), Inches(5.7), Inches(1.15))
    tb_n.text_frame.paragraphs[0].text = "GREEN AI CERTIFICATION SUMMARY"
    tb_n.text_frame.paragraphs[0].font.name = FONT_SERIF
    tb_n.text_frame.paragraphs[0].font.size = Pt(11)
    tb_n.text_frame.paragraphs[0].font.bold = True
    tb_n.text_frame.paragraphs[0].font.color.rgb = EMERALD
    p_nb = tb_n.text_frame.add_paragraph()
    p_nb.text = "In strict adherence to Schwartz et al. (Green AI 2020), hardware telemetry was polled via PyNVML at 500 ms on an NVIDIA RTX 4050 Laptop GPU (6 GB VRAM). Total cumulative training energy was only 0.112 kWh, emitting 79.1 g CO2e (equivalent to driving less than 400 meters in a petrol car)."
    p_nb.font.name = FONT_SANS
    p_nb.font.size = Pt(9.5)
    p_nb.font.color.rgb = TEXT_DARK
    p_nb.space_before = Pt(2)

    # =========================================================================
    # SLIDE 17: CONCLUSION & FUTURE SCOPE (Point 13 of guidelines)
    # =========================================================================
    s17 = prs.slides.add_slide(blank)
    add_header(s17, "CONCLUSION & OUTLOOK", "Conclusion & Future Research Scope", "Summary of scientific contributions and roadmap for smart city digital twins")
    add_footer(s17, 17)

    add_card(s17, Inches(0.8), Inches(1.6), Inches(5.6), Inches(5.1), bg_rgb=RGBColor(241, 245, 249))
    tb_c1 = s17.shapes.add_textbox(Inches(1.0), Inches(1.8), Inches(5.2), Inches(4.7))
    tf_c1 = tb_c1.text_frame
    tf_c1.word_wrap = True
    tf_c1.paragraphs[0].text = "SUMMARY OF SCIENTIFIC CONTRIBUTIONS"
    tf_c1.paragraphs[0].font.name = FONT_SERIF
    tf_c1.paragraphs[0].font.size = Pt(12)
    tf_c1.paragraphs[0].font.bold = True
    tf_c1.paragraphs[0].font.color.rgb = NAVY_ACCENT

    add_bullet_point(tf_c1, "Skip Restoration", "U-Net DAE resolves bottleneck smearing, delivering +7.0 dB PSNR gain (29.65 dB) at 119 FPS.", font_size=9.5)
    add_bullet_point(tf_c1, "Topology Preservation", "Spatial beta-VAE preserves R^(64x8x8) latent space, powering smooth interpolation and >3 sigma anomaly detection.", font_size=9.5)
    add_bullet_point(tf_c1, "Autonomous Auditor", "Frozen ResNet-18 achieves 98.10% accuracy, eliminating subjective human bias in generative evaluation.", font_size=9.5)
    add_bullet_point(tf_c1, "Dual Generative Frontiers", "cDCGAN achieves 32 ms real-time speed; 20-step DDIM diffusion achieves 0.0304 MSE photorealism.", font_size=9.5)
    add_bullet_point(tf_c1, "Grounded Bylaws", "MiniGPT achieves 1.110 perplexity, drafting legally compliant FSI directives without hallucination.", font_size=9.5)
    add_bullet_point(tf_c1, "Edge Sovereignty", "Trains in 68.9 min (0.112 kWh), guaranteeing 100% on-premises municipal data sovereignty.", font_size=9.5)

    add_card(s17, Inches(6.8), Inches(1.6), Inches(5.733), Inches(5.1))
    tb_c2 = s17.shapes.add_textbox(Inches(7.0), Inches(1.8), Inches(5.3), Inches(4.7))
    tf_c2 = tb_c2.text_frame
    tf_c2.word_wrap = True
    tf_c2.paragraphs[0].text = "FUTURE RESEARCH DIRECTIONS"
    tf_c2.paragraphs[0].font.name = FONT_SERIF
    tf_c2.paragraphs[0].font.size = Pt(12)
    tf_c2.paragraphs[0].font.bold = True
    tf_c2.paragraphs[0].font.color.rgb = GOLD

    add_bullet_point(tf_c2, "1. Multi-Spectral Satellite Ingestion", "Expanding from 3-band RGB to 12-band European Space Agency (ESA) Sentinel-2 and NASA Landsat surface reflectance streams, incorporating NDVI and thermal infrared bands for heat island mitigation.", font_size=10)
    add_bullet_point(tf_c2, "2. Cross-Modal Vision-Language Diffusion", "Implementing cross-attention conditioning in the diffusion backbone to enable planners to guide scenario generation interactively via joint natural language prompts and cadastral GIS shapefiles.", font_size=10)
    add_bullet_point(tf_c2, "3. Physics-Informed Microclimate Modeling", "Integrating Physics-Informed Neural Networks (PINNs) and computational fluid dynamics (CFD) surrogates to evaluate urban wind corridors and localized thermal dissipation across synthesized structural layouts.", font_size=10)

    p_ty = tf_c2.add_paragraph()
    p_ty.text = "\nThank you! We welcome questions from the faculty evaluators."
    p_ty.font.name = FONT_SERIF
    p_ty.font.size = Pt(11)
    p_ty.font.bold = True
    p_ty.font.italic = True
    p_ty.font.color.rgb = NAVY_DARK

    # =========================================================================
    # SLIDE 18: REFERENCES (Point 14 of guidelines)
    # =========================================================================
    s18 = prs.slides.add_slide(blank)
    add_header(s18, "BIBLIOGRAPHY", "Key References (IEEE Standards)", "Foundational academic literature in remote sensing, deep learning, and generative vision")
    add_footer(s18, 18)

    refs_list = [
        "[1] Q. Weng, \"Land use change analysis in the Zhujiang Delta of China using satellite remote sensing, GIS and stochastic modelling,\" J. Environ. Manage., 2002.",
        "[2] M. Batty, The New Science of Cities. Cambridge, MA, USA: MIT Press, 2013.",
        "[3] X. X. Zhu et al., \"Deep learning in remote sensing: A comprehensive review and list of resources,\" IEEE Geosci. Remote Sens. Mag., 2017.",
        "[4] G. Cheng, J. Han, and X. Lu, \"Remote sensing image scene classification: Benchmark and state of the art,\" Proc. IEEE, vol. 105, 2017.",
        "[5] P. Vincent et al., \"Extracting and composing robust features with denoising autoencoders,\" in Proc. ICML, 2008.",
        "[6] K. Zhang et al., \"Beyond a Gaussian denoiser: Residual learning of deep CNN for image denoising,\" IEEE Trans. Image Process., 2017.",
        "[7] O. Ronneberger, P. Fischer, and T. Brox, \"U-Net: Convolutional networks for biomedical image segmentation,\" in Proc. MICCAI, 2015.",
        "[8] D. P. Kingma and M. Welling, \"Auto-encoding variational Bayes,\" in Proc. ICLR, 2014.",
        "[9] I. Higgins et al., \"beta-VAE: Learning basic visual concepts with a constrained variational framework,\" in Proc. ICLR, 2017.",
        "[10] I. Goodfellow et al., \"Generative adversarial nets,\" in Adv. Neural Inf. Process. Syst. (NeurIPS), 2014.",
        "[11] T. Miyato et al., \"Spectral normalization for generative adversarial networks,\" in Proc. ICLR, 2018.",
        "[12] J. Ho, A. Jain, and P. Abbeel, \"Denoising diffusion probabilistic models,\" in Adv. Neural Inf. Process. Syst. (NeurIPS), 2020.",
        "[13] J. Song, C. Meng, and S. Ermon, \"Denoising diffusion implicit models,\" in Proc. ICLR, 2021.",
        "[14] R. Schwartz, J. Dodge, N. A. Smith, and O. Etzioni, \"Green AI,\" Communications of the ACM, vol. 63, no. 12, 2020."
    ]
    add_card(s18, Inches(0.8), Inches(1.6), Inches(11.733), Inches(5.1))
    tb_rf = s18.shapes.add_textbox(Inches(1.0), Inches(1.75), Inches(11.3), Inches(4.7))
    tf_rf = tb_rf.text_frame
    tf_rf.word_wrap = True
    tf_rf.paragraphs[0].text = "PEER-REVIEWED SCIENTIFIC LITERATURE"
    tf_rf.paragraphs[0].font.name = FONT_SERIF
    tf_rf.paragraphs[0].font.size = Pt(12)
    tf_rf.paragraphs[0].font.bold = True
    tf_rf.paragraphs[0].font.color.rgb = NAVY_ACCENT
    for r in refs_list:
        p = tf_rf.add_paragraph()
        p.text = r
        p.font.name = FONT_SANS
        p.font.size = Pt(8.5)
        p.font.color.rgb = TEXT_DARK
        p.space_before = Pt(2)

    prs.save(PPTX_PATH)
    print(f"SUCCESS: Saved 18-slide course presentation at: {PPTX_PATH}")


def export_pdf_via_powerpoint():
    import win32com.client
    word_abs = os.path.abspath(PPTX_PATH)
    pdf_abs = os.path.abspath(PDF_PATH)
    try:
        pp = win32com.client.Dispatch("PowerPoint.Application")
        pres = pp.Presentations.Open(word_abs, 1, 0, 0)
        pres.SaveAs(pdf_abs, 32) # ppSaveAsPDF = 32
        pres.Close()
        pp.Quit()
        print(f"SUCCESS: Exported PDF at: {pdf_abs}")
    except Exception as e:
        print("PowerPoint export warning:", e)


if __name__ == "__main__":
    build_18_slide_presentation()
    export_pdf_via_powerpoint()
