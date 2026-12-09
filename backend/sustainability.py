"""
Sustainable Urban Planning Engine.

Provides quantitative environmental modeling and humanized municipal recommendations
grounded in established urban climatology, hydrological, and clean energy standards:
  1. Microclimate & Urban Heat Island (UHI) Attenuation (Oke 1982, Akbari et al. 2001)
  2. Stormwater Runoff Infiltration (USDA NRCS TR-55 Curve Number Method)
  3. Urban Carbon Sequestration (IPCC Tier 1 Urban Forest Guidelines)
  4. Rooftop Solar Photovoltaic Potential (NREL PVWatts Standard Model)
  5. Multi-Criteria Municipal Sustainability Index (MSI, 0–100)
"""

import math
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field, model_validator


# ---------------------------------------------------------------------------
# Scientific Constants & Regional Environmental Baselines (Pune/Maharashtra)
# ---------------------------------------------------------------------------
ANNUAL_SOLAR_IRRADIANCE_KWH_M2 = 1850.0   # Global horizontal irradiance for Pune region (kWh/m^2/year)
ANNUAL_RAINFALL_MM = 722.0                # Mean annual rainfall for Pune (mm/year)
GRID_EMISSION_FACTOR_KG_KWH = 0.82        # Central Electricity Authority (CEA) India grid factor (kg CO2/kWh)
TREE_CARBON_SEQUESTRATION_KG_M2_YR = 2.80 # Urban canopy annual CO2 sequestration (kg CO2/m^2/year)
PASSENGER_CAR_ANNUAL_CO2_KG = 4600.0      # Average annual emissions of standard passenger car (kg CO2/year)
HOUSEHOLD_ANNUAL_KWH = 1200.0             # Average urban residential electricity consumption (kWh/household/year)
OLYMPIC_POOL_VOLUME_M3 = 2500.0           # Standard 50m x 25m x 2m Olympic pool volume (m^3)


# ---------------------------------------------------------------------------
# Data Models
# ---------------------------------------------------------------------------
class SustainabilityPlanRequest(BaseModel):
    ward_name: str = Field(default="Shivajinagar / Central Pune Ward", description="Name of the urban ward or planning zone")
    total_area_hectares: float = Field(default=120.0, ge=1.0, le=10000.0, description="Total project or ward area in hectares")
    population: int = Field(default=35000, ge=100, le=2000000, description="Current resident population")
    
    # Baseline land-use ratios (0.0 to 1.0)
    baseline_green_ratio: float = Field(default=0.12, ge=0.0, le=0.9, description="Current green space fraction")
    baseline_built_roof_ratio: float = Field(default=0.38, ge=0.0, le=0.9, description="Current building roof footprint fraction")
    baseline_paved_ratio: float = Field(default=0.35, ge=0.0, le=0.9, description="Current roads, parking, and impervious ground fraction")
    
    # Proposed Interventions (0.0 to 1.0)
    target_green_expansion_ratio: float = Field(default=0.10, ge=0.0, le=0.5, description="Net green space addition fraction")
    cool_roof_adoption_ratio: float = Field(default=0.45, ge=0.0, le=1.0, description="Fraction of roofs converted to high-albedo/cool materials")
    solar_rooftop_adoption_ratio: float = Field(default=0.35, ge=0.0, le=1.0, description="Fraction of suitable roofs fitted with solar PV")
    permeable_pavement_ratio: float = Field(default=0.30, ge=0.0, le=1.0, description="Fraction of paved surfaces converted to permeable paving")
    rainwater_harvesting_ratio: float = Field(default=0.50, ge=0.0, le=1.0, description="Fraction of buildings with operational rainwater capture")

    # Optional Live AI Parcel Audit Context (from 30-class AID Land-Use Classifier & Spatial beta-VAE)
    detected_aid_class: Optional[str] = Field(default=None, description="Live AID land-use class detected by ResNet-18")
    classifier_confidence: Optional[float] = Field(default=None, ge=0.0, le=1.0, description="ResNet-18 softmax confidence")
    vae_anomaly_level: Optional[str] = Field(default=None, description="Spatial beta-VAE anomaly verdict (Typical / Unusual / Highly Anomalous)")
    vae_z_score: Optional[float] = Field(default=None, description="Spatial beta-VAE reconstruction error z-score")

    @model_validator(mode="after")
    def validate_baseline_land_budget(self) -> "SustainabilityPlanRequest":
        total_baseline = (
            self.baseline_green_ratio
            + self.baseline_built_roof_ratio
            + self.baseline_paved_ratio
        )
        if total_baseline > 1.0 + 1e-6:
            raise ValueError(
                f"Baseline land-use fractions cannot exceed 100% (got {total_baseline * 100:.1f}%)."
            )
        return self


class EnvironmentalMetrics(BaseModel):
    temperature_reduction_celsius: float
    annual_stormwater_retained_m3: float
    stormwater_retention_increase_pct: float
    annual_clean_solar_kwh: float
    annual_solar_clean_mwh: float
    annual_carbon_offset_tons: float
    net_carbon_sequestration_tons: float
    avoided_grid_emissions_tons: float
    green_space_per_capita_m2: float
    baseline_green_per_capita_m2: float


class HumanizedEquivalencies(BaseModel):
    cars_removed_annually: int
    households_powered_solar: int
    olympic_swimming_pools_retained: float
    urban_heat_island_relief: str
    per_capita_green_status: str


class PolicyActionItem(BaseModel):
    phase: str
    timeline: str
    title: str
    recommendation: str
    expected_impact: str


class MSIBreakdown(BaseModel):
    thermal_score: float
    water_score: float
    solar_score: float
    green_score: float
    carbon_score: float
    baseline_score: float
    weights: Dict[str, float]


class LandBudgetAudit(BaseModel):
    built_roof_pct: float
    paved_pct: float
    baseline_green_pct: float
    proposed_green_addition_pct: float
    post_intervention_green_pct: float
    unallocated_open_pct: float
    total_impervious_pct: float
    feasible: bool
    feasibility_note: str


class DecisionBasisItem(BaseModel):
    criterion: str
    observed_evidence: str
    benchmark_threshold: str
    scientific_basis: str
    selected_strategy: str
    why_best_for_site: str
    tradeoff_note: str
    sdg_target: str


class SDGAlignmentItem(BaseModel):
    target: str
    title: str
    status: str
    measured_indicator: str
    rationale: str


class ResearchGapNote(BaseModel):
    gap_title: str
    conventional_limitation: str
    urbangenai_improvement: str


class SustainabilityReport(BaseModel):
    ward_name: str
    sustainability_index_score: float
    sustainability_grade: str
    score_improvement_pct: float
    environmental_metrics: EnvironmentalMetrics
    humanized_equivalencies: HumanizedEquivalencies
    policy_action_plan: List[PolicyActionItem]
    executive_summary: str
    msi_breakdown: MSIBreakdown
    land_budget: LandBudgetAudit
    decision_basis: List[DecisionBasisItem]
    sdg11_alignment: List[SDGAlignmentItem]
    research_gap_notes: List[ResearchGapNote]
    ai_audit_summary: Optional[str] = None


# ---------------------------------------------------------------------------
# Scientific Computational Core
# ---------------------------------------------------------------------------
def calculate_tr55_runoff(rainfall_mm: float, curve_number: float) -> float:
    """
    USDA NRCS TR-55 Runoff Equation.
    Returns direct runoff depth in mm.
    """
    # Potential maximum retention S in mm
    s = (25400.0 / max(curve_number, 30.0)) - 254.0
    initial_abstraction = 0.2 * s
    if rainfall_mm <= initial_abstraction:
        return 0.0
    runoff_mm = ((rainfall_mm - initial_abstraction) ** 2) / (rainfall_mm + 0.8 * s)
    return max(0.0, runoff_mm)


