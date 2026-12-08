"""
Unit tests for the Sustainable Urban Planning Engine.
"""

import unittest
from backend.sustainability import (
    SustainabilityPlanRequest,
    evaluate_sustainability_plan,
    calculate_tr55_runoff,
)


class TestSustainabilityEngine(unittest.TestCase):
    def setUp(self):
        self.default_plan = SustainabilityPlanRequest(
            ward_name="Shivajinagar Test Ward",
            total_area_hectares=100.0,
            population=25000,
            baseline_green_ratio=0.10,
            baseline_built_roof_ratio=0.40,
            baseline_paved_ratio=0.35,
            target_green_expansion_ratio=0.10,
            cool_roof_adoption_ratio=0.50,
            solar_rooftop_adoption_ratio=0.40,
            permeable_pavement_ratio=0.30,
            rainwater_harvesting_ratio=0.50,
        )

    def test_tr55_runoff_calculation(self):
        # High Curve Number (impervious asphalt CN=92) should yield higher runoff than lower CN (green space CN=60)
        runoff_impervious = calculate_tr55_runoff(722.0, 92.0)
        runoff_green = calculate_tr55_runoff(722.0, 60.0)
        self.assertGreater(runoff_impervious, runoff_green)
        self.assertGreater(runoff_impervious, 0.0)

    def test_plan_evaluation_metrics_positive(self):
        report = evaluate_sustainability_plan(self.default_plan)
        self.assertEqual(report.ward_name, "Shivajinagar Test Ward")
        self.assertGreater(report.sustainability_index_score, 0.0)
        self.assertLessEqual(report.sustainability_index_score, 100.0)
        
        # Environmental metrics
        metrics = report.environmental_metrics
        self.assertGreater(metrics.temperature_reduction_celsius, 0.0)
        self.assertGreater(metrics.annual_stormwater_retained_m3, 0.0)
        self.assertGreater(metrics.annual_clean_solar_kwh, 0.0)
        self.assertGreater(metrics.annual_carbon_offset_tons, 0.0)
        self.assertGreater(metrics.green_space_per_capita_m2, metrics.baseline_green_per_capita_m2)

    def test_humanized_equivalencies(self):
        report = evaluate_sustainability_plan(self.default_plan)
        eq = report.humanized_equivalencies
        self.assertGreater(eq.cars_removed_annually, 0)
        self.assertGreater(eq.households_powered_solar, 0)
        self.assertGreater(eq.olympic_swimming_pools_retained, 0.0)
        self.assertIn("°C", eq.urban_heat_island_relief)
        self.assertTrue(len(report.policy_action_plan) == 3)
        self.assertTrue(len(report.executive_summary) > 50)


    def test_pune_ward_baselines(self):
        from backend.sustainability import get_pune_ward_baselines
        baselines = get_pune_ward_baselines()
        self.assertGreaterEqual(len(baselines), 5)
        first = baselines[0]
        self.assertIn("ward_name", first)
        self.assertIn("baseline_green_ratio", first)
        self.assertIn("recommended_interventions", first)

    def test_zero_intervention_no_runoff_benefit(self):
        baseline_only = SustainabilityPlanRequest(
            ward_name="No-Intervention Ward",
            total_area_hectares=50.0,
            population=10000,
            baseline_green_ratio=0.10,
            baseline_built_roof_ratio=0.40,
            baseline_paved_ratio=0.30,
            target_green_expansion_ratio=0.0,
            cool_roof_adoption_ratio=0.0,
            solar_rooftop_adoption_ratio=0.0,
            permeable_pavement_ratio=0.0,
            rainwater_harvesting_ratio=0.0,
        )
        report = evaluate_sustainability_plan(baseline_only)
        self.assertEqual(report.environmental_metrics.annual_stormwater_retained_m3, 0.0)
        self.assertEqual(report.environmental_metrics.annual_clean_solar_kwh, 0.0)
        self.assertEqual(report.environmental_metrics.temperature_reduction_celsius, 0.0)

    def test_fastapi_endpoints(self):
        from fastapi.testclient import TestClient
        from backend.api import app
        with TestClient(app) as client:
            # Test GET /sustainability/baselines
            resp = client.get("/sustainability/baselines")
            self.assertEqual(resp.status_code, 200)
            data = resp.json()
            self.assertEqual(data["status"], "success")
            self.assertGreaterEqual(len(data["zones"]), 5)

            # Test POST /sustainability/evaluate
            payload = {
                "ward_name": "Test Ward",
                "total_area_hectares": 120.0,
                "population": 35000,
                "baseline_green_ratio": 0.12,
                "baseline_built_roof_ratio": 0.38,
                "baseline_paved_ratio": 0.35,
                "target_green_expansion_ratio": 0.10,
                "cool_roof_adoption_ratio": 0.45,
                "solar_rooftop_adoption_ratio": 0.35,
                "permeable_pavement_ratio": 0.30,
                "rainwater_harvesting_ratio": 0.50
            }
            resp = client.post("/sustainability/evaluate", json=payload)
            self.assertEqual(resp.status_code, 200)
            res_data = resp.json()
            self.assertIn("sustainability_index_score", res_data)
            self.assertIn("humanized_equivalencies", res_data)

            # Test GET /aid/benchmark
            resp = client.get("/aid/benchmark")
            self.assertEqual(resp.status_code, 200)
            bench = resp.json()
            self.assertEqual(bench["status"], "verified")
            self.assertIsNotNone(bench["ddpm"])
            self.assertIsNotNone(bench["cdcgan"])


if __name__ == "__main__":
    unittest.main()
