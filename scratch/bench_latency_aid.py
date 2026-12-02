"""Benchmark single-tile GPU inference latency for trained AID vision models (Seed 42).

Protocol:
- Batch size = 1 (single tile 128x128)
- 50 warm-up runs, 500 timed runs (100 timed runs for 50-step pure FP32 DDIM)
- Explicit torch.cuda.synchronize() around each timed iteration
- Computes Median and IQR (Q75 - Q25)
- Saves results directly to outputs/aid_results/latency_benchmark.json
"""

import json
import sys
import time
from pathlib import Path

import numpy as np
import torch

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
sys.path.insert(0, str(ROOT / "backend"))

from models.autoencoder import DenoisingAE
from models.diffusion import DDPM, DiffusionUNet
from models.gan import LATENT_DIM, Generator
from models.vae import VAE

OUT_DIR = ROOT / "outputs" / "aid_results"
OUT_DIR.mkdir(parents=True, exist_ok=True)
NUM_CLASSES = 30


def benchmark_gpu(fn, warmup=50, timed=500):
    for _ in range(warmup):
        fn()
    torch.cuda.synchronize()
    times = []
    for _ in range(timed):
        t0 = time.perf_counter()
        fn()
        torch.cuda.synchronize()
        times.append((time.perf_counter() - t0) * 1000.0)
    times = np.array(times)
    median = float(np.median(times))
    q25, q75 = np.percentile(times, [25, 75])
    iqr = float(q75 - q25)
    return {
        "median_ms": round(median, 2),
        "iqr_ms": round(iqr, 2),
        "q25_ms": round(float(q25), 2),
        "q75_ms": round(float(q75), 2),
        "iterations": timed,
    }


def main():
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    print(f"Benchmarking inference latency on: {device} ({torch.cuda.get_device_name(0)})", flush=True)

    results = {
        "device": str(torch.cuda.get_device_name(0)) if torch.cuda.is_available() else "CPU",
        "protocol": "50 warmup, 500 timed (100 for DDIM-50), batch size 1, synchronized CUDA events",
        "benchmarks": {},
    }

    # 1. U-Net Denoising AE
    print("Benchmarking U-Net Denoising AE...", flush=True)
    ae = DenoisingAE(pretrained=False).to(device).eval()
    ae_ckpt = OUT_DIR / "ae_best_seed42.pth"
    if ae_ckpt.exists():
        ae.load_state_dict(torch.load(ae_ckpt, map_location=device, weights_only=False))
    x_ae = torch.randn(1, 3, 128, 128, device=device)
    with torch.no_grad():
        ae_stats = benchmark_gpu(lambda: ae(x_ae), warmup=50, timed=500)
    ae_stats["model"] = "U-Net Denoising AE"
    results["benchmarks"]["ae"] = ae_stats
    print(f"  AE: {ae_stats['median_ms']} ms (IQR: {ae_stats['iqr_ms']} ms)", flush=True)

    # 2. Spatial beta-VAE
    print("Benchmarking Spatial beta-VAE...", flush=True)
    vae = VAE(latent_channels=64, use_skips=True, skip_dropout=0.2, skip_channels=16, skip0_channels=16, pretrained=False).to(device).eval()
    vae_ckpt = OUT_DIR / "vae_best_seed42.pth"
    if vae_ckpt.exists():
        vae.load_state_dict(torch.load(vae_ckpt, map_location=device, weights_only=False))
    x_vae = torch.randn(1, 3, 128, 128, device=device)
    with torch.no_grad():
        vae_stats = benchmark_gpu(lambda: vae(x_vae), warmup=50, timed=500)
    vae_stats["model"] = "Spatial beta-VAE"
    results["benchmarks"]["vae"] = vae_stats
    print(f"  VAE: {vae_stats['median_ms']} ms (IQR: {vae_stats['iqr_ms']} ms)", flush=True)

    # 3. Projection cDCGAN Generator
    print("Benchmarking Projection cDCGAN Generator...", flush=True)
    gan = Generator(latent_dim=LATENT_DIM, num_classes=NUM_CLASSES).to(device).eval()
    gan_ckpt = OUT_DIR / "gan_best_ema_seed42.pth"
    if gan_ckpt.exists():
        gan.load_state_dict(torch.load(gan_ckpt, map_location=device, weights_only=False))
    z = torch.randn(1, LATENT_DIM, device=device)
    c = torch.zeros(1, dtype=torch.long, device=device)
    with torch.no_grad():
        gan_stats = benchmark_gpu(lambda: gan(z, c), warmup=50, timed=500)
    gan_stats["model"] = "Projection cDCGAN Generator"
    results["benchmarks"]["cdcgan"] = gan_stats
    print(f"  cDCGAN: {gan_stats['median_ms']} ms (IQR: {gan_stats['iqr_ms']} ms)", flush=True)

    # 4. Conditional DDPM (50-step DDIM, pure FP32)
    print("Benchmarking Conditional DDIM-50 (pure FP32)...", flush=True)
    unet = DiffusionUNet(base_ch=32, num_classes=NUM_CLASSES, condition_channels=0).to(device).eval()
    ddpm_ckpt = OUT_DIR / "ddpm_best_seed42.pth"
    if ddpm_ckpt.exists():
        unet.load_state_dict(torch.load(ddpm_ckpt, map_location=device, weights_only=False))
    ddpm = DDPM(unet, timesteps=1000).to(device)
    with torch.no_grad():
        ddim_stats = benchmark_gpu(
            lambda: ddpm.ddim_sample((1, 3, 128, 128), c=c, steps=50, eta=0.0),
            warmup=10,
            timed=100,
        )
    ddim_stats["model"] = "Conditional DDPM (50-step DDIM, pure FP32)"
    results["benchmarks"]["ddim50"] = ddim_stats
    print(f"  DDIM-50: {ddim_stats['median_ms']} ms (IQR: {ddim_stats['iqr_ms']} ms)", flush=True)

    out_file = OUT_DIR / "latency_benchmark.json"
    with open(out_file, "w") as fp:
        json.dump(results, fp, indent=2)
    print(f"\nSaved benchmark results to -> {out_file}", flush=True)


if __name__ == "__main__":
    main()