def evaluate_sustainability_plan(plan: SustainabilityPlanRequest) -> SustainabilityReport:
    """
    Evaluates proposed urban planning interventions against environmental models.
    """
    total_area_m2 = plan.total_area_hectares * 10000.0
    roof_area_m2 = total_area_m2 * plan.baseline_built_roof_ratio
    paved_area_m2 = total_area_m2 * plan.baseline_paved_ratio
    baseline_green_m2 = total_area_m2 * plan.baseline_green_ratio
    expanded_green_m2 = total_area_m2 * plan.target_green_expansion_ratio
    final_green_m2 = baseline_green_m2 + expanded_green_m2

    # 1. Microclimate & Urban Heat Island (UHI) Attenuation (Oke 1982, Akbari 2001)
    # Cooling delta from green expansion: ~0.062 deg C per 1% absolute canopy addition
    delta_green_pct = plan.target_green_expansion_ratio * 100.0
    delta_t_green = 0.062 * delta_green_pct
    
    # Cooling delta from cool roofs: delta_albedo = 0.72 - 0.18 = 0.54
    # Cooling effect: ~0.038 deg C per 1% roof albedo upgrade
    cool_roof_pct = (plan.cool_roof_adoption_ratio * plan.baseline_built_roof_ratio) * 100.0
    delta_t_roof = 0.038 * cool_roof_pct * 0.54
    
    total_cooling_celsius = round(delta_t_green + delta_t_roof, 2)

    # 2. Hydrology: Stormwater Runoff Infiltration (TR-55 Curve Number Method)
    # Impervious asphalt/roofs CN = 92; Permeable surfaces CN = 68; Green cover CN = 60; Open/unallocated CN = 80
    base_open_ratio = max(0.0, 1.0 - plan.baseline_built_roof_ratio - plan.baseline_paved_ratio - plan.baseline_green_ratio)
    baseline_cn = (
        plan.baseline_built_roof_ratio * 92.0 +
        plan.baseline_paved_ratio * 92.0 +
        plan.baseline_green_ratio * 60.0 +
        base_open_ratio * 80.0
    )

    # Improved Curve Number after permeable pavement, rainwater capture, and green expansion
    paved_remediated = plan.baseline_paved_ratio * plan.permeable_pavement_ratio
    paved_impervious = plan.baseline_paved_ratio * (1.0 - plan.permeable_pavement_ratio)
    roof_remediated = plan.baseline_built_roof_ratio * plan.rainwater_harvesting_ratio
    roof_standard = plan.baseline_built_roof_ratio * (1.0 - plan.rainwater_harvesting_ratio)
    post_green_ratio_cn = min(1.0 - plan.baseline_built_roof_ratio - plan.baseline_paved_ratio, plan.baseline_green_ratio + plan.target_green_expansion_ratio)
    post_open_ratio = max(0.0, 1.0 - plan.baseline_built_roof_ratio - plan.baseline_paved_ratio - post_green_ratio_cn)

    improved_cn = (
        roof_standard * 92.0 +
        roof_remediated * 55.0 +   # Harvested roofs retain significant early rainfall
        paved_impervious * 92.0 +
        paved_remediated * 68.0 +   # Permeable interlocking pavement
        post_green_ratio_cn * 60.0 +
        post_open_ratio * 80.0      # Consistent CN=80 for remaining open land (zero-intervention invariance)
    )

    baseline_runoff_depth_mm = calculate_tr55_runoff(ANNUAL_RAINFALL_MM, baseline_cn)
    improved_runoff_depth_mm = calculate_tr55_runoff(ANNUAL_RAINFALL_MM, improved_cn)

    baseline_runoff_volume_m3 = (baseline_runoff_depth_mm / 1000.0) * total_area_m2
    improved_runoff_volume_m3 = (improved_runoff_depth_mm / 1000.0) * total_area_m2
    annual_retained_m3 = max(0.0, baseline_runoff_volume_m3 - improved_runoff_volume_m3)
    retention_increase_pct = (annual_retained_m3 / baseline_runoff_volume_m3 * 100.0) if baseline_runoff_volume_m3 > 1e-6 else 0.0

    # 3. Carbon Sequestration (IPCC Tier 1 Urban Ecological Guidelines)
    # Additional green canopy sequestering 2.8 kg CO2/m^2/year
    annual_sequestration_kg = expanded_green_m2 * TREE_CARBON_SEQUESTRATION_KG_M2_YR
    annual_sequestration_tons = annual_sequestration_kg / 1000.0

    # 4. Clean Energy: Rooftop Solar Photovoltaic Yield (NREL PVWatts)
    # Effective solar aperture: roof area * solar adoption * 0.75 (shading & layout factor)
    solar_aperture_m2 = roof_area_m2 * plan.solar_rooftop_adoption_ratio * 0.75
    module_efficiency = 0.20   # Standard tier-1 monocrystalline efficiency
    performance_ratio = 0.78   # Inverter, temperature, wiring losses
    annual_solar_kwh = solar_aperture_m2 * ANNUAL_SOLAR_IRRADIANCE_KWH_M2 * module_efficiency * performance_ratio
    annual_solar_mwh = annual_solar_kwh / 1000.0
    avoided_grid_co2_tons = (annual_solar_kwh * GRID_EMISSION_FACTOR_KG_KWH) / 1000.0
    total_carbon_offset_tons = annual_sequestration_tons + avoided_grid_co2_tons

    # 5. Per-Capita Green Accessibility
    baseline_green_per_capita = baseline_green_m2 / max(plan.population, 1)
    final_green_per_capita = final_green_m2 / max(plan.population, 1)

    # Baseline (zero-intervention) state evaluated through the exact same MSI model
    # rather than hardcoded constants: existing canopy contributes ambient
    # evapotranspiration cooling (~0.8 C * baseline_green_ratio), baseline runoff
    # retention vs fully paved asphalt (CN=95), existing carbon sequestration, and zero solar.
    base_cooling = round(0.8 * plan.baseline_green_ratio, 3)
    all_paved_runoff = calculate_tr55_runoff(ANNUAL_RAINFALL_MM, 95.0)
    base_vs_paved_retention = (
        max(0.0, (all_paved_runoff - baseline_runoff_depth_mm) / max(all_paved_runoff, 1e-6)) * 100.0
    )
    base_sequestration_tons = (baseline_green_m2 * TREE_CARBON_SEQUESTRATION_KG_M2_YR) / 1000.0

    def _weighted_msi(cool_c: float, ret_pct: float, solar_ratio: float, green_pc: float, carbon_t: float):
        t_sc = min(100.0, (cool_c / 2.0) * 100.0)
        w_sc = min(100.0, (ret_pct / 45.0) * 100.0)
        e_sc = min(100.0, (solar_ratio / 0.50) * 100.0)
        g_sc = min(100.0, (green_pc / 9.0) * 100.0)
        c_sc = min(100.0, (carbon_t / max(plan.population * 0.15, 10.0)) * 100.0)
        total = round(0.25 * t_sc + 0.25 * w_sc + 0.20 * e_sc + 0.15 * g_sc + 0.15 * c_sc, 1)
        return total, (t_sc, w_sc, e_sc, g_sc, c_sc)

    msi_score, (s_thermal, s_water, s_solar, s_green, s_carbon) = _weighted_msi(
        total_cooling_celsius,
        retention_increase_pct,
        plan.solar_rooftop_adoption_ratio,
        final_green_per_capita,
        total_carbon_offset_tons,
    )
    baseline_score, _ = _weighted_msi(
        base_cooling,
        base_vs_paved_retention,
        0.0,
        baseline_green_per_capita,
        base_sequestration_tons,
    )
    score_improvement_pct = round(((msi_score - baseline_score) / max(baseline_score, 1.0)) * 100.0, 1)

    if msi_score >= 85.0:
        grade = "A (Exemplary Sustainable Zone)"
    elif msi_score >= 70.0:
        grade = "B+ (High Environmental Performance)"
    elif msi_score >= 55.0:
        grade = "B (Moderate Sustainable Standards)"
    elif msi_score >= 40.0:
        grade = "C (Marginal / Requires Retrofit)"
    else:
        grade = "D (Critical Environmental Deficit)"

    # 7. Humanized Equivalencies
    cars_offset = int(total_carbon_offset_tons * 1000.0 / PASSENGER_CAR_ANNUAL_CO2_KG)
    households_solar = int(annual_solar_kwh / HOUSEHOLD_ANNUAL_KWH)
    pools_water = round(annual_retained_m3 / OLYMPIC_POOL_VOLUME_M3, 1)
    
    if total_cooling_celsius >= 1.0:
        uhi_summary = f"Noticeable daytime relief: lowers local heat stress by ~{total_cooling_celsius:.1f}°C during peak summer months."
    else:
        uhi_summary = f"Mild cooling benefit: estimated ~{total_cooling_celsius:.1f}°C temperature reduction across ward parcels."

    if final_green_per_capita >= 9.0:
        green_status = f"Meets WHO standard ({final_green_per_capita:.1f} m²/person vs 9.0 m² recommended threshold)."
    else:
        green_status = f"Approaching target ({final_green_per_capita:.1f} m²/person; deficit of {9.0 - final_green_per_capita:.1f} m² to WHO benchmark)."

    # 8. Phased Policy Action Plan
    policy_plan = [
        PolicyActionItem(
            phase="Phase 1: Immediate Municipal Action",
            timeline="Months 1–6",
            title="Reflective Cool Roof & Albedo Building Code By-Law",
            recommendation=f"Mandate minimum Solar Reflectance Index (SRI) >= 78 for all new municipal, commercial, and multi-family re-roofing projects across {plan.ward_name}.",
            expected_impact=f"Contributes ~{delta_t_roof:.2f}°C toward overall heat attenuation; immediate drop in indoor air conditioning cooling loads by 12–18%."
        ),
        PolicyActionItem(
            phase="Phase 2: Decentralized Infrastructure",
            timeline="Months 7–24",
            title="Permeable Pavement & Stormwater Bio-Swale Retrofits",
            recommendation=f"Convert {plan.permeable_pavement_ratio * 100:.0f}% of parking lots, pedestrian walkways, and alley shoulders to permeable interlocking pavers paired with native vegetation trenches.",
            expected_impact=f"Captures and infiltrates {annual_retained_m3:,.0f} m³ of annual monsoon runoff ({pools_water} Olympic pools), directly alleviating municipal storm sewer surge."
        ),
        PolicyActionItem(
            phase="Phase 3: Clean Energy & Urban Forestry Integration",
            timeline="Years 2–5",
            title="Aggregated Rooftop Solar PV & Native Canopy Corridor",
            recommendation=f"Equip {plan.solar_rooftop_adoption_ratio * 100:.0f}% of viable rooftops with net-metered solar arrays and plant {expanded_green_m2 / 10000.0:.1f} hectares of high-canopy native species along transit corridors.",
            expected_impact=f"Generates {annual_solar_mwh:,.1f} MWh/yr of clean power (supplying {households_solar:,} homes) and offsets {total_carbon_offset_tons:,.0f} metric tons of CO2 annually (equivalent to removing {cars_offset:,} cars)."
        ),
    ]

    exec_summary = (
        f"For {plan.ward_name} ({plan.total_area_hectares:.1f} ha, {plan.population:,} residents), "
        f"the proposed sustainable planning framework achieves a Municipal Sustainability Index of "
        f"{msi_score}/100 (Grade: {grade}), reflecting a +{score_improvement_pct}% improvement over baseline conditions. "
        f"Key environmental returns include a {total_cooling_celsius:.1f}°C local heat island reduction, "
        f"{annual_retained_m3:,.0f} m³ in annual stormwater retention ({pools_water} Olympic pools), "
        f"{annual_solar_mwh:,.1f} MWh/year of clean electricity powering {households_solar:,} households, and "
        f"a net annual carbon offset of {total_carbon_offset_tons:,.0f} tons of CO2 (neutralizing the emissions of {cars_offset:,} vehicles)."
    )

    # 9. Glass-Box Land Budget & Feasibility Audit
    built_roof_pct = round(plan.baseline_built_roof_ratio * 100.0, 1)
    paved_pct = round(plan.baseline_paved_ratio * 100.0, 1)
    baseline_green_pct = round(plan.baseline_green_ratio * 100.0, 1)
    proposed_green_pct = round(plan.target_green_expansion_ratio * 100.0, 1)
    post_green_pct = round(baseline_green_pct + proposed_green_pct, 1)
    total_allocated_pct = round(built_roof_pct + paved_pct + post_green_pct, 1)
    unallocated_open_pct = round(max(0.0, 100.0 - total_allocated_pct), 1)
    impervious_pct = round(built_roof_pct + paved_pct, 1)
    feasible = total_allocated_pct <= 100.0
    if feasible:
        feasibility_note = (
            f"Physically feasible land budget: {built_roof_pct:.1f}% roofs + {paved_pct:.1f}% paved + "
            f"{post_green_pct:.1f}% post-intervention green = {total_allocated_pct:.1f}% "
            f"({unallocated_open_pct:.1f}% remaining semi-open/transition parcel buffer)."
        )
    else:
        overage = round(total_allocated_pct - 100.0, 1)
        feasibility_note = (
            f"Land-budget constraint exceeded by {overage:.1f}% ({total_allocated_pct:.1f}% > 100%): "
            f"green expansion requires converting {overage:.1f}% of existing paved/impervious surface "
            f"(e.g., road-diet pocket parks) rather than relying solely on open land."
        )

    # 10. Glass-Box Decision Provenance ("On what basis & why this is best for this site")
    ai_audit_summary = None
    if plan.detected_aid_class:
        conf_str = f"{plan.classifier_confidence * 100:.1f}%" if plan.classifier_confidence is not None else "N/A"
        vae_str = (
            f"Spatial beta-VAE anomaly verdict: {plan.vae_anomaly_level} (z = {plan.vae_z_score:+.2f})"
            if plan.vae_anomaly_level and plan.vae_z_score is not None
            else "Spatial beta-VAE check not attached"
        )
        ai_audit_summary = (
            f"Live AID Vision Audit: ResNet-18 30-class classifier identified '{plan.detected_aid_class}' "
            f"({conf_str} confidence); {vae_str}."
        )

    site_density_mode = (
        "Vertical & Retrofit-First Compact Urbanization (high existing imperviousness)"
        if impervious_pct >= 60.0
        else "Balanced Infill & Green-Corridor Preservation"
    )
    decision_basis = [
        DecisionBasisItem(
            criterion="1. Thermal & Urban Heat Island Mitigation",
            observed_evidence=(
                f"Impervious surface coverage is {impervious_pct:.1f}% ({built_roof_pct:.1f}% roofs, "
                f"{paved_pct:.1f}% paved) with {baseline_green_pct:.1f}% baseline canopy."
            ),
            benchmark_threshold="Target >= 1.0°C UHI attenuation; Oke (1982) & Akbari (2001) albedo/canopy coefficients.",
            scientific_basis="Oke (1982) urban canyon energetics & Akbari et al. (2001) cool-roof reflectance (delta albedo 0.54).",
            selected_strategy=(
                f"Deploy SRI >= 78 cool roofs on {plan.cool_roof_adoption_ratio * 100:.0f}% of roofs "
                f"(-{delta_t_roof:.2f}°C) + {proposed_green_pct:.1f}% canopy expansion (-{delta_t_green:.2f}°C)."
            ),
            why_best_for_site=(
                f"Prioritizes {site_density_mode}: because {built_roof_pct:.1f}% of land is already roofed, "
                f"upgrading roof albedo delivers immediate daytime cooling without displacing housing or requiring scarce open land."
            ),
            tradeoff_note="Cool roofs and solar PV compete for roof area if not co-mounted; bifacial/elevated PV over reflective membranes preserves both benefits.",
            sdg_target="SDG 11.6 & 11.b",
        ),
        DecisionBasisItem(
            criterion="2. Monsoon Stormwater & Flood Resilience",
            observed_evidence=(
                f"Baseline Curve Number CN = {baseline_cn:.1f} under {ANNUAL_RAINFALL_MM:.0f} mm/yr Pune rainfall "
                f"yields {baseline_runoff_depth_mm:.1f} mm/yr direct runoff ({baseline_runoff_volume_m3:,.0f} m³/yr)."
            ),
            benchmark_threshold="USDA NRCS TR-55 Curve Number reduction; target >= 20% runoff volume retention.",
            scientific_basis="USDA NRCS TR-55 hydrological runoff equation with CN 92 (impervious) -> CN 68 (permeable) / CN 55 (harvested).",
            selected_strategy=(
                f"Convert {plan.permeable_pavement_ratio * 100:.0f}% of paved surfaces to permeable pavers + "
                f"{plan.rainwater_harvesting_ratio * 100:.0f}% rooftop rainwater harvesting -> CN drops to {improved_cn:.1f}."
            ),
            why_best_for_site=(
                f"Retains {annual_retained_m3:,.0f} m³/yr (+{retention_increase_pct:.1f}%, {pools_water} Olympic pools) on-site, "
                f"preventing peak monsoon surcharge on downstream municipal storm drains without costly culvert excavation."
            ),
            tradeoff_note="Permeable pavements require periodic vacuum maintenance to prevent silt clogging during heavy monsoon sediment loads.",
            sdg_target="SDG 11.5 & 11.b",
        ),
        DecisionBasisItem(
            criterion="3. Clean Energy & Decarbonization",
            observed_evidence=(
                f"Viable roof footprint = {roof_area_m2 / 10000.0:.1f} ha across {plan.population:,} residents; "
                f"CEA India grid emission factor = {GRID_EMISSION_FACTOR_KG_KWH:.2f} kg CO2/kWh."
            ),
            benchmark_threshold="NREL PVWatts (1,850 kWh/m²/yr Pune GHI, 20% module eff., 0.78 PR) & IPCC Tier 1 (2.8 kg CO2/m²/yr).",
            scientific_basis="NREL PVWatts solar aperture yield + IPCC Tier 1 urban tree carbon sequestration.",
            selected_strategy=(
                f"Solar PV on {plan.solar_rooftop_adoption_ratio * 100:.0f}% of roofs ({annual_solar_mwh:,.1f} MWh/yr) "
                f"+ {expanded_green_m2 / 10000.0:.1f} ha native canopy ({annual_sequestration_tons:.1f} t CO2/yr)."
            ),
            why_best_for_site=(
                f"Avoided grid emissions ({avoided_grid_co2_tons:,.1f} t CO2/yr) exceed biological sequestration "
                f"({annual_sequestration_tons:,.1f} t CO2/yr), making rooftop solar the highest-leverage decarbonization "
                f"action while canopy handles local shade and biodiversity."
            ),
            tradeoff_note="Requires net-metering feeder capacity and structural roof audits for older multi-family buildings.",
            sdg_target="SDG 11.6 & SDG 7.2",
        ),
        DecisionBasisItem(
            criterion="4. Equitable Green Access & Land-Use Integrity",
            observed_evidence=(
                f"Baseline green space = {baseline_green_per_capita:.2f} m²/person -> post-plan = "
                f"{final_green_per_capita:.2f} m²/person."
                + (f" Live AI Audit: {ai_audit_summary}" if ai_audit_summary else "")
            ),
            benchmark_threshold="WHO (2012) minimum recommendation: 9.0 m² accessible green space per capita.",
            scientific_basis="WHO urban green space health equity benchmark + ResNet-18 30-class AID probe (96.73%) & Spatial beta-VAE anomaly gating.",
            selected_strategy=(
                f"Expand green cover by +{proposed_green_pct:.1f}% ({expanded_green_m2 / 10000.0:.1f} ha) along transit corridors "
                f"and flag anomalous/atypical parcels via VAE z-score before zoning approval."
            ),
            why_best_for_site=(
                "Prevents blind horizontal sprawl by verifying parcel land-use consistency first and concentrating new canopy "
                "where per-capita deficit is highest."
            ),
            tradeoff_note="In dense wards, achieving 9.0 m²/person purely at grade may require pocket parks, schoolyard sharing, and vertical greening.",
            sdg_target="SDG 11.3 & 11.7",
        ),
    ]

    # 11. UN SDG 11 Alignment Scorecard
    sdg11_alignment = [
        SDGAlignmentItem(
            target="SDG 11.3",
            title="Inclusive & Sustainable Urbanization",
            status="Aligned" if feasible else "Constraint Warning",
            measured_indicator=f"{total_allocated_pct:.1f}% land budget · MSI {msi_score}/100",
            rationale="Audits parcel capacity and imperviousness before recommending infill or green-corridor retrofits.",
        ),
        SDGAlignmentItem(
            target="SDG 11.6",
            title="Reduce Environmental Impact of Cities",
            status="High Impact" if total_carbon_offset_tons >= 500 else "Moderate Impact",
            measured_indicator=f"{total_carbon_offset_tons:,.0f} t CO2/yr offset · -{total_cooling_celsius:.2f}°C UHI",
            rationale="Combines NREL rooftop solar decarbonization with Oke/Akbari microclimate heat attenuation.",
        ),
        SDGAlignmentItem(
            target="SDG 11.7",
            title="Safe, Inclusive Green & Public Spaces",
            status="Meets WHO" if final_green_per_capita >= 9.0 else "Closing Deficit",
            measured_indicator=f"{final_green_per_capita:.1f} m²/person (from {baseline_green_per_capita:.1f} m²)",
            rationale=green_status,
        ),
        SDGAlignmentItem(
            target="SDG 11.b",
            title="Climate & Disaster Resilience",
            status="Resilient" if retention_increase_pct >= 20.0 else "Partial",
            measured_indicator=f"+{retention_increase_pct:.1f}% stormwater retained ({pools_water} pools)",
            rationale="Lowers USDA TR-55 Curve Number to mitigate urban monsoon flash-flooding.",
        ),
    ]

    # 12. Research Gap Contributions (Grounded in XGeoAI & SDG 11 DSS Literature)
    research_gap_notes = [
        ResearchGapNote(
            gap_title="1. Black-Box vs. Policy Accountability (Ante-Hoc Glass-Box Provenance)",
            conventional_limitation="Conventional deep-learning DSS rely on opaque predictions or post-hoc approximations (SHAP/LIME) that municipal planners cannot audit for legally binding zoning decisions.",
            urbangenai_improvement="Every recommendation in UrbanGenAI is paired with its exact triggering measurement, physical equation (Oke, TR-55, PVWatts, IPCC), and weighted MSI sub-scores.",
        ),
        ResearchGapNote(
            gap_title="2. Single-Metric Optimization vs. Multi-Objective Trade-Offs",
            conventional_limitation="Existing urban tools often optimize a single indicator (e.g., traffic or solar) while hiding conflicts with green space, drainage, or land availability.",
            urbangenai_improvement="Explicitly surfaces land-budget feasibility (100% cap check), roof competition (cool roof vs. solar PV), and balanced 5-pillar SDG 11 trade-offs.",
        ),
        ResearchGapNote(
            gap_title="3. Technical Metrics vs. Human-Centred Participatory Explanations",
            conventional_limitation="Raw model outputs (CN, PSNR, KL z-score, kWh) alienate non-technical civic stakeholders and residents.",
            urbangenai_improvement="Translates physical outputs into civic equivalencies (cars removed, homes powered, Olympic pools retained) alongside advisory text and anomaly flags for human-in-the-loop review.",
        ),
    ]

    return SustainabilityReport(
        ward_name=plan.ward_name,
        sustainability_index_score=msi_score,
        sustainability_grade=grade,
        score_improvement_pct=score_improvement_pct,
        environmental_metrics=EnvironmentalMetrics(
            temperature_reduction_celsius=total_cooling_celsius,
            annual_stormwater_retained_m3=round(annual_retained_m3, 1),
            stormwater_retention_increase_pct=round(retention_increase_pct, 1),
            annual_clean_solar_kwh=round(annual_solar_kwh, 1),
            annual_solar_clean_mwh=round(annual_solar_mwh, 2),
            annual_carbon_offset_tons=round(total_carbon_offset_tons, 1),
            net_carbon_sequestration_tons=round(annual_sequestration_tons, 1),
            avoided_grid_emissions_tons=round(avoided_grid_co2_tons, 1),
            green_space_per_capita_m2=round(final_green_per_capita, 2),
            baseline_green_per_capita_m2=round(baseline_green_per_capita, 2),
        ),
        humanized_equivalencies=HumanizedEquivalencies(
            cars_removed_annually=cars_offset,
            households_powered_solar=households_solar,
            olympic_swimming_pools_retained=pools_water,
            urban_heat_island_relief=uhi_summary,
            per_capita_green_status=green_status,
        ),
        policy_action_plan=policy_plan,
        executive_summary=exec_summary,
        msi_breakdown=MSIBreakdown(
            thermal_score=round(s_thermal, 1),
            water_score=round(s_water, 1),
            solar_score=round(s_solar, 1),
            green_score=round(s_green, 1),
            carbon_score=round(s_carbon, 1),
            baseline_score=baseline_score,
            weights={"thermal": 0.25, "water": 0.25, "solar": 0.20, "green": 0.15, "carbon": 0.15},
        ),
        land_budget=LandBudgetAudit(
            built_roof_pct=built_roof_pct,
            paved_pct=paved_pct,
            baseline_green_pct=baseline_green_pct,
            proposed_green_addition_pct=proposed_green_pct,
            post_intervention_green_pct=post_green_pct,
            unallocated_open_pct=unallocated_open_pct,
            total_impervious_pct=impervious_pct,
            feasible=feasible,
            feasibility_note=feasibility_note,
        ),
        decision_basis=decision_basis,
        sdg11_alignment=sdg11_alignment,
        research_gap_notes=research_gap_notes,
        ai_audit_summary=ai_audit_summary,
    )


