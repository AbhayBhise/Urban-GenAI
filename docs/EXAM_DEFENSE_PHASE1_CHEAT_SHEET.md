# 🛰️ UrbanGen AI — External Examination Phase 1 Defense Blueprint
**Examination Date:** 26th November 2026 | **Reporting Time:** Sharp 9:00 AM  
**Course:** Generative Artificial Intelligence | **Total Marks:** 90 Marks (Combined External)  
**Department of Computer Engineering, MIT Academy of Engineering, Pune**  
**Project Guide:** Dr. Savita Mane  

---

## 👥 Student Group Roster & Assigned Presentation Roles

To ensure every member demonstrates in-depth knowledge without talking over each other, divide the 10-minute presentation and viva as follows:

| Member | Exam Seat No. | Primary Presentation & Viva Defense Role | Key Technical Focus |
| :--- | :--- | :--- | :--- |
| **Abhay Bhise** | `202402040016` | **Project Lead & Module 1 (AE)** | Problem Statement, U-Net DAE, Lateral Skips, DAE Loss ($\text{MSE} + 0.2\text{SSIM}$), PSNR/SSIM Metrics. |
| **Disha Satpute** | `202402040019` | **Module 2 (VAE) Lead** | Spatial 3D Latent Tensor $\mathbb{R}^{64\times 8\times 8}$, Reparameterization Trick, $\beta$-ELBO, Posterior Collapse Prevention ($\beta=10^{-4}$), Anomaly $z$-scores ($>3\sigma$). |
| **Vaishnavi Phad** | `202402040006` | **Module 3 (Transformer) Lead** | Pre-LayerNorm Causal Transformer, Multi-Head Attention, PMC DCPR-2017 Corpus, Character Vocabulary ($V=64$), Perplexity (1.110) & BPC. |
| **Vedant Ingle** | `202402040031` | **Deployment, Green AI & Ethics Lead** | Streamlit Live Demonstration, Cross-Module Synergy, Green AI Carbon Audit (0.123 kWh), Geospatial GDPR, HIPAA Parallels, Anti-Redlining. |

---

## ⏱️ 2-Hour Rapid Preparation Schedule (Follow This Now!)

```mermaid
flowchart LR
    A["Min 0-30: Test Streamlit & Get Public URL"] --> B["Min 30-60: Slide Run-Through (PPTX)"]
    B --> C["Min 60-90: Memorize 15 Golden Viva Q&As"]
    C --> D["Min 90-120: 5-Min Mock Group Defense"]
```

1. **Minutes 00–30 (Code & Deployment):**
   - Run `streamlit run streamlit_app.py` on your laptop.
   - Run `npx localtunnel --port 8501` or set up Streamlit Cloud to have a public link ready on your phone/browser.
2. **Minutes 30–60 (Slide Rehearsal):**
   - Open `UrbanGen_AI_External_Exam_Phase1_Presentation.pptx` in PowerPoint.
   - Each member rehearses their assigned 3–4 slides with a timer (2 minutes per member).
3. **Minutes 60–90 (Viva Formulas & Numbers):**
   - Memorize the exact metrics: **29.65 dB PSNR**, **0.8649 SSIM**, **60.72 nats KL**, **1.110 Perplexity**, **35 ms latency**.
4. **Minutes 90–120 (Mock Q&A):**
   - Grill each other on the 10 trap questions listed below.

---

## 🧠 Deep-Dive Viva Defense: The 3 Core Modules

### 🔍 Module 1: Denoising Autoencoder (DAE)
- **Problem Solved:** Remote sensing satellite rasters undergo atmospheric perturbation (aerosol optical haze, cloud scattering, thermal sensor noise). Baseline degraded images drop to $22.60\text{ dB PSNR}$ and $0.5420\text{ SSIM}$.
- **Architecture:** 4-level Symmetrical **U-Net** with lateral skip connections.
  - *Why not a standard bottleneck AE?* Standard AEs compress features into a dense 1D vector bottleneck, losing high-frequency spatial gradients, smearing building edges and parcel boundaries. U-Net skip connections concatenate shallow spatial feature maps directly with decoder layers, preserving sharp orthogonal corners.
