# UrbanGenAI — Complete Project History, Architecture Decisions & Changelog

> **Document Purpose:** Standardized chronological record of UrbanGenAI from project inception (`143` recorded git commits) through the current production-hardened **30-class AID**, **Zero-Mock**, **Glass-Box Sustainable Urban Planning** release (`2026-12-07`). Every metric, checkpoint path, commit hash, and verification result below is grounded directly in repository files and observed tool outputs.

---

## 1. Executive Evolution Summary

| Phase | Period | Core Focus | Key Outcome |
| :--- | :--- | :--- | :--- |
| **Phase 1: Initial Baseline** | Oct – early Nov 2026 | 21-class UCMerced 50-epoch prototype | Initial DAE, Spatial VAE, ResNet-18 Classifier, cDCGAN, DDPM, MiniGPT, and React UI |
| **Phase 2: Paper & Architecture Audit** | Nov 14 – Nov 16, 2026 | IEEE conference overhaul & diagram audit | Addressed desk-rejection feedback, synchronized telemetry, and added faculty/domain citations |
| **Phase 3: Cloud & Render Optimization** | Nov 20 – Nov 26, 2026 | Docker/Nginx productionization & 512 MB RAM mode | `_MODEL_LOCK`, lazy loading, exponential retry backoff, evaluation crash fixes |
| **Phase 4: 30-Class AID Benchmark (Stages 1–4)** | Nov 29 – Dec 2, 2026 | Full 3-seed AID 100-epoch benchmark & zero-mock audit | Pure FP32 DDIM-50 (`x0` clamp), 3-seed NVML telemetry, IEEE 6-page paper (`36` refs, `3` vector figs), HF deployment |
| **Phase 5: Frontend Alignment & Glass-Box Planner** | Dec 7, 2026 | Full 30-class AID UI + Explainable Urban Planning | Updated all frontend pages to AID; built `UrbanPlanReport.tsx` + `sustainability.py` provenance & SDG 11 audit |
| **Phase 6: E2E Testing, Resilience & Repo Hygiene** | Dec 7, 2026 | Standardized E2E suite, flaw fixes & directory cleanup | `8/8` FastAPI `TestClient` suite, strict API/Pydantic invariants, Bulkhead UI, `archive/` organization |

---

## 2. Chronological Milestone & Commit Log

### Phase 1 — Initial 21-Class UCMerced Prototype (Oct 2026 – Nov 1, 2026)
- **Key Commits:** `44b2b22`, `07dc8ec`, `76c06ca`, `efafb97`, `b0e5a71`, `3c08258`
- **Decisions & Changes:**
  - Established the 6-model multi-paradigm pipeline (U-Net DAE, Spatial β-VAE, ResNet-18 Classifier, Projection cDCGAN, Conditional DDPM/DDIM, and custom 4-layer causal MiniGPT).
  - Locked an initial 50-epoch protocol (`efafb97`) on UCMerced (21 classes, 2,100 tiles) with lazy-loaded React views and Vite chunk splitting (`b0e5a71`).
  - Enhanced cDCGAN class conditioning and fixed VAE latent manifold sampling (`3c08258`).

### Phase 2 — IEEE Paper Overhaul & System Telemetry Audit (Nov 14 – Nov 16, 2026)
- **Key Commits:** `99fdc98`, `1b13ea8`, `56efc27`, `d1ead0a`, `49a2d86`, `34e5f09`, `1a4611c`, `c357417`, `ec1941a`
- **Decisions & Changes:**
  - Overhauled the IEEE paper to address ICCWN 2026 desk-rejection critiques (`99fdc98`) and aligned parameters, dimensions, and telemetry with checkpoint ground truth (`56efc27`).
  - Fixed XML/SVG entities and PlantUML diagram overlaps for 300 DPI poster/figure rendering (`49a2d86`, `34e5f09`, `1a4611c`).

### Phase 3 — Production Containerization, Security & 512 MB Cloud Hardening (Nov 20 – Nov 26, 2026)
- **Key Commits:** `a5a35d7`, `b2d19e6`, `2d5f65b`, `af36557`, `1b170c0`, `478e8a6`, `2dc357c`, `2a44d77`, `223ed51`
- **Decisions & Changes:**
  - Added multi-stage Docker + Nginx reverse proxy (`2d5f65b`), FastCache + API key/rate-limit middleware (`a5a35d7`), and frontend retry/abort guards (`b2d19e6`).
  - Prevented 512 MB cloud OOM via `_MODEL_LOCK`, single-model low-memory mode, and chunked GAN grids (`2dc357c`, `2a44d77`).
  - Normalized legacy evaluation metric payloads to prevent frontend crashes (`187bcdc`, `223ed51`).

