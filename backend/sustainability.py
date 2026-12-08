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

    # Optional Live AI Parcel Audit Context (from ResNet-18 30-class AID probe & Spatial beta-VAE)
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
    # Impervious asphalt/roofs CN = 92; Permeable surfaces CN = 68; Green cover CN = 60
    baseline_cn = (
        plan.baseline_built_roof_ratio * 92.0 +
        plan.baseline_paved_ratio * 92.0 +
        plan.baseline_green_ratio * 60.0 +
        max(0.0, 1.0 - plan.baseline_built_roof_ratio - plan.baseline_paved_ratio - plan.baseline_green_ratio) * 80.0
    )
    
    # Improved Curve Number after permeable pavement, rainwater capture, and green expansion
    paved_remediated = plan.baseline_paved_ratio * plan.permeable_pavement_ratio
    paved_impervious = plan.baseline_paved_ratio * (1.0 - plan.permeable_pavement_ratio)
    roof_remediated = plan.baseline_built_roof_ratio * plan.rainwater_harvesting_ratio
    roof_standard = plan.baseline_built_roof_ratio * (1.0 - plan.rainwater_harvesting_ratio)

    improved_cn = (
        roof_standard * 92.0 +
        roof_remediated * 55.0 +   # Harvested roofs effectively retain significant early rainfall
        paved_impervious * 92.0 +
        paved_remediated * 68.0 +   # Permeable interlocking pavement
        (plan.baseline_green_ratio + plan.target_green_expansion_ratio) * 60.0 +
        max(0.0, 1.0 - plan.baseline_built_roof_ratio - plan.baseline_paved_ratio - plan.baseline_green_ratio - plan.target_green_expansion_ratio) * 78.0
    )

    baseline_runoff_depth_mm = calculate_tr55_runoff(ANNUAL_RAINFALL_MM, baseline_cn)
    improved_runoff_depth_mm = calculate_tr55_runoff(ANNUAL_RAINFALL_MM, improved_cn)
    
    baseline_runoff_volume_m3 = (baseline_runoff_depth_mm / 1000.0) * total_area_m2
    improved_runoff_volume_m3 = (improved_runoff_depth_mm / 1000.0) * total_area_m2
    annual_retained_m3 = max(0.0, baseline_runoff_volume_m3 - improved_runoff_volume_m3)
    retention_increase_pct = (annual_retained_m3 / max(baseline_runoff_volume_m3, 1.0)) * 100.0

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

