"""Formal, paginated PDF export for sustainability reports.

Every text block measures its wrapped line count and advances the cursor before
the next block is drawn. This keeps long ward names and recommendations from
overlapping or being clipped in the exported A4 report.
"""

from __future__ import annotations

import gc
import io
import textwrap
from datetime import datetime, timezone
from typing import Tuple

from sustainability import SustainabilityReport


def _load_matplotlib():
    import matplotlib

    matplotlib.use("Agg")
    from matplotlib.backends.backend_pdf import FigureCanvasPdf, PdfPages
    from matplotlib.figure import Figure
    from matplotlib.lines import Line2D
    from matplotlib.patches import Rectangle

    return FigureCanvasPdf, PdfPages, Figure, Line2D, Rectangle

PAGE_SIZE = (8.27, 11.69)
LEFT, RIGHT, TOP = 0.075, 0.925, 0.862
TEXT, MUTED, TEAL, BLUE = "#1f2937", "#64748b", "#0f766e", "#1d4ed8"
LIGHT, BORDER = "#f1f5f9", "#cbd5e1"


def _wrap(value: object, width: int = 100) -> str:
    return "\n".join(textwrap.wrap(str(value or ""), width=width, break_long_words=False, break_on_hyphens=False))


def _new_page(title: str, subtitle: str = ""):
    FigureCanvasPdf, _, Figure, Line2D, _ = _load_matplotlib()
    fig = Figure(figsize=PAGE_SIZE, facecolor="white")
    FigureCanvasPdf(fig)
    fig.text(LEFT, 0.955, "URBANGEN AI", fontsize=9, color=TEAL, weight="bold")
    fig.text(RIGHT, 0.955, "SUSTAINABILITY DECISION REPORT", fontsize=8, color=MUTED, ha="right")
    fig.text(LEFT, 0.925, title, fontsize=16, color="#111827", weight="bold")
    if subtitle:
        fig.text(LEFT, 0.900, subtitle, fontsize=8.5, color=MUTED)
    fig.add_artist(Line2D([LEFT, RIGHT], [0.885, 0.885], color=TEAL, linewidth=1.2))
    return fig, TOP


def _finish_page(pdf, fig, page_number: int):
    _, _, _, Line2D, _ = _load_matplotlib()
    fig.add_artist(Line2D([LEFT, RIGHT], [0.052, 0.052], color=BORDER, linewidth=0.6))
    fig.text(LEFT, 0.032, "UrbanGen AI | Advisory planning analysis", fontsize=7, color=MUTED)
    fig.text(RIGHT, 0.032, f"Page {page_number}", fontsize=7, color=MUTED, ha="right")
    pdf.savefig(fig)
    fig.clear()


def _heading(fig, y: float, title: str, color: str = TEAL) -> float:
    fig.text(LEFT, y, title, fontsize=10.5, color=color, weight="bold")
    return y - 0.030


def _paragraph(fig, y: float, value: object, width: int = 105, size: float = 8.4,
              color: str = TEXT, line_height: float = 0.017, indent: float = 0.0) -> float:
    lines = _wrap(value, width).splitlines() or [""]
    fig.text(LEFT + indent, y, "\n".join(lines), fontsize=size, color=color, va="top", linespacing=1.25)
    return y - line_height * len(lines) - 0.012


def _label_value(fig, y: float, label: str, value: object, x_value: float = 0.34) -> float:
    fig.text(LEFT, y, label, fontsize=8.2, color=MUTED, weight="bold", va="top")
    fig.text(x_value, y, str(value), fontsize=8.2, color=TEXT, va="top")
    return y - 0.023


def _metric_card(fig, x: float, y: float, w: float, h: float, label: str, value: str, note: str = ""):
    _, _, _, _, Rectangle = _load_matplotlib()
    fig.add_artist(Rectangle((x, y - h), w, h, facecolor=LIGHT, edgecolor=BORDER, linewidth=0.7))
    fig.text(x + 0.014, y - 0.022, label.upper(), fontsize=7, color=MUTED, weight="bold", va="top")
    fig.text(x + 0.014, y - 0.052, value, fontsize=11.2, color=TEAL, weight="bold", va="top")
    if note:
        fig.text(x + 0.014, y - 0.082, _wrap(note, 28), fontsize=6.8, color=TEXT, va="top", linespacing=1.15)


