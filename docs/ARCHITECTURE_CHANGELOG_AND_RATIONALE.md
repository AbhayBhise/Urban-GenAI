# Architecture Changelog, Industry Benchmark Analysis, and Engineering Rationale

**Project:** UrbanGen AI — Edge-Deployable Multi-Model Generative Framework for Sustainable Urban Planning  
**Branch:** `feat/sustainable-urban-planning-e2e`  
**Baseline Lock Tag:** `baseline-pre-sustainable-upgrade` (`780ad58`)  

---

## 1. Comparative Analysis of Existing Industry Solutions & Architectural Flaws

Before designing the end-to-end sustainable urban planning upgrade, we evaluated leading commercial and research platforms in generative urban digital twins:

1. **UrbanistAI (Participatory Generative Urban Design)**
   - **Strength:** Intuitive natural-language and visual co-design interface for citizen engagement.
   - **Identified Flaw:** Outputs visual streetscape/aerial renderings without deterministic physical, hydrological, or zoning calculations (*algorithmic greenwashing* risk). A rendered green plaza does not specify stormwater retention volume (`m³`), Curve Number reduction, or permissible Floor Space Index (FSI).
   - **UrbanGen AI Correction:** Coupled generative counterfactual synthesis (`cDCGAN` / `DDIM`) directly with deterministic engineering physics (`USDA NRCS TR-55` runoff, `Oke 1982` Urban Heat Island $\Delta T$, `NREL PVWatts` solar yield, `IPCC Tier 1` carbon sequestration, and `DCPR/NBC` dimensional setbacks).

2. **Esri ArcGIS Urban & CityEngine**
   - **Strength:** Geo-referenced cadastral layers, parcel-level 3D zoning envelopes, and rule-based procedural generation.
   - **Identified Flaw:** Heavy proprietary vendor lock-in, expensive licensing, lack of integrated optical satellite denoising/restoration for degraded Global South imagery, and no unsupervised deep latent anomaly detection.
   - **UrbanGen AI Correction:** Open-source PyTorch stack running 100% on-premises on consumer edge hardware (`RTX 4050 6 GB`) with integrated `U-Net DAE` optical restoration and `Spatial β-VAE` ($8 \times 8 \times 64$) disparity anomaly mapping.

3. **Datacenter Diffusion & Commercial Cloud LLMs (GeoDiffusion, ChatGPT/Claude)**
   - **Strength:** High-resolution visual synthesis and fluent natural-language policy generation.
   - **Identified Flaw:** (a) Cloud API transmission violates municipal cadastral data sovereignty; (b) 1,000-step ancestral DDPM sampling takes ~28.4 s per tile; (c) general-purpose LLMs hallucinate non-existent regional zoning codes; (d) blind classification without Out-of-Distribution (OOD) gating.
   - **UrbanGen AI Correction:** Air-gapped local execution, pure FP32 deterministic `DDIM` acceleration (20-step interactive pipeline / 50-step benchmark evaluation), domain-curated `MiniGPT` seeded with audited vision telemetry, and explicit Shannon-entropy OOD guardrails.

---

## 2. Detailed Changelog & Engineering Rationale

### Change 1: Unified End-to-End Picture-to-Sustainable-Plan Pipeline (`POST /pipeline/sustainable-plan`)
- **Files Modified:** `backend/api.py`, `backend/sustainability.py`, `frontend/src/pages/PlanGenerator.tsx`
- **What the Previous Implementation Was Doing Wrong:**
  - All six neural architectures (`/infer/ae`, `/infer/vae`, `/infer/classifier`, `/infer/gan`, `/infer/diffusion`, `/generate/plan`) operated in **isolated silos**.
  - `PlanGenerator.tsx` only accepted **manual numerical sliders** (`baseline_green_ratio`, `baseline_built_roof_ratio`, `total_area_hectares`) or free-text prompts—there was no way for an evaluator or planner to upload a photograph of a real place and automatically run all relevant models to produce a complete, site-specific sustainable plan.
- **Why This Change Was Necessary:**
  - Real-world urban planning workflows start from an **aerial or site image**, not pre-tabulated percentages. Demonstrating genuine multi-model synergy requires chaining restoration $\rightarrow$ classification $\rightarrow$ latent anomaly detection $\rightarrow$ biophysical measurement $\rightarrow$ counterfactual synthesis $\rightarrow$ dimensional policy drafting in a single deterministic pass.
