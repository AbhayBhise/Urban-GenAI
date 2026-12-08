"""
Standardized End-to-End Integration & Stress Test Suite for UrbanGenAI.

Tests all real trained AID models, MiniGPT, and the Glass-Box Sustainable Urban
Planning engine through FastAPI TestClient (zero mocks, real checkpoints).
"""

import io
import os
import sys
import time
import unittest
from PIL import Image

REPO_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BACKEND_DIR = os.path.join(REPO_ROOT, "backend")
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)
if REPO_ROOT not in sys.path:
    sys.path.insert(0, REPO_ROOT)

from fastapi.testclient import TestClient  # noqa: E402
import api  # noqa: E402


def _make_dummy_png_bytes(width: int = 128, height: int = 128) -> bytes:
    img = Image.new("RGB", (width, height), color=(92, 134, 88))
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


class TestUrbanGenAIE2E(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls._cm = TestClient(api.app)
        cls.client = cls._cm.__enter__()
        # Fetch a real held-out AID sample tile once for vision tests
        res = cls.client.get("/sample/aid")
        assert res.status_code == 200, f"/sample/aid failed: {res.status_code} {res.text}"
        cls.aid_tile_bytes = res.content

    @classmethod
    def tearDownClass(cls):
        if hasattr(cls, "_cm") and cls._cm is not None:
            cls._cm.__exit__(None, None, None)

    def test_01_system_and_benchmark_endpoints(self):
        r_sys = self.client.get("/system")
        self.assertEqual(r_sys.status_code, 200)
        sys_data = r_sys.json()
        self.assertIn("pytorch", sys_data)
        self.assertIn("cpu", sys_data)

        r_bench = self.client.get("/aid/benchmark")
        self.assertEqual(r_bench.status_code, 200)
        bench = r_bench.json()
        self.assertIn("probe", bench)
        self.assertIn("dae", bench)
        self.assertIn("vae", bench)
        self.assertIn("cdcgan", bench)
        self.assertIn("ddpm", bench)

    def test_02_dae_inference_real_tile(self):
        t0 = time.perf_counter()
        res = self.client.post(
            "/infer/ae",
            files={"file": ("aid_tile.jpg", self.aid_tile_bytes, "image/jpeg")},
        )
        ms = (time.perf_counter() - t0) * 1000
        self.assertEqual(res.status_code, 200, res.text)
        data = res.json()
        self.assertIn("noisy", data)
        self.assertIn("reconstructed", data)
        self.assertGreater(data["psnr"], 10.0)
        print(f"[PASS] DAE /infer/ae: PSNR={data['psnr']:.2f} dB, {ms:.1f} ms")

    def test_03_vae_inference_real_tile(self):
        t0 = time.perf_counter()
        res = self.client.post(
            "/infer/vae",
            files={"file": ("aid_tile.jpg", self.aid_tile_bytes, "image/jpeg")},
        )
        ms = (time.perf_counter() - t0) * 1000
        self.assertEqual(res.status_code, 200, res.text)
        data = res.json()
        self.assertIn("reconstructed", data)
        self.assertIn("anomaly_map", data)
        self.assertIn("anomaly_level", data)
        self.assertIn("anomaly_score", data)
        print(
            f"[PASS] Spatial β-VAE /infer/vae: level={data['anomaly_level']}, "
            f"z={data['anomaly_score']:.2f}, {ms:.1f} ms"
        )

        # Also test genuine latent-arithmetic urbanization projection & random manifold sample
        t1 = time.perf_counter()
        urb = self.client.post(
            "/infer/vae/urbanize",
            files={"file": ("aid_tile.jpg", self.aid_tile_bytes, "image/jpeg")},
            data={"alpha": "0.6"},
        )
        ms_u = (time.perf_counter() - t1) * 1000
        self.assertEqual(urb.status_code, 200, urb.text)
        udata = urb.json()
        self.assertEqual(udata.get("method"), "spatial_vae_latent_semantic_arithmetic")
        self.assertIn("urbanized", udata)
        self.assertEqual(len(udata.get("masterplan_grid", [])), 64)
        self.assertIn("predicted_class", udata)
        print(f"[PASS] Spatial β-VAE Latent Urbanization /infer/vae/urbanize: Δz L2={udata['delta_z_l2']}, {ms_u:.1f} ms")

        pr = self.client.post("/generate/vae/random")
        self.assertEqual(pr.status_code, 200, pr.text)
        pdata = pr.json()
        self.assertIn(pdata.get("sampling_method"), ("vae_prior_ddpm_dae_cascade", "pure_prior_no_skips"))
        self.assertIn("generated", pdata)
        self.assertIn("vae_macro", pdata)

    def test_04_classifier_30_class_aid(self):
        t0 = time.perf_counter()
        res = self.client.post(
            "/infer/classifier",
            files={"file": ("aid_tile.jpg", self.aid_tile_bytes, "image/jpeg")},
        )
        ms = (time.perf_counter() - t0) * 1000
        self.assertEqual(res.status_code, 200, res.text)
        data = res.json()
        preds = data.get("predictions", [])
        self.assertEqual(len(preds), 5)
        self.assertGreater(preds[0]["confidence"], 0.0)
        print(
            f"[PASS] ResNet-18 /infer/classifier: top={preds[0]['class']} "
            f"({preds[0]['confidence']:.1f}%), {ms:.1f} ms"
        )

    def test_05_cdcgan_inference_and_invalid_class_rejection(self):
        t0 = time.perf_counter()
        res = self.client.post(
            "/infer/gan",
            json={"class_name": "Airport", "num_images": 2, "seed": 42},
        )
        ms = (time.perf_counter() - t0) * 1000
        self.assertEqual(res.status_code, 200, res.text)
        data = res.json()
        self.assertEqual(len(data["images"]), 2)
        print(f"[PASS] cDCGAN /infer/gan (Airport, n=2): {ms:.1f} ms")

        bad = self.client.post(
            "/infer/gan",
            json={"class_name": "agricultural", "num_images": 1},
        )
        self.assertEqual(bad.status_code, 400, "Legacy UCMerced class must be rejected with 400")

    def test_06_diffusion_ddim50_pure_fp32_and_invalid_class_rejection(self):
        # 1) SDEdit transformation mode with uploaded tile
        t0 = time.perf_counter()
        res = self.client.post(
            "/infer/diffusion",
            files={"file": ("aid_tile.jpg", self.aid_tile_bytes, "image/jpeg")},
            data={"class_name": "Park", "steps": "25", "eta": "0.0", "mode": "sdedit", "strength": "0.85"},
        )
        ms = (time.perf_counter() - t0) * 1000
        self.assertEqual(res.status_code, 200, res.text)
        data = res.json()
        self.assertIn("image", data)
        self.assertEqual(data["mode"], "sdedit")
        self.assertEqual(data["class_name"], "Park")
        self.assertIn(data["verified_class_name"], api.AID_CLASSES)
        self.assertGreaterEqual(data["candidates_evaluated"], 3)
        self.assertIsNotNone(data.get("source_class_name"))
        self.assertIsNotNone(data.get("selected_seed"))
        print(
            f"[PASS] DDPM /infer/diffusion SDEdit (Park, steps=25): {data['source_class_name']} -> "
            f"{data['verified_class_name']} ({data['verified_class_confidence']*100:.1f}%), {ms:.1f} ms"
        )

        # 2) Pure noise class-conditional mode (no file upload required)
        res_noise = self.client.post(
            "/infer/diffusion",
            data={"class_name": "Airport", "steps": "20", "eta": "0.0", "mode": "noise"},
        )
        self.assertEqual(res_noise.status_code, 200, res_noise.text)
        ndata = res_noise.json()
        self.assertEqual(ndata["mode"], "noise")
        self.assertIsNone(ndata.get("source_class_name"))
        self.assertGreaterEqual(ndata["candidates_evaluated"], 3)

        bad = self.client.post(
            "/infer/diffusion",
            files={"file": ("aid_tile.jpg", self.aid_tile_bytes, "image/jpeg")},
            data={"class_name": "buildings", "steps": "10", "eta": "0.0"},
        )
        self.assertEqual(bad.status_code, 400, "Legacy UCMerced class must be rejected with 400")

    def test_07_minigpt_plan_generation(self):
        t0 = time.perf_counter()
        res = self.client.post(
            "/generate/plan",
            json={"prompt": "Ward: Shivajinagar | Green: 12% | Built: 38%\nRecommendation:", "max_new_tokens": 120, "temperature": 0.8},
        )
        ms = (time.perf_counter() - t0) * 1000
        self.assertEqual(res.status_code, 200, res.text)
        data = res.json()
        self.assertIn("generated", data)
        self.assertGreater(len(data["generated"].strip()), 10)
        # Also verify OOV prompt characters do not truncate generated continuation
        res_oov = self.client.post(
            "/generate/plan",
            json={"prompt": "Ward: Baner ~ @ $ #\nRecommendation:", "max_new_tokens": 60, "temperature": 0.8},
        )
        self.assertEqual(res_oov.status_code, 200, res_oov.text)
        self.assertGreater(len(res_oov.json().get("generated", "").strip()), 10)
        print(f"[PASS] MiniGPT /generate/plan: {len(data['generated'])} chars, {ms:.1f} ms")

    def test_08_sustainability_report_and_edge_cases(self):
        # Standard evaluation with live AI audit fields
        res = self.client.post(
            "/sustainability/evaluate",
            json={
                "ward_name": "Shivajinagar / Central Pune Ward",
                "total_area_hectares": 120.0,
                "population": 35000,
                "baseline_green_ratio": 0.12,
                "baseline_built_roof_ratio": 0.38,
                "baseline_paved_ratio": 0.35,
                "target_green_expansion_ratio": 0.10,
                "cool_roof_adoption_ratio": 0.45,
                "solar_rooftop_adoption_ratio": 0.35,
                "permeable_pavement_ratio": 0.30,
                "rainwater_harvesting_ratio": 0.50,
                "detected_aid_class": "DenseResidential",
                "classifier_confidence": 0.94,
                "vae_anomaly_level": "Typical",
                "vae_z_score": 0.42,
            },
        )
        self.assertEqual(res.status_code, 200, res.text)
        rep = res.json()
        self.assertIn("msi_breakdown", rep)
        self.assertIn("land_budget", rep)
        self.assertIn("decision_basis", rep)
        self.assertIn("sdg11_alignment", rep)
        self.assertIn("research_gap_notes", rep)
        self.assertTrue(rep["land_budget"]["feasible"])
        print(
            f"[PASS] Sustainability /sustainability/evaluate: MSI={rep['sustainability_index_score']}, "
            f"Feasible={rep['land_budget']['feasible']}"
        )

        # Edge case 1: Invalid baseline land ratios summing > 1.0 (e.g. 0.5 + 0.4 + 0.3 = 1.2)
        over_res = self.client.post(
            "/sustainability/evaluate",
            json={
                "baseline_green_ratio": 0.30,
                "baseline_built_roof_ratio": 0.50,
                "baseline_paved_ratio": 0.40,
            },
        )
        self.assertEqual(over_res.status_code, 422, "Impossible >100% baseline land ratios must return 422")

        # Edge case 2: Corrupted / non-image file upload to /infer/ae
        bad_img = self.client.post(
            "/infer/ae",
            files={"file": ("not_an_image.txt", b"hello world", "text/plain")},
        )
        self.assertEqual(bad_img.status_code, 415, "Non-image upload must return 415")

    def test_09_pune_spatial_and_pdf_export(self):
        r_wards = self.client.get("/pune/wards")
        self.assertEqual(r_wards.status_code, 200)
        wards = r_wards.json().get("wards", [])
        self.assertGreaterEqual(len(wards), 5)

        t0 = time.perf_counter()
        r_sp = self.client.get("/pune/ward/alandi/spatial")
        ms = (time.perf_counter() - t0) * 1000
        self.assertEqual(r_sp.status_code, 200, r_sp.text)
        sp = r_sp.json()
        self.assertIn("spatial_metrics", sp)
        self.assertIn("accessibility_15min", sp)
        self.assertIn("map_preview", sp)
        print(
            f"[PASS] Pune OSM Spatial /pune/ward/alandi/spatial: "
            f"buildings={sp['spatial_metrics']['building_count']}, "
            f"15min_score={sp['accessibility_15min']['score']}, {ms:.1f} ms"
        )

        r_pdf = self.client.post(
            "/sustainability/report/pdf",
            json={
                "ward_name": sp["ward_name"],
                "total_area_hectares": sp["total_area_hectares"],
                "population": sp["est_population"],
                "baseline_green_ratio": sp["spatial_metrics"]["baseline_green_ratio"],
                "baseline_built_roof_ratio": sp["spatial_metrics"]["baseline_built_roof_ratio"],
                "baseline_paved_ratio": sp["spatial_metrics"]["baseline_paved_ratio"],
                "detected_aid_class": "MediumResidential",
                "classifier_confidence": 0.91,
                "vae_anomaly_level": "Typical",
                "vae_z_score": -0.15,
            },
        )
        self.assertEqual(r_pdf.status_code, 200, r_pdf.text)
        self.assertEqual(r_pdf.headers.get("content-type"), "application/pdf")
        self.assertTrue(r_pdf.content.startswith(b"%PDF-"))
        self.assertGreater(len(r_pdf.content), 5000)
        print(f"[PASS] Archival PDF /sustainability/report/pdf: {len(r_pdf.content)} bytes")

        r_audit = self.client.get("/audit/logs?limit=20")
        self.assertEqual(r_audit.status_code, 200, r_audit.text)
        audit = r_audit.json()
        self.assertGreater(audit["total_logged"], 0)
        self.assertGreater(len(audit["events"]), 0)
        print(f"[PASS] Audit Trail /audit/logs: total_logged={audit['total_logged']}")

        for mk in ("ae", "vae", "transformer", "gan", "diffusion", "gpt"):
            rc = self.client.get(f"/aid/charts/{mk}")
            self.assertEqual(rc.status_code, 200, rc.text)
            self.assertGreater(len(rc.json().get("series", [])), 0)
        print("[PASS] AID Chart Endpoints /aid/charts/*: all 6 models verified")

        r_st = self.client.post(
            "/urban-studio/analyze",
            files={"file": ("aid_tile.jpg", self.aid_tile_bytes, "image/jpeg")},
            data={"alpha": "0.75", "total_area_hectares": "120", "population": "35000"},
        )
        self.assertEqual(r_st.status_code, 200, r_st.text)
        st = r_st.json()
        self.assertIn("vae_urbanized_image", st)
        self.assertIn("vae_blueprint_image", st)
        self.assertIn("dae_cleaned_image", st)
        self.assertIn("detected_class", st)
        self.assertIn("after_class", st)
        self.assertIn("sustainability_report", st)
        self.assertEqual(len(st.get("masterplan_grid", [])), 64)
        print(
            f"[PASS] Urban Visual Studio /urban-studio/analyze: {st['detected_class']} ({st['confidence_pct']}%) "
            f"-> {st['after_class']} ({st['after_conf_pct']}%), VAE={st['vae_anomaly_level']}, MSI={st['sustainability_report']['sustainability_index_score']}"
        )

        bad_area = self.client.post(
            "/urban-studio/analyze",
            files={"file": ("aid_tile.jpg", self.aid_tile_bytes, "image/jpeg")},
            data={"alpha": "0.75", "total_area_hectares": "0", "population": "35000"},
        )
        self.assertEqual(bad_area.status_code, 422, "Zero hectares in studio must return 422")

        bad_studio_file = self.client.post(
            "/urban-studio/analyze",
            files={"file": ("bad.txt", b"not-an-image", "text/plain")},
            data={"alpha": "0.75", "total_area_hectares": "120", "population": "35000"},
        )
        self.assertEqual(bad_studio_file.status_code, 415, "Corrupted upload in studio must return 415")

    def test_10_end_to_end_sustainable_plan_pipeline(self):
        t0 = time.perf_counter()
        res = self.client.post(
            "/pipeline/sustainable-plan",
            files={"file": ("aid_tile.jpg", self.aid_tile_bytes, "image/jpeg")},
            data={"gsd_m_per_px": "0.5", "ward_name": "Baner Test Parcel", "scenario_mode": "fast"},
        )
        ms = (time.perf_counter() - t0) * 1000
        self.assertEqual(res.status_code, 200, res.text)
        data = res.json()
        self.assertIn("visuals", data)
        self.assertIn("neural_telemetry", data)
        self.assertIn("scenarios", data)
        self.assertIn("cdcgan", data["scenarios"])
        self.assertIn("sustainable_plan", data)
        self.assertIn("minigpt_policy", data)
        self.assertIn("spatial_3d_grid", data)
        self.assertEqual(data["spatial_3d_grid"]["grid_size"], 16)
        self.assertIn("flow_steps", data)
        print(f"[PASS] End-to-End /pipeline/sustainable-plan (fast): {ms:.1f} ms")

        r_samples = self.client.get("/3d/samples")
        self.assertEqual(r_samples.status_code, 200)
        samples = r_samples.json().get("samples", [])
        self.assertGreater(len(samples), 0)
        r_3d = self.client.post(
            "/infer/3d",
            data={"sample_name": samples[0]["name"], "gsd_m_per_px": "1.0", "scenario_mode": "fast", "grid_size": "20"},
        )
        self.assertEqual(r_3d.status_code, 200, r_3d.text)
        d3 = r_3d.json()
        self.assertEqual(d3["spatial_3d_grid"]["grid_size"], 20)
        print(f"[PASS] 3D Digital Twin /infer/3d ({samples[0]['name']}): grid=20x20")


if __name__ == "__main__":
    unittest.main(verbosity=2)