def get_pune_ward_baselines() -> List[Dict[str, Any]]:
    """
    Returns realistic baseline configurations calibrated from Pune GIS land-use
    and demographic census surveys across distinctive urban zones.
    """
    return [
        {
            "ward_name": "Shivajinagar / Central Pune Ward",
            "zone_type": "High-Density Commercial & Institutional Core",
            "total_area_hectares": 120.0,
            "population": 35000,
            "baseline_green_ratio": 0.12,
            "baseline_built_roof_ratio": 0.38,
            "baseline_paved_ratio": 0.35,
            "recommended_interventions": {
                "target_green_expansion_ratio": 0.10,
                "cool_roof_adoption_ratio": 0.45,
                "solar_rooftop_adoption_ratio": 0.35,
                "permeable_pavement_ratio": 0.30,
                "rainwater_harvesting_ratio": 0.50,
            },
            "context_notes": "High daytime pedestrian footfall and transit hub density; severe asphalt heat trapping during pre-monsoon summer."
        },
        {
            "ward_name": "Kothrud Urban Residential Ward",
            "zone_type": "Dense Multi-Family Residential Zone",
            "total_area_hectares": 180.0,
            "population": 48000,
            "baseline_green_ratio": 0.16,
            "baseline_built_roof_ratio": 0.42,
            "baseline_paved_ratio": 0.28,
            "recommended_interventions": {
                "target_green_expansion_ratio": 0.08,
                "cool_roof_adoption_ratio": 0.50,
                "solar_rooftop_adoption_ratio": 0.40,
                "permeable_pavement_ratio": 0.25,
                "rainwater_harvesting_ratio": 0.60,
            },
            "context_notes": "Strong residential society presence; ideal for rooftop solar cooperatives and residential rainwater percolation pits."
        },
        {
            "ward_name": "Hinjewadi Tech Corridor",
            "zone_type": "IT Park & Commercial Campus Corridor",
            "total_area_hectares": 250.0,
            "population": 28000,
            "baseline_green_ratio": 0.14,
            "baseline_built_roof_ratio": 0.35,
            "baseline_paved_ratio": 0.40,
            "recommended_interventions": {
                "target_green_expansion_ratio": 0.12,
                "cool_roof_adoption_ratio": 0.60,
                "solar_rooftop_adoption_ratio": 0.55,
                "permeable_pavement_ratio": 0.45,
                "rainwater_harvesting_ratio": 0.70,
            },
            "context_notes": "Large flat commercial rooftops suitable for high-yield solar PV arrays; expansive parking lots suitable for permeable paver conversion."
        },
        {
            "ward_name": "Hadapsar Mixed Industrial & Residential",
            "zone_type": "Industrial Edge & Rapid Urban Expansion",
            "total_area_hectares": 210.0,
            "population": 42000,
            "baseline_green_ratio": 0.10,
            "baseline_built_roof_ratio": 0.45,
            "baseline_paved_ratio": 0.36,
            "recommended_interventions": {
                "target_green_expansion_ratio": 0.14,
                "cool_roof_adoption_ratio": 0.40,
                "solar_rooftop_adoption_ratio": 0.30,
                "permeable_pavement_ratio": 0.35,
                "rainwater_harvesting_ratio": 0.45,
            },
            "context_notes": "High industrial heat and stormwater runoff; buffer green canopy belts and industrial cool roof coatings yield major cooling returns."
        },
        {
            "ward_name": "Viman Nagar Commercial & Transit Sector",
            "zone_type": "Airport & Transit-Adjacent Mixed Commercial",
            "total_area_hectares": 140.0,
            "population": 32000,
            "baseline_green_ratio": 0.11,
            "baseline_built_roof_ratio": 0.40,
            "baseline_paved_ratio": 0.38,
            "recommended_interventions": {
                "target_green_expansion_ratio": 0.09,
                "cool_roof_adoption_ratio": 0.50,
                "solar_rooftop_adoption_ratio": 0.45,
                "permeable_pavement_ratio": 0.30,
                "rainwater_harvesting_ratio": 0.55,
            },
            "context_notes": "Significant impermeable commercial plazas; bio-swales and cool roof retrofits significantly reduce stormwater flooding risks."
        }
    ]


