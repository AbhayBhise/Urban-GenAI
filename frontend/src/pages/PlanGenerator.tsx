import React, { useEffect, useRef, useState } from 'react';
import {
  Leaf,
  Sun,
  Droplets,
  Car,
  Home,
  CheckCircle2,
  Sliders,
  Calendar,
  Copy,
  FileText,
  ShieldCheck,
  TrendingUp,
  Activity,
  Layers,
  Cpu,
  Sparkles,
  Upload,
  Loader2,
  AlertTriangle,
  Download,
  Ruler,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import TransparencyBanner from '../lib/TransparencyBanner';
import ModelUseCaseCard from '../components/ModelUseCaseCard';
import UrbanPlanReport, { FullSustainabilityReport, LiveAIAudit, PuneSpatialData } from '../components/UrbanPlanReport';
import UrbanVisualStudio, { UrbanStudioResult } from '../components/UrbanVisualStudio';
import Urban3DDigitalTwin from '../components/Urban3DDigitalTwin';

function parseParcelFootprint(footprint?: string, areaM2 = 16384): { width: number; height: number } {
  if (footprint) {
    const m = footprint.match(/([\d.]+)\s*m\s*x\s*([\d.]+)\s*m/i);
    if (m) {
      const w = parseFloat(m[1]);
      const h = parseFloat(m[2]);
      if (Number.isFinite(w) && Number.isFinite(h) && w > 0 && h > 0) {
        return { width: w, height: h };
      }
    }
  }
  const side = Math.sqrt(Math.max(areaM2, 100));
  return { width: side, height: side };
}

interface ZonePreset {
  ward_name: string;
  zone_type: string;
  total_area_hectares: number;
  population: number;
  baseline_green_ratio: number;
  baseline_built_roof_ratio: number;
  baseline_paved_ratio: number;
  recommended_interventions: {
    target_green_expansion_ratio: number;
    cool_roof_adoption_ratio: number;
    solar_rooftop_adoption_ratio: number;
    permeable_pavement_ratio: number;
    rainwater_harvesting_ratio: number;
  };
  context_notes: string;
}

export default function PlanGenerator() {
  const [activeTab, setActiveTab] = useState<'e2e-image' | 'sustainability' | 'minigpt'>('e2e-image');

  // End-to-End Picture-to-Sustainable-Plan State
  const [e2eFile, setE2eFile] = useState<File | null>(null);
  const [e2ePreviewUrl, setE2ePreviewUrl] = useState<string | null>(null);
  const [e2eGsd, setE2eGsd] = useState<number>(1.0);
  const [e2eWard, setE2eWard] = useState<string>('Uploaded Site Parcel');
  const [e2eScenarioMode, setE2eScenarioMode] = useState<'fast' | 'photorealistic' | 'both'>('fast');
  const [e2eLoading, setE2eLoading] = useState(false);
  const [e2eError, setE2eError] = useState<string | null>(null);
  const [e2eResult, setE2eResult] = useState<any>(null);
  const e2eInputRef = useRef<HTMLInputElement>(null);

  // Sustainability Planning State
  const [zonePresets, setZonePresets] = useState<ZonePreset[]>([]);
  const [selectedZoneIdx, setSelectedZoneIdx] = useState<number>(0);
  const [wardName, setWardName] = useState('Shivajinagar / Central Pune Ward');
  const [totalAreaHa, setTotalAreaHa] = useState(120.0);
  const [population, setPopulation] = useState(35000);
  const [baselineGreen, setBaselineGreen] = useState(0.12);
  const [baselineRoof, setBaselineRoof] = useState(0.38);
  const [baselinePaved, setBaselinePaved] = useState(0.35);

  // Intervention Sliders
  const [greenAddition, setGreenAddition] = useState(0.10);
  const [coolRoofRatio, setCoolRoofRatio] = useState(0.45);
  const [solarRoofRatio, setSolarRoofRatio] = useState(0.35);
  const [permeablePavementRatio, setPermeablePavementRatio] = useState(0.30);
  const [rainwaterRatio, setRainwaterRatio] = useState(0.50);

  const [sReport, setSReport] = useState<FullSustainabilityReport | null>(null);
  const [sLoading, setSLoading] = useState(false);
  const [evalProgress, setEvalProgress] = useState(0);
  const [sError, setSError] = useState<string | null>(null);
  const sliderDebounceRef = useRef<number | null>(null);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [liveAudit, setLiveAudit] = useState<LiveAIAudit | null>(null);
  const [auditLoading, setAuditLoading] = useState(false);
  const [auditError, setAuditError] = useState<string | null>(null);
  const [puneWards, setPuneWards] = useState<Array<{ id: string; name: string; zone_type: string }>>([]);
  const [puneSpatial, setPuneSpatial] = useState<PuneSpatialData | null>(null);
  const [spatialLoading, setSpatialLoading] = useState(false);
  const [pdfLoading, setPdfLoading] = useState(false);
  const evalSeqRef = useRef(0);

  // MiniGPT Text Generator State
  const [presets, setPresets] = useState<string[]>([]);
  const [prompt, setPrompt] = useState('');
  const [temperature, setTemperature] = useState(0.8);
  const [maxTokens, setMaxTokens] = useState(320);
  const [result, setResult] = useState<any>(null);
  const [gptLoading, setGptLoading] = useState(false);
  const [gptError, setGptError] = useState<string | null>(null);
  const [attachedFileName, setAttachedFileName] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Fetch Sustainability Baselines & MiniGPT Presets
  useEffect(() => {
    // 1. Fetch Pune Ward Baselines
    apiFetch('/sustainability/baselines')
      .then((r) => r.json())
      .then((d) => {
        if (d.zones && d.zones.length > 0) {
          setZonePresets(d.zones);
          applyPreset(d.zones[0]);
        }
      })
      .catch(() => {
        // Fallback default preset if API is starting up
        evaluatePlan();
      });

    // 2. Fetch MiniGPT Presets
    apiFetch('/generate/plan/presets')
      .then((r) => r.json())
      .then((d) => {
        setPresets(d.presets || []);
        if (d.presets?.length) setPrompt(d.presets[0]);
      })
      .catch(() => {});

    // 3. Fetch Live Pune OSM Ward list
    apiFetch('/pune/wards')
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.wards)) setPuneWards(d.wards);
      })
      .catch(() => {});
  }, []);

  const applyPreset = (preset: ZonePreset) => {
    setWardName(preset.ward_name);
    setTotalAreaHa(preset.total_area_hectares);
    setPopulation(preset.population);
    setBaselineGreen(preset.baseline_green_ratio);
    setBaselineRoof(preset.baseline_built_roof_ratio);
    setBaselinePaved(preset.baseline_paved_ratio);
    setPuneSpatial(null);

    const nextInterventions = preset.recommended_interventions;
    if (nextInterventions) {
      setGreenAddition(nextInterventions.target_green_expansion_ratio);
      setCoolRoofRatio(nextInterventions.cool_roof_adoption_ratio);
      setSolarRoofRatio(nextInterventions.solar_rooftop_adoption_ratio);
      setPermeablePavementRatio(nextInterventions.permeable_pavement_ratio);
      setRainwaterRatio(nextInterventions.rainwater_harvesting_ratio);
    }

    evaluatePlan(undefined, {
      ward_name: preset.ward_name,
      total_area_hectares: preset.total_area_hectares,
      population: preset.population,
      baseline_green_ratio: preset.baseline_green_ratio,
      baseline_built_roof_ratio: preset.baseline_built_roof_ratio,
      baseline_paved_ratio: preset.baseline_paved_ratio,
      ...(nextInterventions ?? {}),
    });
  };

  const baselineSumPct = (Number(baselineGreen) + Number(baselineRoof) + Number(baselinePaved)) * 100;
  const baselineInvalid = baselineSumPct > 100.01;

  const evaluatePlan = async (
    auditOverride?: LiveAIAudit | null,
    payloadOverrides?: Partial<Record<string, string | number>>
  ) => {
    const seq = ++evalSeqRef.current;
    setSLoading(true);
    setEvalProgress(12);
    setSError(null);
    const progTimer = window.setInterval(() => {
      setEvalProgress((p) => (p < 88 ? Math.min(88, p + 9) : p));
    }, 140);
    const activeAudit = auditOverride !== undefined ? auditOverride : liveAudit;
    try {
      const payload = {
        ward_name: wardName,
        total_area_hectares: Number(totalAreaHa),
        population: Number(population),
        baseline_green_ratio: Number(baselineGreen),
        baseline_built_roof_ratio: Number(baselineRoof),
        baseline_paved_ratio: Number(baselinePaved),
        target_green_expansion_ratio: Number(greenAddition),
        cool_roof_adoption_ratio: Number(coolRoofRatio),
        solar_rooftop_adoption_ratio: Number(solarRoofRatio),
        permeable_pavement_ratio: Number(permeablePavementRatio),
        rainwater_harvesting_ratio: Number(rainwaterRatio),
        ...payloadOverrides,
        detected_aid_class: activeAudit?.aidClass ?? null,
        classifier_confidence: activeAudit?.confidence ?? null,
        vae_anomaly_level: activeAudit?.vaeAnomalyLevel ?? null,
        vae_z_score: activeAudit?.vaeZScore ?? null,
      };

      const res = await apiFetch('/sustainability/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (seq !== evalSeqRef.current) return;
      if (!res.ok) {
        setSError(await res.text());
        return;
      }
      const data: FullSustainabilityReport = await res.json();
      if (seq === evalSeqRef.current) {
        setEvalProgress(100);
        setSReport(data);
      }
    } catch (e: any) {
      if (seq === evalSeqRef.current) setSError(String(e));
    } finally {
      window.clearInterval(progTimer);
      if (seq === evalSeqRef.current) setSLoading(false);
    }
  };

  const scheduleSliderEvaluate = (overrides: Partial<Record<string, number>>) => {
    if (baselineInvalid) return;
    if (sliderDebounceRef.current) window.clearTimeout(sliderDebounceRef.current);
    sliderDebounceRef.current = window.setTimeout(() => {
      evaluatePlan(undefined, overrides);
    }, 220);
  };

  const loadPuneSpatialWard = async (wardId: string) => {
    if (!wardId) return;
    setSpatialLoading(true);
    setSError(null);
    try {
      const res = await apiFetch(`/pune/ward/${encodeURIComponent(wardId)}/spatial`);
      if (!res.ok) throw new Error(await res.text());
      const data: PuneSpatialData = await res.json();
      setPuneSpatial(data);
      setWardName(data.ward_name);
      setTotalAreaHa(data.total_area_hectares);
      setPopulation(data.est_population);
      setBaselineGreen(data.spatial_metrics.baseline_green_ratio);
      setBaselineRoof(data.spatial_metrics.baseline_built_roof_ratio);
      setBaselinePaved(data.spatial_metrics.baseline_paved_ratio);
      await evaluatePlan(undefined, {
        ward_name: data.ward_name,
        total_area_hectares: data.total_area_hectares,
        population: data.est_population,
        baseline_green_ratio: data.spatial_metrics.baseline_green_ratio,
        baseline_built_roof_ratio: data.spatial_metrics.baseline_built_roof_ratio,
        baseline_paved_ratio: data.spatial_metrics.baseline_paved_ratio,
      });
    } catch (err: any) {
      setSError(String(err));
    } finally {
      setSpatialLoading(false);
    }
  };

  const downloadFormalPdf = async () => {
    setPdfLoading(true);
    setSError(null);
    try {
      const payload = {
        ward_name: wardName,
        total_area_hectares: Number(totalAreaHa),
        population: Number(population),
        baseline_green_ratio: Number(baselineGreen),
        baseline_built_roof_ratio: Number(baselineRoof),
        baseline_paved_ratio: Number(baselinePaved),
        target_green_expansion_ratio: Number(greenAddition),
        cool_roof_adoption_ratio: Number(coolRoofRatio),
        solar_rooftop_adoption_ratio: Number(solarRoofRatio),
        permeable_pavement_ratio: Number(permeablePavementRatio),
        rainwater_harvesting_ratio: Number(rainwaterRatio),
        detected_aid_class: liveAudit?.aidClass ?? null,
        classifier_confidence: liveAudit?.confidence ?? null,
        vae_anomaly_level: liveAudit?.vaeAnomalyLevel ?? null,
        vae_z_score: liveAudit?.vaeZScore ?? null,
      };
      const res = await apiFetch('/sustainability/report/pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error(await res.text());
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `UrbanGenAI_Plan_${wardName.replace(/[^a-zA-Z0-9_-]+/g, '_').slice(0, 36)}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err: any) {
      setSError(String(err));
    } finally {
      setPdfLoading(false);
    }
  };

  const runLiveAidAudit = async (uploadedFile?: File) => {
    setAuditLoading(true);
    setAuditError(null);
    try {
      let tileFile: File;
      let sampleLabel: string;
      if (uploadedFile) {
        tileFile = uploadedFile;
        sampleLabel = uploadedFile.name;
      } else {
        const sampleRes = await apiFetch('/sample/aid');
        if (!sampleRes.ok) throw new Error(await sampleRes.text());
        const blob = await sampleRes.blob();
        sampleLabel = 'AID Held-Out Test Tile';
        tileFile = new File([blob], 'aid_sample.jpg', { type: blob.type || 'image/jpeg' });
      }

      const clsForm = new FormData();
      clsForm.append('file', tileFile);
      const vaeForm = new FormData();
      vaeForm.append('file', tileFile);

      // Bulkhead isolation: if one model fails, the other's real evidence still attaches
      const [clsSettled, vaeSettled] = await Promise.allSettled([
        apiFetch('/infer/classifier', { method: 'POST', body: clsForm, timeoutMs: 120000 }),
        apiFetch('/infer/vae', { method: 'POST', body: vaeForm, timeoutMs: 120000 }),
      ]);

      const warnings: string[] = [];
      let aidClass = 'Unavailable';
      let confidence = 0;
      if (clsSettled.status === 'fulfilled' && clsSettled.value.ok) {
        const clsData = await clsSettled.value.json();
        const topPred = clsData.predictions?.[0];
        aidClass = topPred?.class ?? topPred?.class_name ?? 'Unknown';
        const rawConf = typeof topPred?.confidence === 'number' ? topPred.confidence : 0;
        confidence = rawConf > 1 ? rawConf / 100 : rawConf;
      } else {
        warnings.push('Classifier unavailable');
      }

      let vaeAnomalyLevel = 'Unavailable';
      let vaeZScore = 0;
      if (vaeSettled.status === 'fulfilled' && vaeSettled.value.ok) {
        const vaeData = await vaeSettled.value.json();
        vaeAnomalyLevel = vaeData.anomaly_level ?? 'Typical';
        vaeZScore = typeof vaeData.anomaly_score === 'number' ? vaeData.anomaly_score : 0;
      } else {
        warnings.push('Spatial β-VAE unavailable');
      }

      if (warnings.length === 2) {
        throw new Error('Both Land-Use Classifier and Spatial β-VAE endpoints failed.');
      }
      if (warnings.length > 0) {
        setAuditError(`Partial audit (${warnings.join(', ')})`);
      }

      const nextAudit: LiveAIAudit = {
        sampleName: sampleLabel,
        aidClass,
        confidence,
        vaeAnomalyLevel,
        vaeZScore,
      };
      setLiveAudit(nextAudit);
      await evaluatePlan(nextAudit);
    } catch (err: any) {
      setAuditError(String(err));
    } finally {
      setAuditLoading(false);
    }
  };

  const handleStudioComplete = (studio: UrbanStudioResult, audit: LiveAIAudit) => {
    setLiveAudit(audit);
    setPuneSpatial(null);
    setWardName(`Analyzed Parcel (${studio.detected_class})`);
    setBaselineGreen(studio.inferred_site_profile.baseline_green_ratio);
    setBaselineRoof(studio.inferred_site_profile.baseline_built_roof_ratio);
    setBaselinePaved(studio.inferred_site_profile.baseline_paved_ratio);
    setGreenAddition(studio.inferred_site_profile.target_green_expansion_ratio);
    setCoolRoofRatio(studio.inferred_site_profile.cool_roof_adoption_ratio);
    setSolarRoofRatio(studio.inferred_site_profile.solar_rooftop_adoption_ratio);
    setPermeablePavementRatio(studio.inferred_site_profile.permeable_pavement_ratio);
    setRainwaterRatio(studio.inferred_site_profile.rainwater_harvesting_ratio);
    setSReport(studio.sustainability_report);
  };

  // Run initial evaluation once on mount
  useEffect(() => {
    evaluatePlan();
  }, []);

  const copySummaryToClipboard = () => {
    if (sReport?.executive_summary) {
      navigator.clipboard.writeText(sReport.executive_summary);
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 2500);
    }
  };

  // MiniGPT Generator Methods
  const generateGpt = async () => {
    setGptLoading(true);
    setGptError(null);
    setResult(null);
    try {
      const res = await apiFetch('/generate/plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, max_new_tokens: maxTokens, temperature }),
      });
      if (!res.ok) {
        setGptError(res.status === 401 ? 'API key required — configure in the sidebar.' : await res.text());
        return;
      }
      setResult(await res.json());
    } catch (e: any) {
      setGptError(String(e));
    } finally {
      setGptLoading(false);
    }
  };

  const handleFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    setGptError(null);
    const reader = new FileReader();
    reader.onload = () => {
      setPrompt(String(reader.result ?? ''));
      setAttachedFileName(f.name);
    };
    reader.onerror = () => setGptError('Could not read the selected file.');
    reader.readAsText(f);
  };

  const handleE2EFile = (f: File | null) => {
    if (!f) return;
    setE2eError(null);
    setE2eResult(null);
    setE2eFile(f);
    setE2ePreviewUrl((prev) => {
      if (prev && prev.startsWith('blob:')) {
        try { URL.revokeObjectURL(prev); } catch {}
      }
      return URL.createObjectURL(f);
    });
  };

  const loadSampleForE2E = async () => {
    setE2eError(null);
    try {
      const res = await apiFetch('/sample/aid');
      if (!res.ok) throw new Error(await res.text());
      const clsName = res.headers.get('X-Class') || 'AID';
      const blob = await res.blob();
      const file = new File([blob], `${clsName}.jpg`, { type: blob.type || 'image/jpeg' });
      setE2eFile(file);
      setE2ePreviewUrl((prev) => {
        if (prev && prev.startsWith('blob:')) {
          try { URL.revokeObjectURL(prev); } catch {}
        }
        return URL.createObjectURL(blob);
      });
      setE2eWard(`Sample ${clsName} Site`);
      setE2eResult(null);
    } catch (e: any) {
      setE2eError(`Could not load sample tile: ${e?.message || e}`);
    }
  };

  const runE2EPipeline = async () => {
    if (!e2eFile) {
      setE2eError('Please upload an aerial/site photograph or load a sample tile first.');
      return;
    }
    setE2eLoading(true);
    setE2eError(null);
    try {
      const fd = new FormData();
      fd.append('file', e2eFile);
      fd.append('gsd_m_per_px', String(e2eGsd));
      fd.append('ward_name', e2eWard || 'Uploaded Site Parcel');
      fd.append('scenario_mode', e2eScenarioMode);
      const res = await apiFetch('/pipeline/sustainable-plan', { method: 'POST', body: fd, timeoutMs: 180000 });
      if (!res.ok) {
        const txt = await res.text();
        setE2eError(res.status === 401 ? 'API key required — configure in the sidebar.' : txt);
        return;
      }
      setE2eResult(await res.json());
    } catch (e: any) {
      setE2eError(String(e?.message || e));
    } finally {
      setE2eLoading(false);
    }
  };

  const downloadE2EReport = () => {
    if (!e2eResult) return;
    const blob = new Blob([JSON.stringify(e2eResult, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `urbangen_sustainable_plan_${e2eResult?.neural_telemetry?.classifier?.predicted_class || 'site'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      {/* Page Header */}
      <div className="panel-header" style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div
            style={{
              padding: '6px 10px',
              borderRadius: 6,
              background: 'var(--badge-green-bg)',
              color: 'var(--badge-green-text)',
              border: '1px solid var(--badge-green-border)',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              fontSize: '0.8rem',
              fontWeight: 600,
            }}
          >
            <Leaf size={14} /> Municipal Sustainability Framework
          </div>
          <span style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>
            Real-World Environmental Modeling & Policy Synthesis
          </span>
        </div>
        <h1 className="panel-title" style={{ marginTop: 8 }}>
          Sustainable Urban Planning & Environmental Engineering
        </h1>
        <div className="panel-desc">
          Evaluate municipal zone interventions using established microclimate (Oke 1982), hydrological (USDA TR-55),
          clean energy (NREL PVWatts), and carbon sequestration (IPCC Tier 1) standards with humanized impact metrics.
        </div>
      </div>

      <ModelUseCaseCard
        datasetRole="Calibrated with live Pune GIS land-use parcels, regional solar irradiance (1,850 kWh/m²/yr), and municipal rainfall patterns."
        inferenceAction="Models urban heat island attenuation, monsoon stormwater retention, rooftop clean solar generation, and phased municipal policy roadmaps."
        projectValue="Equips municipal planners, civic stakeholders, and evaluators with quantifiable environmental returns and actionable implementation milestones."
      />

      <div style={{ marginBottom: 20 }}>
        <TransparencyBanner />
      </div>

      {/* Tab Switcher */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 12,
          marginBottom: 24,
          borderBottom: '1px solid var(--border)',
          paddingBottom: 8,
        }}
      >
        <button
          onClick={() => setActiveTab('e2e-image')}
          className="btn"
          style={{
            width: 'auto',
            padding: '8px 18px',
            fontSize: '0.88rem',
            background: activeTab === 'e2e-image' ? 'var(--accent)' : 'transparent',
            color: activeTab === 'e2e-image' ? 'var(--btn-text)' : 'var(--text)',
            border: activeTab === 'e2e-image' ? '1px solid var(--accent)' : '1px solid var(--border)',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <Sparkles size={16} /> Picture-to-Sustainable-Plan (All 6 Models)
        </button>

        <button
          onClick={() => setActiveTab('sustainability')}
          className="btn"
          style={{
            width: 'auto',
            padding: '8px 18px',
            fontSize: '0.88rem',
            background: activeTab === 'sustainability' ? 'var(--accent)' : 'transparent',
            color: activeTab === 'sustainability' ? 'var(--btn-text)' : 'var(--text)',
            border: activeTab === 'sustainability' ? '1px solid var(--accent)' : '1px solid var(--border)',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <Activity size={16} /> Quantitative Environmental Planner
        </button>

        <button
          onClick={() => setActiveTab('minigpt')}
          className="btn"
          style={{
            width: 'auto',
            padding: '8px 18px',
            fontSize: '0.88rem',
            background: activeTab === 'minigpt' ? 'var(--accent)' : 'transparent',
            color: activeTab === 'minigpt' ? 'var(--btn-text)' : 'var(--text)',
            border: activeTab === 'minigpt' ? '1px solid var(--accent)' : '1px solid var(--border)',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <FileText size={16} /> MiniGPT Advisory Policy Text
        </button>
      </div>

      {/* ------------------------------------------------------------------------- */}
      {/* TAB 0: END-TO-END PICTURE-TO-SUSTAINABLE-PLAN (ALL 6 MODELS) */}
      {/* ------------------------------------------------------------------------- */}
      {activeTab === 'e2e-image' && (
        <div>
          {/* What Sustainable Planning Means */}
          <div className="card" style={{ marginBottom: 20, borderLeft: '4px solid #10b981' }}>
            <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Leaf size={18} style={{ color: '#10b981' }} /> What Sustainable Urban Planning Means in Practice
            </div>
            <p style={{ fontSize: '0.86rem', color: 'var(--text)', lineHeight: 1.55, marginBottom: 12 }}>
              Sustainable urban planning balances compact human development (Transit-Oriented Development &amp; optimized Floor Space Index)
              with measurable ecological carrying capacity: maintaining <strong>&ge; 9 m&sup2;/person</strong> of green canopy (WHO),
              capturing peak <strong>50 mm/hr</strong> monsoon runoff on-site via Sponge City permeable surfaces (USDA NRCS TR-55),
              attenuating Urban Heat Island thermal loads (<strong>1.0–2.5 &deg;C</strong> cooling via Oke&apos;s energy balance), and
              generating decentralized rooftop solar PV power — all executed locally on edge hardware for full municipal data sovereignty.
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 10 }}>
              {[
                { title: '1. Compact TOD Density', val: 'FSI 1.8–2.4 (Transit) | 0.0–0.2 (Buffer)' },
                { title: '2. Sponge City Hydrology', val: 'TR-55 Curve Number 92 -> 55–68' },
                { title: '3. Microclimate Relief', val: 'SRI >= 78 Cool Roofs + >= 20% Canopy' },
                { title: '4. Clean Energy & Edge AI', val: '0.20 kWp/m2 Solar + Air-Gapped Compute' },
              ].map((p) => (
                <div key={p.title} style={{ padding: '10px 12px', borderRadius: 8, background: 'var(--bg-elevated, rgba(16,185,129,0.06))', border: '1px solid var(--border)' }}>
                  <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--accent)' }}>{p.title}</div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--muted)', marginTop: 3 }}>{p.val}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Input & Scale Configuration Card */}
          <div className="card" style={{ marginBottom: 20 }}>
            <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Upload size={18} style={{ color: 'var(--accent)' }} /> Upload Site / Satellite Picture &amp; Configure Scale
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 16, alignItems: 'start' }}>
              <div>
                <input
                  ref={e2eInputRef}
                  type="file"
                  accept="image/*"
                  style={{ display: 'none' }}
                  onChange={(e) => handleE2EFile(e.target.files?.[0] || null)}
                />
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 12 }}>
                  <button
                    type="button"
                    className="btn"
                    style={{ width: 'auto', padding: '9px 16px', display: 'inline-flex', alignItems: 'center', gap: 8 }}
                    onClick={() => e2eInputRef.current?.click()}
                  >
                    <Upload size={15} /> Upload Site Photo
                  </button>
                  <button
                    type="button"
                    className="btn"
                    style={{ width: 'auto', padding: '9px 16px', background: 'transparent', color: 'var(--text)', border: '1px solid var(--border)' }}
                    onClick={loadSampleForE2E}
                  >
                    Load Sample AID Tile
                  </button>
                </div>
                {e2ePreviewUrl && (
                  <div style={{ marginTop: 8 }}>
                    <img
                      src={e2ePreviewUrl}
                      alt="Uploaded Site Preview"
                      style={{ width: 160, height: 160, objectFit: 'cover', borderRadius: 8, border: '1px solid var(--border)' }}
                    />
                    <div style={{ fontSize: '0.75rem', color: 'var(--muted)', marginTop: 4 }}>
                      {e2eFile?.name}
                    </div>
                  </div>
                )}
              </div>

              <div style={{ display: 'grid', gap: 12 }}>
                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: 4 }}>
                    Site / Ward Name
                  </label>
                  <input
                    type="text"
                    value={e2eWard}
                    onChange={(e) => setE2eWard(e.target.value)}
                    style={{ width: '100%', padding: '8px 10px', borderRadius: 6, border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text)' }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: 4 }}>
                    Map Scale / GSD (meters per pixel): <strong>{e2eGsd.toFixed(2)} m/px</strong>
                  </label>
                  <input
                    type="range"
                    min={0.3}
                    max={5.0}
                    step={0.1}
                    value={e2eGsd}
                    onChange={(e) => setE2eGsd(parseFloat(e.target.value))}
                    style={{ width: '100%' }}
                  />
                  <div style={{ fontSize: '0.74rem', color: 'var(--muted)' }}>
                    Controls physical footprint scaling (e.g., 128&times;128 px @ 1.0 m/px = 128 m &times; 128 m = 1.64 ha).
                  </div>
                </div>
                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: 4 }}>
                    Counterfactual Scenario Synthesizer
                  </label>
                  <select
                    value={e2eScenarioMode}
                    onChange={(e) => setE2eScenarioMode(e.target.value as any)}
                    style={{ width: '100%', padding: '8px 10px', borderRadius: 6, border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text)' }}
                  >
                    <option value="fast">Fast Edge Mode (Residual cDCGAN — 3.7 ms GPU / ~34 ms CPU)</option>
                    <option value="photorealistic">Photorealistic Mode (20-Step DDIM Diffusion)</option>
                    <option value="both">Dual Comparison (cDCGAN + DDIM Diffusion)</option>
                  </select>
                </div>
                <button
                  type="button"
                  className="btn"
                  disabled={e2eLoading || !e2eFile}
                  onClick={runE2EPipeline}
                  style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '10px 18px' }}
                >
                  {e2eLoading ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
                  {e2eLoading ? 'Running 6-Model Sustainable Pipeline...' : 'Generate Full 6-Model Sustainable Plan'}
                </button>
              </div>
            </div>
            {e2eError && (
              <div style={{ marginTop: 12, padding: '10px 14px', borderRadius: 8, background: 'rgba(225,29,72,0.1)', border: '1px solid rgba(225,29,72,0.35)', color: '#fb7185', fontSize: '0.85rem' }}>
                {e2eError}
              </div>
            )}
          </div>

          {/* Pipeline Output */}
          {e2eResult && (
            <div style={{ display: 'grid', gap: 20 }}>
              {/* Edge-Case & OOD Guardrail Alerts */}
              {e2eResult.sustainable_plan?.edge_cases_and_guardrails?.length > 0 && (
                <div className="card" style={{ borderLeft: '4px solid #f59e0b', background: 'rgba(245,158,11,0.08)' }}>
                  <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#fbbf24' }}>
                    <AlertTriangle size={18} /> Edge-Case &amp; Out-of-Distribution Guardrails Triggered
                  </div>
                  <ul style={{ margin: 0, paddingLeft: 18, fontSize: '0.84rem', lineHeight: 1.5 }}>
                    {e2eResult.sustainable_plan.edge_cases_and_guardrails.map((msg: string, i: number) => (
                      <li key={i} style={{ marginBottom: 4 }}>{msg}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Stage-by-Stage Visual Pipeline Strip */}
              <div className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
                  <div className="card-title" style={{ margin: 0 }}>
                    Multi-Model Visual Telemetry ({e2eResult.pipeline_latency_ms} ms total)
                  </div>
                  <button
                    type="button"
                    className="btn"
                    style={{ width: 'auto', padding: '6px 14px', fontSize: '0.8rem', display: 'inline-flex', alignItems: 'center', gap: 6 }}
                    onClick={downloadE2EReport}
                  >
                    <Download size={14} /> Export JSON Report
                  </button>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: 12 }}>
                  <div>
                    <div style={{ fontSize: '0.76rem', fontWeight: 600, marginBottom: 4 }}>1. Noisy Sensor Input (&sigma;=0.15)</div>
                    <img src={e2eResult.visuals.noisy_input} alt="Noisy Input" style={{ width: '100%', borderRadius: 8, border: '1px solid var(--border)' }} />
                  </div>
                  <div>
                    <div style={{ fontSize: '0.76rem', fontWeight: 600, marginBottom: 4 }}>
                      2. U-Net DAE Restored ({e2eResult.neural_telemetry.dae.psnr_db} dB)
                    </div>
                    <img src={e2eResult.visuals.dae_restored} alt="DAE Restored" style={{ width: '100%', borderRadius: 8, border: '1px solid var(--border)' }} />
                  </div>
                  <div>
                    <div style={{ fontSize: '0.76rem', fontWeight: 600, marginBottom: 4 }}>
                      3. Spatial VAE Anomaly ({e2eResult.neural_telemetry.vae.anomaly_level})
                    </div>
                    <img src={e2eResult.visuals.vae_anomaly_heatmap} alt="VAE Anomaly Heatmap" style={{ width: '100%', borderRadius: 8, border: '1px solid var(--border)' }} />
                  </div>
                  {e2eResult.scenarios?.cdcgan && (
                    <div>
                      <div style={{ fontSize: '0.76rem', fontWeight: 600, marginBottom: 4 }}>
                        4a. cDCGAN Target ({e2eResult.scenarios.target_class}, {e2eResult.scenarios.cdcgan.latency_ms} ms)
                      </div>
                      <img src={e2eResult.scenarios.cdcgan.image} alt="cDCGAN Target" style={{ width: '100%', borderRadius: 8, border: '1px solid var(--border)' }} />
                    </div>
                  )}
                  {e2eResult.scenarios?.ddim && (
                    <div>
                      <div style={{ fontSize: '0.76rem', fontWeight: 600, marginBottom: 4 }}>
                        4b. DDIM-20 Target (
                        {typeof e2eResult.scenarios.ddim.verified_confidence_pct === 'number'
                          ? (e2eResult.scenarios.ddim.verified_confidence_pct <= 1
                              ? (e2eResult.scenarios.ddim.verified_confidence_pct * 100).toFixed(1)
                              : e2eResult.scenarios.ddim.verified_confidence_pct.toFixed(1))
                          : '—'}% verified)
                      </div>
                      <img src={e2eResult.scenarios.ddim.image} alt="DDIM Target" style={{ width: '100%', borderRadius: 8, border: '1px solid var(--border)' }} />
                    </div>
                  )}
                </div>
              </div>

              {/* Interactive 3D Digital Twin & Zoning Envelope */}
              {(() => {
                const dim = e2eResult.sustainable_plan.site_dimensions_and_scale;
                const lc = e2eResult.sustainable_plan.measured_land_cover;
                const zon = e2eResult.sustainable_plan.zoning_and_engineering_envelope;
                const applied = e2eResult.sustainable_plan.applied_interventions;
                const parsed = parseParcelFootprint(dim?.parcel_footprint_m, dim?.total_area_m2);
                const roofArea = Math.max(lc?.built_roof_m2 || 1, 1);
                const inferredSolarRatio =
                  applied?.solar_rooftop_adoption_ratio ??
                  Math.min(1, Math.max(0, (zon?.recommended_solar_pv_kwp || 0) / (roofArea * 0.15)));
                return (
                  <Urban3DDigitalTwin
                    title="3D Site Digital Twin — Biophysical Massing, Zoning Envelope & VAE Anomaly Relief"
                    wardName={e2eWard || 'Uploaded Site Parcel'}
                    predictedClass={e2eResult.neural_telemetry?.classifier?.predicted_class}
                    widthMeters={parsed.width}
                    heightMeters={parsed.height}
                    maxHeightMeters={zon?.max_building_height_m ?? 18}
                    maxFloors={zon?.max_floors ?? 6}
                    fsi={zon?.recommended_sustainable_fsi ?? 1.8}
                    setbacks={zon?.setbacks_m}
                    greenRatio={(lc?.green_canopy_pct ?? 15) / 100}
                    roofRatio={(lc?.built_roof_pct ?? 35) / 100}
                    pavedRatio={(lc?.paved_impervious_pct ?? 35) / 100}
                    waterRatio={(lc?.water_or_open_pct ?? 0) / 100}
                    greenAdditionRatio={applied?.target_green_expansion_ratio ?? 0.1}
                    coolRoofRatio={applied?.cool_roof_adoption_ratio ?? 0.45}
                    solarRoofRatio={inferredSolarRatio}
                    permeablePavementRatio={applied?.permeable_pavement_ratio ?? 0.35}
                    rainwaterRatio={applied?.rainwater_harvesting_ratio ?? 0.55}
                    rwhTankM3={zon?.recommended_rwh_retention_tank_m3 ?? 0}
                    bioswaleLengthM={zon?.recommended_bioswale_length_m ?? 0}
                    solarKwp={zon?.recommended_solar_pv_kwp ?? 0}
                    spatialGrid={e2eResult.spatial_3d_grid ?? null}
                    telemetry={{
                      daePsnrDb: e2eResult.neural_telemetry?.dae?.psnr_db ?? null,
                      clsConfidencePct: e2eResult.neural_telemetry?.classifier?.confidence_pct ?? null,
                      vaeKlTotal: e2eResult.neural_telemetry?.vae?.kl_total ?? null,
                      vaeAnomalyScore: e2eResult.neural_telemetry?.vae?.anomaly_score ?? null,
                      vaeAnomalyLevel: e2eResult.neural_telemetry?.vae?.anomaly_level ?? null,
                      targetClass: e2eResult.scenarios?.target_class ?? null,
                      ddimConfidencePct: e2eResult.scenarios?.ddim?.verified_confidence_pct ?? null,
                    }}
                    textures={{
                      original: e2eResult.visuals?.original,
                      noisy: e2eResult.visuals?.noisy_input,
                      dae: e2eResult.visuals?.dae_restored,
                      vae: e2eResult.visuals?.vae_reconstructed,
                      heatmap: e2eResult.visuals?.vae_anomaly_heatmap,
                      cdcgan: e2eResult.scenarios?.cdcgan?.image,
                      ddim: e2eResult.scenarios?.ddim?.image,
                    }}
                  />
                );
              })()}

              {/* Site Dimensions, Scale & Zoning Envelope */}
              <div className="card">
                <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Ruler size={18} style={{ color: 'var(--accent)' }} /> Site Dimensions, Scale &amp; Engineering Zoning Envelope
                </div>
                <div style={{ fontSize: '0.85rem', color: 'var(--muted)', marginBottom: 12 }}>
                  Detected Land-Use: <strong style={{ color: 'var(--text)' }}>{e2eResult.neural_telemetry.classifier.predicted_class}</strong> ({e2eResult.neural_telemetry.classifier.confidence_pct}% confidence) &bull; {e2eResult.sustainable_plan.zoning_and_engineering_envelope.zone_category}
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 10 }}>
                  {[
                    ['Parcel Footprint', e2eResult.sustainable_plan.site_dimensions_and_scale.parcel_footprint_m],
                    ['Total Site Area', `${e2eResult.sustainable_plan.site_dimensions_and_scale.total_area_m2.toLocaleString()} m² (${e2eResult.sustainable_plan.site_dimensions_and_scale.total_area_hectares} ha)`],
                    ['Recommended FSI / FAR', `${e2eResult.sustainable_plan.zoning_and_engineering_envelope.recommended_sustainable_fsi} (Base ${e2eResult.sustainable_plan.zoning_and_engineering_envelope.base_fsi})`],
                    ['Max Height / Floors', `${e2eResult.sustainable_plan.zoning_and_engineering_envelope.max_building_height_m} m (${e2eResult.sustainable_plan.zoning_and_engineering_envelope.max_floors} floors)`],
                    ['Setbacks (F / S / R)', `${e2eResult.sustainable_plan.zoning_and_engineering_envelope.setbacks_m.front}m / ${e2eResult.sustainable_plan.zoning_and_engineering_envelope.setbacks_m.side}m / ${e2eResult.sustainable_plan.zoning_and_engineering_envelope.setbacks_m.rear}m`],
                    ['Ground Coverage Cap', `${e2eResult.sustainable_plan.zoning_and_engineering_envelope.max_ground_coverage_pct}% (Road >= ${e2eResult.sustainable_plan.zoning_and_engineering_envelope.min_abutting_road_width_m}m)`],
                    ['RWH Tank (50mm/hr)', `${e2eResult.sustainable_plan.zoning_and_engineering_envelope.recommended_rwh_retention_tank_m3} m³ + ${e2eResult.sustainable_plan.zoning_and_engineering_envelope.recommended_bioswale_length_m} m bioswale`],
                    ['Solar PV Capacity', `${e2eResult.sustainable_plan.zoning_and_engineering_envelope.recommended_solar_pv_kwp} kWp`],
                  ].map(([k, v]) => (
                    <div key={String(k)} style={{ padding: '10px 12px', borderRadius: 8, border: '1px solid var(--border)' }}>
                      <div style={{ fontSize: '0.73rem', color: 'var(--muted)' }}>{k}</div>
                      <div style={{ fontSize: '0.88rem', fontWeight: 700, marginTop: 2 }}>{v}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Biophysical Land Cover & Sustainability Impact */}
              <div className="card">
                <div className="card-title">
                  Sustainability Score: {e2eResult.sustainable_plan.sustainability_index_score}/100 ({e2eResult.sustainable_plan.sustainability_grade})
                </div>
                <p style={{ fontSize: '0.86rem', lineHeight: 1.55, marginBottom: 12 }}>
                  {e2eResult.sustainable_plan.executive_summary}
                </p>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10, marginBottom: 14 }}>
                  <div style={{ padding: 10, borderRadius: 8, border: '1px solid var(--border)' }}>
                    <div style={{ fontSize: '0.73rem', color: 'var(--muted)' }}>Measured Green Canopy</div>
                    <div style={{ fontSize: '0.92rem', fontWeight: 700, color: '#10b981' }}>
                      {e2eResult.sustainable_plan.measured_land_cover.green_canopy_pct}% ({e2eResult.sustainable_plan.measured_land_cover.green_canopy_m2.toLocaleString()} m²)
                    </div>
                  </div>
                  <div style={{ padding: 10, borderRadius: 8, border: '1px solid var(--border)' }}>
                    <div style={{ fontSize: '0.73rem', color: 'var(--muted)' }}>Total Imperviousness</div>
                    <div style={{ fontSize: '0.92rem', fontWeight: 700 }}>
                      {e2eResult.sustainable_plan.measured_land_cover.total_impervious_pct}% ({(e2eResult.sustainable_plan.measured_land_cover.built_roof_m2 + e2eResult.sustainable_plan.measured_land_cover.paved_impervious_m2).toLocaleString()} m²)
                    </div>
                  </div>
                  <div style={{ padding: 10, borderRadius: 8, border: '1px solid var(--border)' }}>
                    <div style={{ fontSize: '0.73rem', color: 'var(--muted)' }}>UHI Cooling Relief</div>
                    <div style={{ fontSize: '0.92rem', fontWeight: 700 }}>
                      -{e2eResult.sustainable_plan.environmental_metrics.temperature_reduction_celsius} &deg;C
                    </div>
                  </div>
                  <div style={{ padding: 10, borderRadius: 8, border: '1px solid var(--border)' }}>
                    <div style={{ fontSize: '0.73rem', color: 'var(--muted)' }}>Annual Stormwater Retained</div>
                    <div style={{ fontSize: '0.92rem', fontWeight: 700 }}>
                      {e2eResult.sustainable_plan.environmental_metrics.annual_stormwater_retained_m3.toLocaleString()} m³/yr
                    </div>
                  </div>
                  <div style={{ padding: 10, borderRadius: 8, border: '1px solid var(--border)' }}>
                    <div style={{ fontSize: '0.73rem', color: 'var(--muted)' }}>Clean Solar Yield</div>
                    <div style={{ fontSize: '0.92rem', fontWeight: 700 }}>
                      {e2eResult.sustainable_plan.environmental_metrics.annual_solar_clean_mwh} MWh/yr
                    </div>
                  </div>
                  <div style={{ padding: 10, borderRadius: 8, border: '1px solid var(--border)' }}>
                    <div style={{ fontSize: '0.73rem', color: 'var(--muted)' }}>Annual Carbon Offset</div>
                    <div style={{ fontSize: '0.92rem', fontWeight: 700 }}>
                      {e2eResult.sustainable_plan.environmental_metrics.annual_carbon_offset_tons} tCO2e/yr
                    </div>
                  </div>
                </div>

                {/* Phased Action Plan */}
                <div style={{ display: 'grid', gap: 8 }}>
                  {e2eResult.sustainable_plan.policy_action_plan.map((item: any, idx: number) => (
                    <div key={idx} style={{ padding: '10px 12px', borderRadius: 8, border: '1px solid var(--border)' }}>
                      <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--accent)' }}>
                        {item.phase} ({item.timeline}) — {item.title}
                      </div>
                      <div style={{ fontSize: '0.82rem', marginTop: 4 }}>{item.recommendation}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--muted)', marginTop: 2 }}>Impact: {item.expected_impact}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* MiniGPT Grounded Municipal Directive */}
              {e2eResult.minigpt_policy && (
                <div className="card">
                  <div className="card-title">MiniGPT Causal Transformer — Grounded Bylaw Synthesis</div>
                  <pre style={{ whiteSpace: 'pre-wrap', fontSize: '0.82rem', lineHeight: 1.5, margin: 0, fontFamily: 'inherit' }}>
                    {e2eResult.minigpt_policy.generated_text}
                  </pre>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ------------------------------------------------------------------------- */}
      {/* TAB 1: SUSTAINABLE URBAN PLANNING ENGINE */}
      {/* ------------------------------------------------------------------------- */}
      {activeTab === 'sustainability' && (
        <div>
          <UrbanVisualStudio
            totalAreaHa={totalAreaHa}
            population={population}
            onStudioComplete={handleStudioComplete}
          />

          {/* Zone Presets Bar */}
          <div className="card" style={{ marginBottom: 24 }}>
            <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Layers size={18} style={{ color: 'var(--accent)' }} /> Select Pune Municipal Zone Baseline
            </div>
            <div style={{ fontSize: '0.82rem', color: 'var(--muted)', marginBottom: 12 }}>
              Load calibrated land-use footprints and demographics from representative Pune municipal wards:
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {zonePresets.map((zone, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    setSelectedZoneIdx(idx);
                    applyPreset(zone);
                  }}
                  className="btn"
                  style={{
                    width: 'auto',
                    margin: 0,
                    padding: '8px 14px',
                    fontSize: '0.82rem',
                    textAlign: 'left',
                    background: selectedZoneIdx === idx ? 'var(--accent)' : 'var(--surface-inset)',
                    color: selectedZoneIdx === idx ? 'var(--btn-text)' : 'var(--text)',
                    border: '1px solid var(--border)',
                  }}
                >
                  <strong>{zone.ward_name.split('/')[0]}</strong>
                  <div style={{ fontSize: '0.74rem', opacity: 0.85 }}>{zone.zone_type}</div>
                </button>
              ))}
            </div>

            <div style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <div style={{ fontSize: '0.8rem', color: 'var(--muted)', display: 'flex', alignItems: 'center', gap: 8 }}>
                <Cpu size={15} style={{ color: 'var(--accent)' }} />
                <span>
                  {liveAudit
                    ? `Attached Live AI Parcel Audit: ${liveAudit.aidClass} (${(liveAudit.confidence * 100).toFixed(1)}%) · VAE ${liveAudit.vaeAnomalyLevel} (z=${liveAudit.vaeZScore.toFixed(2)})`
                    : 'Optional: Run live Land-Use Classifier (30-class AID) + Spatial β-VAE parcel audit to attach real vision evidence to the report.'}
                </span>
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => runLiveAidAudit()}
                  disabled={auditLoading}
                  className="btn"
                  style={{ width: 'auto', margin: 0, padding: '6px 12px', fontSize: '0.78rem' }}
                >
                  {auditLoading ? 'Auditing AID Tile…' : 'Run Live AID Sample Audit'}
                </button>
                <label className="btn" style={{ width: 'auto', margin: 0, padding: '6px 12px', fontSize: '0.78rem', background: 'var(--surface-inset)', color: 'var(--text)', border: '1px solid var(--border)', cursor: 'pointer' }}>
                  Upload Tile for Audit
                  <input
                    type="file"
                    accept="image/*,.tif,.tiff"
                    hidden
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) runLiveAidAudit(f);
                    }}
                  />
                </label>
              </div>
            </div>
            {auditError && (
              <div style={{ marginTop: 8, fontSize: '0.78rem', color: 'var(--danger)' }}>{auditError}</div>
            )}

            {puneWards.length > 0 && (
              <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                <div style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>
                  <strong>Live OSM Spatial Computing (Real Pune Shapefiles):</strong> Load measured building, road, green &amp; 15-min POI footprints:
                </div>
                <select
                  defaultValue=""
                  disabled={spatialLoading}
                  onChange={(e) => loadPuneSpatialWard(e.target.value)}
                  style={{ padding: '6px 10px', borderRadius: 4, background: 'var(--bg)', color: 'var(--text)', border: '1px solid var(--border)', fontSize: '0.8rem' }}
                >
                  <option value="" disabled>{spatialLoading ? 'Computing EPSG:32643 metrics…' : 'Select Pune OSM Locality…'}</option>
                  {puneWards.map((w) => (
                    <option key={w.id} value={w.id}>{w.name} — {w.zone_type}</option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Intervention Parameter Controls */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
              gap: 20,
              marginBottom: 24,
            }}
          >
            {/* Zone Baselines Card */}
            <div className="card">
              <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Home size={18} style={{ color: 'var(--accent-violet)' }} /> Ward Demographics & Baseline Land-Use
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 12 }}>
                <div>
                  <label style={{ fontSize: '0.8rem', color: 'var(--muted)', display: 'block', marginBottom: 4 }}>
                    Ward / Zone Name:
                  </label>
                  <input
                    type="text"
                    value={wardName}
                    onChange={(e) => setWardName(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '8px 10px',
                      borderRadius: 4,
                      background: 'var(--bg)',
                      color: 'var(--text)',
                      border: '1px solid var(--border)',
                      fontSize: '0.85rem',
                    }}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div>
                    <label style={{ fontSize: '0.8rem', color: 'var(--muted)', display: 'block', marginBottom: 4 }}>
                      Total Area (Hectares):
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={10000}
                      step={5}
                      value={totalAreaHa}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value);
                        setTotalAreaHa(Number.isFinite(val) ? Math.min(10000, Math.max(1, val)) : 10);
                      }}
                      style={{
                        width: '100%',
                        padding: '8px 10px',
                        borderRadius: 4,
                        background: 'var(--bg)',
                        color: 'var(--text)',
                        border: '1px solid var(--border)',
                        fontSize: '0.85rem',
                      }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.8rem', color: 'var(--muted)', display: 'block', marginBottom: 4 }}>
                      Resident Population:
                    </label>
                    <input
                      type="number"
                      min={100}
                      max={2000000}
                      step={1000}
                      value={population}
                      onChange={(e) => {
                        const val = parseInt(e.target.value, 10);
                        setPopulation(Number.isFinite(val) ? Math.min(2000000, Math.max(100, val)) : 1000);
                      }}
                      style={{
                        width: '100%',
                        padding: '8px 10px',
                        borderRadius: 4,
                        background: 'var(--bg)',
                        color: 'var(--text)',
                        border: '1px solid var(--border)',
                        fontSize: '0.85rem',
                      }}
                    />
                  </div>
                </div>

                <div style={{ marginTop: 8 }}>
                  <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text)', marginBottom: 8 }}>
                    Current Land-Cover Footprint:
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.78rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--muted)' }}>
                      <span>Existing Green Canopy:</span>
                      <strong style={{ color: 'var(--accent-green)' }}>{(baselineGreen * 100).toFixed(0)}% ({(totalAreaHa * baselineGreen).toFixed(1)} ha)</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--muted)' }}>
                      <span>Building Roof Footprint:</span>
                      <strong style={{ color: 'var(--text)' }}>{(baselineRoof * 100).toFixed(0)}% ({(totalAreaHa * baselineRoof).toFixed(1)} ha)</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--muted)' }}>
                      <span>Paved Roads & Parking:</span>
                      <strong style={{ color: 'var(--text)' }}>{(baselinePaved * 100).toFixed(0)}% ({(totalAreaHa * baselinePaved).toFixed(1)} ha)</strong>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Proposed Interventions Card */}
            <div className="card">
              <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Sliders size={18} style={{ color: 'var(--accent)' }} /> Proposed Sustainable Interventions
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginTop: 12 }}>
                {/* Green Addition Slider */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: 4 }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--text)' }}>
                      <Leaf size={14} style={{ color: 'var(--accent-green)' }} /> Net Green Space Addition:
                    </span>
                    <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--accent-green)', fontWeight: 600 }}>
                      +{(greenAddition * 100).toFixed(0)}% (+{(totalAreaHa * greenAddition).toFixed(1)} ha)
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={0.25}
                    step={0.01}
                    value={greenAddition}
                    onChange={(e) => {
                      const v = parseFloat(e.target.value);
                      setGreenAddition(v);
                      scheduleSliderEvaluate({ target_green_expansion_ratio: v });
                    }}
                    style={{ width: '100%' }}
                  />
                </div>

                {/* Cool Roof Slider */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: 4 }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--text)' }}>
                      <Sun size={14} style={{ color: '#EAB308' }} /> Cool Roof Coating (SRI &ge; 78):
                    </span>
                    <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--accent)', fontWeight: 600 }}>
                      {(coolRoofRatio * 100).toFixed(0)}% of rooftops
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1.0}
                    step={0.05}
                    value={coolRoofRatio}
                    onChange={(e) => {
                      const v = parseFloat(e.target.value);
                      setCoolRoofRatio(v);
                      scheduleSliderEvaluate({ cool_roof_adoption_ratio: v });
                    }}
                    style={{ width: '100%' }}
                  />
                </div>

                {/* Solar PV Slider */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: 4 }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--text)' }}>
                      <Sun size={14} style={{ color: 'var(--accent)' }} /> Rooftop Solar PV Adoption:
                    </span>
                    <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--accent)', fontWeight: 600 }}>
                      {(solarRoofRatio * 100).toFixed(0)}% of rooftops
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1.0}
                    step={0.05}
                    value={solarRoofRatio}
                    onChange={(e) => {
                      const v = parseFloat(e.target.value);
                      setSolarRoofRatio(v);
                      scheduleSliderEvaluate({ solar_rooftop_adoption_ratio: v });
                    }}
                    style={{ width: '100%' }}
                  />
                </div>

                {/* Permeable Pavement Slider */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: 4 }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--text)' }}>
                      <Droplets size={14} style={{ color: '#0284C7' }} /> Permeable Paving Retrofit:
                    </span>
                    <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--accent)', fontWeight: 600 }}>
                      {(permeablePavementRatio * 100).toFixed(0)}% of paved area
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1.0}
                    step={0.05}
                    value={permeablePavementRatio}
                    onChange={(e) => {
                      const v = parseFloat(e.target.value);
                      setPermeablePavementRatio(v);
                      scheduleSliderEvaluate({ permeable_pavement_ratio: v });
                    }}
                    style={{ width: '100%' }}
                  />
                </div>

                {/* Rainwater Harvesting Slider */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: 4 }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--text)' }}>
                      <Droplets size={14} style={{ color: 'var(--accent-green)' }} /> Rainwater Harvesting Capture:
                    </span>
                    <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--accent)', fontWeight: 600 }}>
                      {(rainwaterRatio * 100).toFixed(0)}% of buildings
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1.0}
                    step={0.05}
                    value={rainwaterRatio}
                    onChange={(e) => {
                      const v = parseFloat(e.target.value);
                      setRainwaterRatio(v);
                      scheduleSliderEvaluate({ rainwater_harvesting_ratio: v });
                    }}
                    style={{ width: '100%' }}
                  />
                </div>

                {baselineInvalid && (
                  <div style={{ fontSize: '0.78rem', color: 'var(--danger)', padding: '6px 10px', borderRadius: 4, background: 'var(--danger-wash)', border: '1px solid var(--danger)' }}>
                    Baseline land-use fractions sum to {baselineSumPct.toFixed(1)}% (&gt; 100%). Reduce roof, paved, or green ratios before evaluating.
                  </div>
                )}

                <button
                  className="btn"
                  onClick={() => evaluatePlan()}
                  disabled={sLoading || baselineInvalid}
                  style={{
                    marginTop: 8,
                    background: 'var(--accent-green)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                  }}
                >
                  {sLoading ? `Computing Environmental Models… ${evalProgress}%` : 'Compute Sustainability Assessment'}
                </button>
                {sLoading && (
                  <div style={{ marginTop: 6 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.74rem', color: 'var(--muted)', marginBottom: 4 }}>
                      <span>Running TR-55 Stormwater, PVWatts Solar &amp; Oke UHI physics…</span>
                      <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 600, color: 'var(--accent-green)' }}>{evalProgress}%</span>
                    </div>
                    <div style={{ width: '100%', height: 6, borderRadius: 999, background: 'var(--border)', overflow: 'hidden' }}>
                      <div style={{ width: `${evalProgress}%`, height: '100%', background: 'var(--accent-green)', transition: 'width 140ms ease' }} />
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {sError && (
            <div className="card" style={{ borderColor: 'var(--danger)', color: 'var(--danger)', marginBottom: 24 }}>
              {sError}
            </div>
          )}

          {/* --------------------------------------------------------------------- */}
          {/* EVALUATION RESULTS & HUMANIZED IMPACT PANEL */}
          {/* --------------------------------------------------------------------- */}
          {sReport && (
            <div>
              {/* Top Banner: Municipal Sustainability Index (MSI) */}
              <div
                className="card"
                style={{
                  marginBottom: 24,
                  background: 'var(--hero-bg)',
                  borderColor: 'var(--hero-border)',
                  boxShadow: 'var(--card-shadow)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
                  <div>
                    <div style={{ fontSize: '0.82rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--muted)', fontWeight: 600 }}>
                      Municipal Sustainability Index (MSI) Assessment
                    </div>
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, marginTop: 4 }}>
                      <span
                        style={{
                          fontSize: '2.4rem',
                          fontWeight: 700,
                          fontFamily: 'var(--font-display)',
                          color: 'var(--accent-green)',
                        }}
                      >
                        {sReport.sustainability_index_score.toFixed(1)}
                        <span style={{ fontSize: '1.2rem', color: 'var(--muted)', fontWeight: 400 }}> / 100</span>
                      </span>
                      <div
                        style={{
                          padding: '4px 10px',
                          borderRadius: 20,
                          background: 'var(--badge-green-bg)',
                          color: 'var(--badge-green-text)',
                          border: '1px solid var(--badge-green-border)',
                          fontSize: '0.85rem',
                          fontWeight: 600,
                        }}
                      >
                        {sReport.sustainability_grade}
                      </div>
                    </div>
                  </div>

                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>Score Gain vs Baseline:</div>
                    <div style={{ fontSize: '1.4rem', fontWeight: 700, color: 'var(--accent)' }}>
                      +{sReport.score_improvement_pct}%
                    </div>
                    <div style={{ fontSize: '0.74rem', color: 'var(--muted)' }}>
                      Target: {sReport.ward_name}
                    </div>
                  </div>
                </div>
              </div>

              {/* Interactive 3D Ward Simulation synced to Sliders */}
              {(() => {
                const areaM2 = Math.max(totalAreaHa, 1) * 10000;
                const sideM = Math.sqrt(areaM2);
                const peakRunoffM3 = 0.05 * areaM2 * (baselineRoof + baselinePaved) * 0.85;
                const rwhSizingM3 = Math.round(Math.max(10, peakRunoffM3 * 0.35 * Math.max(0.25, rainwaterRatio)));
                const bioswaleM = Math.round(Math.max(15, 2 * sideM * (0.25 + 0.35 * Math.max(permeablePavementRatio, rainwaterRatio))));
                const wLower = wardName.toLowerCase();
                const isWaterfront = wLower.includes('river') || wLower.includes('mutha') || wLower.includes('flood');
                const wardWaterRatio = isWaterfront ? 0.12 : 0.02;
                const zoneMaxFloors = Math.max(3, Math.min(14, Math.round(4 + baselineRoof * 14)));
                const zoneMaxHeight = zoneMaxFloors * 3;
                const zoneFsi = Number((0.8 + baselineRoof * 3.2).toFixed(2));
                return (
                  <Urban3DDigitalTwin
                    title="3D Ward Retrofit Twin (Live Slider Simulation)"
                    wardName={wardName}
                    widthMeters={sideM}
                    heightMeters={sideM}
                    maxHeightMeters={zoneMaxHeight}
                    maxFloors={zoneMaxFloors}
                    fsi={zoneFsi}
                    greenRatio={baselineGreen}
                    roofRatio={baselineRoof}
                    pavedRatio={baselinePaved}
                    waterRatio={wardWaterRatio}
                    greenAdditionRatio={greenAddition}
                    coolRoofRatio={coolRoofRatio}
                    solarRoofRatio={solarRoofRatio}
                    permeablePavementRatio={permeablePavementRatio}
                    rainwaterRatio={rainwaterRatio}
                    rwhTankM3={rwhSizingM3}
                    bioswaleLengthM={bioswaleM}
                    solarKwp={Math.round(areaM2 * baselineRoof * solarRoofRatio * 0.15)}
                  />
                );
              })()}

              {/* 4 Quantified Environmental Impact Metrics */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                  gap: 16,
                  marginBottom: 24,
                }}
              >
                {/* Metric 1: Heat Island Cooling */}
                <div className="card" style={{ padding: '16px 20px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--muted)', fontSize: '0.8rem', marginBottom: 6 }}>
                    <Sun size={16} style={{ color: '#EAB308' }} /> Microclimate Cooling (Oke 1982)
                  </div>
                  <div style={{ fontSize: '1.8rem', fontWeight: 700, fontFamily: 'var(--font-display)', color: 'var(--text)' }}>
                    -{sReport.environmental_metrics.temperature_reduction_celsius.toFixed(2)}°C
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--muted)', marginTop: 4 }}>
                    Attenuates urban heat island via canopy evapotranspiration & cool roofs.
                  </div>
                </div>

                {/* Metric 2: Stormwater Infiltration */}
                <div className="card" style={{ padding: '16px 20px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--muted)', fontSize: '0.8rem', marginBottom: 6 }}>
                    <Droplets size={16} style={{ color: '#0284C7' }} /> Stormwater Retained (USDA TR-55)
                  </div>
                  <div style={{ fontSize: '1.8rem', fontWeight: 700, fontFamily: 'var(--font-display)', color: 'var(--text)' }}>
                    {sReport.environmental_metrics.annual_stormwater_retained_m3.toLocaleString()} <span style={{ fontSize: '1rem', fontWeight: 400 }}>m³/yr</span>
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--accent-green)', marginTop: 4 }}>
                    +{sReport.environmental_metrics.stormwater_retention_increase_pct}% retention over baseline
                  </div>
                </div>

                {/* Metric 3: Clean Solar PV */}
                <div className="card" style={{ padding: '16px 20px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--muted)', fontSize: '0.8rem', marginBottom: 6 }}>
                    <Sun size={16} style={{ color: 'var(--accent)' }} /> Solar Generation (NREL PVWatts)
                  </div>
                  <div style={{ fontSize: '1.8rem', fontWeight: 700, fontFamily: 'var(--font-display)', color: 'var(--text)' }}>
                    {sReport.environmental_metrics.annual_solar_clean_mwh.toLocaleString()} <span style={{ fontSize: '1rem', fontWeight: 400 }}>MWh/yr</span>
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--muted)', marginTop: 4 }}>
                    Calibrated at 1,850 kWh/m²/yr Pune horizontal irradiance.
                  </div>
                </div>

                {/* Metric 4: Carbon Offset */}
                <div className="card" style={{ padding: '16px 20px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--muted)', fontSize: '0.8rem', marginBottom: 6 }}>
                    <Leaf size={16} style={{ color: 'var(--accent-green)' }} /> Net Carbon Offset (IPCC Tier 1)
                  </div>
                  <div style={{ fontSize: '1.8rem', fontWeight: 700, fontFamily: 'var(--font-display)', color: 'var(--text)' }}>
                    {sReport.environmental_metrics.annual_carbon_offset_tons.toLocaleString()} <span style={{ fontSize: '1rem', fontWeight: 400 }}>t CO₂/yr</span>
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--muted)', marginTop: 4 }}>
                    {sReport.environmental_metrics.net_carbon_sequestration_tons} t canopy + {sReport.environmental_metrics.avoided_grid_emissions_tons} t avoided grid.
                  </div>
                </div>
              </div>

              {/* Humanized Equivalencies Grid */}
              <div className="card" style={{ marginBottom: 24 }}>
                <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <TrendingUp size={18} style={{ color: 'var(--accent-green)' }} /> Humanized Civic Equivalencies (Real-World Translation)
                </div>
                <div style={{ fontSize: '0.82rem', color: 'var(--muted)', marginBottom: 16 }}>
                  Translating engineering and environmental units into direct civic impact metrics:
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                    gap: 16,
                  }}
                >
                  <div style={{ background: 'var(--surface-inset)', padding: 16, borderRadius: 6, border: '1px solid var(--border)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--accent)', fontWeight: 600, fontSize: '0.85rem' }}>
                      <Car size={18} /> Emissions Neutralization
                    </div>
                    <div style={{ fontSize: '1.5rem', fontWeight: 700, margin: '8px 0', color: 'var(--text)' }}>
                      {sReport.humanized_equivalencies.cars_removed_annually.toLocaleString()} Vehicles
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>
                      Equivalent to removing this many passenger cars from Pune roads permanently each year.
                    </div>
                  </div>

                  <div style={{ background: 'var(--surface-inset)', padding: 16, borderRadius: 6, border: '1px solid var(--border)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#EAB308', fontWeight: 600, fontSize: '0.85rem' }}>
                      <Home size={18} /> Household Clean Energy
                    </div>
                    <div style={{ fontSize: '1.5rem', fontWeight: 700, margin: '8px 0', color: 'var(--text)' }}>
                      {sReport.humanized_equivalencies.households_powered_solar.toLocaleString()} Homes
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>
                      Supplies 100% annual domestic electrical needs for this many residential households.
                    </div>
                  </div>

                  <div style={{ background: 'var(--surface-inset)', padding: 16, borderRadius: 6, border: '1px solid var(--border)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#0284C7', fontWeight: 600, fontSize: '0.85rem' }}>
                      <Droplets size={18} /> Monsoon Flood Prevention
                    </div>
                    <div style={{ fontSize: '1.5rem', fontWeight: 700, margin: '8px 0', color: 'var(--text)' }}>
                      {sReport.humanized_equivalencies.olympic_swimming_pools_retained.toFixed(1)} Pools
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>
                      Olympic swimming pools of runoff absorbed locally, protecting downstream storm sewers.
                    </div>
                  </div>

                  <div style={{ background: 'var(--surface-inset)', padding: 16, borderRadius: 6, border: '1px solid var(--border)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--accent-green)', fontWeight: 600, fontSize: '0.85rem' }}>
                      <Leaf size={18} /> Per-Capita Green Standard
                    </div>
                    <div style={{ fontSize: '1.5rem', fontWeight: 700, margin: '8px 0', color: 'var(--text)' }}>
                      {sReport.environmental_metrics.green_space_per_capita_m2.toFixed(1)} m²/person
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>
                      {sReport.humanized_equivalencies.per_capita_green_status}
                    </div>
                  </div>
                </div>
              </div>

              {/* Phased Municipal Policy Action Plan */}
              <div className="card" style={{ marginBottom: 24 }}>
                <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Calendar size={18} style={{ color: 'var(--accent)' }} /> Phased Municipal Policy Implementation Roadmap
                </div>
                <div style={{ fontSize: '0.82rem', color: 'var(--muted)', marginBottom: 16 }}>
                  A structured 3-tier municipal policy rollout ensuring feasible capital allocation and rapid environmental returns:
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  {sReport.policy_action_plan.map((item, idx) => (
                    <div
                      key={idx}
                      style={{
                        padding: 16,
                        borderRadius: 6,
                        background: 'var(--surface-inset)',
                        border: '1px solid var(--border)',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                        <span style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--accent-green)' }}>
                          {item.phase}
                        </span>
                        <span
                          style={{
                            fontSize: '0.75rem',
                            padding: '2px 8px',
                            borderRadius: 12,
                            background: 'var(--badge-blue-bg)',
                            color: 'var(--badge-blue-text)',
                            border: '1px solid var(--badge-blue-border)',
                          }}
                        >
                          {item.timeline}
                        </span>
                      </div>
                      <div style={{ fontSize: '0.95rem', fontWeight: 600, color: 'var(--text)', marginBottom: 6 }}>
                        {item.title}
                      </div>
                      <div style={{ fontSize: '0.83rem', color: 'var(--text)', lineHeight: 1.5, marginBottom: 8 }}>
                        {item.recommendation}
                      </div>
                      <div
                        style={{
                          fontSize: '0.78rem',
                          color: 'var(--muted)',
                          borderLeft: '2px solid var(--accent)',
                          paddingLeft: 8,
                        }}
                      >
                        <strong>Expected Environmental Impact:</strong> {item.expected_impact}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Executive Summary Box for Presentations */}
              <div className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                  <div className="card-title" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
                    <ShieldCheck size={18} style={{ color: 'var(--accent-green)' }} /> Executive Presentation Summary
                  </div>
                  <button
                    onClick={copySummaryToClipboard}
                    className="btn"
                    style={{
                      width: 'auto',
                      margin: 0,
                      padding: '6px 12px',
                      fontSize: '0.8rem',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                    }}
                  >
                    {copiedSummary ? <CheckCircle2 size={14} /> : <Copy size={14} />}
                    {copiedSummary ? 'Copied!' : 'Copy Summary'}
                  </button>
                </div>
                <div
                  style={{
                    background: 'var(--surface-inset)',
                    padding: 16,
                    borderRadius: 6,
                    border: '1px solid var(--border)',
                    fontSize: '0.88rem',
                    lineHeight: 1.6,
                    color: 'var(--text)',
                  }}
                >
                  {sReport.executive_summary}
                </div>
              </div>

              <UrbanPlanReport
                report={sReport}
                totalAreaHa={totalAreaHa}
                population={population}
                liveAudit={liveAudit}
                minigptDraft={result?.continuation ?? result?.generated ?? null}
                puneSpatial={puneSpatial}
                onDownloadPdf={downloadFormalPdf}
                pdfLoading={pdfLoading}
              />
            </div>
          )}
        </div>
      )}

      {/* ------------------------------------------------------------------------- */}
      {/* TAB 2: MINIGPT ADVISORY POLICY TEXT GENERATOR */}
      {/* ------------------------------------------------------------------------- */}
      {activeTab === 'minigpt' && (
        <div>
          <div className="card" style={{ marginBottom: 24 }}>
            <div className="card-title">Prompt Configuration</div>

            {presets.length > 0 && (
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
                {presets.map((p, i) => (
                  <button
                    key={i}
                    onClick={() => {
                      setPrompt(p);
                      setAttachedFileName(null);
                    }}
                    className="btn"
                    style={{
                      width: 'auto',
                      marginTop: 0,
                      padding: '6px 12px',
                      fontSize: '0.8rem',
                      background: prompt === p ? 'var(--accent)' : 'transparent',
                      color: prompt === p ? 'var(--btn-text)' : 'var(--text)',
                      border: '1px solid var(--border)',
                    }}
                  >
                    {i === 0 ? '★ From Pune GIS Stats' : p.slice(0, 35) + '…'}
                  </button>
                ))}
              </div>
            )}

            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
              <button
                onClick={() => fileInputRef.current?.click()}
                className="btn"
                style={{
                  width: 'auto',
                  marginTop: 0,
                  padding: '6px 12px',
                  fontSize: '0.8rem',
                  background: 'transparent',
                  color: 'var(--text)',
                  border: '1px solid var(--border)',
                }}
              >
                📎 Attach context text file
              </button>
              <input
                type="file"
                ref={fileInputRef}
                style={{ display: 'none' }}
                accept=".txt,text/plain"
                onChange={handleFileSelected}
              />
              {attachedFileName && (
                <span style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>
                  Loaded from <strong style={{ color: 'var(--text)' }}>{attachedFileName}</strong>{' '}
                  <button
                    onClick={() => setAttachedFileName(null)}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'var(--muted)',
                      cursor: 'pointer',
                      textDecoration: 'underline',
                      fontSize: '0.8rem',
                      padding: 0,
                    }}
                  >
                    clear
                  </button>
                </span>
              )}
            </div>

            <textarea
              value={prompt}
              onChange={(e) => {
                setPrompt(e.target.value);
                setAttachedFileName(null);
              }}
              style={{
                width: '100%',
                minHeight: 120,
                background: 'var(--bg)',
                color: 'var(--text)',
                border: '1px solid var(--border)',
                borderRadius: 4,
                padding: 12,
                fontFamily: 'var(--font-mono)',
                fontSize: '0.85rem',
                lineHeight: 1.5,
              }}
            />

            <div style={{ display: 'flex', gap: 24, alignItems: 'center', marginTop: 14, flexWrap: 'wrap' }}>
              <label style={{ fontSize: '0.85rem', color: 'var(--muted)' }}>
                Temperature:{' '}
                <span style={{ color: 'var(--accent)', fontFamily: 'var(--font-mono)' }}>
                  {temperature.toFixed(2)}
                </span>
                <input
                  type="range"
                  min={0.2}
                  max={1.5}
                  step={0.05}
                  value={temperature}
                  onChange={(e) => setTemperature(parseFloat(e.target.value))}
                  style={{ display: 'block', width: 200, marginTop: 4 }}
                />
              </label>
              <label style={{ fontSize: '0.85rem', color: 'var(--muted)' }}>
                Max new tokens:{' '}
                <span style={{ color: 'var(--accent)', fontFamily: 'var(--font-mono)' }}>{maxTokens}</span>
                <input
                  type="range"
                  min={64}
                  max={400}
                  step={16}
                  value={maxTokens}
                  onChange={(e) => setMaxTokens(parseInt(e.target.value))}
                  style={{ display: 'block', width: 200, marginTop: 4 }}
                />
              </label>
            </div>

            <button className="btn" onClick={generateGpt} disabled={gptLoading || !prompt.trim()}>
              {gptLoading ? 'Generating Advisory Recommendations…' : 'Generate Recommendations'}
            </button>
          </div>

          {gptError && (
            <div className="card" style={{ borderColor: 'var(--danger)', color: 'var(--danger)', marginBottom: 24 }}>
              {gptError}
            </div>
          )}

          {result && (
            <div className="card">
              <div className="card-title">
                Generated Policy Draft
                <span style={{ color: 'var(--muted)', fontWeight: 400 }}>
                  {result.num_tokens} tokens · T={result.temperature}
                </span>
              </div>
              <pre
                style={{
                  whiteSpace: 'pre-wrap',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.85rem',
                  lineHeight: 1.6,
                  color: 'var(--text)',
                  margin: 0,
                }}
              >
                <span style={{ color: 'var(--muted)' }}>{result.prompt}</span>
                <span>{result.continuation}</span>
              </pre>
            </div>
          )}

          <div className="card" style={{ marginTop: 24 }}>
            <div className="card-title">How MiniGPT Works</div>
            <div style={{ color: 'var(--muted)', fontSize: '0.88rem', lineHeight: 1.6 }}>
              Each character is embedded and added to a <em>learned positional embedding</em> so the model knows token
              order. Four pre-norm blocks apply <em>causal multi-head self-attention</em> (each position attends only to
              earlier positions) followed by an MLP. A weight-tied head predicts the next character; sampling with
              temperature and top-k repeats this autoregressively. Trained from scratch for 1,000 steps (3 seeds) on template-assembled Pune planning records derived from OpenStreetMap Pune GIS statistics (<code>backend/corpus/build_corpus.py</code>).
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
