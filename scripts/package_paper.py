import os
import re
import shutil
import zipfile


def package_paper():
    repo_root = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
    package_dir = os.path.join(repo_root, "paper_package")
    figures_dest = os.path.join(package_dir, "figures")

    # 1. Ensure directory structure exists
    os.makedirs(figures_dest, exist_ok=True)

    # 2. Copy the latest LaTeX paper and official IEEE template files
    src_tex = os.path.join(repo_root, "docs", "IEEE_Conference_Paper.tex")
    dest_tex = os.path.join(package_dir, "IEEE_Conference_Paper.tex")
    shutil.copy2(src_tex, dest_tex)

    dest_main = os.path.join(package_dir, "main.tex")
    shutil.copy2(src_tex, dest_main)
    print("Copied IEEE_Conference_Paper.tex and main.tex")

    src_cls = os.path.join(repo_root, "conference-latex-template", "IEEE-conference-template-062824", "IEEEtran.cls")
    dest_cls = os.path.join(package_dir, "IEEEtran.cls")
    if os.path.exists(src_cls):
        shutil.copy2(src_cls, dest_cls)
        print("Copied official IEEEtran.cls (2024)")

    src_bst = os.path.join(repo_root, "IEEEtranBST2", "IEEEtran.bst")
    dest_bst = os.path.join(package_dir, "IEEEtran.bst")
    if os.path.exists(src_bst):
        shutil.copy2(src_bst, dest_bst)
        print("Copied official IEEEtran.bst")

    # 3. Parse EVERY figure actually referenced in IEEE_Conference_Paper.tex
    tex_text = open(src_tex, encoding="utf-8").read()
    raw_figs = re.findall(r"\\includegraphics(?:\[[^\]]*\])?\{([^}]+)\}", tex_text)
    paper_figures = []
    for f in raw_figs:
        name = os.path.basename(f)
        if name not in paper_figures:
            paper_figures.append(name)

    src_figures_dir = os.path.join(repo_root, "docs", "figures")
    copied_figs = []
    for fig_name in paper_figures:
        src_path = os.path.join(src_figures_dir, fig_name)
        if os.path.exists(src_path):
            shutil.copy2(src_path, os.path.join(figures_dest, fig_name))
            copied_figs.append(fig_name)
            print(f"  + Copied figure: {fig_name}")
        else:
            raise FileNotFoundError(f"Referenced figure missing: {src_path}")

    # 4. Create accurate README.md inside paper_package
    fig_tree = "\n".join(f"    ├── {fn}" for fn in copied_figs)
    readme_content = f"""# UrbanGen AI: IEEE Conference Paper Submission Package

This self-contained folder contains the updated IEEE Conference paper (post-IEEE ICCWN 2026 review overhaul) and all {len(copied_figs)} referenced figures.

## Package Structure

```text
paper_package/
├── IEEE_Conference_Paper.tex     # Full IEEE conference paper source ([conference] IEEEtran)
├── main.tex                      # Duplicate of the TeX source (for Overleaf auto-recognition)
├── IEEEtran.cls                  # Official IEEEtran class (2024)
├── IEEEtran.bst                  # Official IEEEtran bibliography style
├── README.md                     # Asset index & Overleaf instructions
├── UrbanGenAI_Paper_Overleaf.zip # 1-Click ready-to-upload zip file for Overleaf
└── figures/                      # EXACT {len(copied_figs)} figures referenced in the paper
{fig_tree}
```

## How to Compile on Overleaf
1. Go to [Overleaf](https://www.overleaf.com/) → **New Project** → **Upload Project**.
2. Upload `UrbanGenAI_Paper_Overleaf.zip`.
3. Overleaf will auto-detect `main.tex` and compile cleanly.
"""
    readme_path = os.path.join(package_dir, "README.md")
    with open(readme_path, "w", encoding="utf-8") as f:
        f.write(readme_content)
    print("Created README.md")

    # 5. Build the Overleaf-ready ZIP archive
    zip_path = os.path.join(package_dir, "UrbanGenAI_Paper_Overleaf.zip")
    with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as zipf:
        zipf.write(dest_tex, arcname="IEEE_Conference_Paper.tex")
        zipf.write(dest_main, arcname="main.tex")
        if os.path.exists(dest_cls):
            zipf.write(dest_cls, arcname="IEEEtran.cls")
        if os.path.exists(dest_bst):
            zipf.write(dest_bst, arcname="IEEEtran.bst")
        zipf.write(readme_path, arcname="README.md")
        for fig_name in copied_figs:
            zipf.write(os.path.join(figures_dest, fig_name), arcname=f"figures/{fig_name}")

    print(f"Created ZIP package: {zip_path} ({os.path.getsize(zip_path)} bytes)")


if __name__ == "__main__":
    package_paper()