# ---------------------------------------------------------------------------
# Image-Grounded Spatial Dimensions, Biophysical Land-Cover & Edge-Case Engine
# ---------------------------------------------------------------------------
WHAT_IS_SUSTAINABLE_PLANNING: Dict[str, Any] = {
    "definition": (
        "Sustainable urban planning balances compact human development (Transit-Oriented "
        "Development & optimized Floor Space Index) with ecological carrying capacity: "
        "maintaining >= 9 m^2/person of accessible green canopy (WHO benchmark), absorbing "
        "peak monsoon runoff on-site via Sponge City permeable surfaces (USDA TR-55), "
        "attenuating Urban Heat Island (UHI) thermal load via cool roofs and shade trees, "
        "and generating clean decentralized rooftop solar power."
    ),
    "pillars": [
        {
            "pillar": "1. Compact Transit-Oriented Density (FSI / FAR)",
            "target": "FSI 1.8–2.4 along transit spines; 0.1–0.2 in conservation zones",
            "rationale": "Prevents horizontal sprawl while concentrating footfall within 500–800 m of public transit."
        },
        {
            "pillar": "2. Sponge City Hydrology (Stormwater Retention)",
            "target": "Capture >= 50 mm/hr design storm runoff on-site via bioswales & permeable paving",
            "rationale": "Lowers NRCS Curve Number (CN 92 -> 55–68), preventing urban flash floods and recharging groundwater."
        },
        {
            "pillar": "3. Microclimate & Urban Heat Island (UHI) Relief",
            "target": "Minimum 20–30% canopy cover + SRI >= 78 cool roofs",
            "rationale": "Reduces peak ambient surface temperature by 1.0–2.5 deg C through evapotranspiration and high solar albedo."
        },
        {
            "pillar": "4. Net-Zero Clean Energy & Low-Carbon Compute",
            "target": "Rooftop solar PV (0.15 kWp/m^2) + local edge AI execution",
            "rationale": "Offsets 0.82 kg CO2e/kWh of grid electricity while keeping digital planning infrastructure sovereign and energy-frugal."
        },
    ],
}