def _decision_page(pdf, report: SustainabilityReport, page_number: int, start: int) -> Tuple[int, int]:
    _, _, _, _, Rectangle = _load_matplotlib()
    fig, y = _new_page("Decision provenance", "Evidence, scientific basis, selected intervention, and trade-off for each planning criterion")
    index = start
    while index < len(report.decision_basis):
        item = report.decision_basis[index]
        block = (
            f"Observed evidence: {item.observed_evidence}\n"
            f"Benchmark: {item.benchmark_threshold}\n"
            f"Scientific basis: {item.scientific_basis}\n"
            f"Selected strategy: {item.selected_strategy}\n"
            f"Why this fits the site: {item.why_best_for_site}\n"
            f"Trade-off / implementation note: {item.tradeoff_note}\n"
            f"SDG linkage: {item.sdg_target}"
        )
        lines = _wrap(block, 101).splitlines()
        needed = 0.038 + len(lines) * 0.0165
        if y - needed < 0.085 and index > start:
            break
        fig.add_artist(Rectangle((LEFT, y - needed + 0.008), RIGHT - LEFT, needed, facecolor="#f8fafc", edgecolor=BORDER, linewidth=0.6))
        fig.text(LEFT + 0.014, y - 0.014, item.criterion, fontsize=9.2, color="#111827", weight="bold", va="top")
        fig.text(LEFT + 0.014, y - 0.040, "\n".join(lines), fontsize=7.55, color=TEXT, va="top", linespacing=1.22)
        y -= needed + 0.018
        index += 1
    _finish_page(pdf, fig, page_number)
    return index, page_number + 1


