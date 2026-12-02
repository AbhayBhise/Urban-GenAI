"""Unified 3-Seed Empirical Training and Evaluation Protocol for AID (128x128).

Fair-comparison protocol:
- Dataset: AID (30 classes, 128x128) using outputs/splits/aid_seed42.json (7000 train / 1502 val / 1498 test).
- Seeds: 42, 43, 44.
- Budget: N = 100 epochs, batch size 32.
- Augmentations: Random horizontal flip, vertical flip, and 90-degree rotations ONLY (no color jitter).
- Checkpoint selection: lowest val loss for AE/VAE; lowest val FID for GAN/DDPM (evaluated every 25 epochs).
- NVML continuous logging (0.5s interval) for uncontaminated telemetry.
- Evaluates:
    * Task 1: U-Net DAE (sigma=0.15 noise, MSE, PSNR, SSIM)
    * Task 2: Spatial beta-VAE (MSE, PSNR, SSIM, KL, Anomaly AUROC, Latent morph vs blend quantification on Seed 42)
    * Task 3: Projection cDCGAN (1500 test samples, FID, KID, Diversity, Probe Recognition)
    * Task 3: Conditional DDPM / DDIM-50 (1500 test samples, pure FP32 DDIM-50, FID, KID, Diversity, Probe Recognition)
- Reports mean and SAMPLE standard deviation (ddof=1) in summary JSON files.
"""

import argparse
import copy
import ctypes
import json
import math
import os
import subprocess
import sys
import threading
import time
from collections import Counter
from pathlib import Path

# Prevent Windows from sleeping/suspending during benchmark
try:
    ES_CONTINUOUS = 0x80000000
    ES_SYSTEM_REQUIRED = 0x00000001
    ctypes.windll.kernel32.SetThreadExecutionState(ES_CONTINUOUS | ES_SYSTEM_REQUIRED)
    print("Windows execution state locked: system sleep disabled during benchmark.", flush=True)
except Exception as e:
    print(f"Warning: could not set Windows thread execution state: {e}", flush=True)

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
from PIL import Image
from scipy import linalg
import torch
import torch.nn as nn
import torch.nn.functional as F
from torch.utils.data import DataLoader, Dataset
from torchvision import models, transforms
from torchvision.utils import make_grid

ROOT = Path(r"f:\PROJECTS\GEN AI PROJECT\UrbanGenAI")
sys.path.insert(0, str(ROOT / "backend"))

from models.autoencoder import DenoisingAE
from models.classifier import UrbanClassifier
from models.diffusion import DDPM, DiffusionUNet
from models.gan import LATENT_DIM, Discriminator, Generator
from models.vae import VAE
from splits import AID_CLASSES, load_or_build_aid_split

OUT_DIR = ROOT / "outputs" / "aid_results"
OUT_DIR.mkdir(parents=True, exist_ok=True)
SEEDS = [42, 43, 44]
N_EPOCHS = 100
BATCH_SIZE = 32
NUM_CLASSES = 30


# ---------------------------------------------------------------------------
# NVML Logger
# ---------------------------------------------------------------------------
class NvmlLogger:
    def __init__(self, interval=0.5):
        self.interval = interval
        self.samples = []
        self._stop = threading.Event()
        self._thread = None
        self.t0 = None

    @staticmethod
    def _read_w():
        try:
            out = subprocess.check_output(
                ["nvidia-smi", "--query-gpu=power.draw", "--format=csv,noheader,nounits"],
                stderr=subprocess.DEVNULL, text=True, timeout=2,
            ).strip().splitlines()[0]
            return float(out.strip())
        except Exception:
            return None

    def _loop(self):
        while not self._stop.is_set():
            w = self._read_w()
            if w is not None:
                self.samples.append(w)
            self._stop.wait(self.interval)

    def start(self):
        self.samples = []
        self._stop.clear()
        self.t0 = time.perf_counter()
        self._thread = threading.Thread(target=self._loop, daemon=True)
        self._thread.start()

    def stop(self):
        self._stop.set()
        if self._thread is not None:
            self._thread.join(timeout=2)
        wall_sec = time.perf_counter() - self.t0
        avg_w = float(np.mean(self.samples)) if self.samples else 0.0
        wh = avg_w * (wall_sec / 3600.0)
        return {
            "wall_min": float(wall_sec / 60.0),
            "avg_power_w": avg_w,
            "energy_wh": float(wh),
            "n_samples": len(self.samples),
        }


def set_seed(seed):
    torch.manual_seed(seed)
    torch.cuda.manual_seed_all(seed)
    np.random.seed(seed)


def mean_std(vals):
    """Mean and SAMPLE standard deviation (ddof=1)."""
    if len(vals) <= 1:
        return [float(np.mean(vals)), 0.0]
    return [float(np.mean(vals)), float(np.std(vals, ddof=1))]


def compute_ssim_batch(img1, img2):
    c1, c2 = 0.01 ** 2, 0.03 ** 2
    mu1 = F.avg_pool2d(img1, 11, 1, 5)
    mu2 = F.avg_pool2d(img2, 11, 1, 5)
    mu1_sq, mu2_sq, mu1_mu2 = mu1.pow(2), mu2.pow(2), mu1 * mu2
    s1 = F.avg_pool2d(img1 * img1, 11, 1, 5) - mu1_sq
    s2 = F.avg_pool2d(img2 * img2, 11, 1, 5) - mu2_sq
    s12 = F.avg_pool2d(img1 * img2, 11, 1, 5) - mu1_mu2
    return (((2 * mu1_mu2 + c1) * (2 * s12 + c2)) / ((mu1_sq + mu2_sq + c1) * (s1 + s2 + c2))).mean(dim=[1, 2, 3])


def compute_roc_auc(y_true, y_score):
    order = np.argsort(y_score)
    y_true_sorted = y_true[order]
    n_pos = np.sum(y_true == 1)
    n_neg = np.sum(y_true == 0)
    if n_pos == 0 or n_neg == 0:
        return 0.5
    ranks = np.arange(1, len(y_score) + 1)
    rank_pos = np.sum(ranks[y_true_sorted == 1])
    return float((rank_pos - n_pos * (n_pos + 1) / 2.0) / (n_pos * n_neg))


def measure_latency(fn_gpu, fn_cpu, gpu_warmup=20, gpu_iters=100, cpu_warmup=5, cpu_iters=20):
    with torch.no_grad():
        for _ in range(gpu_warmup):
            fn_gpu()
        torch.cuda.synchronize()
        t0 = time.perf_counter()
        for _ in range(gpu_iters):
            fn_gpu()
        torch.cuda.synchronize()
        gpu_ms = (time.perf_counter() - t0) * 1000.0 / gpu_iters

        for _ in range(cpu_warmup):
            fn_cpu()
        t0 = time.perf_counter()
        for _ in range(cpu_iters):
            fn_cpu()
        cpu_ms = (time.perf_counter() - t0) * 1000.0 / cpu_iters
    return float(gpu_ms), float(cpu_ms)