# Domain-calibrated class priors for the 30 AID aerial land-use classes
# Maps class -> (zone_category, base_fsi, max_fsi, max_ground_coverage_pct, max_height_m,
#                front_setback_m, side_setback_m, rear_setback_m, min_road_width_m,
#                pop_density_per_ha, edge_case_tag, target_sustainable_class)
AID_ZONING_PRIORS: Dict[str, Dict[str, Any]] = {
    "DenseResidential": {
        "zone_category": "High-Density Residential / TOD Retrofit Zone",
        "base_fsi": 1.1, "max_fsi": 2.4, "max_coverage_pct": 45.0, "max_height_m": 24.0,
        "setbacks_m": {"front": 6.0, "side": 3.0, "rear": 4.5}, "min_road_width_m": 12.0,
        "pop_per_ha": 380, "edge_case": "HIGH_IMPERVIOUS_UHI", "target_scenario": "MediumResidential",
    },
    "MediumResidential": {
        "zone_category": "Medium-Density Mixed Residential Zone",
        "base_fsi": 1.1, "max_fsi": 1.8, "max_coverage_pct": 40.0, "max_height_m": 18.0,
        "setbacks_m": {"front": 4.5, "side": 3.0, "rear": 3.0}, "min_road_width_m": 9.0,
        "pop_per_ha": 240, "edge_case": "NONE", "target_scenario": "Park",
    },
    "SparseResidential": {
        "zone_category": "Low-Density Eco-Residential Zone",
        "base_fsi": 0.8, "max_fsi": 1.2, "max_coverage_pct": 30.0, "max_height_m": 12.0,
        "setbacks_m": {"front": 4.5, "side": 3.0, "rear": 3.0}, "min_road_width_m": 9.0,
        "pop_per_ha": 90, "edge_case": "NONE", "target_scenario": "Park",
    },
    "Commercial": {
        "zone_category": "Commercial Business & Transit Corridor",
        "base_fsi": 1.5, "max_fsi": 2.5, "max_coverage_pct": 40.0, "max_height_m": 36.0,
        "setbacks_m": {"front": 9.0, "side": 6.0, "rear": 6.0}, "min_road_width_m": 18.0,
        "pop_per_ha": 300, "edge_case": "HIGH_IMPERVIOUS_UHI", "target_scenario": "Square",
    },
    "Industrial": {
        "zone_category": "Industrial & Logistics Buffer Zone",
        "base_fsi": 1.0, "max_fsi": 1.5, "max_coverage_pct": 45.0, "max_height_m": 18.0,
        "setbacks_m": {"front": 9.0, "side": 6.0, "rear": 6.0}, "min_road_width_m": 18.0,
        "pop_per_ha": 120, "edge_case": "INDUSTRIAL_BUFFER_MANDATE", "target_scenario": "Park",
    },
    "Parking": {
        "zone_category": "Surface Parking / Permeable Mobility Hub",
        "base_fsi": 0.5, "max_fsi": 1.5, "max_coverage_pct": 35.0, "max_height_m": 15.0,
        "setbacks_m": {"front": 6.0, "side": 4.5, "rear": 4.5}, "min_road_width_m": 12.0,
        "pop_per_ha": 80, "edge_case": "HIGH_IMPERVIOUS_UHI", "target_scenario": "Park",
    },
    "River": {
        "zone_category": "Riparian Floodplain & Blue-Green Corridor",
        "base_fsi": 0.0, "max_fsi": 0.0, "max_coverage_pct": 0.0, "max_height_m": 0.0,
        "setbacks_m": {"front": 30.0, "side": 15.0, "rear": 30.0}, "min_road_width_m": 9.0,
        "pop_per_ha": 25, "edge_case": "RIPARIAN_NO_BUILD_BUFFER", "target_scenario": "Park",
    },
    "Beach": {
        "zone_category": "Coastal Regulation Zone (CRZ) Conservation",
        "base_fsi": 0.0, "max_fsi": 0.0, "max_coverage_pct": 0.0, "max_height_m": 0.0,
        "setbacks_m": {"front": 50.0, "side": 25.0, "rear": 50.0}, "min_road_width_m": 9.0,
        "pop_per_ha": 20, "edge_case": "RIPARIAN_NO_BUILD_BUFFER", "target_scenario": "Park",
    },
    "Pond": {
        "zone_category": "Urban Wetland & Stormwater Retention Basin",
        "base_fsi": 0.0, "max_fsi": 0.0, "max_coverage_pct": 0.0, "max_height_m": 0.0,
        "setbacks_m": {"front": 15.0, "side": 15.0, "rear": 15.0}, "min_road_width_m": 9.0,
        "pop_per_ha": 25, "edge_case": "RIPARIAN_NO_BUILD_BUFFER", "target_scenario": "Park",
    },
    "Port": {
        "zone_category": "Maritime Port & Coastal Logistics Buffer Zone",
        "base_fsi": 0.5, "max_fsi": 1.0, "max_coverage_pct": 25.0, "max_height_m": 12.0,
        "setbacks_m": {"front": 20.0, "side": 10.0, "rear": 15.0}, "min_road_width_m": 15.0,
        "pop_per_ha": 60, "edge_case": "RIPARIAN_NO_BUILD_BUFFER", "target_scenario": "Park",
    },
    "Forest": {
        "zone_category": "Ecological Green Belt & Carbon Sink",
        "base_fsi": 0.0, "max_fsi": 0.1, "max_coverage_pct": 5.0, "max_height_m": 6.0,
        "setbacks_m": {"front": 15.0, "side": 15.0, "rear": 15.0}, "min_road_width_m": 6.0,
        "pop_per_ha": 15, "edge_case": "CONSERVATION_NO_ENCROACHMENT", "target_scenario": "Forest",
    },
    "Park": {
        "zone_category": "Recreational Urban Park & Sponge Sink",
        "base_fsi": 0.05, "max_fsi": 0.15, "max_coverage_pct": 8.0, "max_height_m": 6.0,
        "setbacks_m": {"front": 10.0, "side": 6.0, "rear": 6.0}, "min_road_width_m": 9.0,
        "pop_per_ha": 40, "edge_case": "CONSERVATION_NO_ENCROACHMENT", "target_scenario": "Park",
    },
    "Farmland": {
        "zone_category": "Peri-Urban Agricultural & Food Security Belt",
        "base_fsi": 0.05, "max_fsi": 0.2, "max_coverage_pct": 10.0, "max_height_m": 7.5,
        "setbacks_m": {"front": 10.0, "side": 6.0, "rear": 6.0}, "min_road_width_m": 9.0,
        "pop_per_ha": 35, "edge_case": "CONSERVATION_NO_ENCROACHMENT", "target_scenario": "Park",
    },
    "Meadow": {
        "zone_category": "Open Grassland & Groundwater Recharge Zone",
        "base_fsi": 0.05, "max_fsi": 0.15, "max_coverage_pct": 8.0, "max_height_m": 6.0,
        "setbacks_m": {"front": 10.0, "side": 6.0, "rear": 6.0}, "min_road_width_m": 9.0,
        "pop_per_ha": 30, "edge_case": "CONSERVATION_NO_ENCROACHMENT", "target_scenario": "Park",
    },
    "Mountain": {
        "zone_category": "Steep Slope & Watershed Conservation Zone",
        "base_fsi": 0.0, "max_fsi": 0.1, "max_coverage_pct": 5.0, "max_height_m": 6.0,
        "setbacks_m": {"front": 15.0, "side": 15.0, "rear": 15.0}, "min_road_width_m": 6.0,
        "pop_per_ha": 15, "edge_case": "CONSERVATION_NO_ENCROACHMENT", "target_scenario": "Park",
    },
    "BareLand": {
        "zone_category": "Open Undeveloped Land — Compact Infill Zone",
        "base_fsi": 0.6, "max_fsi": 1.5, "max_coverage_pct": 35.0, "max_height_m": 15.0,
        "setbacks_m": {"front": 6.0, "side": 3.0, "rear": 4.5}, "min_road_width_m": 12.0,
        "pop_per_ha": 140, "edge_case": "NONE", "target_scenario": "MediumResidential",
    },
    "Desert": {
        "zone_category": "Arid Fringe — Xeriscape & Solar Microgrid Zone",
        "base_fsi": 0.4, "max_fsi": 1.2, "max_coverage_pct": 30.0, "max_height_m": 12.0,
        "setbacks_m": {"front": 6.0, "side": 4.5, "rear": 4.5}, "min_road_width_m": 12.0,
        "pop_per_ha": 80, "edge_case": "HIGH_IMPERVIOUS_UHI", "target_scenario": "MediumResidential",
    },
    "Center": {
        "zone_category": "High-Activity Civic & Commercial Core",
        "base_fsi": 1.5, "max_fsi": 2.4, "max_coverage_pct": 42.0, "max_height_m": 30.0,
        "setbacks_m": {"front": 9.0, "side": 6.0, "rear": 6.0}, "min_road_width_m": 18.0,
        "pop_per_ha": 320, "edge_case": "HIGH_IMPERVIOUS_UHI", "target_scenario": "Square",
    },
    "Airport": {
        "zone_category": "Aviation Noise & Safety Clearance Zone",
        "base_fsi": 0.4, "max_fsi": 0.8, "max_coverage_pct": 25.0, "max_height_m": 12.0,
        "setbacks_m": {"front": 15.0, "side": 10.0, "rear": 15.0}, "min_road_width_m": 18.0,
        "pop_per_ha": 40, "edge_case": "INDUSTRIAL_BUFFER_MANDATE", "target_scenario": "Park",
    },
    "RailwayStation": {
        "zone_category": "Multi-Modal Transit Hub & TOD Node",
        "base_fsi": 1.5, "max_fsi": 2.5, "max_coverage_pct": 40.0, "max_height_m": 24.0,
        "setbacks_m": {"front": 9.0, "side": 6.0, "rear": 6.0}, "min_road_width_m": 18.0,
        "pop_per_ha": 280, "edge_case": "HIGH_IMPERVIOUS_UHI", "target_scenario": "Square",
    },
    "StorageTanks": {
        "zone_category": "Hazardous Utility & Industrial Safety Buffer",
        "base_fsi": 0.3, "max_fsi": 0.6, "max_coverage_pct": 20.0, "max_height_m": 12.0,
        "setbacks_m": {"front": 20.0, "side": 15.0, "rear": 15.0}, "min_road_width_m": 15.0,
        "pop_per_ha": 20, "edge_case": "INDUSTRIAL_BUFFER_MANDATE", "target_scenario": "Park",
    },
    "Viaduct": {
        "zone_category": "Elevated Transit Corridor & Green Underpass",
        "base_fsi": 0.5, "max_fsi": 1.2, "max_coverage_pct": 30.0, "max_height_m": 15.0,
        "setbacks_m": {"front": 9.0, "side": 6.0, "rear": 6.0}, "min_road_width_m": 18.0,
        "pop_per_ha": 100, "edge_case": "HIGH_IMPERVIOUS_UHI", "target_scenario": "Park",
    },
    "Bridge": {
        "zone_category": "River Crossing & Riparian Approach Buffer",
        "base_fsi": 0.0, "max_fsi": 0.2, "max_coverage_pct": 10.0, "max_height_m": 9.0,
        "setbacks_m": {"front": 25.0, "side": 15.0, "rear": 20.0}, "min_road_width_m": 15.0,
        "pop_per_ha": 30, "edge_case": "RIPARIAN_NO_BUILD_BUFFER", "target_scenario": "Park",
    },
    "Stadium": {
        "zone_category": "Civic Assembly & Permeable Plaza Precinct",
        "base_fsi": 1.0, "max_fsi": 1.8, "max_coverage_pct": 38.0, "max_height_m": 24.0,
        "setbacks_m": {"front": 12.0, "side": 9.0, "rear": 9.0}, "min_road_width_m": 18.0,
        "pop_per_ha": 150, "edge_case": "HIGH_IMPERVIOUS_UHI", "target_scenario": "Park",
    },
    "School": {
        "zone_category": "Institutional Campus & Shade Corridor",
        "base_fsi": 0.8, "max_fsi": 1.6, "max_coverage_pct": 35.0, "max_height_m": 18.0,
        "setbacks_m": {"front": 6.0, "side": 4.5, "rear": 4.5}, "min_road_width_m": 12.0,
        "pop_per_ha": 180, "edge_case": "NONE", "target_scenario": "Park",
    },
    "Church": {
        "zone_category": "Heritage Civic & Landscaped Courtyard Precinct",
        "base_fsi": 0.6, "max_fsi": 1.2, "max_coverage_pct": 30.0, "max_height_m": 15.0,
        "setbacks_m": {"front": 6.0, "side": 4.5, "rear": 4.5}, "min_road_width_m": 12.0,
        "pop_per_ha": 120, "edge_case": "NONE", "target_scenario": "Square",
    },
    "Square": {
        "zone_category": "Public Plaza & Permeable Civic Commons",
        "base_fsi": 0.2, "max_fsi": 0.5, "max_coverage_pct": 15.0, "max_height_m": 9.0,
        "setbacks_m": {"front": 6.0, "side": 4.5, "rear": 4.5}, "min_road_width_m": 12.0,
        "pop_per_ha": 100, "edge_case": "NONE", "target_scenario": "Park",
    },
    "Playground": {
        "zone_category": "Open Recreation & Permeable Community Ground",
        "base_fsi": 0.05, "max_fsi": 0.15, "max_coverage_pct": 8.0, "max_height_m": 6.0,
        "setbacks_m": {"front": 6.0, "side": 4.5, "rear": 4.5}, "min_road_width_m": 9.0,
        "pop_per_ha": 50, "edge_case": "CONSERVATION_NO_ENCROACHMENT", "target_scenario": "Park",
    },
    "BaseballField": {
        "zone_category": "Sports Turf & Stormwater Detention Field",
        "base_fsi": 0.05, "max_fsi": 0.15, "max_coverage_pct": 8.0, "max_height_m": 6.0,
        "setbacks_m": {"front": 6.0, "side": 4.5, "rear": 4.5}, "min_road_width_m": 9.0,
        "pop_per_ha": 40, "edge_case": "CONSERVATION_NO_ENCROACHMENT", "target_scenario": "Park",
    },
    "Resort": {
        "zone_category": "Eco-Hospitality & Low-Density Green Precinct",
        "base_fsi": 0.4, "max_fsi": 0.8, "max_coverage_pct": 25.0, "max_height_m": 12.0,
        "setbacks_m": {"front": 9.0, "side": 6.0, "rear": 6.0}, "min_road_width_m": 12.0,
        "pop_per_ha": 70, "edge_case": "NONE", "target_scenario": "Park",
    },
}