- **Physical Perturbation Model:**
  $$\tilde{x} = \text{clip}\big(x \cdot t(x) + A(1 - t(x)) + \bm{\eta},\, 0,\, 1\big), \quad \bm{\eta} \sim \mathcal{N}(\mathbf{0}, \sigma^2 \mathbf{I}), \; \sigma = 0.15$$
- **Composite Loss Function:**
  $$\mathcal{L}_{\text{DAE}} = \mathcal{L}_{\text{MSE}}(x, \hat{x}) + 0.20 \cdot \big(1 - \text{SSIM}(x, \hat{x})\big)$$
  - *Why not pure MSE?* Pure MSE minimizes pixel-wise variance by predicting the blurry average of all possible pixel values. Adding SSIM ($1 - \text{SSIM}$) enforces structural contrast and edge alignment over localized $11\times 11$ Gaussian windows.
- **Empirical Results:**
  - **PSNR:** $29.65\text{ dB}$ (a **$+7.05\text{ dB}$ improvement** over degraded baseline).
  - **SSIM:** $0.8649$ (a **$+0.3229$ structural recovery**).
  - **Inference Latency:** $35.55\text{ ms}$ on NVIDIA RTX 4050 GPU (5x faster than classical Non-Local Means filter at $184.2\text{ ms}$).

---

### 🌌 Module 2: Spatial $\beta$-VAE (Latent Manifold & Anomaly Engine)
- **Problem Solved:** Traditional AEs learn discrete, unconstrained points in latent space with "empty gaps" where sampling produces corrupted outputs. VAEs enforce a continuous, probabilistic latent manifold $\mathcal{N}(\mathbf{0}, \mathbf{I})$.
- **Core Innovation — 3D Spatial Latent Tensor:**
  - Standard VAEs flatten features into a 1D vector (e.g. $\mathbf{z} \in \mathbb{R}^{128}$), destroying 2D spatial locality.
  - UrbanGen AI preserves spatial geometry by retaining an unflattened **3D spatial tensor** $\mathbf{z} \in \mathbb{R}^{64 \times 8 \times 8}$. Each spatial cell directly corresponds to a $16\times 16$ ground tile region!
- **The Reparameterization Trick:**
  - Direct sampling $\mathbf{z} \sim q_\phi(\mathbf{z}|x)$ is stochastic and non-differentiable (blocks backpropagation).
  - Reparameterization separates randomness into an independent auxiliary noise term $\bm{\epsilon} \sim \mathcal{N}(\mathbf{0}, \mathbf{I})$:
    $$\mathbf{z} = \bm{\mu}_\phi(x) + \bm{\sigma}_\phi(x) \odot \bm{\epsilon}, \quad \text{where } \bm{\sigma} = \exp(0.5 \log \bm{\sigma}^2)$$
  - Gradients flow deterministically: $\frac{\partial \mathbf{z}}{\partial \bm{\mu}} = 1, \frac{\partial \mathbf{z}}{\partial \bm{\sigma}} = \bm{\epsilon}$.
- **$\beta$-ELBO Loss & Preventing Posterior Collapse:**
  $$\mathcal{L}_{\beta\text{-VAE}} = \mathbb{E}_{q_\phi(\mathbf{z}|x)}[\log p_\theta(x|\mathbf{z})] - \beta \cdot D_{\text{KL}}\big(q_\phi(\mathbf{z}|x) \,\|\, \mathcal{N}(\mathbf{0}, \mathbf{I})\big)$$
  - *What is Posterior Collapse?* When $\beta = 1.0$, the KL divergence penalty dominates. The encoder ignores the input image and collapses $\bm{\mu} \to \mathbf{0}, \bm{\sigma} \to \mathbf{1}$ ($D_{\text{KL}} \to 0$), causing the decoder to output identical blurry gray squares regardless of input.
  - *Our Solution:* We calibrate $\beta = 10^{-4}$. This allows reconstruction loss to achieve $27.49\text{ dB PSNR}$ while maintaining active latent representation dynamics ($D_{\text{KL}} = 60.72\text{ nats}$ across all 64 feature maps).