# ---------------------------------------------------------------------------
# Inception FID & KID Engine
# ---------------------------------------------------------------------------
def calc_fid(f1, f2):
    mu1, s1 = f1.mean(0), np.cov(f1, rowvar=False)
    mu2, s2 = f2.mean(0), np.cov(f2, rowvar=False)
    covmean, _ = linalg.sqrtm(s1.dot(s2), disp=False)
    if np.iscomplexobj(covmean):
        covmean = covmean.real
    diff = mu1 - mu2
    return float(diff.dot(diff) + np.trace(s1 + s2 - 2.0 * covmean))


def calc_kid(f1, f2, n_sub=20, sub_sz=100):
    rng = np.random.RandomState(42)
    d = f1.shape[1]
    mmds = []
    for _ in range(n_sub):
        i1 = rng.choice(len(f1), min(sub_sz, len(f1)), replace=False)
        i2 = rng.choice(len(f2), min(sub_sz, len(f2)), replace=False)
        x, y = f1[i1], f2[i2]
        kxx = ((x @ x.T) / d + 1.0) ** 3
        kyy = ((y @ y.T) / d + 1.0) ** 3
        kxy = ((x @ y.T) / d + 1.0) ** 3
        m, n = len(x), len(y)
        mmds.append((kxx.sum() - np.trace(kxx)) / (m * (m - 1)) + (kyy.sum() - np.trace(kyy)) / (n * (n - 1)) - 2 * kxy.mean())
    return float(np.mean(mmds))


class GenEvaluator:
    def __init__(self, device, val_imgs_128, test_imgs_128):
        self.device = device
        print("Loading standard Inception-V3 for FID/KID...", flush=True)
        self.inc = models.inception_v3(weights=models.Inception_V3_Weights.IMAGENET1K_V1, transform_input=False).to(device)
        self.inc.fc = nn.Identity()
        self.inc.eval()

        probe_path = OUT_DIR / "probe_resnet18.pth"
        if not probe_path.exists():
            raise FileNotFoundError(f"Evaluation probe not found at {probe_path}")
        print("Loading frozen 30-class ResNet-18 probe...", flush=True)
        self.probe = UrbanClassifier(num_classes=NUM_CLASSES, pretrained=False).to(device)
        self.probe.load_state_dict(torch.load(probe_path, map_location=device, weights_only=False))
        self.probe.eval()

        self.probe_mean = torch.tensor([0.485, 0.456, 0.406], device=device).view(1, 3, 1, 1)
        self.probe_std = torch.tensor([0.229, 0.224, 0.225], device=device).view(1, 3, 1, 1)

        print(f"Pre-computing Inception features for {len(val_imgs_128)} val and {len(test_imgs_128)} test images...", flush=True)
        self.val_feats = self._get_inc_feats(val_imgs_128)
        self.test_feats = self._get_inc_feats(test_imgs_128)
        print(f"  Val feats: {self.val_feats.shape}, Test feats: {self.test_feats.shape}", flush=True)

    def _get_inc_feats(self, imgs_m11, batch_size=50):
        self.inc.eval()
        feats = []
        with torch.no_grad():
            for i in range(0, len(imgs_m11), batch_size):
                xb = imgs_m11[i:i+batch_size].to(self.device)
                x_299 = F.interpolate(xb, size=(299, 299), mode="bilinear", align_corners=False)
                feats.append(self.inc(x_299).cpu().numpy())
        return np.concatenate(feats, axis=0)

    def eval_val_fid(self, gen_imgs_m11):
        feats = self._get_inc_feats(gen_imgs_m11)
        return calc_fid(self.val_feats, feats)

    def evaluate_test(self, gen_imgs_m11, labels):
        # 1. FID & KID against held-out test split
        feats = self._get_inc_feats(gen_imgs_m11)
        fid = calc_fid(self.test_feats, feats)
        kid = calc_kid(self.test_feats, feats)

        # 2. Intra-class diversity (L2 distance in [0, 1] pixel space)
        flat = ((gen_imgs_m11.clamp(-1, 1) + 1.0) / 2.0).view(len(gen_imgs_m11), -1)
        div_list = []
        for c in range(NUM_CLASSES):
            c_mask = (labels == c)
            if c_mask.sum() > 1:
                div_list.append(torch.pdist(flat[c_mask], p=2).mean().item())
        diversity_l2 = float(np.mean(div_list)) if div_list else 0.0

        # 3. Probe recognition accuracy
        self.probe.eval()
        preds = []
        with torch.no_grad():
            for i in range(0, len(gen_imgs_m11), 50):
                xb = gen_imgs_m11[i:i+50].to(self.device)
                xb_01 = (xb.clamp(-1, 1) + 1.0) / 2.0
                xb_224 = F.interpolate(xb_01, size=(224, 224), mode="bilinear", align_corners=False)
                xb_norm = (xb_224 - self.probe_mean) / self.probe_std
                with torch.amp.autocast("cuda", dtype=torch.float16):
                    preds.append(self.probe(xb_norm).argmax(1).cpu())
        preds = torch.cat(preds)
        probe_rec_pct = float((preds == labels).float().mean().item() * 100.0)

        return float(fid), float(kid), float(diversity_l2), float(probe_rec_pct)


# ---------------------------------------------------------------------------
# Fast Memory Pre-Cache Loader
# ---------------------------------------------------------------------------
def load_aid_data():
    manifest = json.load(open(ROOT / "outputs" / "splits" / "aid_seed42.json"))
    root_128 = ROOT / "data" / "AID_128"
    if not root_128.exists():
        root_128 = ROOT / "data" / "AID"

    class_to_idx = {c: i for i, c in enumerate(AID_CLASSES)}
    splits = manifest["splits"]

    def cache_split(paths, name):
        print(f"Loading {len(paths)} {name} images into uint8 RAM cache...", flush=True)
        imgs = torch.empty((len(paths), 3, 128, 128), dtype=torch.uint8)
        lbls = torch.empty(len(paths), dtype=torch.long)
        for i, p in enumerate(paths):
            cls = p.split("/")[0]
            lbls[i] = class_to_idx[cls]
            with Image.open(root_128 / p) as im:
                im_rgb = im.convert("RGB")
                arr = np.array(im_rgb)
                imgs[i] = torch.from_numpy(arr).permute(2, 0, 1)
        return imgs, lbls

    tr_u8, tr_lbls = cache_split(splits["train"], "train")
    va_u8, va_lbls = cache_split(splits["val"], "val")
    te_u8, te_lbls = cache_split(splits["test"], "test")

    # Convert val and test to fixed float32 in [-1, 1]
    va_imgs = (va_u8.float() / 127.5) - 1.0
    te_imgs = (te_u8.float() / 127.5) - 1.0

    return {
        "train_u8": tr_u8,
        "train_lbls": tr_lbls,
        "val_imgs": va_imgs,
        "val_lbls": va_lbls,
        "test_imgs": te_imgs,
        "test_lbls": te_lbls,
    }