DEFAULT_ZONING_PRIOR: Dict[str, Any] = {
    "zone_category": "Mixed Urban / Infrastructure Parcel",
    "base_fsi": 1.1, "max_fsi": 1.8, "max_coverage_pct": 40.0, "max_height_m": 18.0,
    "setbacks_m": {"front": 6.0, "side": 3.0, "rear": 4.5}, "min_road_width_m": 12.0,
    "pop_per_ha": 180, "edge_case": "NONE", "target_scenario": "Park",
}


def _compute_biophysical_masks(arr: Any) -> tuple[Any, Any, Any, Any, Any]:
    """Compute pixel-level green, water, roof, paved masks and brightness from normalized [0, 1] RGB."""
    import numpy as np

    r, g, b = arr[:, :, 0], arr[:, :, 1], arr[:, :, 2]
    exg = 2.0 * g - r - b
    brightness = (r + g + b) / 3.0
    max_c = np.maximum(np.maximum(r, g), b)
    min_c = np.minimum(np.minimum(r, g), b)
    saturation = np.where(max_c > 1e-5, (max_c - min_c) / np.maximum(max_c, 1e-5), 0.0)

    green_mask = (exg > 0.05) & (g > r) & (g > 0.12)
    water_mask = (~green_mask) & ((b > r + 0.04) & (brightness < 0.55))
    remaining = ~(green_mask | water_mask)
    roof_mask = remaining & ((brightness > 0.48) | (saturation > 0.18))
    paved_mask = remaining & (~roof_mask)
    return green_mask, water_mask, roof_mask, paved_mask, brightness


def extract_biophysical_land_cover(rgb_array: Any, predicted_class: str) -> Dict[str, float]:
    """
    Extracts pixel-level biophysical land-cover fractions from an RGB aerial image
    using Excess Green Index (ExG = 2G - R - B), water-chromaticity cues, and
    bright/structural roof vs. dark asphalt cues, stabilized by domain priors.
    """
    import numpy as np

    arr = np.asarray(rgb_array, dtype=np.float32) / 255.0
    if arr.ndim != 3 or arr.shape[2] < 3:
        return {"green_ratio": 0.15, "built_roof_ratio": 0.35, "paved_ratio": 0.35, "water_open_ratio": 0.15}

    green_mask, water_mask, roof_mask, paved_mask, _ = _compute_biophysical_masks(arr)

    px_total = float(max(arr.shape[0] * arr.shape[1], 1))
    raw_green = float(np.sum(green_mask)) / px_total
    raw_water = float(np.sum(water_mask)) / px_total
    raw_roof = float(np.sum(roof_mask)) / px_total
    raw_paved = float(np.sum(paved_mask)) / px_total

    # Class-aware calibration for known water/conservation/dense classes so RGB lighting
    # variations never produce physically impossible fractions
    if predicted_class in {"River", "Pond", "Beach"}:
        raw_water = max(raw_water, 0.42)
    elif predicted_class in {"Forest", "Park", "Meadow"}:
        raw_green = max(raw_green, 0.45)
    elif predicted_class in {"DenseResidential", "Commercial", "Industrial"}:
        raw_roof = max(raw_roof, 0.25)

    total = max(raw_green + raw_roof + raw_paved + raw_water, 1e-6)
    return {
        "green_ratio": round(raw_green / total, 4),
        "built_roof_ratio": round(raw_roof / total, 4),
        "paved_ratio": round(raw_paved / total, 4),
        "water_open_ratio": round(raw_water / total, 4),
    }


def extract_spatial_grid_3d(
    rgb_array: Any,
    grid_size: int = 16,
    vae_residual: Any = None,
) -> Dict[str, Any]:
    """
    Downsample biophysical land-cover masks and optional Spatial VAE residual map
    into a compact grid_size x grid_size representation for interactive 3D extrusion.
    Cell codes: 0 = paved/road, 1 = green/canopy, 2 = built/roof, 3 = water/open.
    """
    import numpy as np

    arr = np.asarray(rgb_array, dtype=np.float32) / 255.0
    if arr.ndim != 3 or arr.shape[2] < 3:
        zeros = [[0] * grid_size for _ in range(grid_size)]
        return {"grid_size": grid_size, "land_cover_grid": zeros, "elevation_weights": zeros, "anomaly_grid": zeros}

    green_mask, water_mask, roof_mask, paved_mask, brightness = _compute_biophysical_masks(arr)
    h, w = arr.shape[0], arr.shape[1]

    res_arr = None
    if vae_residual is not None:
        res_arr = np.asarray(vae_residual, dtype=np.float32)
        if res_arr.ndim == 2 and res_arr.size > 0:
            p99 = float(np.percentile(res_arr, 99.0))
            res_arr = np.clip(res_arr / max(p99, 1e-5), 0.0, 1.0)
        else:
            res_arr = None

    land_cover_grid: List[List[int]] = []
    elevation_weights: List[List[float]] = []
    anomaly_grid: List[List[float]] = []

    cell_counts = {"paved": 0, "green": 0, "roof": 0, "water": 0}
    code_names = ("paved", "green", "roof", "water")
    peak_anomaly_val = -1.0
    peak_anomaly_cell: Optional[Dict[str, Any]] = None
    anomaly_sum = 0.0

    for r_idx in range(grid_size):
        y0 = int(r_idx * h / grid_size)
        y1 = max(y0 + 1, int((r_idx + 1) * h / grid_size))
        lc_row: List[int] = []
        el_row: List[float] = []
        an_row: List[float] = []
        for c_idx in range(grid_size):
            x0 = int(c_idx * w / grid_size)
            x1 = max(x0 + 1, int((c_idx + 1) * w / grid_size))
            counts = (
                int(np.sum(paved_mask[y0:y1, x0:x1])),
                int(np.sum(green_mask[y0:y1, x0:x1])),
                int(np.sum(roof_mask[y0:y1, x0:x1])),
                int(np.sum(water_mask[y0:y1, x0:x1])),
            )
            cell_cls = int(max(range(4), key=lambda i: counts[i]))
            lc_row.append(cell_cls)
            cell_counts[code_names[cell_cls]] += 1

            cell_bright = float(np.mean(brightness[y0:y1, x0:x1]))
            if cell_cls == 2:
                el_row.append(round(0.45 + 0.55 * min(1.0, cell_bright), 3))
            elif cell_cls == 1:
                el_row.append(round(0.25 + 0.35 * (1.0 - min(1.0, cell_bright)), 3))
            else:
                el_row.append(0.0)

            if res_arr is not None:
                ry0 = int(r_idx * res_arr.shape[0] / grid_size)
                ry1 = max(ry0 + 1, int((r_idx + 1) * res_arr.shape[0] / grid_size))
                rx0 = int(c_idx * res_arr.shape[1] / grid_size)
                rx1 = max(rx0 + 1, int((c_idx + 1) * res_arr.shape[1] / grid_size))
                val = round(float(np.mean(res_arr[ry0:ry1, rx0:rx1])), 3)
                an_row.append(val)
                anomaly_sum += val
                if val > peak_anomaly_val:
                    peak_anomaly_val = val
                    peak_anomaly_cell = {"row": r_idx, "col": c_idx, "score": val}
            else:
                an_row.append(0.0)

        land_cover_grid.append(lc_row)
        elevation_weights.append(el_row)
        anomaly_grid.append(an_row)

    # Measure spatial clustering of built cells (neighbors that are also built)
    clustered_built = 0
    for r_idx in range(grid_size):
        for c_idx in range(grid_size):
            if land_cover_grid[r_idx][c_idx] != 2:
                continue
            neigh = 0
            for dr, dc in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                nr, nc = r_idx + dr, c_idx + dc
                if 0 <= nr < grid_size and 0 <= nc < grid_size and land_cover_grid[nr][nc] == 2:
                    neigh += 1
            if neigh >= 2:
                clustered_built += 1

    total_cells = max(grid_size * grid_size, 1)
    built_total = max(cell_counts["roof"], 1)
    return {
        "grid_size": grid_size,
        "land_cover_grid": land_cover_grid,
        "elevation_weights": elevation_weights,
        "anomaly_grid": anomaly_grid,
        "grid_stats": {
            "source": "measured_raster_biophysical",
            "total_cells": total_cells,
            "cell_counts": cell_counts,
            "built_clustering_ratio": round(clustered_built / built_total, 3) if cell_counts["roof"] > 0 else 0.0,
            "mean_anomaly": round(anomaly_sum / total_cells, 3) if res_arr is not None else 0.0,
            "peak_anomaly_cell": peak_anomaly_cell,
        },
    }


