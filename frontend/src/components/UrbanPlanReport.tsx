import { useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cpu,
  FileDown,
  Globe2,
  Layers,
  Scale,
  ShieldCheck,
  Sparkles,
  AlertTriangle,
  MapPin,
} from 'lucide-react';

export interface PuneSpatialData {
  ward_id: string;
  ward_name: string;
  zone_type: string;
  center_lat: number;
  center_lon: number;
  catchment_radius_m: number;
  total_area_hectares: number;
  est_population: number;
  spatial_metrics: {
    building_count: number;
    building_footprint_ha: number;
    baseline_built_roof_ratio: number;
    road_length_km: number;
    baseline_paved_ratio: number;
    green_natural_ha: number;
    baseline_green_ratio: number;
    waterway_count: number;
    waterway_length_km: number;
  };
  accessibility_15min: {
    score: number;
    pois_within_800m: number;
    pois_within_1200m: number;
    transit_stops_within_800m: number;
    transit_stops_within_1200m: number;
    parks_within_1200m: number;
    schools_healthcare_within_1200m: number;
  };
  map_preview: {
    roads: number[][][];
    waterways: number[][][];
    pois: Array<{ x: number; y: number; kind: string; name: string }>;
    transit: Array<{ x: number; y: number; kind: string; name: string }>;
  };
  data_source: string;
}

export interface MSIBreakdown {
  thermal_score: number;
  water_score: number;
  solar_score: number;
  green_score: number;
  carbon_score: number;
  baseline_score: number;
  weights: Record<string, number>;
}

export interface LandBudgetAudit {
  built_roof_pct: number;
  paved_pct: number;
  baseline_green_pct: number;
  proposed_green_addition_pct: number;
  post_intervention_green_pct: number;
  unallocated_open_pct: number;
  total_impervious_pct: number;
  feasible: boolean;
  feasibility_note: string;
}

export interface DecisionBasisItem {
  criterion: string;
  observed_evidence: string;
  benchmark_threshold: string;
  scientific_basis: string;
  selected_strategy: string;
  why_best_for_site: string;
  tradeoff_note: string;
  sdg_target: string;
}

export interface SDGAlignmentItem {
  target: string;
  title: string;
  status: string;
  measured_indicator: string;
  rationale: string;
}

export interface ResearchGapNote {
  gap_title: string;
  conventional_limitation: string;
  urbangenai_improvement: string;
}

export interface LiveAIAudit {
  sampleName: string;
  aidClass: string;
  confidence: number;
  vaeAnomalyLevel: string;
  vaeZScore: number;
  daePsnrDb?: number;
}

export interface FullSustainabilityReport {
  ward_name: string;
  sustainability_index_score: number;
  sustainability_grade: string;
  score_improvement_pct: number;
  environmental_metrics: {
    temperature_reduction_celsius: number;
    annual_stormwater_retained_m3: number;
    stormwater_retention_increase_pct: number;
    annual_clean_solar_kwh: number;
    annual_solar_clean_mwh: number;
    annual_carbon_offset_tons: number;
    net_carbon_sequestration_tons: number;
    avoided_grid_emissions_tons: number;
    green_space_per_capita_m2: number;
    baseline_green_per_capita_m2: number;
  };
  humanized_equivalencies: {
    cars_removed_annually: number;
    households_powered_solar: number;
    olympic_swimming_pools_retained: number;
    urban_heat_island_relief: string;
    per_capita_green_status: string;
  };
  policy_action_plan: Array<{
    phase: string;
    timeline: string;
    title: string;
    recommendation: string;
    expected_impact: string;
  }>;
  executive_summary: string;
  msi_breakdown?: MSIBreakdown;
  land_budget?: LandBudgetAudit;
  decision_basis?: DecisionBasisItem[];
  sdg11_alignment?: SDGAlignmentItem[];
  research_gap_notes?: ResearchGapNote[];
  ai_audit_summary?: string | null;
}

interface UrbanPlanReportProps {
  report: FullSustainabilityReport;
  totalAreaHa: number;
  population: number;
  liveAudit: LiveAIAudit | null;
  minigptDraft: string | null;
  puneSpatial?: PuneSpatialData | null;
  onDownloadPdf?: () => void;
  pdfLoading?: boolean;
}

