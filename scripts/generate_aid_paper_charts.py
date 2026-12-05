# -*- coding: utf-8 -*-
"""
Generates 4 publication-grade vector PDF charts for the 30-class AID 3-seed
comparative paper (IEEE_Conference_Paper.tex & paper_package/main.tex).
All numbers match Tables II, III, IV, and V directly.
"""

import os
import numpy as np
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

OUT_DIRS = [
    r"c:\Users\Disha Satpute\Downloads\genAI\Urban-GenAI\docs\figures",
    r"c:\Users\Disha Satpute\Downloads\genAI\Urban-GenAI\paper_package\figures",
]

plt.rcParams.update({
    "font.family": "serif",
    "font.size": 8.5,
    "axes.titlesize": 9.5,
    "axes.labelsize": 8.5,
    "xtick.labelsize": 8,
    "ytick.labelsize": 8,
    "legend.fontsize": 7.5,
    "axes.spines.top": False,
    "axes.spines.right": False,
    "pdf.fonttype": 42,
})


def save_both(fig, filename):
    for d in OUT_DIRS:
        os.makedirs(d, exist_ok=True)
        fig.savefig(os.path.join(d, filename), bbox_inches="tight", dpi=300)
        png_name = filename.replace(".pdf", ".png")
        fig.savefig(os.path.join(d, png_name), bbox_inches="tight", dpi=220)
    plt.close(fig)


def make_restoration_chart():
    models = ["Noisy Input\n(σ=0.15)", "U-Net DAE\n(Task 1)", "Spatial β-VAE\n(Task 2 Clean)"]
    psnr = [22.57, 30.70, 33.29]
    psnr_std = [0.0, 0.06, 0.85]
    ssim = [0.6473, 0.9160, 0.9724]
    ssim_std = [0.0, 0.0006, 0.0026]

    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(6.8, 2.35))
    colors = ["#94a3b8", "#1d4ed8", "#0f766e"]

    b1 = ax1.bar(models, psnr, yerr=psnr_std, capsize=3, color=colors, edgecolor="#1e293b", linewidth=0.6, width=0.55)
    ax1.set_ylabel("PSNR (dB) ↑")
    ax1.set_title("(a) Peak Signal-to-Noise Ratio")
    ax1.set_ylim(0, 39)
    ax1.grid(axis="y", linestyle="--", alpha=0.35)
    for bar, v in zip(b1, psnr):
        ax1.text(bar.get_x() + bar.get_width() / 2, v + 0.9, f"{v:.2f}", ha="center", va="bottom", fontsize=7.5, fontweight="bold")

    b2 = ax2.bar(models, ssim, yerr=ssim_std, capsize=3, color=colors, edgecolor="#1e293b", linewidth=0.6, width=0.55)
    ax2.set_ylabel("SSIM ↑")
    ax2.set_title("(b) Structural Similarity")
    ax2.set_ylim(0, 1.14)
    ax2.grid(axis="y", linestyle="--", alpha=0.35)
    for bar, v in zip(b2, ssim):
        ax2.text(bar.get_x() + bar.get_width() / 2, v + 0.025, f"{v:.4f}", ha="center", va="bottom", fontsize=7.5, fontweight="bold")

    fig.tight_layout(pad=0.8)
    save_both(fig, "fig_aid_restoration_bar.pdf")


def make_synthesis_tradeoff_chart():
    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(6.8, 2.45))

    # Panel (a): FID vs Latency (log scale)
    names = ["Proj. cDCGAN", "Cond. DDIM-50"]
    lat = [3.71, 656.24]
    fid = [222.82, 163.47]
    fid_std = [5.61, 1.09]
    kid = [0.1294, 0.1002]
    colors = ["#ea580c", "#1d4ed8"]

    for n, l, f, fs, k, c in zip(names, lat, fid, fid_std, kid, colors):
        ax1.errorbar(l, f, yerr=fs, fmt="o", markersize=8, color=c, capsize=4, label=f"{n}\n(KID={k:.4f})")
    ax1.set_xscale("log")
    ax1.set_xlim(1.5, 2200)
    ax1.set_ylim(135, 255)
    ax1.set_xlabel("Single-Tile GPU Latency (ms, log scale) ↓")
    ax1.set_ylabel("FID ↓")
    ax1.set_title("(a) Speed vs. Distributional Fidelity")
    ax1.grid(True, which="both", linestyle="--", alpha=0.3)
    ax1.annotate("176.9× slower\n(-59.35 FID)", xy=(656.24, 163.47), xytext=(28, 152),
                 arrowprops=dict(arrowstyle="->", color="#334155", lw=0.8), fontsize=7.5, color="#1e293b")
    ax1.legend(loc="upper right", frameon=True, framealpha=0.9)

    # Panel (b): Semantic Probe Gap
    cats = ["Random\nChance", "Proj.\ncDCGAN", "Cond.\nDDIM-50", "Real AID\nTest Tiles"]
    acc = [3.33, 15.91, 18.60, 96.73]
    acc_err = [0.0, 4.35, 0.52, 0.0]
    bar_cols = ["#cbd5e1", "#ea580c", "#1d4ed8", "#059669"]

    bars = ax2.bar(cats, acc, yerr=acc_err, capsize=3, color=bar_cols, edgecolor="#1e293b", linewidth=0.6, width=0.55)
    ax2.set_ylabel("ResNet-18 Probe Accuracy (%) ↑")
    ax2.set_title("(b) Semantic Recognition Gap")
    ax2.set_ylim(0, 112)
    ax2.grid(axis="y", linestyle="--", alpha=0.35)
    for bar, v in zip(bars, acc):
        ax2.text(bar.get_x() + bar.get_width() / 2, v + 3.0, f"{v:.1f}%", ha="center", va="bottom", fontsize=7.5, fontweight="bold")

    fig.tight_layout(pad=0.8)
    save_both(fig, "fig_aid_synthesis_tradeoff.pdf")


