# -*- coding: utf-8 -*-
"""
Generates a clean, well-formatted Word document (.docx) containing all
Moodle Practical Submission links and details:
1. Code File (.ipynb & .pdf) + GitHub links
2. Dataset source links (USGS UCMerced, Kaggle, Hugging Face / EuroSAT)
3. Model Files & Checkpoints (exact repository paths & GitHub links)
4. Presentation & Report links
5. Student Details & Mandatory README summary
"""

import os
import docx
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml import OxmlElement, parse_xml
from docx.oxml.ns import nsdecls, qn

OUT_DOCX = r"c:\Users\Disha Satpute\Downloads\genAI\Urban-GenAI\docs\UrbanGen_AI_Moodle_Submission_Supporting_Doc.docx"
REPO_BASE = "https://github.com/AbhayBhise/Urban-GenAI"
RAW_BLOB = f"{REPO_BASE}/blob/main"


def set_cell_shading(cell, color_hex):
    shd = parse_xml(f'<w:shd {nsdecls("w")} w:fill="{color_hex}"/>')
    cell._tc.get_or_add_tcPr().append(shd)


def set_cell_margins(cell, top=80, bottom=80, left=120, right=120):
    tcPr = cell._tc.get_or_add_tcPr()
    tcMar = OxmlElement('w:tcMar')
    for m, val in [('top', top), ('bottom', bottom), ('left', left), ('right', right)]:
        node = OxmlElement(f'w:{m}')
        node.set(qn('w:w'), str(val))
        node.set(qn('w:type'), 'dxa')
        tcMar.append(node)
    tcPr.append(tcMar)


def style_table_borders(table):
    tblPr = table._tbl.tblPr
    borders = parse_xml(
        f'<w:tblBorders {nsdecls("w")}>'
        f'  <w:top w:val="single" w:sz="6" w:space="0" w:color="0F2537"/>'
        f'  <w:bottom w:val="single" w:sz="6" w:space="0" w:color="0F2537"/>'
        f'  <w:insideH w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>'
        f'  <w:insideV w:val="single" w:sz="4" w:space="0" w:color="E2E8F0"/>'
        f'  <w:left w:val="none"/>'
        f'  <w:right w:val="none"/>'
        f'</w:tblBorders>'
    )
    tblPr.append(borders)


def add_heading(doc, text, size=13, color=RGBColor(15, 37, 55)):
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(12)
    p.paragraph_format.space_after = Pt(4)
    r = p.add_run(text)
    r.bold = True
    r.font.name = "Calibri"
    r.font.size = Pt(size)
    r.font.color.rgb = color
    return p


def add_p(doc, text, bold_prefix="", size=10.5, space_after=4):
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(2)
    p.paragraph_format.space_after = Pt(space_after)
    p.paragraph_format.line_spacing = 1.15
    if bold_prefix:
        r1 = p.add_run(bold_prefix)
        r1.bold = True
        r1.font.name = "Calibri"
        r1.font.size = Pt(size)
    r2 = p.add_run(text)
    r2.font.name = "Calibri"
    r2.font.size = Pt(size)
    return p