### Phase 4 — 30-Class AID Benchmark, Pure FP32 DDIM-50 & Zero-Mock Audit (Nov 29 – Dec 2, 2026)
- **Key Commits:**
  - `571f178` (`2026-11-29`): Organized repository and finalized 6-page IEEE paper structure.
  - `c3e56c8` (`2026-12-02` — **Stage 1**): Configured deterministic 30-class AID splits (`7,000 train / 1,502 val / 1,498 test`, `backend/splits.py`), pure-FP32 DDIM-50 `x0` clamping (`[-1, 1]`) eliminating FP16/autocast color drift, sustainability engine (`backend/sustainability.py`), and benchmark suite (`scratch/run_full_aid_benchmark.py`, `scratch/bench_latency_aid.py`).
  - `50bc597` (`2026-12-02` — **Stage 2**): Archived 3-seed (`42/43/44`) AID checkpoints (`outputs/aid_results/*.pth`), continuous NVML RTX 4050 (`50 W TGP`) telemetry (`182.56 Wh` / `129.3 gCO2e` single seed; `527.88 Wh` / `373.7 gCO2e` all 3 seeds), standalone batch=1 GPU latency benchmarks, and `5×6` synthesis grids.
  - `ae9fd67` (`2026-12-02` — **Stage 3**): Enforced **Zero-Mock Real Inference** across `backend/api.py` and `frontend/src/` (removed synthetic/hardcoded metric fallbacks; verified live PyTorch forward passes via `scratch/verify_real_inference.py`).
  - `1f4bcd6` (`2026-12-02` — **Stage 4**): Updated `paper_package/main.tex` to the 30-class AID benchmark (`6 pages`, `0 Overfull boxes`, `36` references, `3` vector PDF figures, `UrbanGenAI_Paper_Overleaf.zip`), aligned `README.md`, and deployed all 5 AID `.pth` checkpoints + MiniGPT + JSON summaries to Hugging Face (`CBABHI/UrbanGen-AI-Models`).

### Phase 5 — Frontend 30-Class AID Alignment & Glass-Box Urban Planning Report (Dec 7, 2026)
- **Decisions & Changes:**
  - **Full Frontend AID Alignment:** Updated all remaining pages (`Diffusion.tsx`, `GAN.tsx`, `App.tsx`, `AEArchitecture.tsx`, `VAEArchitecture.tsx`, `ClassifierArchitecture.tsx`, `GANArchitecture.tsx`, `DiffusionArchitecture.tsx`, `TransformerArchitecture.tsx`, `Evaluation.tsx`, `ModelComparison.tsx`, `ModelExplorer.tsx`, `SystemArchitecture.tsx`, `Glossary.tsx`, and `pages/research/*`) from 21-class UCMerced / 50-epoch labels to **30-class AID / 100-epoch** metrics and `outputs/aid_results/*.pth` paths; added Xia et al. (2017) AID citation (`10.1109/TGRS.2017.2685945`) to `AcademicReferences.tsx`.
  - **Research-Backed Glass-Box Urban Planning Module:**
    - Researched existing XAI/GeoAI & SDG 11 urban DSS gaps (black-box post-hoc SHAP/LIME vs. ante-hoc accountability; single-metric optimization vs. multi-objective trade-offs; technical metrics vs. citizen-readable explanations).
    - Extended `backend/sustainability.py` with `MSIBreakdown`, `LandBudgetAudit`, `DecisionBasisItem` (observed evidence, scientific basis, site-specific rationale, trade-off caveat, SDG target), `SDGAlignmentItem` (`11.3`, `11.6`, `11.7`, `11.b`), `ResearchGapNote`, and optional live AI parcel audit context (`detected_aid_class`, `classifier_confidence`, `vae_anomaly_level`, `vae_z_score`).
    - Built `frontend/src/components/UrbanPlanReport.tsx` (interactive rationale cards, MSI weighted breakdown bars, physical land-budget bar, SDG 11 scorecard, MiniGPT advisory block, and `@media print` Print/Save PDF export) and integrated **Run Live AID Sample Audit** + **Upload Tile for Audit** in `frontend/src/pages/PlanGenerator.tsx`.