def make_text_perplexity_chart():
    models = ["Bigram\nBaseline", "5-Gram\nBaseline", "MiniGPT\n(4L, 3.23M)", "CharLSTM\n(1L, 0.42M)"]
    ppl = [9.981, 1.453, 1.113, 1.096]
    bpc = [3.3192, 0.5392, 0.1546, 0.1318]

    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(6.8, 2.3))
    cols = ["#94a3b8", "#64748b", "#0284c7", "#059669"]

    b1 = ax1.bar(models, ppl, color=cols, edgecolor="#1e293b", linewidth=0.6, width=0.55)
    ax1.set_yscale("log")
    ax1.set_ylim(0.8, 18)
    ax1.set_ylabel("Perplexity (log scale) ↓")
    ax1.set_title("(a) Test Perplexity (43 Docs)")
    ax1.grid(axis="y", linestyle="--", alpha=0.35)
    for bar, v in zip(b1, ppl):
        ax1.text(bar.get_x() + bar.get_width() / 2, v * 1.12, f"{v:.3f}", ha="center", va="bottom", fontsize=7.5, fontweight="bold")

    b2 = ax2.bar(models, bpc, color=cols, edgecolor="#1e293b", linewidth=0.6, width=0.55)
    ax2.set_ylim(0, 3.9)
    ax2.set_ylabel("Bits-Per-Character (BPC) ↓")
    ax2.set_title("(b) Compression Entropy (BPC)")
    ax2.grid(axis="y", linestyle="--", alpha=0.35)
    for bar, v in zip(b2, bpc):
        ax2.text(bar.get_x() + bar.get_width() / 2, v + 0.1, f"{v:.4f}", ha="center", va="bottom", fontsize=7.5, fontweight="bold")

    fig.tight_layout(pad=0.8)
    save_both(fig, "fig_aid_text_perplexity.pdf")


def make_energy_chart():
    models = [
        "CharLSTM (1k st)",
        "MiniGPT (1k st)",
        "U-Net AE (100 ep)",
        "Spatial β-VAE (100 ep)",
        "ResNet-18 Probe (50 ep)",
        "Proj. cDCGAN (100 ep)",
        "Cond. DDIM-50 (100 ep)",
    ]
    energy_wh = [0.11, 0.72, 6.89, 7.48, 9.90, 62.75, 94.71]
    energy_std = [0.02, 0.02, 0.37, 1.20, 0.0, 0.06, 13.10]
    dur_min = [0.53, 0.91, 9.39, 10.93, 23.13, 76.43, 136.38]

    y = np.arange(len(models))
    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(6.8, 2.55), sharey=True)
    cols = ["#64748b", "#0284c7", "#059669", "#0f766e", "#7c3aed", "#ea580c", "#dc2626"]

    b1 = ax1.barh(y, energy_wh, xerr=energy_std, capsize=3, color=cols, edgecolor="#1e293b", linewidth=0.6, height=0.6)
    ax1.set_yticks(y)
    ax1.set_yticklabels(models)
    ax1.set_xlabel("Cumulative Training Energy (Wh) ↓")
    ax1.set_title("(a) NVML Energy Footprint")
    ax1.set_xlim(0, 122)
    ax1.grid(axis="x", linestyle="--", alpha=0.35)
    for bar, v, s in zip(b1, energy_wh, energy_std):
        ax1.text(v + s + 1.8, bar.get_y() + bar.get_height() / 2, f"{v:.2f} Wh", va="center", fontsize=7.3, fontweight="bold")

    b2 = ax2.barh(y, dur_min, color=cols, edgecolor="#1e293b", linewidth=0.6, height=0.6)
    ax2.set_xlabel("Wall-Clock Training Duration (min) ↓")
    ax2.set_title("(b) Training Runtime")
    ax2.set_xlim(0, 165)
    ax2.grid(axis="x", linestyle="--", alpha=0.35)
    for bar, v in zip(b2, dur_min):
        ax2.text(v + 2.2, bar.get_y() + bar.get_height() / 2, f"{v:.1f} m", va="center", fontsize=7.3, fontweight="bold")

    fig.tight_layout(pad=0.8)
    save_both(fig, "fig_aid_energy_pareto.pdf")


if __name__ == "__main__":
    make_restoration_chart()
    make_synthesis_tradeoff_chart()
    make_text_perplexity_chart()
    make_energy_chart()
    print("SUCCESS: Generated all 4 AID vector PDF & PNG charts in docs/figures and paper_package/figures.")