def build_doc():
    doc = docx.Document()
    for s in doc.sections:
        s.top_margin = Inches(0.8)
        s.bottom_margin = Inches(0.8)
        s.left_margin = Inches(0.9)
        s.right_margin = Inches(0.9)

    # Title Banner
    p_t = doc.add_paragraph()
    p_t.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r_t = p_t.add_run("UrbanGen AI — Generative AI Course Submission Supporting Document")
    r_t.bold = True
    r_t.font.name = "Calibri"
    r_t.font.size = Pt(16)
    r_t.font.color.rgb = RGBColor(15, 37, 55)

    p_sub = doc.add_paragraph()
    p_sub.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r_s = p_sub.add_run("MIT Academy of Engineering, Pune • Department of Computer Engineering • Practical & CA Submission (30 Marks)")
    r_s.italic = True
    r_s.font.name = "Calibri"
    r_s.font.size = Pt(10.5)
    r_s.font.color.rgb = RGBColor(100, 116, 139)

    # Project & Student Details
    add_heading(doc, "Project & Student Identification")
    add_p(doc, "UrbanGen AI: A Multi-Model Generative Framework for Satellite Imagery Processing, Land-Use Analytics, and Sustainable Urban Planning", bold_prefix="Project Title: ")
    add_p(doc, "Prof. Savita Mane & Prof. Pramod Ganjewar", bold_prefix="Project Guides: ")
    add_p(doc, REPO_BASE, bold_prefix="GitHub Repository Link: ")

    t_st = doc.add_table(rows=5, cols=2)
    t_st.alignment = WD_TABLE_ALIGNMENT.CENTER
    style_table_borders(t_st)
    st_rows = [
        ("Student Name", "Exam Seat / Roll Number"),
        ("Abhay Bhise", "202402040001"),
        ("Disha Satpute", "202402040019"),
        ("Vaishnavi Phad", "202402040006"),
        ("Vedant Ingle", "202402040020")
    ]
    for r_i, (c0_t, c1_t) in enumerate(st_rows):
        c0, c1 = t_st.rows[r_i].cells
        c0.width, c1.width = Inches(3.2), Inches(3.2)
        c0.paragraphs[0].add_run(c0_t).bold = (r_i == 0)
        c1.paragraphs[0].add_run(c1_t).bold = (r_i == 0)
        if r_i == 0:
            set_cell_shading(c0, "0F2537")
            set_cell_shading(c1, "0F2537")
            c0.paragraphs[0].runs[0].font.color.rgb = RGBColor(255, 255, 255)
            c1.paragraphs[0].runs[0].font.color.rgb = RGBColor(255, 255, 255)
        set_cell_margins(c0, 60, 60, 100, 100)
        set_cell_margins(c1, 60, 60, 100, 100)

    # 1. Code File (.ipynb & .pdf)
    add_heading(doc, "1. Code File (Google Colab Notebook — .ipynb & .pdf)")
    add_p(doc, "The complete Google Colab Notebook covers Environment Setup, USGS UCMerced Data Loading, Preprocessing (128x128 resize, [-1, 1] normalization, Gaussian noise sigma=0.15), Model Architectures & Training (U-Net DAE, Spatial beta-VAE, MiniGPT Causal Transformer, Residual cDCGAN, DDPM), Evaluation Metrics, and Ethical Governance.")
    add_p(doc, f"{RAW_BLOB}/docs/UrbanGen_AI_Colab_Notebook.ipynb", bold_prefix="• Unified Colab Notebook (.ipynb): ")
    add_p(doc, f"{RAW_BLOB}/docs/UrbanGen_AI_Colab_Notebook.pdf", bold_prefix="• Exported Unified Notebook (.pdf): ")
    add_p(doc, f"{RAW_BLOB}/submission/notebooks", bold_prefix="• Individual Module Notebooks (AE, VAE, MiniGPT): ")
    add_p(doc, f"{RAW_BLOB}/backend", bold_prefix="• Modular Training Scripts (backend/): ")

    # 2. Dataset Source Links
    add_heading(doc, "2. Dataset Source Links & Details")
    add_p(doc, "USGS UCMerced LandUse Dataset (2,100 aerial orthoimages, 256x256, 0.3 m GSD, 21 classes) & 30-Class AID Benchmark (10,000 aerial scenes).", bold_prefix="Primary Vision Datasets: ")
    add_p(doc, "http://weegee.vision.ucmerced.edu/datasets/UCMerced_LandUse.zip", bold_prefix="• Official USGS / UC Merced Zip: ")
    add_p(doc, "https://huggingface.co/datasets/MashriqueIslam/UCMerced_LandUse", bold_prefix="• Hugging Face Dataset Link: ")
    add_p(doc, "https://www.kaggle.com/datasets/apollo2506/landuse-scene-classification", bold_prefix="• Kaggle Dataset Link: ")
    add_p(doc, f"{RAW_BLOB}/backend/corpus/urban_planning.txt", bold_prefix="• Pune Urban Planning Text Corpus (241 KB): ")

    # 3. Saved Model Files & Checkpoints
    add_heading(doc, "3. Saved Model Checkpoints & Weights")
    add_p(doc, "All trained PyTorch (.pth) model checkpoints, training histories (history.json), and 3-seed AID benchmark weights are hosted in GitHub via Git LFS and deployed live at https://urban-genai.onrender.com:")

    t_mod = doc.add_table(rows=7, cols=4)
    t_mod.alignment = WD_TABLE_ALIGNMENT.CENTER
    style_table_borders(t_mod)
    mod_rows = [
        ("Model Architecture", "Checkpoint Path", "Size", "Direct GitHub Link"),
        ("U-Net Denoising Autoencoder", "outputs/ae/model.pth", "15.5 MB", f"{RAW_BLOB}/outputs/ae/model.pth"),
        ("Spatial beta-VAE", "outputs/vae/model.pth", "15.0 MB", f"{RAW_BLOB}/outputs/vae/model.pth"),
        ("MiniGPT Causal Transformer", "outputs/gpt/model.pth", "44.8 MB", f"{RAW_BLOB}/outputs/gpt/model.pth"),
        ("Residual cDCGAN (G & D)", "outputs/gan/generator.pth", "35.3 MB", f"{RAW_BLOB}/outputs/gan/generator.pth"),
        ("Conditional DDPM / DDIM", "outputs/diffusion_class_conditional/model_best.pth", "11.2 MB", f"{RAW_BLOB}/outputs/diffusion_class_conditional/model_best.pth"),
        ("30-Class AID 3-Seed Suite", "outputs/aid_results/", "169 MB", f"{RAW_BLOB}/outputs/aid_results")
    ]
    for r_i, row_data in enumerate(mod_rows):
        widths = [Inches(1.8), Inches(1.8), Inches(0.8), Inches(2.3)]
        for c_i, val in enumerate(row_data):
            cell = t_mod.rows[r_i].cells[c_i]
            cell.width = widths[c_i]
            r = cell.paragraphs[0].add_run(val)
            r.font.name = "Calibri"
            r.font.size = Pt(8.5 if r_i > 0 else 9.5)
            r.bold = (r_i == 0)
            if r_i == 0:
                set_cell_shading(cell, "0F2537")
                r.font.color.rgb = RGBColor(255, 255, 255)
            set_cell_margins(cell, 50, 50, 80, 80)

    # 4. Presentation & Report Files
    add_heading(doc, "4. Presentation (PPT) & Project Report Files")
    add_p(doc, f"{RAW_BLOB}/docs/UrbanGen_AI_Course_Submission_Presentation.pptx", bold_prefix="• Course Submission PPT (18 Slides, .pptx): ")
    add_p(doc, f"{RAW_BLOB}/docs/UrbanGen_AI_Course_Submission_Presentation.pdf", bold_prefix="• Course Submission PPT (Exported .pdf): ")
    add_p(doc, f"{RAW_BLOB}/docs/UrbanGen_AI_Project_Presentation.pptx", bold_prefix="• External Examiner Defense PPT (28 Slides, .pptx): ")
    add_p(doc, f"{RAW_BLOB}/docs/UrbanGen_AI_Project_Report.docx", bold_prefix="• Full B.Tech Project Report (.docx & .pdf): ")
    add_p(doc, f"{RAW_BLOB}/README.md", bold_prefix="• Mandatory README.md: ")

    doc.save(OUT_DOCX)
    print("SUCCESS: Saved Moodle Submission Word file at:", OUT_DOCX)


if __name__ == "__main__":
    build_doc()
