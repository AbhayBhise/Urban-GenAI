# UrbanGen AI: IEEE Conference Paper Submission Package

This self-contained folder contains the updated IEEE Conference paper (post-IEEE ICCWN 2026 review overhaul) and all 3 referenced figures.

## Package Structure

```text
paper_package/
├── IEEE_Conference_Paper.tex     # Full IEEE conference paper source ([conference] IEEEtran)
├── main.tex                      # Duplicate of the TeX source (for Overleaf auto-recognition)
├── IEEEtran.cls                  # Official IEEEtran class (2024)
├── IEEEtran.bst                  # Official IEEEtran bibliography style
├── README.md                     # Asset index & Overleaf instructions
├── UrbanGenAI_Paper_Overleaf.zip # 1-Click ready-to-upload zip file for Overleaf
└── figures/                      # EXACT 3 figures referenced in the paper
    ├── fig_pipeline.pdf
    ├── fig1_reconstruction_manifold.pdf
    ├── fig2_generative_comparison.pdf
```

## How to Compile on Overleaf
1. Go to [Overleaf](https://www.overleaf.com/) → **New Project** → **Upload Project**.
2. Upload `UrbanGenAI_Paper_Overleaf.zip`.
3. Overleaf will auto-detect `main.tex` and compile cleanly.
