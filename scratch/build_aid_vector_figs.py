import json
from pathlib import Path
import matplotlib.pyplot as plt
import numpy as np
import torch
from PIL import Image

ROOT = Path(r"f:\PROJECTS\GEN AI PROJECT\UrbanGenAI")
import sys
sys.path.insert(0, str(ROOT))
sys.path.insert(0, str(ROOT / "backend"))

from backend.dataset import AIDDataset
from backend.splits import AID_CLASSES
from models.autoencoder import DenoisingAE
from models.vae import VAE

plt.rcParams.update({
    "font.family": "serif",
    "font.size": 8.0,
})

print("Loading AID test manifest...", flush=True)
manifest_path = ROOT / "outputs" / "splits" / "aid_seed42.json"
with open(manifest_path, "r", encoding="utf-8") as f:
    manifest = json.load(f)

aid_root = ROOT / "data" / "AID"
test_paths = [str(aid_root / p) for p in manifest["splits"]["test"]]
dataset = AIDDataset(paths=test_paths)

# Find representative samples for 6 distinct classes: Airport, Beach, Commercial, DenseResidential, Forest, StorageTanks
chosen_classes = ["Airport", "Beach", "Commercial", "DenseResidential", "Forest", "StorageTanks"]
display_names = ["Airport", "Beach", "Commercial", "Dense Resid.", "Forest", "Storage Tanks"]
class_to_idx = {c: [] for c in chosen_classes}

for idx, (p, lbl) in enumerate(dataset.samples):
    cls = AID_CLASSES[lbl]
    if cls in class_to_idx:
        class_to_idx[cls].append(idx)

# Pick the first tile from each chosen class
sel_indices = [class_to_idx[c][0] for c in chosen_classes]
print("Selected test tile indices:", sel_indices, flush=True)

sel_clean_tensors = torch.stack([dataset[i][0] for i in sel_indices], dim=0) # shape (6, 3, 128, 128) in [-1, 1]

# Load DAE
ae = DenoisingAE(pretrained=False)
ae_path = ROOT / "outputs" / "aid_results" / "ae_best_seed42.pth"
ae.load_state_dict(torch.load(ae_path, map_location="cpu", weights_only=False))
ae.eval()

# Add Gaussian noise sigma=0.15 in [-1, 1]
torch.manual_seed(42)
sel_noisy = torch.clamp(sel_clean_tensors + 0.15 * torch.randn_like(sel_clean_tensors), -1.0, 1.0)
with torch.no_grad():
    sel_restored = ae(sel_noisy)

clean_np = [((sel_clean_tensors[i].permute(1, 2, 0).numpy() + 1.0) / 2.0).clip(0, 1) for i in range(6)]
noisy_np = [((sel_noisy[i].permute(1, 2, 0).numpy() + 1.0) / 2.0).clip(0, 1) for i in range(6)]
resto_np = [((sel_restored[i].permute(1, 2, 0).numpy() + 1.0) / 2.0).clip(0, 1) for i in range(6)]

# Load VAE for Panel (b)
vae = VAE(latent_channels=64, use_skips=True, skip_dropout=0.2, skip_channels=16, skip0_channels=16, pretrained=False)
vae_path = ROOT / "outputs" / "aid_results" / "vae_best_seed42.pth"
vae.load_state_dict(torch.load(vae_path, map_location="cpu", weights_only=False))
vae.eval()

# Interpolate between Airport (sel_clean_tensors[0]) and Forest (sel_clean_tensors[4])
xA = sel_clean_tensors[0:1] # Airport
xB = sel_clean_tensors[4:5] # Forest
alphas = [0.0, 0.2, 0.4, 0.6, 0.8, 1.0]
vae_morphs = []
pix_blends = []

with torch.no_grad():
    muA, _, skA = vae.encode_with_skips(xA)
    muB, _, skB = vae.encode_with_skips(xB)
    for a in alphas:
        z = (1.0 - a) * muA + a * muB
        sk = tuple((1.0 - a) * sA + a * sB for sA, sB in zip(skA, skB)) if skA is not None else None
        rec = vae.decode(z, sk)
        vae_morphs.append(((rec[0].permute(1, 2, 0).numpy() + 1.0) / 2.0).clip(0, 1))
        pix_blend = (1.0 - a) * xA + a * xB
        pix_blends.append(((pix_blend[0].permute(1, 2, 0).numpy() + 1.0) / 2.0).clip(0, 1))

# Build Figure 1
fig1 = plt.figure(figsize=(7.16, 4.4), dpi=300)
gs_main = fig1.add_gridspec(2, 1, height_ratios=[1.6, 1.15], hspace=0.28)

# Panel (a): 3 rows x 7 cols (label col + 6 images)
gs_a = gs_main[0].subgridspec(3, 7, width_ratios=[0.22, 1, 1, 1, 1, 1, 1], wspace=0.04, hspace=0.06)
row_labels_a = ["Clean", "Noisy\n(σ=0.15)", "Restored"]
all_rows_a = [clean_np, noisy_np, resto_np]