def augment_gpu_batch(xb_u8, apply_rot=True):
    """GPU-accelerated augmentations: flips and 90-degree rotations ONLY."""
    xb = (xb_u8.float() / 127.5) - 1.0
    if torch.rand(1).item() < 0.5:
        xb = torch.flip(xb, dims=[3])
    if torch.rand(1).item() < 0.5:
        xb = torch.flip(xb, dims=[2])
    if apply_rot:
        k = torch.randint(0, 4, (1,)).item()
        if k > 0:
            xb = torch.rot90(xb, k, [2, 3])
    return xb


def save_30_class_grid(gen_one_per_class, title, save_path):
    imgs = ((gen_one_per_class.clamp(-1, 1) + 1.0) / 2.0).permute(0, 2, 3, 1).cpu().numpy()
    fig, axes = plt.subplots(5, 6, figsize=(15, 13))
    for i, ax in enumerate(axes.flat):
        if i < NUM_CLASSES:
            ax.imshow(imgs[i])
            ax.set_title(f"{i}: {AID_CLASSES[i]}", fontsize=9, pad=3)
        ax.axis("off")
    plt.suptitle(title, fontsize=14, y=0.98)
    plt.tight_layout()
    plt.savefig(save_path, dpi=200, bbox_inches="tight")
    plt.close()
    print(f"  Saved sample grid -> {save_path}", flush=True)


# ===========================================================================
# 1. TASK 1: U-Net Denoising Autoencoder (3 Seeds)
# ===========================================================================
def run_dae_benchmark(device, data):
    print("\n" + "=" * 65)
    print("STAGE 1: U-Net Denoising Autoencoder (3 Seeds x 100 Epochs, sigma=0.15)")
    print("=" * 65, flush=True)

    tr_u8 = data["train_u8"]
    tr_lbls = data["train_lbls"]
    va_imgs = data["val_imgs"]
    te_imgs = data["test_imgs"]
    te_imgs_01 = (te_imgs + 1.0) / 2.0
    N_train = len(tr_u8)

    # Fixed validation noisy tiles with seed 42
    g_val = torch.Generator().manual_seed(42)
    va_noisy = torch.clamp(va_imgs + 0.15 * torch.randn(va_imgs.shape, generator=g_val), -1.0, 1.0)

    per_seed_results = []

    for s in SEEDS:
        print(f"\n--- Training U-Net DAE Seed {s} ---", flush=True)
        set_seed(s)
        ae = DenoisingAE(pretrained=True).to(device)
        ae.set_encoder_trainable(False)
        opt = torch.optim.Adam(ae.parameters(), lr=1e-4)
        scaler = torch.amp.GradScaler("cuda")

        tel = NvmlLogger()
        tel.start()
        best_val_loss = float("inf")
        best_state = None
        opt_steps = 0

        for ep in range(N_EPOCHS):
            if ep == 5:
                ae.set_encoder_trainable(True)

            ae.train()
            perm = torch.randperm(N_train)
            for i in range(0, N_train, BATCH_SIZE):
                idx = perm[i:i+BATCH_SIZE]
                xb_u8 = tr_u8[idx].to(device, non_blocking=True)
                xb = augment_gpu_batch(xb_u8)
                noisy = torch.clamp(xb + 0.15 * torch.randn_like(xb), -1.0, 1.0)

                opt.zero_grad(set_to_none=True)
                with torch.amp.autocast("cuda", dtype=torch.float16):
                    loss = F.mse_loss(ae(noisy), xb)
                scaler.scale(loss).backward()
                scaler.unscale_(opt)
                torch.nn.utils.clip_grad_norm_(ae.parameters(), 1.0)
                scaler.step(opt)
                scaler.update()
                opt_steps += 1

            # Checkpoint evaluation on val set
            if (ep + 1) % 5 == 0 or (ep + 1) == N_EPOCHS:
                ae.eval()
                with torch.no_grad():
                    v_loss = 0.0
                    for vi in range(0, len(va_imgs), 50):
                        nb = va_noisy[vi:vi+50].to(device)
                        cb = va_imgs[vi:vi+50].to(device)
                        with torch.amp.autocast("cuda", dtype=torch.float16):
                            v_loss += F.mse_loss(ae(nb), cb).item() * len(nb)
                    v_loss /= len(va_imgs)

                if v_loss <= best_val_loss:
                    best_val_loss = v_loss
                    best_state = {k: v.cpu() for k, v in ae.state_dict().items()}

                if (ep + 1) % 25 == 0 or (ep + 1) == N_EPOCHS:
                    print(f"  Seed {s} | Epoch {ep+1:3d}/{N_EPOCHS} | Val MSE = {v_loss:.5f} | Best = {best_val_loss:.5f}", flush=True)

        seed_tel = tel.stop()
        ae.load_state_dict({k: v.to(device) for k, v in best_state.items()})
        ae.eval()
        if s == 42:
            torch.save(best_state, OUT_DIR / "ae_best_seed42.pth")

        # Held-out evaluation on 1,498 test tiles
        with torch.no_grad():
            g_test = torch.Generator().manual_seed(s)
            noisy_te = torch.clamp(te_imgs + 0.15 * torch.randn(te_imgs.shape, generator=g_test), -1.0, 1.0)
            rec_te = []
            for ti in range(0, len(noisy_te), 50):
                nb = noisy_te[ti:ti+50].to(device)
                with torch.amp.autocast("cuda", dtype=torch.float16):
                    rec_te.append(ae(nb).cpu())
            rec_te = torch.cat(rec_te, dim=0)

            rec_01 = (rec_te.clamp(-1, 1) + 1.0) / 2.0
            noi_01 = (noisy_te + 1.0) / 2.0

            m01 = float(F.mse_loss(rec_01, te_imgs_01).item())
            psnr = float(10.0 * math.log10(1.0 / max(m01, 1e-12)))
            ssim = float(compute_ssim_batch(rec_01, te_imgs_01).mean().item())

            deg_m01 = float(F.mse_loss(noi_01, te_imgs_01).item())
            deg_psnr = float(10.0 * math.log10(1.0 / max(deg_m01, 1e-12)))
            deg_ssim = float(compute_ssim_batch(noi_01, te_imgs_01).mean().item())

        x_one = te_imgs[:1]
        gpu_ms, cpu_ms = measure_latency(
            lambda: ae(x_one.to(device)),
            lambda: ae.cpu()(x_one),
        )
        ae.to(device)

        res_s = {
            "seed": s,
            "epochs": N_EPOCHS,
            "optimizer_steps": opt_steps,
            "parameters": sum(p.numel() for p in ae.parameters()),
            "best_val_loss": float(best_val_loss),
            "degraded_mse_01": deg_m01,
            "degraded_psnr": deg_psnr,
            "degraded_ssim": deg_ssim,
            "mse_01": m01,
            "psnr": psnr,
            "ssim": ssim,
            "gpu_ms_per_tile": gpu_ms,
            "cpu_ms_per_tile": cpu_ms,
            "telemetry": seed_tel,
        }
        with open(OUT_DIR / f"results_dae_seed{s}.json", "w") as f:
            json.dump(res_s, f, indent=2)
        with open(OUT_DIR / f"results_ae_seed{s}.json", "w") as f:
            json.dump(res_s, f, indent=2)
        per_seed_results.append(res_s)
        print(f"  Seed {s} Results: PSNR = {psnr:.2f} dB, SSIM = {ssim:.4f}, Energy = {seed_tel['energy_wh']:.2f} Wh", flush=True)

    summary = {
        "model": "U-Net Denoising AE",
        "dataset": "AID",
        "epochs": N_EPOCHS,
        "seeds": SEEDS,
        "parameters": per_seed_results[0]["parameters"],
        "optimizer_steps": per_seed_results[0]["optimizer_steps"],
        "degraded_mse_01": mean_std([r["degraded_mse_01"] for r in per_seed_results]),
        "degraded_psnr": mean_std([r["degraded_psnr"] for r in per_seed_results]),
        "degraded_ssim": mean_std([r["degraded_ssim"] for r in per_seed_results]),
        "mse_01": mean_std([r["mse_01"] for r in per_seed_results]),
        "psnr": mean_std([r["psnr"] for r in per_seed_results]),
        "ssim": mean_std([r["ssim"] for r in per_seed_results]),
        "gpu_ms_per_tile": mean_std([r["gpu_ms_per_tile"] for r in per_seed_results]),
        "cpu_ms_per_tile": mean_std([r["cpu_ms_per_tile"] for r in per_seed_results]),
        "wall_min": mean_std([r["telemetry"]["wall_min"] for r in per_seed_results]),
        "avg_power_w": mean_std([r["telemetry"]["avg_power_w"] for r in per_seed_results]),
        "energy_wh": mean_std([r["telemetry"]["energy_wh"] for r in per_seed_results]),
    }
    with open(OUT_DIR / "results_dae_summary.json", "w") as f:
        json.dump(summary, f, indent=2)
    with open(OUT_DIR / "results_ae_summary.json", "w") as f:
        json.dump(summary, f, indent=2)
    print("DAE Benchmark Completed Successfully!\n", flush=True)