- **Measurable Difference & Improvement:**
  - One-click execution orchestrates all 6 models on any uploaded image, returning restored imagery (`PSNR dB`), land-use classification (`Top-5` + entropy), spatial anomaly heatmap (`base64`), counterfactual scenario (`cDCGAN` / `DDIM`), physical site dimensions (`m`, `m²`, `ha`), and grounded `MiniGPT` directives in a unified JSON + interactive UI report.

### Change 2: Pixel-Level Biophysical Land-Cover Extraction & Physical Dimensional Scaling
- **Files Modified:** `backend/sustainability.py` (`extract_biophysical_land_cover`, `build_image_sustainability_plan`, `AID_ZONING_PRIORS`)
- **What the Previous Implementation Was Doing Wrong:**
  - `sustainability.py` relied on static hardcoded Pune ward presets (`120 ha`–`250 ha`) and did not extract vegetation, roof, paved, or water fractions from uploaded imagery, nor did it output architectural dimensions (parcel footprint in meters, setbacks, max building height, number of floors, RWH tank volume, bioswale length, or kWp solar capacity).
- **Why This Change Was Necessary:**
  - Without physical scale (`m/px` GSD) and concrete engineering dimensions (`m`, `m²`, `m³`, `kWp`), sustainability recommendations remain vague and cannot be audited by civil engineers or town planners.
- **Measurable Difference & Improvement:**
  - Uses Excess Green Index (`ExG = 2G - R - B`), water-chromaticity, and structural brightness cues calibrated with 30-class `AID_ZONING_PRIORS` to compute exact measured `m²` areas for green canopy, roofs, pavement, and open water, alongside `DCPR/NBC` setbacks, FSI, max height (`m`/floors), 50 mm/hr cloudburst RWH tank sizing (`m³`), bioswale length (`m`), and solar PV capacity (`kWp`).

### Change 3: Comprehensive Edge-Case & Out-of-Distribution (OOD) Guardrails
- **Files Modified:** `backend/api.py`, `backend/sustainability.py`
- **What the Previous Implementation Was Doing Wrong:**
  - Non-aerial or ambiguous images were silently forced into one of 30 aerial classes without uncertainty warnings.
  - Water/riparian zones (`River`, `Beach`, `Pond`, `Port`) and ecological conservation zones (`Forest`, `Park`, `Meadow`) were not automatically protected with zero-FSI setbacks, and hyper-impervious zones (`>= 72%`) did not trigger heat-island/flood alerts.
  - Blank/solid-color or tiny (`< 16x16 px`) images could pass through into downstream tensors without descriptive error handling.
- **Why This Change Was Necessary:**
  - Production municipal systems must fail safely and transparently when encountering non-aerial inputs, corrupt files, or environmentally sensitive floodplains/conservation belts.
- **Measurable Difference & Improvement:**
  - Added image-integrity validation (`min 16x16 px`, `std >= 2.0`), Shannon entropy + confidence OOD gating (`confidence < 35%` or `normalized_entropy > 0.72`), automatic **Riparian/CRZ 15–50 m no-build buffers** (`FSI = 0.0`), **Ecological Conservation Caps**, **Critical Imperviousness UHI Alerts**, and **Spatial VAE Anomaly Alerts**.

### Change 4: Model Checkpoint & Deployment Transparency (Git LFS vs. Hugging Face Hub)
- **Context:** The updated 30-class AID checkpoints (`outputs/aid_results/*.pth`, `169 MB`) are tracked via Git LFS on GitHub (`origin/main`) and have not yet been pushed to a separate Hugging Face Hub model repository.
- **Action Taken:** All endpoints and documentation strictly reference the verified local/Git LFS checkpoints in `outputs/aid_results/` and `outputs/gpt/model.pth`, raising explicit `503` errors if checkpoints are absent rather than using fabricated fallback numbers.

---

## 3. Verification Summary
- Automated unit tests added in `tests/test_e2e_sustainability_pipeline.py` verifying biophysical land-cover bounds, OOD gating, riparian zero-FSI buffer enforcement, anomaly alerts, and sub-hectare dimensional scaling.
- Frontend TypeScript type-checking (`npx tsc --noEmit`) verified with zero errors.