- **Unsupervised Anomaly Encroachment Detection:**
  - Trained purely on normal, authorized urban zoning parcels.
  - When an unauthorized structure or illegal encroachment $\tilde{x}$ is submitted, the model fails to reconstruct the anomaly, producing high localized error $e(x) = \|x - \hat{x}\|^2$.
  - We calculate the statistical $z$-score against the normal validation baseline $(\mu_{\text{base}} = 0.008, \sigma_{\text{base}} = 0.003)$:
    $$z = \frac{e(x) - \mu_{\text{base}}}{\sigma_{\text{base}}}$$
  - **Thresholding:** $z > 3.0\sigma$ triggers an automated alert for illegal construction encroachment within $27.4\text{ ms}$!

---

### 📜 Module 3: Urban Policy MiniGPT (Transformer)
- **Problem Solved:** Remote sensing models output pixel classes (e.g. "Dense Residential"), but municipal town planners need statutory administrative bylaws (setbacks, FSI, floodline restrictions). Generic LLMs (ChatGPT) hallucinate non-existent laws and lack Indian municipal jurisdiction grounding.
- **Architecture — Pre-LayerNorm Causal Transformer:**
  - $N_{\text{layer}} = 4$ Transformer Blocks
  - $N_{\text{head}} = 4$ Multi-Head Attention heads ($d_k = 32$)
  - Embedding dimension $d_{\text{model}} = 128$
  - Context window $T = 192$ characters
  - Total parameters: $3,225,088$ (compact $12.9\text{ MB}$ checkpoint).
  - *Why Pre-LayerNorm?* In standard Post-LN, gradients vanish or explode across deep layers. Pre-LN applies LayerNorm *before* attention and MLP blocks ($x_{l+1} = x_l + \text{Attention}(\text{LN}(x_l))$), creating a clean residual identity highway for gradients.
- **Causal Scaled Dot-Product Attention:**
  $$\text{Attention}(Q, K, V) = \text{softmax}\left(\frac{QK^T}{\sqrt{d_k}} + M\right)V$$
  where $M_{i,j} = 0$ for $i \ge j$ and $-\infty$ for $i < j$ (strictly prevents tokens from looking into future characters).
- **Corpus & Character Vocabulary ($V = 64$):**
  - Trained on 45 statutory clauses of the **Pune Municipal Corporation Development Control and Promotion Regulations (PMC DCPR-2017)**.
  - *Why Character Tokenization?* Preserves legal numbering (e.g. "Clause 15.4.1(a)"), exact decimal setbacks ("4.50m"), and punctuation without Out-Of-Vocabulary (OOV) token fragmentation.
- **Empirical Results:**
  - Cross-Entropy Loss: dropped from $2.693 \to 0.104$.
  - **Validation Perplexity:** **$1.110$** (near-perfect syntactic certainty).
  - **Bits-Per-Character (BPC):** **$0.150\text{ bits/char}$** ($\text{Loss} / \ln 2$).
  - **Inference Latency:** $45.0\text{ ms}$ for 150 characters.

---

## 🎯 The 10 "Trap Questions" External Examiners Love to Ask

### Q1: "Why did Dr. Savita Mane's email mention HIPAA when this is a satellite project?"
> **Answer (Vedant / All):** "Dr. Mane highlighted HIPAA and GDPR because they represent the international gold standard for data privacy in AI. In our project, geospatial orthophotos intersect with demographic and municipal health vulnerability data (such as urban heat islands and epidemiological water-logging zones). Under HIPAA de-identification rules and GDPR Article 6, we implement automated Gaussian masking on residential curtilages and vehicle license plates. Furthermore, we enforce strict anti-redlining constraints: our generative models are mathematically prevented from conditioning on protected demographic, caste, or religious indicators."