# ===========================================================================
# 2. TASK 2: Spatial beta-VAE (3 Seeds) + Morphing Quantification
# ===========================================================================
def run_vae_benchmark(device, data):
    print("\n" + "=" * 65)
    print("STAGE 2: Spatial beta-VAE (3 Seeds x 100 Epochs, beta=1e-4)")
    print("=" * 65, flush=True)

    tr_u8 = data["train_u8"]
    va_imgs = data["val_imgs"]
    te_imgs = data["test_imgs"]
    te_imgs_01 = (te_imgs + 1.0) / 2.0
    N_train = len(tr_u8)

    per_seed_results = []

    for s in SEEDS:
        print(f"\n--- Training Spatial beta-VAE Seed {s} ---", flush=True)
        set_seed(s)
        vae = VAE(latent_channels=64, use_skips=True, skip_dropout=0.2, skip_channels=16, skip0_channels=16, pretrained=True).to(device)
        vae.set_encoder_trainable(False)
        opt = torch.optim.Adam(vae.parameters(), lr=2e-4)
        scaler = torch.amp.GradScaler("cuda")

        tel = NvmlLogger()
        tel.start()
        best_val_loss = float("inf")
        best_state = None
        opt_steps = 0

        for ep in range(N_EPOCHS):
            if ep == 5:
                vae.set_encoder_trainable(True)
                opt = torch.optim.Adam(vae.parameters(), lr=2e-5)

            beta = 1e-4 * min(1.0, (ep + 1) / 2.0)
            vae.train()
            perm = torch.randperm(N_train)

            for i in range(0, N_train, BATCH_SIZE):
                idx = perm[i:i+BATCH_SIZE]
                xb_u8 = tr_u8[idx].to(device, non_blocking=True)
                xb = augment_gpu_batch(xb_u8)

                opt.zero_grad(set_to_none=True)
                with torch.amp.autocast("cuda", dtype=torch.float16):
                    rec, mu, lv = vae(xb)
                    rl = 0.7 * F.l1_loss(rec, xb) + 0.3 * F.mse_loss(rec, xb)
                    kl = torch.clamp(-0.5 * (1 + lv - mu.pow(2) - lv.exp()), min=0.01).sum(dim=[1, 2, 3]).mean()
                    loss = rl + beta * kl

                scaler.scale(loss).backward()
                scaler.unscale_(opt)
                torch.nn.utils.clip_grad_norm_(vae.parameters(), 1.0)
                scaler.step(opt)
                scaler.update()
                opt_steps += 1

            if (ep + 1) % 5 == 0 or (ep + 1) == N_EPOCHS:
                vae.eval()
                with torch.no_grad():
                    v_loss = 0.0
                    for vi in range(0, len(va_imgs), 50):
                        xb = va_imgs[vi:vi+50].to(device)
                        rec, mu, lv = vae(xb)
                        rl = 0.7 * F.l1_loss(rec, xb) + 0.3 * F.mse_loss(rec, xb)
                        kl = torch.clamp(-0.5 * (1 + lv - mu.pow(2) - lv.exp()), min=0.01).sum(dim=[1, 2, 3]).mean()
                        v_loss += (rl + beta * kl).item() * len(xb)
                    v_loss /= len(va_imgs)

                if v_loss <= best_val_loss:
                    best_val_loss = v_loss
                    best_state = {k: v.cpu() for k, v in vae.state_dict().items()}

                if (ep + 1) % 25 == 0 or (ep + 1) == N_EPOCHS:
                    print(f"  Seed {s} | Epoch {ep+1:3d}/{N_EPOCHS} | Val Loss = {v_loss:.5f} | Best = {best_val_loss:.5f}", flush=True)

        seed_tel = tel.stop()
        vae.load_state_dict({k: v.to(device) for k, v in best_state.items()})
        vae.eval()
        if s == 42:
            torch.save(best_state, OUT_DIR / "vae_best_seed42.pth")

        # Held-out evaluation on 1,498 test tiles
        with torch.no_grad():
            rec_all, kl_all = [], []
            for ti in range(0, len(te_imgs), 50):
                xb = te_imgs[ti:ti+50].to(device)
                rec, mu, lv = vae(xb)
                rec_all.append(rec.cpu())
                kl_all.append((-0.5 * (1 + lv - mu.pow(2) - lv.exp())).sum(dim=[1, 2, 3]).cpu())
            rec_all = torch.cat(rec_all, dim=0)
            kl_all = torch.cat(kl_all, dim=0)
            rec_01 = (rec_all.clamp(-1, 1) + 1.0) / 2.0

            m01 = float(F.mse_loss(rec_01, te_imgs_01).item())
            psnr = float(10.0 * math.log10(1.0 / max(m01, 1e-12)))
            ssim = float(compute_ssim_batch(rec_01, te_imgs_01).mean().item())
            kl_val = float(kl_all.mean().item())

            # Synthetic 32x32 patch anomaly AUROC
            normal_err = (te_imgs - rec_all).pow(2).mean(dim=[1, 2, 3]).numpy()
            rng = np.random.RandomState(s)
            anom_imgs = te_imgs.clone()
            for idx in range(len(anom_imgs)):
                rx = rng.randint(16, 80)
                ry = rng.randint(16, 80)
                anom_imgs[idx, :, rx:rx+32, ry:ry+32] = 0.85
            anom_recon = []
            for ti in range(0, len(anom_imgs), 50):
                anom_recon.append(vae(anom_imgs[ti:ti+50].to(device))[0].cpu())
            anom_recon = torch.cat(anom_recon, dim=0)
            anom_err = (anom_imgs - anom_recon).pow(2).mean(dim=[1, 2, 3]).numpy()
            y_bin = np.concatenate([np.zeros(len(normal_err)), np.ones(len(anom_err))])
            scores = np.concatenate([normal_err, anom_err])
            auroc = float(compute_roc_auc(y_bin, scores))

        x_one = te_imgs[:1]
        gpu_ms, cpu_ms = measure_latency(
            lambda: vae(x_one.to(device)),
            lambda: vae.cpu()(x_one),
        )
        vae.to(device)

        res_s = {
            "seed": s,
            "epochs": N_EPOCHS,
            "optimizer_steps": opt_steps,
            "parameters": sum(p.numel() for p in vae.parameters()),
            "best_val_loss": float(best_val_loss),
            "mse_01": m01,
            "psnr": psnr,
            "ssim": ssim,
            "kl": kl_val,
            "anom_auroc": auroc,
            "gpu_ms_per_tile": gpu_ms,
            "cpu_ms_per_tile": cpu_ms,
            "telemetry": seed_tel,
        }
        with open(OUT_DIR / f"results_vae_seed{s}.json", "w") as f:
            json.dump(res_s, f, indent=2)
        per_seed_results.append(res_s)
        print(f"  Seed {s} Results: PSNR = {psnr:.2f} dB, SSIM = {ssim:.4f}, KL = {kl_val:.2f}, AUROC = {auroc:.4f}", flush=True)

    summary = {
        "model": "Spatial beta-VAE",
        "dataset": "AID",
        "epochs": N_EPOCHS,
        "seeds": SEEDS,
        "parameters": per_seed_results[0]["parameters"],
        "optimizer_steps": per_seed_results[0]["optimizer_steps"],
        "mse_01": mean_std([r["mse_01"] for r in per_seed_results]),
        "psnr": mean_std([r["psnr"] for r in per_seed_results]),
        "ssim": mean_std([r["ssim"] for r in per_seed_results]),
        "kl": mean_std([r["kl"] for r in per_seed_results]),
        "anom_auroc": mean_std([r["anom_auroc"] for r in per_seed_results]),
        "gpu_ms_per_tile": mean_std([r["gpu_ms_per_tile"] for r in per_seed_results]),
        "cpu_ms_per_tile": mean_std([r["cpu_ms_per_tile"] for r in per_seed_results]),
        "wall_min": mean_std([r["telemetry"]["wall_min"] for r in per_seed_results]),
        "avg_power_w": mean_std([r["telemetry"]["avg_power_w"] for r in per_seed_results]),
        "energy_wh": mean_std([r["telemetry"]["energy_wh"] for r in per_seed_results]),
    }
    with open(OUT_DIR / "results_vae_summary.json", "w") as f:
        json.dump(summary, f, indent=2)

    # -----------------------------------------------------------------------
    # Latent Morph vs. Linear Pixel Blend Quantification across 50 Test Pairs
    # -----------------------------------------------------------------------
    print("\nRunning Latent Morph vs. Linear Pixel Blend Quantification (Seed 42 Checkpoint)...", flush=True)
    vae_s42 = VAE(latent_channels=64, use_skips=True, skip_dropout=0.2, skip_channels=16, skip0_channels=16, pretrained=False).to(device)
    vae_s42.load_state_dict(torch.load(OUT_DIR / "vae_best_seed42.pth", map_location=device, weights_only=False))
    vae_s42.eval()

    def to_01(t):
        return ((t + 1.0) / 2.0).clamp(0.0, 1.0)

    def psnr_01(img1, img2):
        mse = torch.mean((img1 - img2)**2).item()
        return 100.0 if mse == 0 else 10.0 * np.log10(1.0 / mse)

    def mae_01(img1, img2):
        return torch.mean(torch.abs(img1 - img2)).item()

    torch.manual_seed(42)
    all_psnrs = []
    all_maes = []
    pairs_evaluated = 0

    with torch.no_grad():
        while pairs_evaluated < 50:
            iA = torch.randint(0, len(te_imgs), (1,)).item()
            iB = torch.randint(0, len(te_imgs), (1,)).item()
            if iA == iB:
                continue
            pairs_evaluated += 1
            pA = te_imgs[iA:iA+1].to(device)
            pB = te_imgs[iB:iB+1].to(device)
            muA, _, skA = vae_s42.encode_with_skips(pA)
            muB, _, skB = vae_s42.encode_with_skips(pB)
            for a in [0.2, 0.4, 0.6, 0.8]:
                z = (1.0 - a) * muA + a * muB
                sk = tuple((1.0 - a) * sA + a * sB for sA, sB in zip(skA, skB)) if skA is not None else None
                rec = to_01(vae_s42.decode(z, sk))
                blend = to_01((1.0 - a) * pA + a * pB)
                all_psnrs.append(psnr_01(rec, blend))
                all_maes.append(mae_01(rec, blend))

    morph_quant = {
        "n_pairs": 50,
        "alphas": [0.2, 0.4, 0.6, 0.8],
        "n_evaluations": len(all_psnrs),
        "mean_psnr_db": float(np.mean(all_psnrs)),
        "std_psnr_db": float(np.std(all_psnrs, ddof=1)),
        "mean_mae_01": float(np.mean(all_maes)),
        "std_mae_01": float(np.std(all_maes, ddof=1)),
        "mean_mae_255": float(np.mean(all_maes) * 255.0),
        "std_mae_255": float(np.std(all_maes, ddof=1) * 255.0),
    }
    with open(OUT_DIR / "vae_morph_quant.json", "w") as f:
        json.dump(morph_quant, f, indent=2)
    print(f"Morphing Quantification across 50 pairs: PSNR = {morph_quant['mean_psnr_db']:.2f} +/- {morph_quant['std_psnr_db']:.2f} dB, MAE = {morph_quant['mean_mae_255']:.2f}/255")
    print("Spatial beta-VAE Benchmark Completed Successfully!\n", flush=True)