def build_image_sustainability_plan(
    *,
    predicted_class: str,
    confidence_pct: float,
    entropy_norm: float,
    ood_warning: bool,
    anomaly_score: float | None,
    anomaly_level: str | None,
    dae_psnr: float,
    rgb_array: Any,
    orig_width_px: int,
    orig_height_px: int,
    gsd_m_per_px: float = 1.0,
    ward_name: str = "Uploaded Site Parcel",
    population_override: int | None = None,
    top2_margin_pct: float | None = None,
    target_green_expansion_ratio: float | None = None,
    cool_roof_adoption_ratio: float | None = None,
    solar_rooftop_adoption_ratio: float | None = None,
    permeable_pavement_ratio: float | None = None,
    rainwater_harvesting_ratio: float | None = None,
) -> Dict[str, Any]:
    """
    Generates a complete, dimensionally grounded Sustainable Urban Plan directly
    from a photographed/uploaded place and its multi-model neural telemetry.
    """
    prior = AID_ZONING_PRIORS.get(predicted_class, DEFAULT_ZONING_PRIOR)
    land_cover = extract_biophysical_land_cover(rgb_array, predicted_class)

    # Physical dimensions & scale calculations
    gsd = max(0.1, min(float(gsd_m_per_px), 25.0))
    width_m = round(orig_width_px * gsd, 2)
    height_m = round(orig_height_px * gsd, 2)
    area_m2 = round(width_m * height_m, 2)
    area_ha = round(max(area_m2 / 10000.0, 0.01), 4)

    green_area_m2 = round(area_m2 * land_cover["green_ratio"], 1)
    roof_area_m2 = round(area_m2 * land_cover["built_roof_ratio"], 1)
    paved_area_m2 = round(area_m2 * land_cover["paved_ratio"], 1)
    water_open_area_m2 = round(area_m2 * land_cover["water_open_ratio"], 1)
    impervious_pct = round((land_cover["built_roof_ratio"] + land_cover["paved_ratio"]) * 100.0, 1)

    est_population = population_override if population_override and population_override > 0 else max(
        10, int(round(area_ha * prior["pop_per_ha"]))
    )

    # Adaptive sustainable interventions based on measured land cover & edge cases
    edge_cases_triggered: List[str] = []
    if ood_warning:
        edge_cases_triggered.append(
            f"OUT_OF_DISTRIBUTION_INPUT: Classifier confidence is {confidence_pct:.1f}% "
            f"(normalized entropy {entropy_norm:.2f}). Image may be non-aerial or heavily occluded; "
            f"treat dimensional zoning outputs as advisory pending cadastral GIS verification."
        )

    edge_tag = prior["edge_case"]
    if edge_tag == "RIPARIAN_NO_BUILD_BUFFER":
        edge_cases_triggered.append(
            f"RIPARIAN_CRZ_BUFFER: Detected '{predicted_class}'. Mandatory 15–30 m no-development "
            f"riparian/coastal setback enforced (FSI = 0.0 in buffer) to prevent flood-plain encroachment."
        )
        green_add = 0.15
        cool_roof = 0.25
        solar_roof = 0.20
        perm_pave = 0.65
        rwh_ratio = 0.70
    elif edge_tag == "CONSERVATION_NO_ENCROACHMENT":
        edge_cases_triggered.append(
            f"ECOLOGICAL_CONSERVATION_CAP: Detected '{predicted_class}'. Strict conservation cap "
            f"enforced (Max FSI <= {prior['max_fsi']}, >= 85% permeable canopy retention)."
        )
        green_add = 0.08
        cool_roof = 0.20
        solar_roof = 0.25
        perm_pave = 0.75
        rwh_ratio = 0.65
    elif impervious_pct >= 72.0 or edge_tag in {"HIGH_IMPERVIOUS_UHI", "INDUSTRIAL_BUFFER_MANDATE"}:
        edge_cases_triggered.append(
            f"CRITICAL_IMPERVIOUS_UHI_ALERT: Measured imperviousness is {impervious_pct:.1f}% "
            f"(>= 72% threshold). High Urban Heat Island & flash-flood risk detected; mandatory "
            f"SRI >= 78 cool roofs, permeable paving, and green canopy corridors triggered."
        )
        green_add = min(0.18, max(0.10, (0.30 - land_cover["green_ratio"])))
        cool_roof = 0.65
        solar_roof = 0.50
        perm_pave = 0.45
        rwh_ratio = 0.65
    else:
        green_add = 0.10
        cool_roof = 0.45
        solar_roof = 0.40
        perm_pave = 0.35
        rwh_ratio = 0.55

    intervention_source = "site_adaptive_guardrails"
    if any(
        v is not None
        for v in (
            target_green_expansion_ratio,
            cool_roof_adoption_ratio,
            solar_rooftop_adoption_ratio,
            permeable_pavement_ratio,
            rainwater_harvesting_ratio,
        )
    ):
        intervention_source = "user_custom_interventions"
        if target_green_expansion_ratio is not None:
            green_add = max(0.0, min(float(target_green_expansion_ratio), 0.5))
        if cool_roof_adoption_ratio is not None:
            cool_roof = max(0.0, min(float(cool_roof_adoption_ratio), 1.0))
        if solar_rooftop_adoption_ratio is not None:
            solar_roof = max(0.0, min(float(solar_rooftop_adoption_ratio), 1.0))
        if permeable_pavement_ratio is not None:
            perm_pave = max(0.0, min(float(permeable_pavement_ratio), 1.0))
        if rainwater_harvesting_ratio is not None:
            rwh_ratio = max(0.0, min(float(rainwater_harvesting_ratio), 1.0))

    if anomaly_score is not None and anomaly_score >= 2.0:
        edge_cases_triggered.append(
            f"SPATIAL_VAE_ANOMALY ({anomaly_level or 'Anomalous'}): Reconstruction disparity score {anomaly_score:.2f} "
            f"indicates irregular structural density or potential unpermitted encroachment requiring field audit."
        )

    # Run core environmental physics (TR-55, Oke UHI, IPCC Carbon, NREL PVWatts)
    # Scale to >= 1.0 ha minimum for SustainabilityPlanRequest validation, then scale outputs if < 1 ha
    scale_factor = 1.0 if area_ha >= 1.0 else (area_ha / 1.0)
    req_area_ha = max(1.0, area_ha)
    req_pop = max(100, int(round(est_population / max(scale_factor, 1e-4))) if area_ha < 1.0 else est_population)

    plan_req = SustainabilityPlanRequest(
        ward_name=f"{ward_name} ({predicted_class})",
        total_area_hectares=min(10000.0, req_area_ha),
        population=min(2000000, req_pop),
        baseline_green_ratio=min(0.9, land_cover["green_ratio"]),
        baseline_built_roof_ratio=min(0.9, land_cover["built_roof_ratio"]),
        baseline_paved_ratio=min(0.9, land_cover["paved_ratio"]),
        target_green_expansion_ratio=min(0.5, max(0.0, green_add)),
        cool_roof_adoption_ratio=cool_roof,
        solar_rooftop_adoption_ratio=solar_roof,
        permeable_pavement_ratio=perm_pave,
        rainwater_harvesting_ratio=rwh_ratio,
    )
    report = evaluate_sustainability_plan(plan_req)

    # Rescale volume/energy metrics and humanized equivalencies back to exact parcel footprint if area_ha < 1.0
    env = report.environmental_metrics.model_dump()
    humanized = report.humanized_equivalencies.model_dump()
    if area_ha < 1.0:
        for k in (
            "annual_stormwater_retained_m3",
            "annual_clean_solar_kwh",
            "annual_solar_clean_mwh",
            "annual_carbon_offset_tons",
            "net_carbon_sequestration_tons",
            "avoided_grid_emissions_tons",
        ):
            env[k] = round(env[k] * scale_factor, 2)
        humanized["cars_removed_annually"] = int(env["annual_carbon_offset_tons"] * 1000.0 / PASSENGER_CAR_ANNUAL_CO2_KG)
        humanized["households_powered_solar"] = int(env["annual_clean_solar_kwh"] / HOUSEHOLD_ANNUAL_KWH)
        humanized["olympic_swimming_pools_retained"] = round(env["annual_stormwater_retained_m3"] / OLYMPIC_POOL_VOLUME_M3, 1)

    # Design-storm engineering sizing (50 mm/hr Pune 1-in-10-year peak cloudburst)
    design_storm_mm_hr = 50.0
    peak_runoff_m3 = round((design_storm_mm_hr / 1000.0) * area_m2 * (impervious_pct / 100.0) * 0.85, 1)
    recommended_rwh_tank_m3 = round(max(10.0, peak_runoff_m3 * 0.35 * max(0.25, rwh_ratio)), 1)
    bioswale_length_m = round(max(15.0, (width_m + height_m) * (0.25 + 0.35 * max(perm_pave, rwh_ratio))), 1)
    solar_capacity_kwp = round(roof_area_m2 * solar_roof * 0.75 * 0.20, 1)  # 200 Wp/m2
    max_floors = int(prior["max_height_m"] // 3.0) if prior["max_height_m"] > 0 else 0
    permissible_built_up_m2 = round(area_m2 * prior["max_fsi"], 1)

    margin_note = (
        f"; Top-1 vs Top-2 margin {top2_margin_pct:.1f}%"
        if top2_margin_pct is not None
        else ""
    )
    anomaly_note = (
        f"z-score {anomaly_score:.2f} ({anomaly_level})"
        if anomaly_score is not None
        else f"{anomaly_level or 'Unavailable'} (live AID baseline absent on slim container; raw pixel residual map still rendered in 3D)"
    )
    spatial_reasoning = [
        {
            "step": "01 · Spatial Scale & Parcel Geometry",
            "evidence": f"{orig_width_px}×{orig_height_px} px image calibrated at {gsd:.2f} m/px GSD -> {width_m:.1f} m × {height_m:.1f} m ({area_ha:.2f} ha), est. {est_population:,} residents ({prior['pop_per_ha']} / ha prior).",
            "mechanism": "Maps pixel coordinates to metric parcel frontage/depth so every 3D setback, bioswale span, and building height ratio reflects real scale.",
            "twin_effect": f"Plinth scaled to {width_m:.0f}m × {height_m:.0f}m with {prior['setbacks_m']['front']}m front / {prior['setbacks_m']['side']}m side / {prior['setbacks_m']['rear']}m rear DCPR setbacks.",
        },
        {
            "step": "02 · Biophysical ExG & Surface Classification",
            "evidence": f"Green {round(land_cover['green_ratio']*100,1)}% ({green_area_m2:,.0f} m²), Roofs {round(land_cover['built_roof_ratio']*100,1)}% ({roof_area_m2:,.0f} m²), Paved {round(land_cover['paved_ratio']*100,1)}% ({paved_area_m2:,.0f} m²), Water {round(land_cover['water_open_ratio']*100,1)}% ({water_open_area_m2:,.0f} m²).",
            "mechanism": "Computes Excess Green Index (ExG = 2G - R - B), water chromaticity (B > R + 0.04), and luminance/saturation roof separation on DAE-restored RGB tiles.",
            "twin_effect": f"Directly populates 3D trees, extruded building heights (scaled by cell luminance), porous road cells, and riparian buffers without random mock geometry.",
        },
        {
            "step": "03 · ResNet-18 Zoning Prior & Decisiveness",
            "evidence": f"Predicted '{predicted_class}' at {confidence_pct:.1f}% confidence (entropy H={entropy_norm:.2f}{margin_note}) -> '{prior['zone_category']}'.",
            "mechanism": f"Enforces DCPR/TOD envelope (Base FSI {prior['base_fsi']} -> Max FSI {prior['max_fsi']}, ≤{prior['max_height_m']}m / {max_floors} floors) and triggers {edge_tag} rules if applicable.",
            "twin_effect": f"Draws the 3D dashed {prior['max_height_m']}m ({max_floors}F) volumetric wireframe and caps building extrusions inside statutory setbacks.",
        },
        {
            "step": "04 · Spatial β-VAE Anomaly Relief Audit",
            "evidence": f"DAE restored PSNR={dae_psnr:.2f} dB; Spatial β-VAE anomaly verdict: {anomaly_note}.",
            "mechanism": "Measures per-pixel reconstruction disparity |x - x̂| between restored aerial structure and the learned 64×8×8 spatial manifold.",
            "twin_effect": "Projects exact normalized per-cell disparity onto the '3D VAE Anomaly Relief' elevation mesh so irregular/dense hotspots rise visually as crimson peaks.",
        },
        {
            "step": "05 · Coupled Microclimate, TR-55 & PV Sizing",
            "evidence": f"Cooling ΔT=-{env['temperature_reduction_celsius']:.2f}°C, Stormwater +{env['annual_stormwater_retained_m3']:,.0f} m³/yr, Solar {solar_capacity_kwp:,.1f} kWp ({env['annual_solar_clean_mwh']:,.1f} MWh/yr), MSI {report.sustainability_index_score}/100 ({report.sustainability_grade}).",
            "mechanism": f"Evaluates Oke/Akbari UHI attenuation, NRCS TR-55 Curve Number runoff, NREL PVWatts (200 Wp/m² × 0.75 usable roof × {round(solar_roof*100)}% adoption), and 50 mm/hr cloudburst sizing ({peak_runoff_m3:.0f} m³ peak).",
            "twin_effect": f"Places cool roofs ({round(cool_roof*100)}%), tilted PV panels ({solar_capacity_kwp:.1f} kWp), +{round(green_add*100)}% retrofit trees, {bioswale_length_m:.0f}m bioswale, and {recommended_rwh_tank_m3:.1f}m³ RWH cistern.",
        },
    ]

    return {
        "what_is_sustainable_planning": WHAT_IS_SUSTAINABLE_PLANNING,
        "applied_interventions": {
            "source": intervention_source,
            "target_green_expansion_ratio": round(green_add, 4),
            "cool_roof_adoption_ratio": round(cool_roof, 4),
            "solar_rooftop_adoption_ratio": round(solar_roof, 4),
            "permeable_pavement_ratio": round(perm_pave, 4),
            "rainwater_harvesting_ratio": round(rwh_ratio, 4),
        },
        "spatial_reasoning": spatial_reasoning,
        "site_dimensions_and_scale": {
            "image_resolution_px": f"{orig_width_px} x {orig_height_px} px",
            "ground_sample_distance_m_per_px": gsd,
            "parcel_footprint_m": f"{width_m} m x {height_m} m",
            "total_area_m2": area_m2,
            "total_area_hectares": area_ha,
            "estimated_population": est_population,
        },
        "measured_land_cover": {
            "green_canopy_pct": round(land_cover["green_ratio"] * 100.0, 1),
            "green_canopy_m2": green_area_m2,
            "built_roof_pct": round(land_cover["built_roof_ratio"] * 100.0, 1),
            "built_roof_m2": roof_area_m2,
            "paved_impervious_pct": round(land_cover["paved_ratio"] * 100.0, 1),
            "paved_impervious_m2": paved_area_m2,
            "water_or_open_pct": round(land_cover["water_open_ratio"] * 100.0, 1),
            "water_or_open_m2": water_open_area_m2,
            "total_impervious_pct": impervious_pct,
        },
        "zoning_and_engineering_envelope": {
            "zone_category": prior["zone_category"],
            "base_fsi": prior["base_fsi"],
            "recommended_sustainable_fsi": prior["max_fsi"],
            "max_permissible_built_up_m2": permissible_built_up_m2,
            "max_ground_coverage_pct": prior["max_coverage_pct"],
            "max_building_height_m": prior["max_height_m"],
            "max_floors": max_floors,
            "setbacks_m": prior["setbacks_m"],
            "min_abutting_road_width_m": prior["min_road_width_m"],
            "design_storm_50mm_runoff_m3": peak_runoff_m3,
            "recommended_rwh_retention_tank_m3": recommended_rwh_tank_m3,
            "recommended_bioswale_length_m": bioswale_length_m,
            "recommended_solar_pv_kwp": solar_capacity_kwp,
            "target_counterfactual_class": prior["target_scenario"],
        },
        "edge_cases_and_guardrails": edge_cases_triggered,
        "sustainability_index_score": report.sustainability_index_score,
        "sustainability_grade": report.sustainability_grade,
        "score_improvement_pct": report.score_improvement_pct,
        "environmental_metrics": env,
        "humanized_equivalencies": humanized,
        "policy_action_plan": [p.model_dump() for p in report.policy_action_plan],
        "executive_summary": (
            f"For this {width_m:.0f} m × {height_m:.0f} m ({area_ha:.2f} ha) {predicted_class} site "
            f"at {gsd:.2f} m/px scale: measured imperviousness is {impervious_pct:.1f}% "
            f"({roof_area_m2:,.0f} m² roofs, {paved_area_m2:,.0f} m² paved) and green canopy is "
            f"{round(land_cover['green_ratio']*100, 1)}% ({green_area_m2:,.0f} m²). "
            f"Applying DCPR/TOD Envelope (Max FSI {prior['max_fsi']}, height <= {prior['max_height_m']} m / "
            f"{max_floors} floors, setbacks {prior['setbacks_m']['front']}m front / {prior['setbacks_m']['side']}m side) "
            f"with a {recommended_rwh_tank_m3:,.0f} m³ rainwater retention tank, {bioswale_length_m:,.0f} m bioswale, "
            f"and {solar_capacity_kwp:,.1f} kWp rooftop solar array achieves a Sustainability Index of "
            f"{report.sustainability_index_score}/100 ({report.sustainability_grade}), lowering peak heat by "
            f"~{env['temperature_reduction_celsius']:.1f}°C and retaining {env['annual_stormwater_retained_m3']:,.0f} m³/yr of stormwater."
        ),
    }