### Phase 6 — Standardized E2E Testing, System-Design Hardening & Directory Organization (Dec 7, 2026)
- **Standardized E2E Test Suite (`tests/test_urbangenai_e2e.py`):**
  - Tests all 6 real trained models + `/system` + `/aid/benchmark` + `/sustainability/evaluate` + edge cases via FastAPI `TestClient`.
- **Flaws Uncovered & System-Design Fixes:**
  1. *Schema mismatch in `PlanGenerator.tsx`*: Fixed live audit parsing (`predictions[0].class` 0–100%, flat `anomaly_level`/`anomaly_score`, `continuation`/`generated`).
  2. *Silent class clamping in `backend/api.py` (`GANRequest`)*: Added strict `class_name` lookup against `AID_CLASSES` and `0 <= class_index < 30` validation (HTTP 400 on invalid inputs).
  3. *Physically impossible land ratios in `backend/sustainability.py`*: Added Pydantic `@model_validator(mode="after")` rejecting `baseline_green_ratio + baseline_built_roof_ratio + baseline_paved_ratio > 1.0` with HTTP 422.
  4. *Bulkhead Isolation & Race-Condition Guard in `PlanGenerator.tsx`*: Switched live AI audit to `Promise.allSettled` (partial-failure isolation) and added `evalSeqRef` sequence guard against out-of-order slider updates.
- **Industry-Standard Repository Cleanup:**
  - Moved legacy presentations, old exam/Overleaf zips, syllabus PDF, `conference-latex-template/`, `IEEEtranBST2/`, `plantuml.jar`, `demo_prompts/`, and `hf_api_stage/` into structured `archive/{presentations,submissions,external_docs,tools}/`.
  - Re-ran `python -m unittest tests/test_urbangenai_e2e.py -v` after cleanup: **8/8 tests OK (`45.112s`)**.

---

## 3. Authoritative Verified Model & Telemetry Baseline (30-Class AID)

| Model | Checkpoint (`outputs/aid_results/`) | Params | Verified 3-Seed Metric (`ddof=1`) | Latency (`batch=1` GPU) | Energy (1 Seed, 50 W TGP) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **U-Net DAE** | `ae_best_seed42.pth` | `3.87M` | PSNR `30.70 ± 0.06 dB` (`+8.13 dB`), SSIM `0.9160 ± 0.0006` | `5.93 (0.95) ms` | `6.89 ± 0.37 Wh` |
| **Spatial β-VAE** | `vae_best_seed42.pth` | `3.75M` | PSNR `33.29 ± 0.85 dB`, SSIM `0.9724 ± 0.0026`, KL `45.44 ± 1.95`, AUROC `0.6340 ± 0.0110` | `7.01 (1.43) ms` | `7.48 ± 1.20 Wh` |
| **ResNet-18 Probe** | `probe_resnet18.pth` | `11.19M` | Test Acc `96.73%` (`1,449/1,498`), Macro F1 `0.9659` | — | `9.90 Wh` (50 ep) |
| **Projection cDCGAN** | `gan_best_ema_seed42.pth` | `15.80M` (G+D) | FID `222.82 ± 5.61`, KID `0.1294 ± 0.0132`, Probe `15.91 ± 4.35%` | `3.71 (1.40) ms` | `62.75 ± 0.06 Wh` |
| **Cond. DDPM (DDIM-50)** | `ddpm_best_seed42.pth` | `2.80M` | FID `163.47 ± 1.09`, KID `0.1002 ± 0.0005`, Probe `18.60 ± 0.52%` | `656.24 (75.00) ms` | `94.71 ± 13.10 Wh` |
| **MiniGPT** | `outputs/gpt/model.pth` | `3.23M` | CE `0.1071 ± 0.0013`, PPL `1.113 ± 0.001`, BPC `0.1546 ± 0.0019`, Format `95.0%` | — | `0.72 Wh` |

---

## 4. Verification Commands for Reviewers

```powershell
# 1. Run standardized E2E suite (all 6 real models + sustainability engine + edge cases)
python -m unittest tests/test_urbangenai_e2e.py -v

# 2. Verify frontend TypeScript & Vite production build
cmd /c "cd frontend && npx tsc --noEmit --typeRoots ./node_modules/@types && npx vite build"

# 3. Verify zero-mock checkpoint SHA-256 & L2 norms
python scratch/verify_real_inference.py
```