for r in range(3):
    ax_lbl = fig1.add_subplot(gs_a[r, 0])
    ax_lbl.axis("off")
    ax_lbl.text(0.92, 0.5, row_labels_a[r], ha="right", va="center", fontsize=7.2, fontweight="medium",
                transform=ax_lbl.transAxes)
    for c in range(6):
        ax = fig1.add_subplot(gs_a[r, c+1])
        ax.imshow(all_rows_a[r][c])
        ax.set_xticks([]); ax.set_yticks([])
        if r == 0:
            ax.set_title(display_names[c], fontsize=7.2, pad=3)

# Panel label (a)
ax_p_a = fig1.add_subplot(gs_main[0])
ax_p_a.axis("off")
ax_p_a.text(0.01, 1.06, "(a)", fontsize=9.0, fontweight="bold", transform=ax_p_a.transAxes)

# Panel (b): 2 rows x 7 cols
gs_b = gs_main[1].subgridspec(2, 7, width_ratios=[0.22, 1, 1, 1, 1, 1, 1], wspace=0.04, hspace=0.06)
row_labels_b = ["β-VAE Morph", "Pixel Blend"]
all_rows_b = [vae_morphs, pix_blends]

for r in range(2):
    ax_lbl = fig1.add_subplot(gs_b[r, 0])
    ax_lbl.axis("off")
    ax_lbl.text(0.92, 0.5, row_labels_b[r], ha="right", va="center", fontsize=7.2, fontweight="medium",
                transform=ax_lbl.transAxes)
    for c in range(6):
        ax = fig1.add_subplot(gs_b[r, c+1])
        ax.imshow(all_rows_b[r][c])
        ax.set_xticks([]); ax.set_yticks([])
        if r == 0:
            ax.set_title(f"α = {alphas[c]:.1f}", fontsize=7.2, pad=3)

# Panel label (b)
ax_p_b = fig1.add_subplot(gs_main[1])
ax_p_b.axis("off")
ax_p_b.text(0.01, 1.08, "(b)", fontsize=9.0, fontweight="bold", transform=ax_p_b.transAxes)

for d in [ROOT / "docs" / "figures", ROOT / "paper_package" / "figures"]:
    fig1.savefig(d / "fig1_reconstruction_manifold.pdf", bbox_inches="tight")
    fig1.savefig(d / "fig1_reconstruction_manifold.png", bbox_inches="tight", dpi=300)
plt.close(fig1)
print("Saved Fig 1 vector PDF and PNG to docs/figures/ and paper_package/figures/!", flush=True)

# ==============================================================================
# FIGURE 2: Vertical Stacked Vector PDF (a) above (b), Full Column Width
# ==============================================================================
print("Building Fig 2 as vertical stacked vector PDF...", flush=True)
ROW_BOUNDS = [(88, 542), (587, 1041), (1086, 1540), (1585, 2039), (2084, 2538)]
COL_BOUNDS = [(20, 474), (515, 969), (1010, 1464), (1505, 1959), (2000, 2454), (2495, 2949)]

def extract_30_tiles(png_path):
    im = Image.open(png_path).convert("RGB")
    arr = np.array(im)
    tiles = []
    for r, (y0, y1) in enumerate(ROW_BOUNDS):
        for c, (x0, x1) in enumerate(COL_BOUNDS):
            tiles.append(arr[y0+2:y1-2, x0+2:x1-2])
    return tiles

gan_tiles = extract_30_tiles(ROOT / "outputs" / "aid_results" / "cdcgan_grid_seed42.png")
ddpm_tiles = extract_30_tiles(ROOT / "outputs" / "aid_results" / "ddpm_grid_seed42.png")

SHORT_NAMES = {
    "BaseballField": "BaseballFld",
    "DenseResidential": "DenseResid",
    "MediumResidential": "MediumResid",
    "RailwayStation": "RailwayStn",
    "SparseResidential": "SparseResid",
    "StorageTanks": "StorageTnk",
}

fig2 = plt.figure(figsize=(3.5, 5.25), dpi=300)
outer_gs = fig2.add_gridspec(2, 1, height_ratios=[1, 1], hspace=0.11)

for p_idx, (tiles, title) in enumerate([(gan_tiles, "(a) Projection cDCGAN"), (ddpm_tiles, "(b) Conditional DDIM-50")]):
    inner_gs = outer_gs[p_idx].subgridspec(5, 6, wspace=0.05, hspace=0.22)
    ax_title = fig2.add_subplot(outer_gs[p_idx])
    ax_title.axis("off")
    ax_title.set_title(title, fontsize=7.0, fontweight="bold", pad=6.5, loc="center")
    
    for i in range(30):
        r = i // 6
        c = i % 6
        ax = fig2.add_subplot(inner_gs[r, c])
        ax.imshow(tiles[i])
        ax.axis("off")
        cname = SHORT_NAMES.get(AID_CLASSES[i], AID_CLASSES[i])
        ax.set_title(f"{i}:{cname}", fontsize=4.2, pad=1.0)

for d in [ROOT / "docs" / "figures", ROOT / "paper_package" / "figures"]:
    fig2.savefig(d / "fig2_generative_comparison.pdf", bbox_inches="tight", pad_inches=0.02)
    fig2.savefig(d / "fig2_generative_comparison.png", bbox_inches="tight", pad_inches=0.02, dpi=300)
plt.close(fig2)
print("Saved Fig 2 vector PDF and PNG to docs/figures/ and paper_package/figures/!", flush=True)