# ===========================================================================
# 3. TASK 3: Projection cDCGAN (3 Seeds)
# ===========================================================================
def run_gan_benchmark(device, data, eval_engine):
    print("\n" + "=" * 65)
    print("STAGE 3: Projection cDCGAN (3 Seeds x 100 Epochs, EMA 0.999)")
    print("=" * 65, flush=True)

    tr_u8 = data["train_u8"]
    tr_lbls = data["train_lbls"]
    N_train = len(tr_u8)

    val_lbls_1500 = torch.arange(NUM_CLASSES).repeat_interleave(50)  # 50 per class x 30 = 1500
    test_lbls_1500 = torch.arange(NUM_CLASSES).repeat_interleave(50)

    per_seed_results = []
    saved_grid_s42 = False

    for s in SEEDS:
        print(f"\n--- Training Projection cDCGAN Seed {s} ---", flush=True)
        set_seed(s)
        G = Generator(latent_dim=LATENT_DIM, num_classes=NUM_CLASSES).to(device)
        D = Discriminator(num_classes=NUM_CLASSES).to(device)
        ema_shadow = {k: v.clone().detach() for k, v in G.state_dict().items()}

        opt_G = torch.optim.Adam(G.parameters(), lr=2e-4, betas=(0.5, 0.999))
        opt_D = torch.optim.Adam(D.parameters(), lr=2e-4, betas=(0.5, 0.999))

        tel = NvmlLogger()
        tel.start()
        best_val_fid = float("inf")
        best_ema = {k: v.cpu() for k, v in ema_shadow.items()}
        opt_steps = 0

        for ep in range(N_EPOCHS):
            G.train(); D.train()
            perm = torch.randperm(N_train)

            for i in range(0, N_train, BATCH_SIZE):
                idx = perm[i:i+BATCH_SIZE]
                xb_u8 = tr_u8[idx].to(device, non_blocking=True)
                yb = tr_lbls[idx].to(device, non_blocking=True)
                xb = augment_gpu_batch(xb_u8)
                bs = xb.size(0)

                # Discriminator step
                opt_D.zero_grad(set_to_none=True)
                z = torch.randn(bs, LATENT_DIM, device=device)
                fake = G(z, yb)
                r_adv, r_cls = D(xb, yb, return_cls=True)
                f_adv, f_cls = D(fake.detach(), yb, return_cls=True)
                loss_d = (
                    F.relu(1.0 - r_adv).mean()
                    + F.relu(1.0 + f_adv).mean()
                    + 0.5 * F.cross_entropy(r_cls, yb)
                    + 0.5 * F.cross_entropy(f_cls, yb)
                )
                loss_d.backward()
                opt_D.step()

                # Generator step
                opt_G.zero_grad(set_to_none=True)
                z2 = torch.randn(bs, LATENT_DIM, device=device)
                fake2 = G(z2, yb)
                g_adv, g_cls = D(fake2, yb, return_cls=True)
                loss_g = -g_adv.mean() + 0.8 * F.cross_entropy(g_cls, yb)
                loss_g.backward()
                opt_G.step()
                opt_steps += 1

                # Update EMA shadow
                for k, v in G.state_dict().items():
                    if v.is_floating_point():
                        ema_shadow[k].mul_(0.999).add_(v.detach(), alpha=0.001)
                    else:
                        ema_shadow[k].copy_(v)

            # Validation FID check every 25 epochs
            if (ep + 1) % 25 == 0 or (ep + 1) == N_EPOCHS:
                G_chk = Generator(latent_dim=LATENT_DIM, num_classes=NUM_CLASSES).to(device)
                G_chk.load_state_dict(ema_shadow)
                G_chk.eval()

                val_chunks = []
                with torch.no_grad():
                    for vi in range(0, 1500, 50):
                        zb = torch.randn(50, LATENT_DIM, device=device)
                        lb = val_lbls_1500[vi:vi+50].to(device)
                        val_chunks.append(G_chk(zb, lb).cpu())
                val_gen = torch.cat(val_chunks, dim=0)

                val_fid = eval_engine.eval_val_fid(val_gen)
                if val_fid <= best_val_fid:
                    best_val_fid = val_fid
                    best_ema = {k: v.cpu() for k, v in ema_shadow.items()}
                print(f"  Seed {s} | Epoch {ep+1:3d}/{N_EPOCHS} | Val FID = {val_fid:.2f} | Best = {best_val_fid:.2f}", flush=True)

        seed_tel = tel.stop()
        G_eval = Generator(latent_dim=LATENT_DIM, num_classes=NUM_CLASSES).to(device)
        G_eval.load_state_dict({k: v.to(device) for k, v in best_ema.items()})
        G_eval.eval()

        if s == 42:
            torch.save(best_ema, OUT_DIR / "gan_best_ema_seed42.pth")

        # Full Test Evaluation on 1,500 samples (50 per class x 30 classes)
        print(f"  Seed {s}: Generating 1,500 test samples for full evaluation...", flush=True)
        test_chunks = []
        set_seed(s + 1000)  # Distinct generation seed
        with torch.no_grad():
            for ti in range(0, 1500, 50):
                zb = torch.randn(50, LATENT_DIM, device=device)
                lb = test_lbls_1500[ti:ti+50].to(device)
                test_chunks.append(G_eval(zb, lb).cpu())
        test_gen = torch.cat(test_chunks, dim=0)

        if s == 42 and not saved_grid_s42:
            grid_samples = test_gen[::50].clone()  # 1 per class
            save_30_class_grid(grid_samples, "AID Projection cDCGAN Synthesis (Seed 42)", OUT_DIR / "cdcgan_grid_seed42.png")
            saved_grid_s42 = True

        fid, kid, div, rec = eval_engine.evaluate_test(test_gen, test_lbls_1500)

        z1 = torch.randn(1, LATENT_DIM, device=device)
        l1 = torch.zeros(1, dtype=torch.long, device=device)
        gpu_ms, cpu_ms = measure_latency(
            lambda: G_eval(z1, l1),
            lambda: G_eval.cpu()(z1.cpu(), l1.cpu()),
        )
        G_eval.to(device)

        res_s = {
            "seed": s,
            "epochs": N_EPOCHS,
            "optimizer_steps": opt_steps,
            "parameters_G": sum(p.numel() for p in G.parameters()),
            "parameters_D": sum(p.numel() for p in D.parameters()),
            "parameters_total": sum(p.numel() for p in G.parameters()) + sum(p.numel() for p in D.parameters()),
            "best_val_fid": float(best_val_fid),
            "fid_1500": float(fid),
            "kid_1500": float(kid),
            "diversity_l2": float(div),
            "probe_rec_pct": float(rec),
            "gpu_ms_per_tile": gpu_ms,
            "cpu_ms_per_tile": cpu_ms,
            "telemetry": seed_tel,
        }
        with open(OUT_DIR / f"results_gan_seed{s}.json", "w") as f:
            json.dump(res_s, f, indent=2)
        per_seed_results.append(res_s)
        print(f"  Seed {s} Results: FID = {fid:.2f}, KID = {kid:.4f}, Div = {div:.2f}, Probe Rec = {rec:.2f}%, Energy = {seed_tel['energy_wh']:.2f} Wh", flush=True)

    summary = {
        "model": "Projection cDCGAN",
        "dataset": "AID",
        "epochs": N_EPOCHS,
        "seeds": SEEDS,
        "parameters": per_seed_results[0]["parameters_total"],
        "optimizer_steps": per_seed_results[0]["optimizer_steps"],
        "fid": mean_std([r["fid_1500"] for r in per_seed_results]),
        "kid": mean_std([r["kid_1500"] for r in per_seed_results]),
        "diversity_l2": mean_std([r["diversity_l2"] for r in per_seed_results]),
        "probe_rec_pct": mean_std([r["probe_rec_pct"] for r in per_seed_results]),
        "gpu_ms_per_tile": mean_std([r["gpu_ms_per_tile"] for r in per_seed_results]),
        "cpu_ms_per_tile": mean_std([r["cpu_ms_per_tile"] for r in per_seed_results]),
        "wall_min": mean_std([r["telemetry"]["wall_min"] for r in per_seed_results]),
        "avg_power_w": mean_std([r["telemetry"]["avg_power_w"] for r in per_seed_results]),
        "energy_wh": mean_std([r["telemetry"]["energy_wh"] for r in per_seed_results]),
    }
    with open(OUT_DIR / "results_gan_summary.json", "w") as f:
        json.dump(summary, f, indent=2)
    print("Projection cDCGAN Benchmark Completed Successfully!\n", flush=True)


