"""
UrbanGenAI Complete System Validation Protocol (AID 30-Class + MiniGPT + NVML)
Audits environment, AID dataset & split integrity, all 6 trained checkpoints,
parameter counts, test metrics, NaN-free DDIM sampling, and NVML telemetry.
Exports outputs/system_validation_report.json.
"""

import json
import math
import subprocess
import sys
import time
from pathlib import Path
from typing import Any, Dict

import torch
import torch.nn as nn
import torch.nn.functional as F
from PIL import Image
from torchvision import transforms

REPO_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(REPO_ROOT))
sys.path.insert(0, str(REPO_ROOT / "backend"))

from backend.models.autoencoder import DenoisingAE
from backend.models.classifier import UrbanClassifier
from backend.models.diffusion import DDPM, DiffusionUNet
from backend.models.gan import Generator as GANGenerator, LATENT_DIM
from backend.models.gpt import GPTConfig, MiniGPT
from backend.models.vae import VAE, kl_divergence
from backend.splits import AID_CLASSES, AID_ROOT, load_or_build_aid_split


def calculate_psnr(mse: float) -> float:
    if mse <= 0:
        return float("inf")
    return 10.0 * math.log10(1.0 / mse)


def calculate_ssim(img1: torch.Tensor, img2: torch.Tensor) -> float:
    """Computes basic structural similarity between two [0, 1] batches."""
    c1 = 0.01**2
    c2 = 0.03**2
    mu1 = F.avg_pool2d(img1, 3, 1, 1)
    mu2 = F.avg_pool2d(img2, 3, 1, 1)
    mu1_sq = mu1.pow(2)
    mu2_sq = mu2.pow(2)
    mu1_mu2 = mu1 * mu2
    sigma1_sq = F.avg_pool2d(img1 * img1, 3, 1, 1) - mu1_sq
    sigma2_sq = F.avg_pool2d(img2 * img2, 3, 1, 1) - mu2_sq
    sigma12 = F.avg_pool2d(img1 * img2, 3, 1, 1) - mu1_mu2
    ssim_map = ((2 * mu1_mu2 + c1) * (2 * sigma12 + c2)) / (
        (mu1_sq + mu2_sq + c1) * (sigma1_sq + sigma2_sq + c2)
    )
    return ssim_map.mean().item()


def count_params(model: nn.Module) -> int:
    return sum(p.numel() for p in model.parameters())


def _extract_state_dict(ckpt: Any) -> Dict[str, Any]:
    if isinstance(ckpt, dict):
        if "model_state_dict" in ckpt:
            return ckpt["model_state_dict"]
        if "state_dict" in ckpt:
            return ckpt["state_dict"]
        if "model" in ckpt and isinstance(ckpt["model"], dict):
            return ckpt["model"]
    return ckpt