### Q2: "What is the difference between an Autoencoder and a Variational Autoencoder?"
> **Answer (Disha):** "A standard Autoencoder is deterministic: it maps input $x$ to a single point in latent space. This leaves empty gaps in the manifold where decoding generates corrupted artifacts. A VAE is probabilistic: it maps input $x$ to a continuous Gaussian distribution parameterized by mean $\bm{\mu}$ and variance $\bm{\sigma}^2$, penalized by a KL divergence term. This ensures any sampled latent point $z \sim \mathcal{N}(\mathbf{0}, \mathbf{I})$ reconstructs into a valid, plausible urban parcel."

### Q3: "What is Posterior Collapse in VAEs and how did you prevent it?"
> **Answer (Disha):** "Posterior collapse occurs when the KL divergence penalty overpowers reconstruction. The encoder takes the easy path of setting $\bm{\mu} \to 0, \bm{\sigma} \to 1$ ($D_{\text{KL}} \to 0$), completely ignoring the input image. The decoder then generates identical blurry gray tiles regardless of input. We prevented this by calibrating $\beta = 10^{-4}$ in the $\beta$-ELBO. This allows the model to reconstruct sharp parcel boundaries ($27.49\text{ dB PSNR}$) while stabilizing $D_{\text{KL}}$ at $60.72\text{ nats}$, keeping all 64 feature maps actively expressive."

### Q4: "Why did you use a 3D spatial tensor in VAE instead of a 1D vector?"
> **Answer (Disha / Abhay):** "Standard VAEs flatten features into a 1D vector (e.g. $\mathbb{R}^{128}$), which scrambles spatial 2D locality. In satellite imagery, spatial proximity represents physical ground geography. By maintaining a 3D tensor $\mathbf{z} \in \mathbb{R}^{64 \times 8 \times 8}$, each latent cell corresponds directly to a localized $16\times 16$ patch on the ground, allowing spatial anomaly localization and localized land-use interpolation."

### Q5: "Why did you use U-Net with skip connections for DAE instead of a regular Autoencoder?"
> **Answer (Abhay):** "In standard bottleneck AEs, high-frequency spatial gradients are lost during downsampling, smearing sharp building boundaries and roads into blurry blobs. U-Net introduces lateral skip connections that concatenate fine-grained encoder feature maps directly with decoder expansion layers. This creates an unhindered gradient highway and preserves crisp cadastral boundaries, boosting PSNR from $23.82\text{ dB}$ (standard AE) to $29.65\text{ dB}$."

### Q6: "Why did you train MiniGPT from scratch instead of just querying OpenAI GPT-4 API?"
> **Answer (Vaishnavi):** "Three reasons: First, **Data Sovereignty & Edge Privacy**: municipal cadastral records and internal zoning decisions cannot be sent to commercial third-party cloud APIs. Second, **Hallucination Prevention**: generic LLMs lack localized municipal jurisdiction grounding and hallucinate statutory FSI ratios. Third, **Green AI & Edge Feasibility**: our MiniGPT is only $3.23\text{M}$ parameters ($12.9\text{ MB}$), runs locally in $45\text{ ms}$ on edge GPU without internet, and consumes only $0.012\text{ kWh}$."

### Q7: "Why did you use character-level tokenization instead of Byte-Pair Encoding (BPE) in MiniGPT?"
> **Answer (Vaishnavi):** "Statutory legal text has strict numbering schemes (e.g. 'Clause 15.4.1(a)'), precise setbacks ('4.50m'), and legal symbols. BPE subword tokenizers create Out-Of-Vocabulary fragments on specialized legal abbreviations. Character-level vocabulary ($V=64$) preserves exact legal punctuation and numerical ratios with zero OOV artifacts, achieving an ultra-low perplexity of $1.110$."