# ===========================================================================
# 4. TASK 3: Conditional DDPM / DDIM-50 (3 Seeds)
# ===========================================================================
def run_ddpm_benchmark(device, data, eval_engine, target_seeds=SEEDS):
    print("\n" + "=" * 65)
    print(f"STAGE 4: Conditional DDPM / DDIM-50 ({target_seeds} x 100 Epochs, EMA 0.999)")
    print("=" * 65, flush=True)

    tr_u8 = data["train_u8"]
    tr_lbls = data["train_lbls"]
    N_train = len(tr_u8)

    val_lbls_1500 = torch.arange(NUM_CLASSES).repeat_interleave(50)
    test_lbls_1500 = torch.arange(NUM_CLASSES).repeat_interleave(50)

    for s in target_seeds:
        print(f"\n--- Training Conditional DDPM Seed {s} ---", flush=True)
        set_seed(s)
        unet = DiffusionUNet(base_ch=32, num_classes=NUM_CLASSES, condition_channels=0).to(device)
        ddpm = DDPM(unet, timesteps=1000).to(device)
        ema_shadow = {k: v.clone().detach() for k, v in unet.state_dict().items()}

        opt = torch.optim.AdamW(unet.parameters(), lr=2e-4)
        scaler = torch.amp.GradScaler("cuda")

        tel = NvmlLogger()
        tel.start()
        best_val_fid = float("inf")
        best_ema = {k: v.cpu() for k, v in ema_shadow.items()}
        opt_steps = 0

        for ep in range(N_EPOCHS):
            unet.train()
            perm = torch.randperm(N_train)

            for i in range(0, N_train, BATCH_SIZE):
                idx = perm[i:i+BATCH_SIZE]
                xb_u8 = tr_u8[idx].to(device, non_blocking=True)
                yb = tr_lbls[idx].to(device, non_blocking=True)
                xb = augment_gpu_batch(xb_u8)

                opt.zero_grad(set_to_none=True)
                with torch.amp.autocast("cuda", dtype=torch.float16):
                    loss = ddpm.compute_loss(xb, yb)
                scaler.scale(loss).backward()
                scaler.unscale_(opt)
                torch.nn.utils.clip_grad_norm_(unet.parameters(), 1.0)
                scaler.step(opt)
                scaler.update()
                opt_steps += 1

                for k, v in unet.state_dict().items():
                    if v.is_floating_point():
                        ema_shadow[k].mul_(0.999).add_(v.detach(), alpha=0.001)
                    else:
                        ema_shadow[k].copy_(v)

            # Validation check every 25 epochs with pure FP32 DDIM-50
            if (ep + 1) % 25 == 0 or (ep + 1) == N_EPOCHS:
                unet_chk = DiffusionUNet(base_ch=32, num_classes=NUM_CLASSES, condition_channels=0).to(device)
                unet_chk.load_state_dict(ema_shadow)
                unet_chk.eval()
                ddpm_chk = DDPM(unet_chk, timesteps=1000).to(device)

                val_chunks = []
                with torch.no_grad():
                    for vi in range(0, 1500, 100):
                        cb = val_lbls_1500[vi:vi+100].to(device)
                        sampled = ddpm_chk.ddim_sample((len(cb), 3, 128, 128), c=cb, steps=50, eta=0.0).float().cpu()
                        val_chunks.append(sampled)
                val_gen = torch.cat(val_chunks, dim=0)

                val_fid = eval_engine.eval_val_fid(val_gen)
                if val_fid <= best_val_fid:
                    best_val_fid = val_fid
                    best_ema = {k: v.cpu() for k, v in ema_shadow.items()}
                print(f"  Seed {s} | Epoch {ep+1:3d}/{N_EPOCHS} | Val FID = {val_fid:.2f} | Best = {best_val_fid:.2f}", flush=True)

        seed_tel = tel.stop()
        unet_eval = DiffusionUNet(base_ch=32, num_classes=NUM_CLASSES, condition_channels=0).to(device)
        unet_eval.load_state_dict({k: v.to(device) for k, v in best_ema.items()})
        unet_eval.eval()
        ddpm_eval = DDPM(unet_eval, timesteps=1000).to(device)

        if s == 42:
            torch.save(best_ema, OUT_DIR / "ddpm_best_seed42.pth")

        # Full Test Evaluation on 1,500 samples (50 per class x 30 classes) with pure FP32 DDIM-50
        print(f"  Seed {s}: Generating 1,500 test samples with DDIM-50 for full evaluation...", flush=True)
        test_chunks = []
        set_seed(s + 2000)
        with torch.no_grad():
            for ti in range(0, 1500, 100):
                cb = test_lbls_1500[ti:ti+100].to(device)
                sampled = ddpm_eval.ddim_sample((len(cb), 3, 128, 128), c=cb, steps=50, eta=0.0).float().cpu()
                test_chunks.append(sampled)
        test_gen = torch.cat(test_chunks, dim=0)

        if s == 42:
            grid_samples = test_gen[::50].clone()
            save_30_class_grid(grid_samples, "AID Conditional DDPM / DDIM-50 Synthesis (Seed 42)", OUT_DIR / "ddpm_grid_seed42.png")

        fid, kid, div, rec = eval_engine.evaluate_test(test_gen, test_lbls_1500)

        c1 = torch.zeros(1, dtype=torch.long, device=device)
        gpu_ms, cpu_ms = measure_latency(
            lambda: ddpm_eval.ddim_sample((1, 3, 128, 128), c=c1, steps=50, eta=0.0),
            lambda: ddpm_eval.cpu().ddim_sample((1, 3, 128, 128), c=c1.cpu(), steps=50, eta=0.0),
            gpu_warmup=2, gpu_iters=5, cpu_warmup=1, cpu_iters=2,
        )
        ddpm_eval.to(device)

        res_s = {
            "seed": s,
            "epochs": N_EPOCHS,
            "optimizer_steps": opt_steps,
            "parameters": sum(p.numel() for p in unet.parameters()),
            "best_val_fid": float(best_val_fid),
            "fid_1500": float(fid),
            "kid_1500": float(kid),
            "diversity_l2": float(div),
            "probe_rec_pct": float(rec),
            "gpu_ms_per_tile": gpu_ms,
            "cpu_ms_per_tile": cpu_ms,
            "telemetry": seed_tel,
        }
        with open(OUT_DIR / f"results_ddpm_seed{s}.json", "w") as f:
            json.dump(res_s, f, indent=2)
        print(f"  Seed {s} Results: FID = {fid:.2f}, KID = {kid:.4f}, Div = {div:.2f}, Probe Rec = {rec:.2f}%, Energy = {seed_tel['energy_wh']:.2f} Wh", flush=True)

    # Check if all 3 seeds are present on disk to generate summary
    all_seed_results = []
    for s in SEEDS:
        p = OUT_DIR / f"results_ddpm_seed{s}.json"
        if p.exists():
            all_seed_results.append(json.load(open(p)))

    if len(all_seed_results) == len(SEEDS):
        summary = {
            "model": "Conditional DDPM (DDIM-50)",
            "dataset": "AID",
            "epochs": N_EPOCHS,
            "seeds": SEEDS,
            "parameters": all_seed_results[0]["parameters"],
            "optimizer_steps": all_seed_results[0]["optimizer_steps"],
            "fid": mean_std([r["fid_1500"] for r in all_seed_results]),
            "kid": mean_std([r["kid_1500"] for r in all_seed_results]),
            "diversity_l2": mean_std([r["diversity_l2"] for r in all_seed_results]),
            "probe_rec_pct": mean_std([r["probe_rec_pct"] for r in all_seed_results]),
            "gpu_ms_per_tile": mean_std([r["gpu_ms_per_tile"] for r in all_seed_results]),
            "cpu_ms_per_tile": mean_std([r["cpu_ms_per_tile"] for r in all_seed_results]),
            "wall_min": mean_std([r["telemetry"]["wall_min"] for r in all_seed_results]),
            "avg_power_w": mean_std([r["telemetry"]["avg_power_w"] for r in all_seed_results]),
            "energy_wh": mean_std([r["telemetry"]["energy_wh"] for r in all_seed_results]),
        }
        with open(OUT_DIR / "results_ddpm_summary.json", "w") as f:
            json.dump(summary, f, indent=2)
        print("Conditional DDPM Summary Generated Successfully!\n", flush=True)