export default function UrbanPlanReport({
  report,
  totalAreaHa,
  population,
  liveAudit,
  minigptDraft,
  puneSpatial,
  onDownloadPdf,
  pdfLoading,
}: UrbanPlanReportProps) {
  const [expandedIdx, setExpandedIdx] = useState<Record<number, boolean>>({
    0: true,
    1: true,
    2: false,
    3: false,
  });
  const [showResearchGaps, setShowResearchGaps] = useState(true);

  const toggleAll = (expand: boolean) => {
    const next: Record<number, boolean> = {};
    (report.decision_basis ?? []).forEach((_, idx) => {
      next[idx] = expand;
    });
    setExpandedIdx(next);
  };

  const handlePrintPdf = () => {
    toggleAll(true);
    setShowResearchGaps(true);
    setTimeout(() => window.print(), 120);
  };

  const msiBars = report.msi_breakdown
    ? [
        { label: 'Thermal Mitigation (UHI)', weight: '25%', score: report.msi_breakdown.thermal_score, color: '#eab308' },
        { label: 'Stormwater Retention (TR-55)', weight: '25%', score: report.msi_breakdown.water_score, color: '#0284c7' },
        { label: 'Solar Decarbonization (PVWatts)', weight: '20%', score: report.msi_breakdown.solar_score, color: 'var(--accent)' },
        { label: 'Green Space Equity (WHO)', weight: '15%', score: report.msi_breakdown.green_score, color: 'var(--accent-green)' },
        { label: 'Carbon Offset (IPCC Tier 1)', weight: '15%', score: report.msi_breakdown.carbon_score, color: '#8b5cf6' },
      ]
    : [];

  return (
    <div id="urban-plan-formal-report" style={{ marginTop: 24, display: 'flex', flexDirection: 'column', gap: 20 }}>
      <style>{`
        @media print {
          body * { visibility: hidden; }
          #urban-plan-formal-report, #urban-plan-formal-report * { visibility: visible; }
          #urban-plan-formal-report {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            color: #111827 !important;
            background: #ffffff !important;
            padding: 16px;
          }
          .no-print { display: none !important; }
          .card { break-inside: avoid; border: 1px solid #d1d5db !important; background: #ffffff !important; }
        }
      `}</style>

      {/* 1. Formal Report Header & Actions */}
      <div className="card" style={{ borderTop: '4px solid var(--accent-green)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16 }}>
          <div>
            <div style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--accent-green)', marginBottom: 4 }}>
              UrbanGenAI Glass-Box Decision Support Report
            </div>
            <h2 style={{ margin: 0, fontSize: '1.35rem', color: 'var(--text)' }}>
              {report.ward_name}
            </h2>
            <div style={{ fontSize: '0.82rem', color: 'var(--muted)', marginTop: 4 }}>
              Area: {totalAreaHa.toFixed(1)} ha · Population: {population.toLocaleString()} residents · MSI Score: <strong>{report.sustainability_index_score}/100</strong> ({report.sustainability_grade})
            </div>
          </div>

          <div className="no-print" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => toggleAll(true)}
              className="btn"
              style={{ width: 'auto', margin: 0, padding: '7px 12px', fontSize: '0.78rem', background: 'var(--surface-inset)', color: 'var(--text)', border: '1px solid var(--border)' }}
            >
              Expand All Rationale
            </button>
            <button
              type="button"
              onClick={() => toggleAll(false)}
              className="btn"
              style={{ width: 'auto', margin: 0, padding: '7px 12px', fontSize: '0.78rem', background: 'var(--surface-inset)', color: 'var(--text)', border: '1px solid var(--border)' }}
            >
              Collapse Rationale
            </button>
            <button
              type="button"
              onClick={handlePrintPdf}
              className="btn"
              style={{ width: 'auto', margin: 0, padding: '7px 12px', fontSize: '0.78rem', background: 'var(--surface-inset)', color: 'var(--text)', border: '1px solid var(--border)' }}
            >
              Print View
            </button>
            {onDownloadPdf && (
              <button
                type="button"
                onClick={onDownloadPdf}
                disabled={pdfLoading}
                className="btn"
                style={{ width: 'auto', margin: 0, padding: '7px 14px', fontSize: '0.8rem', display: 'inline-flex', alignItems: 'center', gap: 6 }}
              >
                <FileDown size={15} /> {pdfLoading ? 'Generating PDF…' : 'Download Formal PDF'}
              </button>
            )}
          </div>
        </div>

        {(liveAudit || report.ai_audit_summary) && (
          <div style={{ marginTop: 14, padding: '10px 14px', borderRadius: 6, background: 'var(--badge-blue-bg)', border: '1px solid var(--badge-blue-border)', fontSize: '0.82rem', color: 'var(--text)', display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <Cpu size={16} style={{ color: 'var(--accent)', flexShrink: 0 }} />
            <span>
              <strong>Integrated AID Vision Audit:</strong>{' '}
              {liveAudit
                ? `Sample "${liveAudit.sampleName}" → Land-Use Classifier classified as ${liveAudit.aidClass} (${(liveAudit.confidence * 100).toFixed(1)}% confidence) · Spatial β-VAE Anomaly: ${liveAudit.vaeAnomalyLevel} (z = ${liveAudit.vaeZScore >= 0 ? '+' : ''}${liveAudit.vaeZScore.toFixed(2)})${liveAudit.daePsnrDb ? ` · DAE PSNR: ${liveAudit.daePsnrDb.toFixed(2)} dB` : ''}.`
                : report.ai_audit_summary}
            </span>
          </div>
        )}
      </div>

      {/* 1B. Live Pune OSM Spatial Map & 15-Minute City Accessibility */}
      {puneSpatial && (
        <div className="card">
          <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <MapPin size={17} style={{ color: 'var(--accent)' }} /> Live Pune OSM Spatial Geometry &amp; 15-Minute City Equity
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--muted)', marginBottom: 12 }}>
            {puneSpatial.data_source} · Center: ({puneSpatial.center_lat.toFixed(4)}°N, {puneSpatial.center_lon.toFixed(4)}°E) · Radius: {puneSpatial.catchment_radius_m} m
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: 18, alignItems: 'center' }}>
            <div style={{ background: '#0b1117', border: '1px solid var(--border)', borderRadius: 8, padding: 10 }}>
              <svg viewBox="0 0 1000 1000" style={{ width: '100%', maxHeight: 280, display: 'block' }} role="img" aria-label="Pune OSM 1.2km catchment vector map">
                <circle cx={500} cy={500} r={495} fill="#0f172a" stroke="#334155" strokeWidth={2} />
                <circle cx={500} cy={500} r={333} fill="none" stroke="#38bdf8" strokeWidth={1.5} strokeDasharray="8,6" />
                {puneSpatial.map_preview.roads.filter((pts) => pts.length >= 2).map((pts, i) => (
                  <polyline key={`r-${i}`} fill="none" stroke="#475569" strokeWidth={2.2} points={pts.map((p) => `${p[0]},${p[1]}`).join(' ')} />
                ))}
                {puneSpatial.map_preview.waterways.filter((pts) => pts.length >= 2).map((pts, i) => (
                  <polyline key={`w-${i}`} fill="none" stroke="#0ea5e9" strokeWidth={3.2} points={pts.map((p) => `${p[0]},${p[1]}`).join(' ')} />
                ))}
                {puneSpatial.map_preview.pois.map((pt, i) => (
                  <circle key={`p-${i}`} cx={pt.x} cy={pt.y} r={5.5} fill="#4ade80">
                    <title>{`${pt.kind}: ${pt.name || 'POI'}`}</title>
                  </circle>
                ))}
                {puneSpatial.map_preview.transit.map((pt, i) => (
                  <circle key={`t-${i}`} cx={pt.x} cy={pt.y} r={7} fill="#facc15" stroke="#0f172a" strokeWidth={1.5}>
                    <title>{`Transit (${pt.kind}): ${pt.name || 'Stop'}`}</title>
                  </circle>
                ))}
                <circle cx={500} cy={500} r={10} fill="#ef4444" stroke="#ffffff" strokeWidth={2.5} />
              </svg>
              <div style={{ display: 'flex', justifyContent: 'center', gap: 14, fontSize: '0.72rem', color: '#cbd5e1', marginTop: 6, flexWrap: 'wrap' }}>
                <span>🔴 Ward Center</span>
                <span>🔵 Waterways / 800m Ring</span>
                <span>🟢 POIs</span>
                <span>🟡 Transit Stops</span>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, fontSize: '0.8rem' }}>
              <div style={{ padding: 10, borderRadius: 6, background: 'var(--surface-inset)', border: '1px solid var(--border)' }}>
                <div style={{ color: 'var(--muted)', fontSize: '0.72rem' }}>15-Min City Score</div>
                <strong style={{ fontSize: '1.25rem', color: 'var(--accent-green)' }}>{puneSpatial.accessibility_15min.score} / 100</strong>
              </div>
              <div style={{ padding: 10, borderRadius: 6, background: 'var(--surface-inset)', border: '1px solid var(--border)' }}>
                <div style={{ color: 'var(--muted)', fontSize: '0.72rem' }}>OSM Buildings</div>
                <strong style={{ fontSize: '1.1rem' }}>{puneSpatial.spatial_metrics.building_count.toLocaleString()} ({puneSpatial.spatial_metrics.building_footprint_ha} ha)</strong>
              </div>
              <div style={{ padding: 10, borderRadius: 6, background: 'var(--surface-inset)', border: '1px solid var(--border)' }}>
                <div style={{ color: 'var(--muted)', fontSize: '0.72rem' }}>POIs ≤ 800 m / 1.2 km</div>
                <strong>{puneSpatial.accessibility_15min.pois_within_800m} / {puneSpatial.accessibility_15min.pois_within_1200m}</strong>
              </div>
              <div style={{ padding: 10, borderRadius: 6, background: 'var(--surface-inset)', border: '1px solid var(--border)' }}>
                <div style={{ color: 'var(--muted)', fontSize: '0.72rem' }}>Transit ≤ 800 m</div>
                <strong>{puneSpatial.accessibility_15min.transit_stops_within_800m} stops</strong>
              </div>
              <div style={{ padding: 10, borderRadius: 6, background: 'var(--surface-inset)', border: '1px solid var(--border)' }}>
                <div style={{ color: 'var(--muted)', fontSize: '0.72rem' }}>Road Network</div>
                <strong>{puneSpatial.spatial_metrics.road_length_km} km</strong>
              </div>
              <div style={{ padding: 10, borderRadius: 6, background: 'var(--surface-inset)', border: '1px solid var(--border)' }}>
                <div style={{ color: 'var(--muted)', fontSize: '0.72rem' }}>Waterways / Parks</div>
                <strong>{puneSpatial.spatial_metrics.waterway_length_km} km / {puneSpatial.accessibility_15min.parks_within_1200m} parks</strong>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. MSI Glass-Box Breakdown & Land-Budget Feasibility */}
      {(msiBars.length > 0 || report.land_budget) && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 20 }}>
          {msiBars.length > 0 && (
            <div className="card">
              <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Scale size={17} style={{ color: 'var(--accent)' }} /> MSI Score Mathematical Basis (0–100)
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--muted)', marginBottom: 12 }}>
                Transparent weighted sum (Baseline: {report.msi_breakdown?.baseline_score} → Proposed: {report.sustainability_index_score}):
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {msiBars.map((b) => (
                  <div key={b.label}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.79rem', marginBottom: 4 }}>
                      <span style={{ color: 'var(--text)' }}>{b.label} <span style={{ color: 'var(--muted)' }}>({b.weight})</span></span>
                      <strong style={{ fontFamily: 'var(--font-mono)', color: 'var(--text)' }}>{b.score.toFixed(1)} / 100</strong>
                    </div>
                    <div style={{ height: 7, borderRadius: 999, background: 'var(--surface-inset)', overflow: 'hidden' }}>
                      <div style={{ width: `${Math.min(100, Math.max(0, b.score))}%`, height: '100%', background: b.color }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {report.land_budget && (
            <div className="card">
              <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Layers size={17} style={{ color: 'var(--accent-green)' }} /> Physical Land-Budget Feasibility
              </div>
              <div style={{ display: 'flex', height: 14, borderRadius: 6, overflow: 'hidden', border: '1px solid var(--border)', marginBottom: 12 }}>
                <div style={{ width: `${Math.min(100, report.land_budget.built_roof_pct)}%`, background: '#64748b' }} title={`Roofs: ${report.land_budget.built_roof_pct}%`} />
                <div style={{ width: `${Math.min(100, report.land_budget.paved_pct)}%`, background: '#94a3b8' }} title={`Paved: ${report.land_budget.paved_pct}%`} />
                <div style={{ width: `${Math.min(100, report.land_budget.baseline_green_pct)}%`, background: '#16a34a' }} title={`Baseline Green: ${report.land_budget.baseline_green_pct}%`} />
                <div style={{ width: `${Math.min(100, report.land_budget.proposed_green_addition_pct)}%`, background: '#4ade80' }} title={`Added Green: ${report.land_budget.proposed_green_addition_pct}%`} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, fontSize: '0.78rem', marginBottom: 12 }}>
                <div>Roofs: <strong>{report.land_budget.built_roof_pct}%</strong></div>
                <div>Paved Impervious: <strong>{report.land_budget.paved_pct}%</strong></div>
                <div>Post-Plan Green: <strong>{report.land_budget.post_intervention_green_pct}%</strong></div>
                <div>Total Impervious: <strong>{report.land_budget.total_impervious_pct}%</strong></div>
              </div>
              <div style={{
                padding: '10px 12px',
                borderRadius: 6,
                fontSize: '0.8rem',
                lineHeight: 1.5,
                background: report.land_budget.feasible ? 'var(--badge-green-bg)' : 'var(--warn-wash)',
                border: `1px solid ${report.land_budget.feasible ? 'var(--badge-green-border)' : 'var(--warn)'}`,
                color: 'var(--text)',
                display: 'flex',
                gap: 8,
                alignItems: 'flex-start',
              }}>
                {report.land_budget.feasible
                  ? <CheckCircle2 size={16} style={{ color: 'var(--accent-green)', flexShrink: 0, marginTop: 2 }} />
                  : <AlertTriangle size={16} style={{ color: 'var(--warn)', flexShrink: 0, marginTop: 2 }} />}
                <span>{report.land_budget.feasibility_note}</span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 3. Glass-Box Decision Provenance: On What Basis & Why Best */}
      {report.decision_basis && report.decision_basis.length > 0 && (
        <div className="card">
          <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <ShieldCheck size={18} style={{ color: 'var(--accent)' }} /> Decision Provenance — Basis, Relevance &amp; Why This Is Best for This Site
          </div>
          <div style={{ fontSize: '0.82rem', color: 'var(--muted)', marginBottom: 14 }}>
            Every planning recommendation below is traced to its triggering site observation, governing physical standard, site-specific rationale, and multi-objective trade-off:
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {report.decision_basis.map((item, idx) => {
              const isOpen = !!expandedIdx[idx];
              return (
                <div key={item.criterion} style={{ border: '1px solid var(--border)', borderRadius: 8, background: 'var(--surface-inset)', overflow: 'hidden' }}>
                  <button
                    type="button"
                    onClick={() => setExpandedIdx((prev) => ({ ...prev, [idx]: !prev[idx] }))}
                    style={{
                      width: '100%',
                      padding: '12px 16px',
                      background: 'transparent',
                      border: 'none',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      cursor: 'pointer',
                      textAlign: 'left',
                      color: 'var(--text)',
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>{item.criterion}</div>
                      <div style={{ fontSize: '0.79rem', color: 'var(--muted)', marginTop: 2 }}>{item.selected_strategy}</div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                      <span style={{ fontSize: '0.72rem', padding: '2px 8px', borderRadius: 999, background: 'var(--badge-blue-bg)', color: 'var(--badge-blue-text)', border: '1px solid var(--badge-blue-border)' }}>
                        {item.sdg_target}
                      </span>
                      <span className="no-print">{isOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}</span>
                    </div>
                  </button>

                  {isOpen && (
                    <div style={{ padding: '0 16px 14px', borderTop: '1px solid var(--border)', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 12, paddingTop: 12, fontSize: '0.81rem', lineHeight: 1.55 }}>
                      <div>
                        <strong style={{ color: 'var(--accent)' }}>Observed Evidence (Trigger):</strong>
                        <div style={{ color: 'var(--text)', marginTop: 2 }}>{item.observed_evidence}</div>
                      </div>
                      <div>
                        <strong style={{ color: 'var(--accent2)' }}>Scientific / Policy Basis:</strong>
                        <div style={{ color: 'var(--text)', marginTop: 2 }}>{item.scientific_basis}</div>
                        <div style={{ color: 'var(--muted)', fontSize: '0.76rem', marginTop: 2 }}>Threshold: {item.benchmark_threshold}</div>
                      </div>
                      <div>
                        <strong style={{ color: 'var(--accent-green)' }}>Why Best for This Place:</strong>
                        <div style={{ color: 'var(--text)', marginTop: 2 }}>{item.why_best_for_site}</div>
                      </div>
                      <div>
                        <strong style={{ color: 'var(--warn)' }}>Trade-Off &amp; Governance Caveat:</strong>
                        <div style={{ color: 'var(--muted)', marginTop: 2 }}>{item.tradeoff_note}</div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 4. UN SDG 11 Alignment Scorecard */}
      {report.sdg11_alignment && report.sdg11_alignment.length > 0 && (
        <div className="card">
          <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Globe2 size={18} style={{ color: 'var(--accent-green)' }} /> UN SDG 11 Sustainable Cities Alignment
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
            {report.sdg11_alignment.map((sdg) => (
              <div key={sdg.target} style={{ padding: 14, borderRadius: 6, background: 'var(--surface-inset)', border: '1px solid var(--border)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <strong style={{ color: 'var(--accent)', fontSize: '0.84rem' }}>{sdg.target}</strong>
                  <span style={{ fontSize: '0.72rem', padding: '2px 7px', borderRadius: 999, background: 'var(--badge-green-bg)', color: 'var(--badge-green-text)', border: '1px solid var(--badge-green-border)' }}>
                    {sdg.status}
                  </span>
                </div>
                <div style={{ fontWeight: 600, fontSize: '0.84rem', color: 'var(--text)', marginBottom: 4 }}>{sdg.title}</div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: 'var(--accent-green)', marginBottom: 6 }}>{sdg.measured_indicator}</div>
                <div style={{ fontSize: '0.77rem', color: 'var(--muted)', lineHeight: 1.45 }}>{sdg.rationale}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 5. MiniGPT Advisory Narrative (if generated) */}
      {minigptDraft && (
        <div className="card">
          <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Sparkles size={17} style={{ color: 'var(--accent)' }} /> MiniGPT Advisory Policy Synthesis (3.23M Causal Transformer)
          </div>
          <pre style={{ margin: 0, whiteSpace: 'pre-wrap', fontFamily: 'var(--font-mono)', fontSize: '0.81rem', lineHeight: 1.55, color: 'var(--text)', background: 'var(--surface-inset)', padding: 14, borderRadius: 6, border: '1px solid var(--border)' }}>
            {minigptDraft}
          </pre>
        </div>
      )}

      {/* 6. Research Gap & Accountability Contribution */}
      {report.research_gap_notes && report.research_gap_notes.length > 0 && (
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: showResearchGaps ? 12 : 0 }}>
            <div className="card-title" style={{ margin: 0 }}>Research Gap &amp; Methodological Accountability (XGeoAI / SDG 11)</div>
            <button
              type="button"
              className="no-print"
              onClick={() => setShowResearchGaps((v) => !v)}
              style={{ background: 'transparent', border: 'none', color: 'var(--accent)', cursor: 'pointer', fontSize: '0.8rem' }}
            >
              {showResearchGaps ? 'Hide' : 'Show'}
            </button>
          </div>
          {showResearchGaps && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 12 }}>
              {report.research_gap_notes.map((gap) => (
                <div key={gap.gap_title} style={{ padding: 12, borderRadius: 6, background: 'var(--surface-inset)', border: '1px solid var(--border)', fontSize: '0.79rem', lineHeight: 1.5 }}>
                  <div style={{ fontWeight: 700, color: 'var(--text)', marginBottom: 6 }}>{gap.gap_title}</div>
                  <div style={{ color: 'var(--muted)', marginBottom: 6 }}><strong>Existing Gap:</strong> {gap.conventional_limitation}</div>
                  <div style={{ color: 'var(--text)' }}><strong style={{ color: 'var(--accent-green)' }}>UrbanGenAI Contribution:</strong> {gap.urbangenai_improvement}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
