"""
Server-Side Formal Archival PDF Generator for UrbanGenAI Sustainability Reports.

Uses Matplotlib PdfPages (pure Python, zero external binary dependencies) to
render a crisp, multi-page A4 vector PDF containing exact MSI sub-scores,
physical land-budget audit, decision provenance, UN SDG 11 alignment, and
phased implementation roadmap.
"""

from __future__ import annotations

import io
import textwrap
from datetime import datetime
from typing import Optional

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.backends.backend_pdf import PdfPages

from sustainability import SustainabilityReport


def _wrap(text: str, width: int = 92) -> str:
    return "\n".join(textwrap.wrap(text or "", width=width))


def build_sustainability_pdf_bytes(
    report: SustainabilityReport,
    total_area_ha: float,
    population: int,
) -> bytes:
    buf = io.BytesIO()
    with PdfPages(buf) as pdf:
        # ------------------------------------------------------------------
        # Page 1: Executive Overview, MSI Sub-Scores & Land-Budget Charts
        # ------------------------------------------------------------------
        fig = plt.figure(figsize=(8.27, 11.69))  # A4 portrait
        fig.patch.set_facecolor("white")

        ax_hdr = fig.add_axes([0.07, 0.84, 0.86, 0.12])
        ax_hdr.axis("off")
        ax_hdr.text(0.0, 0.85, "URBANGEN AI · GLASS-BOX SUSTAINABLE URBAN PLANNING REPORT",
                    fontsize=12, fontweight="bold", color="#0f766e")
        ax_hdr.text(0.0, 0.56, report.ward_name, fontsize=15, fontweight="bold", color="#111827")
        ax_hdr.text(
            0.0, 0.28,
            f"Area: {total_area_ha:.1f} ha  |  Population: {population:,}  |  "
            f"MSI Score: {report.sustainability_index_score}/100 ({report.sustainability_grade})  |  "
            f"Generated: {datetime.now().strftime('%Y-%m-%d %H:%M')}",
            fontsize=8.5, color="#374151",
        )
        if report.ai_audit_summary:
            ax_hdr.text(0.0, 0.04, _wrap(report.ai_audit_summary, 105), fontsize=8.0, color="#1d4ed8")

        # Executive Summary Box
        ax_sum = fig.add_axes([0.07, 0.70, 0.86, 0.12])
        ax_sum.axis("off")
        ax_sum.text(0.0, 0.90, "Executive Summary", fontsize=10.5, fontweight="bold", color="#111827")
        ax_sum.text(0.0, 0.72, _wrap(report.executive_summary, 102), fontsize=8.4, color="#1f2937", va="top")

        # Chart 1: MSI Sub-Score Breakdown
        ax_msi = fig.add_axes([0.28, 0.44, 0.63, 0.21])
        labels = [
            "Thermal UHI (25%)",
            "Stormwater (25%)",
            "Solar PV (20%)",
            "Green Equity (15%)",
            "Carbon Offset (15%)",
        ]
        vals = [
            report.msi_breakdown.thermal_score,
            report.msi_breakdown.water_score,
            report.msi_breakdown.solar_score,
            report.msi_breakdown.green_score,
            report.msi_breakdown.carbon_score,
        ]
        colors = ["#eab308", "#0284c7", "#0f766e", "#16a34a", "#7c3aed"]
        y_pos = range(len(labels))
        bars = ax_msi.barh(list(y_pos), vals, color=colors, height=0.58)
        ax_msi.set_yticks(list(y_pos))
        ax_msi.set_yticklabels(labels, fontsize=8.5)
        ax_msi.set_xlim(0, 110)
        ax_msi.invert_yaxis()
        ax_msi.set_title("MSI Mathematical Breakdown (0–100)", fontsize=10, fontweight="bold", loc="left")
        ax_msi.grid(axis="x", linestyle="--", alpha=0.4)
        for bar, v in zip(bars, vals):
            ax_msi.text(v + 1.5, bar.get_y() + bar.get_height() / 2, f"{v:.1f}", va="center", fontsize=8)

        # Chart 2: Physical Land-Budget Feasibility
        ax_land = fig.add_axes([0.07, 0.28, 0.86, 0.10])
        lb = report.land_budget
        left = 0.0
        for name, val, col in [
            ("Roofs", lb.built_roof_pct, "#64748b"),
            ("Paved", lb.paved_pct, "#94a3b8"),
            ("Base Green", lb.baseline_green_pct, "#16a34a"),
            ("Added Green", lb.proposed_green_addition_pct, "#4ade80"),
        ]:
            ax_land.barh([0], [val], left=left, color=col, height=0.45, label=f"{name} ({val:.1f}%)")
            left += val
        ax_land.axvline(100.0, color="#dc2626", linestyle="--", linewidth=1.2)
        ax_land.set_xlim(0, max(105.0, left + 5.0))
        ax_land.set_yticks([])
        ax_land.set_title("Physical Land-Budget Allocation (%)", fontsize=10, fontweight="bold", loc="left")
        ax_land.legend(loc="upper center", bbox_to_anchor=(0.5, -0.25), ncol=4, fontsize=7.8, frameon=False)

        # Key Civic Equivalencies & Feasibility Note
        ax_eq = fig.add_axes([0.07, 0.06, 0.86, 0.16])
        ax_eq.axis("off")
        em = report.environmental_metrics
        he = report.humanized_equivalencies
        ax_eq.text(0.0, 0.92, "Environmental Returns & Feasibility Audit", fontsize=10.5, fontweight="bold", color="#111827")
        bullets = (
            f"• Heat Island Cooling: -{em.temperature_reduction_celsius:.2f}°C  ({he.urban_heat_island_relief})\n"
            f"• Stormwater Retained: {em.annual_stormwater_retained_m3:,.0f} m³/yr (+{em.stormwater_retention_increase_pct:.1f}%, {he.olympic_swimming_pools_retained} Olympic pools)\n"
            f"• Clean Solar PV: {em.annual_solar_clean_mwh:,.1f} MWh/yr (powers {he.households_powered_solar:,} homes)  |  Carbon Offset: {em.annual_carbon_offset_tons:,.1f} t CO₂/yr ({he.cars_removed_annually:,} cars)\n"
            f"• Per-Capita Green: {em.green_space_per_capita_m2:.1f} m²/person ({he.per_capita_green_status})\n"
            f"• Land Budget: {_wrap(lb.feasibility_note, 98)}"
        )
        ax_eq.text(0.0, 0.78, bullets, fontsize=8.2, color="#1f2937", va="top", linespacing=1.45)

        pdf.savefig(fig)
        plt.close(fig)

        # ------------------------------------------------------------------
        # Page 2+: Decision Provenance, UN SDG 11 Scorecard & Roadmap (auto-paginated)
        # ------------------------------------------------------------------
        def _new_text_page(header_title: str):
            f = plt.figure(figsize=(8.27, 11.69))
            f.patch.set_facecolor("white")
            a = f.add_axes([0.07, 0.05, 0.86, 0.90])
            a.axis("off")
            a.text(0.0, 0.98, header_title, fontsize=11.5, fontweight="bold", color="#0f766e")
            return f, a, 0.945

        fig2, ax2, y = _new_text_page("Decision Provenance — On What Basis & Why Best for This Site")
        try:
            for item in report.decision_basis:
                block = (
                    f"Evidence: {item.observed_evidence}\n"
                    f"Basis: {item.scientific_basis}\n"
                    f"Strategy: {item.selected_strategy}\n"
                    f"Why Best: {item.why_best_for_site}\n"
                    f"Trade-off: {item.tradeoff_note}"
                )
                wrapped = _wrap(block, 102)
                needed = 0.035 + 0.017 * (wrapped.count("\n") + 1.5)
                if y - needed < 0.06:
                    pdf.savefig(fig2)
                    plt.close(fig2)
                    fig2, ax2, y = _new_text_page("Decision Provenance (Continued)")
                ax2.text(0.0, y, f"{item.criterion}  [{item.sdg_target}]", fontsize=9.2, fontweight="bold", color="#111827")
                y -= 0.02
                ax2.text(0.01, y, wrapped, fontsize=7.6, color="#374151", va="top", linespacing=1.25)
                y -= 0.017 * (wrapped.count("\n") + 2)

            if y < 0.25:
                pdf.savefig(fig2)
                plt.close(fig2)
                fig2, ax2, y = _new_text_page("UN SDG 11 Alignment & Municipal Policy Roadmap")
            else:
                y -= 0.015
                ax2.text(0.0, y, "UN SDG 11 Alignment & Phased Municipal Policy Roadmap",
                         fontsize=11.0, fontweight="bold", color="#0f766e")
                y -= 0.025

            for sdg in report.sdg11_alignment:
                line = f"• {sdg.target} ({sdg.title}) — {sdg.status}: {sdg.measured_indicator}"
                ax2.text(0.0, y, _wrap(line, 104), fontsize=7.8, color="#1f2937", va="top")
                y -= 0.022

            y -= 0.01
            for p in report.policy_action_plan:
                pline = f"• {p.phase} ({p.timeline}) — {p.title}: {p.recommendation}"
                w = _wrap(pline, 102)
                needed = 0.017 * (w.count("\n") + 1.5)
                if y - needed < 0.05:
                    pdf.savefig(fig2)
                    plt.close(fig2)
                    fig2, ax2, y = _new_text_page("Phased Municipal Policy Roadmap (Continued)")
                ax2.text(0.0, y, w, fontsize=7.6, color="#1f2937", va="top", linespacing=1.25)
                y -= needed

            pdf.savefig(fig2)
        finally:
            plt.close(fig2)

    buf.seek(0)
    return buf.getvalue()