# ===========================================================================
# Main Execution CLI
# ===========================================================================
if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Full AID 3-Seed Benchmark")
    parser.add_argument("--model", type=str, choices=["dae", "vae", "gan", "ddpm", "all"], default="all")
    parser.add_argument("--seed", type=str, default="all", help="Seed to run (42, 43, 44, or all)")
    args = parser.parse_args()

    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    print(f"================================================================")
    print(f"Starting AID 3-Seed Vision Benchmark on: {device} ({torch.cuda.get_device_name(0)})")
    print(f"Target Model: {args.model.upper()} | Seed: {args.seed}")
    print(f"================================================================\n", flush=True)

    data = load_aid_data()

    eval_engine = None
    if args.model in ("gan", "ddpm", "all"):
        eval_engine = GenEvaluator(device, data["val_imgs"], data["test_imgs"])

    if args.model in ("dae", "all"):
        run_dae_benchmark(device, data)

    if args.model in ("vae", "all"):
        run_vae_benchmark(device, data)

    if args.model in ("gan", "all"):
        run_gan_benchmark(device, data, eval_engine)

    if args.model in ("ddpm", "all"):
        target_s = [int(x.strip()) for x in args.seed.split(",")] if args.seed != "all" else SEEDS
        run_ddpm_benchmark(device, data, eval_engine, target_seeds=target_s)

    print("\nAll requested benchmark stages finished successfully!")