### Q8: "How does your anomaly detection work in real-time?"
> **Answer (Disha):** "Our Spatial $\beta$-VAE is trained only on authorized, legal parcels. When an encroached or illegally built parcel is submitted, the model cannot reconstruct the unfamiliar structural geometry. We compute the reconstruction error heatmap and calculate the statistical $z$-score against the authorized validation baseline. Parcels with $z > 3.0\sigma$ are automatically flagged as illegal encroachments in under $27.4\text{ ms}$."

### Q9: "What is your Green AI contribution?"
> **Answer (Vedant):** "Rather than training multi-billion parameter models in carbon-intensive datacenters, UrbanGen AI is optimized for edge GPUs (NVIDIA RTX 4050, 75W TGP). We tracked exact power draw using `pynvml` at 100ms intervals. The entire uniform 50-epoch training across all models required only **$76.2\text{ minutes}$**, consuming **$0.123\text{ kWh}$** of energy and emitting only **$87.1\text{ g CO}_2\text{e}$**—less than boiling a kettle of water!"

### Q10: "What will you present in Exam 2 on 9th December?"
> **Answer (Vedant / Abhay):** "Phase 1 validates the first 3 foundational modules: Autoencoder (Denoising), VAE (Latent representation & Anomaly detection), and Transformer (Statutory policy drafting). In Phase 2 on 9th December, we expand to all five models by integrating **Module 4: Conditional DCGAN** (sub-35ms real-time generative parcel synthesis audited by ResNet-18) and **Module 5: Class-Conditional DDPM/DDIM** (high-fidelity 20-step reverse diffusion synthesis for master urban planning), presenting the complete comparative 5-model suite."

---

## 💻 5-Minute Live Demonstration Script (Step-by-Step)

During the external exam, open `http://localhost:8501` (or your public link):

1. **Step 1 (0:00 - 1:15) — Module 1 (DAE):**
   - Click Tab 1 (*Module 1: Autoencoder*).
   - Select "Dense Buildings" or "Agricultural".
   - Set noise slider to $\sigma = 0.15$.
   - Click **Run U-Net DAE Restoration**.
   - Show the tri-view: *"Examiner sir, notice how the noisy image has lost road boundaries, but our U-Net restores crisp parcel edges, achieving 29.65 dB PSNR and 0.865 SSIM in just 35 milliseconds."*
2. **Step 2 (1:15 - 2:30) — Module 2 (VAE):**
   - Click Tab 2 (*Module 2: Spatial Beta-VAE*).
   - Show **Unsupervised Structural Encroachment Scoring**:
     - Select "Authorized Legal Parcel" $\to$ shows $z = 0.65\sigma$ (Compliant, Green).
     - Select "Unauthorized Construction Encroachment" $\to$ shows $z = 3.82\sigma$ (Red Alert: Encroachment Detected!).
   - Show **Continuous Latent Traversal**:
     - Move the alpha slider from 0.0 to 1.0 to demonstrate smooth geometric morphing between urban forms without corrupted artifacts.
3. **Step 3 (2:30 - 3:45) — Module 3 (MiniGPT):**
   - Click Tab 3 (*Module 3: Urban Policy MiniGPT*).
   - Click preset: *"Zone: Dense Residential (R-2) | Road Width: 18.00m"*.
   - Click **Generate Statutory Bylaws**.
   - Show the generated text: *"Notice that the model generates Regulation 15.4.1(a) of PMC DCPR-2017, prescribing the exact 1.20 Basic FSI, 4.5m front setback, and mandatory rainwater harvesting under Clause 28.3."*
4. **Step 4 (3:45 - 5:00) — Comparative Benchmark & Ethics:**
   - Click Tab 4 (*Comparative Benchmark*) and show the master comparison table and Green AI power consumption audit.
   - Conclude with Tab 5 (*Ethics & Privacy*), citing GDPR Article 22 Right to Explanation.
