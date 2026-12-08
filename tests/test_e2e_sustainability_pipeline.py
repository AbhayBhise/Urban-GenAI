"""
Tests for Image-Grounded End-to-End Sustainable Urban Planning Engine & Edge Cases.
"""

import numpy as np
from backend.sustainability import (
    WHAT_IS_SUSTAINABLE_PLANNING,
    extract_biophysical_land_cover,
    extract_spatial_grid_3d,
    build_image_sustainability_plan,
)


def test_sustainable_definition_and_pillars():
    assert "definition" in WHAT_IS_SUSTAINABLE_PLANNING
    assert len(WHAT_IS_SUSTAINABLE_PLANNING["pillars"]) == 4


def test_biophysical_land_cover_conservation_and_bounds():
    # Pure green image
    green_img = np.zeros((128, 128, 3), dtype=np.uint8)
    green_img[:, :, 1] = 180
    green_img[:, :, 0] = 40
    green_img[:, :, 2] = 40
    lc = extract_biophysical_land_cover(green_img, "Forest")
    total = lc["green_ratio"] + lc["built_roof_ratio"] + lc["paved_ratio"] + lc["water_open_ratio"]
    assert abs(total - 1.0) < 1e-3
    assert lc["green_ratio"] >= 0.45


def test_riparian_edge_case_enforces_zero_fsi_buffer():
    water_img = np.zeros((128, 128, 3), dtype=np.uint8)
    water_img[:, :, 2] = 160
    water_img[:, :, 1] = 80
    water_img[:, :, 0] = 30
    for riparian_cls in ("River", "Port"):
        plan = build_image_sustainability_plan(
            predicted_class=riparian_cls,
            confidence_pct=92.0,
            entropy_norm=0.15,
            ood_warning=False,
            anomaly_score=0.5,
            anomaly_level="Normal",
            dae_psnr=30.5,
            rgb_array=water_img,
            orig_width_px=256,
            orig_height_px=256,
            gsd_m_per_px=0.5,
        )
        assert any("RIPARIAN_CRZ_BUFFER" in g for g in plan["edge_cases_and_guardrails"])
        assert plan["site_dimensions_and_scale"]["parcel_footprint_m"] == "128.0 m x 128.0 m"
        if riparian_cls == "River":
            assert plan["zoning_and_engineering_envelope"]["recommended_sustainable_fsi"] == 0.0
            assert plan["zoning_and_engineering_envelope"]["setbacks_m"]["front"] >= 30.0
        else:
            assert plan["zoning_and_engineering_envelope"]["recommended_sustainable_fsi"] <= 1.0
            assert plan["zoning_and_engineering_envelope"]["setbacks_m"]["front"] >= 20.0


def test_ood_and_anomaly_guardrails_trigger_cleanly():
    gray_img = np.full((128, 128, 3), 120, dtype=np.uint8)
    plan = build_image_sustainability_plan(
        predicted_class="DenseResidential",
        confidence_pct=18.5,
        entropy_norm=0.88,
        ood_warning=True,
        anomaly_score=3.4,
        anomaly_level="High Anomaly",
        dae_psnr=27.1,
        rgb_array=gray_img,
        orig_width_px=128,
        orig_height_px=128,
        gsd_m_per_px=1.0,
    )
    guardrails = " ".join(plan["edge_cases_and_guardrails"])
    assert "OUT_OF_DISTRIBUTION_INPUT" in guardrails
    assert "SPATIAL_VAE_ANOMALY" in guardrails
    assert "CRITICAL_IMPERVIOUS_UHI_ALERT" in guardrails
    assert plan["zoning_and_engineering_envelope"]["recommended_rwh_retention_tank_m3"] > 0
    assert plan["zoning_and_engineering_envelope"]["recommended_bioswale_length_m"] > 0


def test_spatial_grid_3d_extraction_and_none_anomaly_guard():
    rgb = np.zeros((128, 128, 3), dtype=np.uint8)
    rgb[:64, :64, :] = [220, 220, 220]   # bright roof quadrant (code 2)
    rgb[64:, 64:, :] = [30, 180, 40]     # green canopy quadrant (code 1)
    residual = np.zeros((128, 128), dtype=np.float32)
    residual[:32, :32] = 0.8

    grid = extract_spatial_grid_3d(rgb, grid_size=16, vae_residual=residual)
    assert grid["grid_size"] == 16
    assert len(grid["land_cover_grid"]) == 16
    assert len(grid["land_cover_grid"][0]) == 16
    assert grid["land_cover_grid"][0][0] == 2
    assert grid["land_cover_grid"][15][15] == 1
    assert grid["anomaly_grid"][0][0] > 0.5
    assert grid["grid_stats"]["source"] == "measured_raster_biophysical"
    assert sum(grid["grid_stats"]["cell_counts"].values()) == 256
    assert grid["grid_stats"]["peak_anomaly_cell"] is not None
    assert grid["grid_stats"]["peak_anomaly_cell"]["score"] > 0.5

    plan = build_image_sustainability_plan(
        predicted_class="Commercial",
        confidence_pct=88.0,
        entropy_norm=0.2,
        ood_warning=False,
        anomaly_score=None,
        anomaly_level=None,
        dae_psnr=30.2,
        rgb_array=rgb,
        orig_width_px=128,
        orig_height_px=128,
        gsd_m_per_px=1.0,
        top2_margin_pct=62.5,
        solar_rooftop_adoption_ratio=0.75,
    )
    assert plan["sustainability_index_score"] > 0
    assert plan["applied_interventions"]["source"] == "user_custom_interventions"
    assert plan["applied_interventions"]["solar_rooftop_adoption_ratio"] == 0.75
    assert len(plan["spatial_reasoning"]) == 5