def run_full_validation() -> Dict[str, Any]:
    print("=" * 80)
    print("           UrbanGenAI System & Model Validation Protocol (AID 30-Class)")
    print("=" * 80)

    report: Dict[str, Any] = {
        "timestamp": time.strftime("%Y-%m-%d %H:%M:%S UTC", time.gmtime()),
        "environment": {},
        "dataset": {},
        "models": {},
        "telemetry": {},
        "summary": {},
    }

    # ---------------------------------------------------------
    # A. Environment Audit
    # ---------------------------------------------------------
    print("\n[A] Auditing Environment...")
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")

    git_commit = "Unavailable"
    git_branch = "Unavailable"
    try:
        git_commit = subprocess.check_output(
            ["git", "rev-parse", "HEAD"], cwd=str(REPO_ROOT)
        ).decode().strip()
        git_branch = subprocess.check_output(
            ["git", "rev-parse", "--abbrev-ref", "HEAD"], cwd=str(REPO_ROOT)
        ).decode().strip()
    except Exception as exc:
        git_commit = f"Git error: {exc}"

    node_version = "Unavailable"
    npm_version = "Unavailable"
    try:
        node_version = subprocess.check_output("node -v", shell=True).decode().strip()
        npm_version = subprocess.check_output("npm -v", shell=True).decode().strip()
    except Exception:
        pass

    report["environment"] = {
        "python_version": sys.version.split()[0],
        "pytorch_version": torch.__version__,
        "device": str(device),
        "cuda_available": torch.cuda.is_available(),
        "gpu_name": (
            torch.cuda.get_device_name(0)
            if torch.cuda.is_available()
            else "None (CPU Execution)"
        ),
        "vram_gb": (
            round(torch.cuda.get_device_properties(0).total_memory / (1024**3), 2)
            if torch.cuda.is_available()
            else 0.0
        ),
        "git_commit": git_commit,
        "git_branch": git_branch,
        "node_version": node_version,
        "npm_version": npm_version,
    }
    print(f"  Python: {report['environment']['python_version']} | PyTorch: {report['environment']['pytorch_version']}")
    print(f"  Device: {device} | CUDA Available: {report['environment']['cuda_available']}")
    print(f"  Git Commit: {git_commit[:7]} (branch: {git_branch})")

    # ---------------------------------------------------------
    # B. AID Dataset & Split Audit
    # ---------------------------------------------------------
    print("\n[B] Auditing AID Dataset (30 Classes) & Stratified Splits...")
    dataset_exists = AID_ROOT.exists()
    classes_found = (
        sorted([d.name for d in AID_ROOT.iterdir() if d.is_dir()])
        if dataset_exists
        else []
    )
    total_images = (
        sum(len(list((AID_ROOT / c).glob("*.jpg"))) for c in classes_found)
        if dataset_exists
        else 0
    )

    split_manifest = load_or_build_aid_split(seed=42)
    test_rel_paths = split_manifest["splits"]["test"]
    val_rel_paths = split_manifest["splits"]["val"]
    train_rel_paths = split_manifest["splits"]["train"]

    report["dataset"] = {
        "dataset": "AID",
        "root_path": str(AID_ROOT),
        "exists": dataset_exists,
        "num_classes": len(classes_found),
        "total_images": total_images,
        "classes_valid": classes_found == sorted(AID_CLASSES) if dataset_exists else False,
        "split_counts": {
            "train": len(train_rel_paths),
            "val": len(val_rel_paths),
            "test": len(test_rel_paths),
        },
        "split_seed": split_manifest.get("seed", 42),
    }
    print(f"  Dataset path: {AID_ROOT}")
    print(f"  Classes: {len(classes_found)}/{len(AID_CLASSES)} | Total Images: {total_images}/10000")
    print(f"  Splits (Seed 42): Train={len(train_rel_paths)}, Val={len(val_rel_paths)}, Test={len(test_rel_paths)}")

    eval_transform_128 = transforms.Compose([
        transforms.Resize((128, 128)),
        transforms.ToTensor(),
        transforms.Normalize([0.5, 0.5, 0.5], [0.5, 0.5, 0.5]),
    ])
    eval_transform_224 = transforms.Compose([
        transforms.Resize((224, 224)),
        transforms.ToTensor(),
        transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225]),
    ])

    aid_dir = REPO_ROOT / "outputs" / "aid_results"

    # ---------------------------------------------------------
    # C. Model Audits
    # ---------------------------------------------------------

    # 1. Denoising Autoencoder
    print("\n[C.1] Auditing U-Net Denoising Autoencoder...")
    ae_path = aid_dir / "ae_best_seed42.pth"
    ae_model = DenoisingAE(pretrained=False).to(device)
    ae_metrics: Dict[str, Any] = {"available": ae_path.exists(), "checkpoint": str(ae_path)}
    if ae_path.exists():
        try:
            ae_model.load_state_dict(
                _extract_state_dict(torch.load(ae_path, map_location=device, weights_only=True))
            )
            ae_model.eval()
            ae_metrics["loaded"] = True
            ae_metrics["parameters"] = count_params(ae_model)
            if dataset_exists and test_rel_paths:
                test_samples = [AID_ROOT / p for p in test_rel_paths[:20]]
                mses, ssims = [], []
                t0 = time.time()
                with torch.no_grad():
                    for p in test_samples:
                        img = Image.open(p).convert("RGB")
                        t_img = eval_transform_128(img).unsqueeze(0).to(device)
                        recon = ae_model(t_img)
                        orig_01 = (t_img * 0.5 + 0.5).clamp(0, 1)
                        recon_01 = (recon * 0.5 + 0.5).clamp(0, 1)
                        mses.append(F.mse_loss(recon_01, orig_01).item())
                        ssims.append(calculate_ssim(recon_01, orig_01))
                avg_mse = sum(mses) / len(mses)
                ae_metrics["test_sample_mse"] = round(avg_mse, 6)
                ae_metrics["test_sample_psnr_db"] = round(calculate_psnr(avg_mse), 2)
                ae_metrics["test_sample_ssim"] = round(sum(ssims) / len(ssims), 4)
                ae_metrics["latency_ms_per_tile"] = round((time.time() - t0) / len(test_samples) * 1000.0, 2)
            print(f"  Parameters: {ae_metrics['parameters']:,} | Checkpoint: Loaded")
        except Exception as exc:
            ae_metrics["error"] = str(exc)
            print(f"  Error loading AE: {exc}")
    report["models"]["autoencoder"] = ae_metrics

    # 2. Spatial beta-VAE
    print("\n[C.2] Auditing Spatial beta-VAE...")
    vae_path = aid_dir / "vae_best_seed42.pth"
    vae_model = VAE(latent_channels=64, skip_channels=16, skip0_channels=16, pretrained=False).to(device)
    vae_metrics: Dict[str, Any] = {"available": vae_path.exists(), "checkpoint": str(vae_path)}
    if vae_path.exists():
        try:
            vae_model.load_state_dict(
                _extract_state_dict(torch.load(vae_path, map_location=device, weights_only=True))
            )
            vae_model.eval()
            vae_metrics["loaded"] = True
            vae_metrics["parameters"] = count_params(vae_model)
            vae_metrics["latent_spatial_shape"] = [64, 8, 8]
            vae_metrics["latent_dimensions"] = 64 * 8 * 8
            if dataset_exists and test_rel_paths:
                test_samples = [AID_ROOT / p for p in test_rel_paths[:20]]
                mses, ssims, kls = [], [], []
                t0 = time.time()
                with torch.no_grad():
                    for p in test_samples:
                        img = Image.open(p).convert("RGB")
                        t_img = eval_transform_128(img).unsqueeze(0).to(device)
                        recon, mu, logvar = vae_model.reconstruct(t_img)
                        orig_01 = (t_img * 0.5 + 0.5).clamp(0, 1)
                        recon_01 = (recon * 0.5 + 0.5).clamp(0, 1)
                        mses.append(F.mse_loss(recon_01, orig_01).item())
                        ssims.append(calculate_ssim(recon_01, orig_01))
                        kl_mean, _ = kl_divergence(mu, logvar)
                        kls.append(kl_mean)
                avg_mse = sum(mses) / len(mses)
                vae_metrics["test_recon_mse"] = round(avg_mse, 6)
                vae_metrics["test_recon_psnr_db"] = round(calculate_psnr(avg_mse), 2)
                vae_metrics["test_recon_ssim"] = round(sum(ssims) / len(ssims), 4)
                vae_metrics["test_kl_divergence"] = round(sum(kls) / len(kls), 2)
                vae_metrics["latency_ms_per_tile"] = round((time.time() - t0) / len(test_samples) * 1000.0, 2)
            print(f"  Parameters: {vae_metrics['parameters']:,} | Checkpoint: Loaded")
        except Exception as exc:
            vae_metrics["error"] = str(exc)
            print(f"  Error loading VAE: {exc}")
    report["models"]["spatial_vae"] = vae_metrics

    # 3. Land-Use Classifier (30-Class ResNet-18 Probe)
    print("\n[C.3] Auditing ResNet-18 Land-Use Probe (30 AID Classes)...")
    clf_path = aid_dir / "probe_resnet18.pth"
    clf_model = UrbanClassifier(num_classes=len(AID_CLASSES), pretrained=False).to(device)
    clf_metrics: Dict[str, Any] = {"available": clf_path.exists(), "checkpoint": str(clf_path)}
    if clf_path.exists():
        try:
            clf_model.load_state_dict(
                _extract_state_dict(torch.load(clf_path, map_location=device, weights_only=True))
            )
            clf_model.eval()
            clf_metrics["loaded"] = True
            clf_metrics["parameters"] = count_params(clf_model)
            probe_json = aid_dir / "results_probe.json"
            if probe_json.exists():
                probe_data = json.loads(probe_json.read_text(encoding="utf-8"))
                clf_metrics["best_val_acc_pct"] = round(probe_data.get("best_val_acc_pct", 0.0), 2)
                clf_metrics["test_acc_pct"] = round(probe_data.get("test_acc_pct", 0.0), 2)
                clf_metrics["test_macro_f1"] = round(probe_data.get("test_macro_f1", 0.0), 4)
            if dataset_exists and test_rel_paths:
                sample_paths = test_rel_paths[:60]
                correct = 0
                t0 = time.time()
                with torch.no_grad():
                    for p_rel in sample_paths:
                        p = AID_ROOT / p_rel
                        target = AID_CLASSES.index(p.parent.name)
                        t_img = eval_transform_224(Image.open(p).convert("RGB")).unsqueeze(0).to(device)
                        if torch.argmax(clf_model(t_img), dim=1).item() == target:
                            correct += 1
                clf_metrics["spot_check_samples"] = len(sample_paths)
                clf_metrics["spot_check_acc_pct"] = round(100.0 * correct / len(sample_paths), 2)
                clf_metrics["latency_ms_per_tile"] = round((time.time() - t0) / len(sample_paths) * 1000.0, 2)
            print(f"  Parameters: {clf_metrics['parameters']:,} | Checkpoint: Loaded")
        except Exception as exc:
            clf_metrics["error"] = str(exc)
            print(f"  Error loading Classifier: {exc}")
    report["models"]["classifier"] = clf_metrics

    # 4. Projection cDCGAN (EMA)
    print("\n[C.4] Auditing Projection cDCGAN (EMA, 30 AID Classes)...")
    gan_path = aid_dir / "gan_best_ema_seed42.pth"
    gan_gen = GANGenerator(latent_dim=LATENT_DIM, num_classes=len(AID_CLASSES)).to(device)
    gan_metrics: Dict[str, Any] = {"available": gan_path.exists(), "checkpoint": str(gan_path)}
    if gan_path.exists():
        try:
            gan_gen.load_state_dict(
                _extract_state_dict(torch.load(gan_path, map_location=device, weights_only=True))
            )
            gan_gen.eval()
            gan_metrics["generator_loaded"] = True
            gan_metrics["generator_params"] = count_params(gan_gen)
            z = torch.randn(4, LATENT_DIM, device=device)
            labels = torch.tensor([0, 7, 15, 22], device=device)
            with torch.no_grad():
                gen_tiles = gan_gen(z, labels)
            gan_metrics["generation_output_shape"] = list(gen_tiles.shape)
            gan_metrics["generation_nan"] = bool(torch.isnan(gen_tiles).any().item())
            gan_summary = aid_dir / "results_gan_summary.json"
            if gan_summary.exists():
                gs = json.loads(gan_summary.read_text(encoding="utf-8"))
                gan_metrics["total_parameters"] = gs.get("parameters")
                gan_metrics["fid"] = gs.get("fid")
                gan_metrics["kid"] = gs.get("kid")
                gan_metrics["probe_rec_pct"] = gs.get("probe_rec_pct")
            print(f"  Generator Params: {gan_metrics['generator_params']:,} | NaN={gan_metrics['generation_nan']}")
        except Exception as exc:
            gan_metrics["error"] = str(exc)
            print(f"  Error loading GAN: {exc}")
    report["models"]["conditional_gan"] = gan_metrics

    # 5. Conditional DDPM (Pure FP32 DDIM)
    print("\n[C.5] Auditing Conditional DDPM (30 AID Classes, Pure FP32)...")
    diff_path = aid_dir / "ddpm_best_seed42.pth"
    diff_unet = DiffusionUNet(base_ch=32, num_classes=len(AID_CLASSES), condition_channels=0).to(device)
    diff_model = DDPM(diff_unet, timesteps=1000).to(device)
    diff_metrics: Dict[str, Any] = {"available": diff_path.exists(), "checkpoint": str(diff_path)}
    if diff_path.exists():
        try:
            diff_unet.load_state_dict(
                _extract_state_dict(torch.load(diff_path, map_location=device, weights_only=True))
            )
            diff_model.eval()
            diff_metrics["loaded"] = True
            diff_metrics["parameters"] = count_params(diff_unet)
            c = torch.tensor([15], device=device)
            nan_checks = {}
            for eta in [0.0, 0.2, 0.5, 1.0]:
                out = diff_model.ddim_sample((1, 3, 128, 128), c, steps=5, eta=eta)
                nan_checks[f"eta_{eta}"] = not bool(torch.isnan(out).any().item())
            diff_metrics["ddim_nan_free_checks"] = nan_checks
            ddpm_summary = aid_dir / "results_ddpm_summary.json"
            if ddpm_summary.exists():
                ds = json.loads(ddpm_summary.read_text(encoding="utf-8"))
                diff_metrics["fid"] = ds.get("fid")
                diff_metrics["kid"] = ds.get("kid")
                diff_metrics["diversity_l2"] = ds.get("diversity_l2")
                diff_metrics["probe_rec_pct"] = ds.get("probe_rec_pct")
            print(f"  Parameters: {diff_metrics['parameters']:,} | DDIM NaN-Free: {nan_checks}")
        except Exception as exc:
            diff_metrics["error"] = str(exc)
            print(f"  Error loading Diffusion: {exc}")
    report["models"]["diffusion_scenario"] = diff_metrics

    # 6. MiniGPT Urban Plan Generator
    print("\n[C.6] Auditing MiniGPT Urban Plan Generator...")
    gpt_path = REPO_ROOT / "outputs" / "gpt" / "model.pth"
    gpt_meta_path = REPO_ROOT / "outputs" / "gpt" / "meta.json"
    gpt_metrics: Dict[str, Any] = {"available": gpt_path.exists()}
    if gpt_path.exists() and gpt_meta_path.exists():
        try:
            gpt_meta = json.loads(gpt_meta_path.read_text(encoding="utf-8"))
            cfg = GPTConfig(**gpt_meta["config"])
            gpt_model = MiniGPT(cfg).to(device)
            gpt_model.load_state_dict(torch.load(gpt_path, map_location=device, weights_only=True))
            gpt_model.eval()
            gpt_metrics["loaded"] = True
            gpt_metrics["parameters"] = count_params(gpt_model)
            gpt_metrics["vocab_size"] = cfg.vocab_size
            gpt_metrics["block_size"] = cfg.block_size
            gpt_metrics["n_layer"] = cfg.n_layer
            gpt_metrics["n_head"] = cfg.n_head
            gpt_metrics["n_embd"] = cfg.n_embd

            gpt_hist_path = REPO_ROOT / "outputs" / "gpt" / "history.json"
            if gpt_hist_path.exists():
                h = json.loads(gpt_hist_path.read_text(encoding="utf-8"))
                last_step = h[-1]
                gpt_metrics["final_training_loss"] = round(last_step["loss"], 4)
                gpt_metrics["held_out_val_loss"] = round(last_step["val_loss"], 4)
                gpt_metrics["held_out_perplexity"] = round(math.exp(last_step["val_loss"]), 4)
                gpt_metrics["bits_per_character"] = round(last_step["val_loss"] / math.log(2), 4)
            print(f"  Parameters: {gpt_metrics['parameters']:,} | Checkpoint: Loaded")
        except Exception as exc:
            gpt_metrics["error"] = str(exc)
            print(f"  Error loading MiniGPT: {exc}")
    report["models"]["minigpt_planner"] = gpt_metrics

    # ---------------------------------------------------------
    # D. NVML Energy & Carbon Audit (From Recorded Run Summaries)
    # ---------------------------------------------------------
    energy_wh = {}
    for label, fname in [
        ("dae_wh", "results_dae_summary.json"),
        ("vae_wh", "results_vae_summary.json"),
        ("gan_wh", "results_gan_summary.json"),
        ("ddpm_wh", "results_ddpm_summary.json"),
    ]:
        p = aid_dir / fname
        if p.exists():
            data = json.loads(p.read_text(encoding="utf-8"))
            val = data.get("energy_wh")
            energy_wh[label] = val[0] if isinstance(val, list) else val
    probe_p = aid_dir / "results_probe.json"
    if probe_p.exists():
        energy_wh["probe_wh"] = json.loads(probe_p.read_text(encoding="utf-8")).get("telemetry", {}).get("energy_wh")
    text_p = REPO_ROOT / "outputs" / "paper_results" / "results_text_summary.json"
    if text_p.exists():
        text_d = json.loads(text_p.read_text(encoding="utf-8"))
        gpt_e = text_d.get("minigpt", {}).get("energy_wh")
        lstm_e = text_d.get("charlstm", {}).get("energy_wh")
        energy_wh["minigpt_wh"] = gpt_e[0] if isinstance(gpt_e, list) else gpt_e
        energy_wh["charlstm_wh"] = lstm_e[0] if isinstance(lstm_e, list) else lstm_e

    total_wh = round(sum(v for v in energy_wh.values() if isinstance(v, (int, float))), 2)
    report["telemetry"] = {
        "source": "NVML 0.5s telemetry across AID 100e + Probe 50e + Text 1k-step summaries",
        "per_model_wh": energy_wh,
        "single_seed_suite_total_wh": total_wh,
        "single_seed_suite_kwh": round(total_wh / 1000.0, 4),
        "carbon_gco2e_cea_india": round((total_wh / 1000.0) * 708.0, 1),
    }

    all_models_loaded = all(
        report["models"].get(m, {}).get("loaded", False)
        or report["models"].get(m, {}).get("generator_loaded", False)
        for m in [
            "autoencoder",
            "spatial_vae",
            "classifier",
            "conditional_gan",
            "diffusion_scenario",
            "minigpt_planner",
        ]
    )
    report["summary"] = {
        "all_checkpoints_loaded": all_models_loaded,
        "dataset_integrity_verified": bool(report["dataset"]["classes_valid"] and total_images == 10000),
        "overall_status": "PASS" if (all_models_loaded and total_images == 10000) else "PARTIAL",
    }

    out_file = REPO_ROOT / "outputs" / "system_validation_report.json"
    out_file.parent.mkdir(parents=True, exist_ok=True)
    out_file.write_text(json.dumps(report, indent=2), encoding="utf-8")

    print("\n" + "=" * 80)
    print(f"Validation finished. Overall status: {report['summary']['overall_status']}")
    print(f"Machine-readable report written to: {out_file}")
    print("=" * 80)
    return report


if __name__ == "__main__":
    run_full_validation()