def build_sustainability_pdf_bytes(report: SustainabilityReport, total_area_ha: float, population: int) -> bytes:
    """Render the complete SustainabilityReport as a formal, non-overlapping PDF."""
    _, PdfPages, _, _, Rectangle = _load_matplotlib()
    buf = io.BytesIO()
    page_number = 1
    with PdfPages(buf) as pdf:
        # Page 1: executive summary and headline results.
        fig, y = _new_page("Sustainable urban planning report", "Formal advisory output generated from the submitted planning parameters")
        ward_lines = _wrap(report.ward_name, 52).splitlines() or [report.ward_name]
        fig.text(LEFT, y, "\n".join(ward_lines), fontsize=16, color="#111827", weight="bold", va="top", linespacing=1.2)
        y -= 0.028 * len(ward_lines) + 0.014
        y = _label_value(fig, y, "Report generated", datetime.now(timezone.utc).strftime("%d %B %Y, %H:%M UTC"))
        y = _label_value(fig, y, "Study area", f"{total_area_ha:,.1f} hectares")
        y = _label_value(fig, y, "Population considered", f"{population:,} residents")
        y = _label_value(fig, y, "Assessment result", f"MSI {report.sustainability_index_score:.1f}/100 | {report.sustainability_grade}")
        y -= 0.018
        y = _heading(fig, y, "Executive summary")
        y = _paragraph(fig, y, report.executive_summary, width=106, size=8.6, line_height=0.018)
        em = report.environmental_metrics
        _metric_card(fig, LEFT, y, 0.198, 0.108, "MSI score", f"{report.sustainability_index_score:.1f}/100", report.sustainability_grade)
        _metric_card(fig, LEFT + 0.215, y, 0.198, 0.108, "Heat reduction", f"{em.temperature_reduction_celsius:.2f} C", "Estimated local cooling benefit")
        _metric_card(fig, LEFT + 0.430, y, 0.198, 0.108, "Water retained", f"{em.annual_stormwater_retained_m3:,.0f} m3/yr", f"{em.stormwater_retention_increase_pct:.1f}% increase")
        _metric_card(fig, LEFT + 0.645, y, 0.205, 0.108, "Solar yield", f"{em.annual_solar_clean_mwh:,.1f} MWh/yr", f"{em.avoided_grid_emissions_tons:,.1f} t CO2 avoided")
        y -= 0.145
        y = _heading(fig, y, "Headline environmental returns")
        y = _paragraph(fig, y, f"Carbon: {em.annual_carbon_offset_tons:,.1f} tonnes CO2/year total offset ({em.net_carbon_sequestration_tons:,.1f} tonnes sequestration + {em.avoided_grid_emissions_tons:,.1f} tonnes avoided grid emissions).\nGreen access: {em.green_space_per_capita_m2:.2f} m2/person after intervention, from {em.baseline_green_per_capita_m2:.2f} m2/person baseline.\nCivic equivalents: {report.humanized_equivalencies.cars_removed_annually:,} cars removed annually; {report.humanized_equivalencies.households_powered_solar:,} households powered by solar; {report.humanized_equivalencies.olympic_swimming_pools_retained:.1f} Olympic pools of water retained.", width=106, size=8.4)
        y = _heading(fig, y, "Scope and interpretation")
        _paragraph(fig, y, "This report is a computational decision-support assessment. Values are model-based estimates for scenario comparison and require survey validation, statutory review, detailed engineering design, hydrological modelling, and public consultation before implementation.", width=106, size=8.1, color=MUTED)
        _finish_page(pdf, fig, page_number)
        page_number += 1

        # Page 2: methodology, formulas, and land budget.
        fig, y = _new_page("Methodology and mathematical basis", "Transparent calculation chain used to derive the sustainability index")
        methods = [
            ("Thermal attenuation", "Green expansion and cool-roof adoption are converted to an estimated temperature delta using the implemented canopy and albedo coefficients."),
            ("Stormwater retention", "Annual runoff is computed with the USDA NRCS TR-55 Curve Number equation. Baseline and improved runoff volumes are compared over the same study area."),
            ("Solar and carbon", "Rooftop solar yield uses the configured Pune irradiance, module efficiency, performance ratio, and grid emission factor. Added canopy uses the configured annual sequestration rate."),
            ("Green equity", "Baseline and post-intervention green area are divided by the supplied population to report accessible green space per resident."),
            ("Municipal Sustainability Index", "The score is a weighted 0-100 composite: thermal 25%, stormwater 25%, solar 20%, green equity 15%, and carbon 15%."),
        ]
        for title, body in methods:
            y = _heading(fig, y, title)
            y = _paragraph(fig, y, body, width=106, size=8.0)
        y = _heading(fig, y - 0.005, "Land-budget feasibility audit")
        lb = report.land_budget
        y = _paragraph(fig, y, f"Roofs: {lb.built_roof_pct:.1f}% | paved surfaces: {lb.paved_pct:.1f}% | baseline green: {lb.baseline_green_pct:.1f}% | proposed green addition: {lb.proposed_green_addition_pct:.1f}% | post-intervention green: {lb.post_intervention_green_pct:.1f}% | unallocated buffer: {lb.unallocated_open_pct:.1f}%.\n{lb.feasibility_note}", width=106, size=8.2)
        chart_y = max(0.32, y - 0.02)
        ax = fig.add_axes([LEFT, chart_y - 0.19, RIGHT - LEFT, 0.16])
        parts = [("Roofs", lb.built_roof_pct, "#64748b"), ("Paved", lb.paved_pct, "#94a3b8"), ("Base green", lb.baseline_green_pct, "#16a34a"), ("Added green", lb.proposed_green_addition_pct, "#4ade80"), ("Buffer", lb.unallocated_open_pct, "#cbd5e1")]
        left = 0.0
        for label, value, color in parts:
            ax.barh([0], [value], left=left, color=color, label=f"{label} {value:.1f}%", height=0.42)
            left += value
        ax.set_xlim(0, 100); ax.set_yticks([]); ax.set_xlabel("Share of study area (%)", fontsize=8)
        ax.set_title("Post-intervention land allocation", loc="left", fontsize=9.5, weight="bold")
        ax.legend(loc="upper center", bbox_to_anchor=(0.5, -0.28), ncol=3, fontsize=7, frameon=False)
        ax.spines[["top", "right", "left"]].set_visible(False); ax.grid(axis="x", alpha=0.25)
        _finish_page(pdf, fig, page_number); page_number += 1

        # Page 3: detailed metrics.
        fig, y = _new_page("Environmental metrics and score breakdown", "Calculated outputs and human-readable equivalents")
        y = _heading(fig, y, "Environmental metrics")
        for label, value in [
            ("Temperature reduction", f"{em.temperature_reduction_celsius:.2f} C"),
            ("Annual stormwater retained", f"{em.annual_stormwater_retained_m3:,.1f} m3"),
            ("Stormwater retention increase", f"{em.stormwater_retention_increase_pct:.1f}%"),
            ("Annual solar generation", f"{em.annual_clean_solar_kwh:,.1f} kWh ({em.annual_solar_clean_mwh:,.2f} MWh)"),
            ("Annual carbon offset", f"{em.annual_carbon_offset_tons:,.1f} tonnes CO2"),
            ("Net carbon sequestration", f"{em.net_carbon_sequestration_tons:,.1f} tonnes CO2/year"),
            ("Avoided grid emissions", f"{em.avoided_grid_emissions_tons:,.1f} tonnes CO2/year"),
            ("Green space per capita", f"{em.green_space_per_capita_m2:.2f} m2/person (baseline {em.baseline_green_per_capita_m2:.2f})"),
        ]: y = _label_value(fig, y, label, value, x_value=0.38)
        y = _heading(fig, y - 0.012, "MSI component scores")
        for label, score, weight in [("Thermal", report.msi_breakdown.thermal_score, .25), ("Stormwater", report.msi_breakdown.water_score, .25), ("Solar", report.msi_breakdown.solar_score, .20), ("Green equity", report.msi_breakdown.green_score, .15), ("Carbon", report.msi_breakdown.carbon_score, .15)]:
            fig.text(LEFT, y, f"{label} ({weight:.0%})", fontsize=8.2, color=MUTED, va="top")
            fig.add_artist(Rectangle((0.29, y - 0.014), 0.50, 0.014, facecolor="#e2e8f0", edgecolor="none"))
            fig.add_artist(Rectangle((0.29, y - 0.014), 0.50 * min(100, max(0, score)) / 100, 0.014, facecolor=TEAL, edgecolor="none"))
            fig.text(0.81, y, f"{score:.1f}", fontsize=8.2, color=TEXT, weight="bold", va="top"); y -= 0.031
        y = _heading(fig, y - 0.012, "Humanized equivalencies")
        y = _paragraph(fig, y, f"{report.humanized_equivalencies.urban_heat_island_relief}\n{report.humanized_equivalencies.per_capita_green_status}", width=106, size=8.2)
        _paragraph(fig, y, "These equivalencies improve communication of model outputs; they are derived conversions, not independent measurements.", width=106, size=7.8, color=MUTED)
        _finish_page(pdf, fig, page_number); page_number += 1

        # Pages 4+: decision provenance, paginated by complete criterion blocks.
        next_index = 0
        while next_index < len(report.decision_basis):
            next_index, page_number = _decision_page(pdf, report, page_number, next_index)

        # Final governance and implementation pages (paginated cleanly to prevent clipping/overlap).
        fig, y = _new_page("Implementation roadmap and governance", "Action plan, SDG alignment, research contribution, and responsible-use boundaries")
        y = _heading(fig, y, "Phased policy action plan")
        for action in report.policy_action_plan:
            block = f"{action.phase} | {action.timeline}\n{action.title}\nRecommendation: {action.recommendation}\nExpected impact: {action.expected_impact}"
            lines = _wrap(block, 103).splitlines()
            needed = 0.027 + len(lines) * 0.015
            if y - needed < 0.09:
                _finish_page(pdf, fig, page_number)
                page_number += 1
                fig, y = _new_page("Implementation roadmap (continued)", "Phased policy action plan")
            fig.add_artist(Rectangle((LEFT, y - needed + 0.008), RIGHT - LEFT, needed, facecolor="#f8fafc", edgecolor=BORDER, linewidth=0.6))
            fig.text(LEFT + 0.012, y - 0.012, "\n".join(lines), fontsize=7.7, color=TEXT, va="top", linespacing=1.2)
            y -= needed + 0.014

        if y < 0.25:
            _finish_page(pdf, fig, page_number)
            page_number += 1
            fig, y = _new_page("SDG 11 alignment and governance", "Measured alignment and responsible-use boundaries")
        y = _heading(fig, y - 0.008, "SDG 11 alignment")
        for item in report.sdg11_alignment:
            txt = f"{item.target} | {item.title} | {item.status}\nIndicator: {item.measured_indicator}\nRationale: {item.rationale}"
            needed = 0.012 + 0.014 * len(_wrap(txt, 104).splitlines())
            if y - needed < 0.09:
                _finish_page(pdf, fig, page_number)
                page_number += 1
                fig, y = _new_page("SDG 11 alignment (continued)", "Measured alignment and responsible-use boundaries")
            y = _paragraph(fig, y, txt, width=104, size=7.7, line_height=0.014)
        if y < 0.16:
            _finish_page(pdf, fig, page_number)
            page_number += 1
            fig, y = _new_page("Governance and limitations", "Responsible-use boundaries")
        y = _heading(fig, y, "Responsible-use limitations")
        _paragraph(fig, y, "The report does not replace statutory approval, cadastral survey, structural review, detailed drainage or microclimate simulation, environmental impact assessment, or public consultation. Generated scenarios and policy text are candidate planning artifacts and must be reviewed by qualified professionals.", width=104, size=7.8, color=MUTED)
        _finish_page(pdf, fig, page_number); page_number += 1

        fig, y = _new_page("Research contribution and audit trail", "Traceability of the planning recommendation")
        y = _heading(fig, y, "Research gap notes")
        for item in report.research_gap_notes:
            txt = f"{item.gap_title}\nConventional limitation: {item.conventional_limitation}\nUrbanGen AI contribution: {item.urbangenai_improvement}"
            needed = 0.012 + 0.015 * len(_wrap(txt, 104).splitlines())
            if y - needed < 0.09:
                _finish_page(pdf, fig, page_number)
                page_number += 1
                fig, y = _new_page("Research contribution (continued)", "Traceability of the planning recommendation")
            y = _paragraph(fig, y, txt, width=104, size=7.9, line_height=0.015)
        if y < 0.24:
            _finish_page(pdf, fig, page_number)
            page_number += 1
            fig, y = _new_page("Audit trail and sign-off", "Calculation record and professional review")
        if report.ai_audit_summary:
            y = _heading(fig, y, "Attached AI audit"); y = _paragraph(fig, y, report.ai_audit_summary, width=104, size=8.0, color=BLUE)
        y = _heading(fig, y, "Source and calculation record")
        y = _paragraph(fig, y, "Inputs are the planning parameters supplied to the sustainability engine. Calculations are implemented in backend/sustainability.py and the report is rendered by backend/report_pdf.py. Regional constants and scientific basis are exposed through the application’s sustainability baseline and governance views.", width=104, size=8.0)
        y = _heading(fig, y, "Review sign-off")
        _paragraph(fig, y, "Prepared for academic demonstration and professional review.\nPlanner / reviewer: ____________________________________\nDate: ____________________    Decision:  Approve for further study / Revise / Reject", width=104, size=8.2)
        _finish_page(pdf, fig, page_number)

    buf.seek(0)
    data = buf.getvalue()
    buf.close()
    gc.collect()
    return data
