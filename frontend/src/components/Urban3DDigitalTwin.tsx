import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Box,
  Compass,
  Cpu,
  Download,
  Droplets,
  Eye,
  Hand,
  Info,
  Layers,
  Maximize2,
  Minimize2,
  Move,
  RotateCcw,
  RotateCw,
  Sun,
  Tag,
  Trees,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';

export interface Spatial3DGrid {
  grid_size: number;
  land_cover_grid: number[][]; // 0=paved, 1=green, 2=roof, 3=water
  elevation_weights: number[][];
  anomaly_grid: number[][];
  grid_stats?: {
    source?: string;
    total_cells?: number;
    cell_counts?: { paved: number; green: number; roof: number; water: number };
    built_clustering_ratio?: number;
    mean_anomaly?: number;
    peak_anomaly_cell?: { row: number; col: number; score: number } | null;
  };
}

export interface TwinTelemetry {
  daePsnrDb?: number | null;
  clsConfidencePct?: number | null;
  vaeKlTotal?: number | null;
  vaeAnomalyScore?: number | null;
  vaeAnomalyLevel?: string | null;
  targetClass?: string | null;
  ddimConfidencePct?: number | null;
}

export interface Urban3DDigitalTwinProps {
  title?: string;
  wardName: string;
  predictedClass?: string;
  widthMeters: number;
  heightMeters: number;
  maxHeightMeters: number;
  maxFloors: number;
  fsi: number;
  setbacks?: { front: number; side: number; rear: number };
  greenRatio: number;
  roofRatio: number;
  pavedRatio: number;
  waterRatio?: number;
  greenAdditionRatio?: number;
  coolRoofRatio?: number;
  solarRoofRatio?: number;
  permeablePavementRatio?: number;
  rainwaterRatio?: number;
  rwhTankM3?: number;
  bioswaleLengthM?: number;
  solarKwp?: number;
  spatialGrid?: Spatial3DGrid | null;
  telemetry?: TwinTelemetry;
  textures?: {
    original?: string;
    noisy?: string;
    dae?: string;
    vae?: string;
    heatmap?: string;
    cdcgan?: string;
    ddim?: string;
  };
  defaultViewMode?: 'zoning' | 'anomaly' | 'stack';
  viewportHeight?: number;
}

interface Pt3 {
  x: number;
  y: number;
  z: number;
}

interface Pt2 {
  x: number;
  y: number;
  depth: number;
}

interface RenderFace {
  pts: Pt2[];
  fill: string;
  stroke?: string;
  lineWidth?: number;
  depth: number;
  layer: number;
}

interface HitObject {
  id: string;
  kind: 'building' | 'solar_building' | 'tree' | 'added_tree' | 'bioswale' | 'rwh' | 'water' | 'anomaly' | 'road';
  title: string;
  subtitle: string;
  sx: number;
  sy: number;
  radius: number;
  depth: number;
  anchor3D: Pt3;
  accent: string;
}

interface CalloutCandidate {
  anchor: Pt3;
  label: string;
  accent: string;
  priority: number;
}

const SUN_PRESETS: Record<'morning' | 'noon' | 'golden', { label: string; dir: Pt3 }> = {
  morning: { label: '09:00 Sun', dir: { x: 0.62, y: -0.45, z: 0.64 } },
  noon: { label: '12:30 Sun', dir: { x: 0.24, y: -0.22, z: 0.94 } },
  golden: { label: '16:30 Sun', dir: { x: -0.72, y: -0.42, z: 0.55 } },
};

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function deterministicHash(r: number, c: number): number {
  const n = Math.sin(r * 127.1 + c * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

function normalizeVec(v: Pt3): Pt3 {
  const m = Math.hypot(v.x, v.y, v.z) || 1;
  return { x: v.x / m, y: v.y / m, z: v.z / m };
}

function shadeHex(hex: string, factor: number): string {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const scale = clamp(factor, 0.3, 1.18);
  return `rgb(${clamp(Math.round(r * scale), 0, 255)},${clamp(Math.round(g * scale), 0, 255)},${clamp(
    Math.round(b * scale),
    0,
    255
  )})`;
}

function shadedBoxColors(
  baseHex: string,
  sunDir: Pt3,
  topBoost = 1.04
): { top: string; front: string; right: string; back: string; left: string } {
  const lambert = (nx: number, ny: number, nz: number) =>
    0.54 + 0.48 * Math.max(0, nx * sunDir.x + ny * sunDir.y + nz * sunDir.z);
  return {
    top: shadeHex(baseHex, lambert(0, 0, 1) * topBoost),
    front: shadeHex(baseHex, lambert(0, -1, 0.2)),
    right: shadeHex(baseHex, lambert(1, 0, 0.2)),
    back: shadeHex(baseHex, lambert(0, 1, 0.2)),
    left: shadeHex(baseHex, lambert(-1, 0, 0.2)),
  };
}

/**
 * Generates a deterministic spatial grid strictly when operating in manual ward-slider
 * mode (no raster tile uploaded), disclosed honestly in the viewport header.
 */
function buildProceduralGrid(
  gridSize: number,
  greenRatio: number,
  roofRatio: number,
  waterRatio: number,
  wardSeed = 1
): Spatial3DGrid {
  const lc: number[][] = [];
  const el: number[][] = [];
  const an: number[][] = [];
  const counts = { paved: 0, green: 0, roof: 0, water: 0 };

  const cells: Array<{ r: number; c: number; score: number }> = [];
  for (let r = 0; r < gridSize; r++) {
    lc.push(new Array(gridSize).fill(0));
    el.push(new Array(gridSize).fill(0));
    an.push(new Array(gridSize).fill(0));
    for (let c = 0; c < gridSize; c++) {
      const isRoad = r === Math.floor(gridSize / 2) || c === Math.floor(gridSize / 2);
      if (!isRoad) {
        cells.push({ r, c, score: deterministicHash(r + 1 + wardSeed, c + 1 + wardSeed * 3) });
      }
    }
  }

  cells.sort((a, b) => a.score - b.score);
  const total = gridSize * gridSize;
  const nWater = Math.min(cells.length, Math.round(waterRatio * total));
  const nGreen = Math.min(cells.length - nWater, Math.round(greenRatio * total));
  const nRoof = Math.min(cells.length - nWater - nGreen, Math.round(roofRatio * total));

  let idx = 0;
  for (let i = 0; i < nWater && idx < cells.length; i++, idx++) {
    const { r, c } = cells[idx];
    lc[r][c] = 3;
  }
  for (let i = 0; i < nGreen && idx < cells.length; i++, idx++) {
    const { r, c } = cells[idx];
    lc[r][c] = 1;
    el[r][c] = 0.35 + 0.3 * deterministicHash(r * 3, c * 7);
  }
  for (let i = 0; i < nRoof && idx < cells.length; i++, idx++) {
    const { r, c } = cells[idx];
    lc[r][c] = 2;
    el[r][c] = 0.55 + 0.45 * deterministicHash(r * 5, c * 11);
  }

  for (let r = 0; r < gridSize; r++) {
    for (let c = 0; c < gridSize; c++) {
      const code = lc[r][c];
      if (code === 0) counts.paved++;
      else if (code === 1) counts.green++;
      else if (code === 2) counts.roof++;
      else counts.water++;
    }
  }

  return {
    grid_size: gridSize,
    land_cover_grid: lc,
    elevation_weights: el,
    anomaly_grid: an,
    grid_stats: {
      source: 'procedural_ward_ratios',
      total_cells: total,
      cell_counts: counts,
    },
  };
}

function heatColor(t: number): string {
  const v = clamp(t, 0, 1);
  const r = Math.round(clamp(v * 2.0, 0, 1) * 235 + 20);
  const g = Math.round(clamp(v < 0.5 ? v * 1.6 : (1 - v) * 2.0, 0, 1) * 210 + 20);
  const b = Math.round(clamp(1 - v * 1.7, 0, 1) * 220 + 25);
  return `rgb(${r},${g},${b})`;
}

export default function Urban3DDigitalTwin(props: Urban3DDigitalTwinProps) {
  const {
    title = 'Interactive 3D Urban Digital Twin & Zoning Envelope',
    wardName,
    predictedClass,
    widthMeters,
    heightMeters,
    maxHeightMeters,
    maxFloors,
    fsi,
    setbacks = { front: 6, side: 3, rear: 4.5 },
    greenRatio,
    roofRatio,
    pavedRatio,
    waterRatio = 0,
    greenAdditionRatio = 0.1,
    coolRoofRatio = 0.45,
    solarRoofRatio = 0.35,
    permeablePavementRatio = 0.3,
    rainwaterRatio = 0.5,
    rwhTankM3 = 0,
    bioswaleLengthM = 0,
    solarKwp = 0,
    spatialGrid,
    telemetry,
    textures,
    defaultViewMode = 'zoning',
    viewportHeight = 470,
  } = props;

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const loadedTexturesRef = useRef<Record<string, HTMLImageElement>>({});
  const hitObjectsRef = useRef<HitObject[]>([]);
  const [texVersion, setTexVersion] = useState(0);

  const hasAnomalyData = useMemo(() => {
    if (!spatialGrid?.anomaly_grid) return false;
    return spatialGrid.anomaly_grid.some((row) => row.some((v) => v > 0.02));
  }, [spatialGrid]);

  const hasNeuralTextures = useMemo(
    () => Boolean(textures?.dae || textures?.heatmap || textures?.cdcgan || textures?.ddim),
    [textures]
  );

  const [viewMode, setViewMode] = useState<'zoning' | 'anomaly' | 'stack'>(defaultViewMode);
  const [scenarioState, setScenarioState] = useState<'sustainable' | 'baseline'>('sustainable');
  const [textureKey, setTextureKey] = useState<
    'procedural' | 'original' | 'dae' | 'heatmap' | 'cdcgan' | 'ddim'
  >(textures?.dae ? 'dae' : 'procedural');
  const [showEnvelope, setShowEnvelope] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [showShadows, setShowShadows] = useState(true);
  const [sunTime, setSunTime] = useState<'morning' | 'noon' | 'golden'>('morning');
  const [panMode, setPanMode] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [autoRotate, setAutoRotate] = useState(false);
  const [hoveredObj, setHoveredObj] = useState<HitObject | null>(null);
  const [pinnedObj, setPinnedObj] = useState<HitObject | null>(null);

  // Camera state: yaw, pitch, zoom, screen pan offset
  const [yaw, setYaw] = useState<number>(0.68);
  const [pitch, setPitch] = useState<number>(0.54);
  const [zoom, setZoom] = useState<number>(1.05);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  const dragRef = useRef<{
    active: boolean;
    mode: 'orbit' | 'pan';
    moved: boolean;
    x: number;
    y: number;
    yaw0: number;
    pitch0: number;
    panX0: number;
    panY0: number;
  }>({
    active: false,
    mode: 'orbit',
    moved: false,
    x: 0,
    y: 0,
    yaw0: 0.68,
    pitch0: 0.54,
    panX0: 0,
    panY0: 0,
  });

  useEffect(() => {
    if (textures?.dae && textureKey === 'procedural') {
      setTextureKey('dae');
    } else if (!textures?.dae && textureKey !== 'procedural') {
      setTextureKey('procedural');
    }
  }, [textures?.dae]);

  useEffect(() => {
    if (!isFullscreen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsFullscreen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isFullscreen]);

  // Preload base64 textures cleanly
  useEffect(() => {
    if (!textures) return;
    (['original', 'noisy', 'dae', 'vae', 'heatmap', 'cdcgan', 'ddim'] as const).forEach((k) => {
      const src = textures[k];
      if (src && loadedTexturesRef.current[k]?.src !== src) {
        const img = new Image();
        img.onload = () => {
          loadedTexturesRef.current[k] = img;
          setTexVersion((v) => v + 1);
        };
        img.src = src;
      }
    });
  }, [textures]);

  // Auto-orbit animation loop
  useEffect(() => {
    if (!autoRotate) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      setYaw((prev) => prev + dt * 0.28);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [autoRotate]);

  const activeGrid: Spatial3DGrid = useMemo(() => {
    if (spatialGrid && spatialGrid.land_cover_grid?.length) {
      return spatialGrid;
    }
    let seed = 1;
    for (let i = 0; i < wardName.length; i++) {
      seed = (seed * 31 + wardName.charCodeAt(i)) % 997;
    }
    return buildProceduralGrid(14, greenRatio, roofRatio, waterRatio, seed);
  }, [spatialGrid, greenRatio, roofRatio, waterRatio, wardName]);

  const isMeasuredRaster = Boolean(spatialGrid && spatialGrid.land_cover_grid?.length);
  const activeInspect = pinnedObj || hoveredObj;
  const effectiveHeight = isFullscreen ? Math.max(540, window.innerHeight - 230) : viewportHeight;

  const resetCamera = useCallback(() => {
    setAutoRotate(false);
    setYaw(0.68);
    setPitch(0.54);
    setZoom(1.05);
    setPan({ x: 0, y: 0 });
    setPinnedObj(null);
  }, []);

  const exportSnapshot = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    const safeWard = (wardName || 'UrbanGenAI_3D').replace(/[^a-z0-9-_]+/gi, '_');
    a.download = `${safeWard}_3D_${viewMode}.png`;
    a.click();
  }, [wardName, viewMode]);

  // Main 3D Canvas Render Effect
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const cssW = canvas.clientWidth || 760;
    const cssH = canvas.clientHeight || effectiveHeight;
    if (canvas.width !== Math.round(cssW * dpr) || canvas.height !== Math.round(cssH * dpr)) {
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
    }

    ctx.save();
    ctx.scale(dpr, dpr);

    const isLight =
      typeof document !== 'undefined' && document.documentElement.getAttribute('data-theme') === 'light';

    // Pleasant architectural studio backdrop
    const bgGrad = ctx.createLinearGradient(0, 0, 0, cssH);
    if (isLight) {
      bgGrad.addColorStop(0, '#e0f2fe');
      bgGrad.addColorStop(0.55, '#f8fafc');
      bgGrad.addColorStop(1, '#e2e8f0');
    } else {
      bgGrad.addColorStop(0, '#030816');
      bgGrad.addColorStop(0.5, '#0a1628');
      bgGrad.addColorStop(1, '#122238');
    }
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, cssW, cssH);

    const glow = ctx.createRadialGradient(
      cssW * 0.5 + pan.x,
      cssH * 0.52 + pan.y,
      18,
      cssW * 0.5 + pan.x,
      cssH * 0.52 + pan.y,
      cssW * 0.48
    );
    glow.addColorStop(0, isLight ? 'rgba(14, 165, 233, 0.14)' : 'rgba(56, 189, 248, 0.13)');
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, cssW, cssH);

    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    const cosP = Math.cos(pitch);
    const sinP = Math.sin(pitch);

    const aspectX = widthMeters >= heightMeters ? 1.0 : Math.max(0.58, widthMeters / Math.max(heightMeters, 1));
    const aspectY = heightMeters >= widthMeters ? 1.0 : Math.max(0.58, heightMeters / Math.max(widthMeters, 1));

    const cx = cssW * 0.5 + pan.x;
    const cy = (viewMode === 'stack' ? cssH * 0.67 : cssH * 0.56) + pan.y;
    const baseScale = Math.min(cssW, cssH) * (viewMode === 'stack' ? 0.56 : 0.72) * zoom;
    const focal = 2.95;

    const project = (p: Pt3): Pt2 => {
      const wx = p.x * aspectX;
      const wy = p.y * aspectY;
      const wz = p.z;
      const x1 = wx * cosY - wy * sinY;
      const y1 = wx * sinY + wy * cosY;
      const depth = y1 * cosP - wz * sinP;
      const persp = focal / Math.max(0.6, focal + depth);
      return {
        x: cx + x1 * baseScale * persp,
        y: cy + (-y1 * sinP - wz * cosP) * baseScale * persp,
        depth,
      };
    };

    const cross2D = (a: Pt2, b: Pt2, c: Pt2) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);

    // Reference ground studio grid outside plinth for crisp spatial depth cue
    if (viewMode !== 'stack') {
      ctx.save();
      ctx.strokeStyle = isLight ? 'rgba(15, 23, 42, 0.06)' : 'rgba(148, 163, 184, 0.07)';
      ctx.lineWidth = 0.8;
      for (let g = -0.8; g <= 0.801; g += 0.2) {
        const a = project({ x: g, y: -0.8, z: -0.05 });
        const b = project({ x: g, y: 0.8, z: -0.05 });
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();

        const c = project({ x: -0.8, y: g, z: -0.05 });
        const d = project({ x: 0.8, y: g, z: -0.05 });
        ctx.beginPath();
        ctx.moveTo(c.x, c.y);
        ctx.lineTo(d.x, d.y);
        ctx.stroke();
      }
      ctx.restore();
    }

    const drawTexturedPlane = (
      img: HTMLImageElement,
      zLevel: number,
      halfSize = 0.5,
      subdiv = 8,
      alpha = 1.0
    ) => {
      const step = (halfSize * 2) / subdiv;
      const imgW = img.naturalWidth;
      const imgH = img.naturalHeight;
      ctx.save();
      ctx.globalAlpha = alpha;
      for (let r = 0; r < subdiv; r++) {
        for (let c = 0; c < subdiv; c++) {
          const x0 = -halfSize + c * step;
          const x1 = x0 + step;
          const y0 = -halfSize + r * step;
          const y1 = y0 + step;
          const p00 = project({ x: x0, y: y0, z: zLevel });
          const p10 = project({ x: x1, y: y0, z: zLevel });
          const p11 = project({ x: x1, y: y1, z: zLevel });
          const p01 = project({ x: x0, y: y1, z: zLevel });

          const sx = (c / subdiv) * imgW;
          const sy = (r / subdiv) * imgH;
          const sw = imgW / subdiv;
          const sh = imgH / subdiv;

          const drawTri = (
            d0: Pt2,
            d1: Pt2,
            d2: Pt2,
            u0: number,
            v0: number,
            u1: number,
            v1: number,
            u2: number,
            v2: number
          ) => {
            const denom = u0 * (v1 - v2) + u1 * (v2 - v0) + u2 * (v0 - v1);
            if (Math.abs(denom) < 1e-6) return;
            ctx.save();
            ctx.beginPath();
            ctx.moveTo(d0.x, d0.y);
            ctx.lineTo(d1.x, d1.y);
            ctx.lineTo(d2.x, d2.y);
            ctx.closePath();
            ctx.clip();

            const m11 = (d0.x * (v1 - v2) + d1.x * (v2 - v0) + d2.x * (v0 - v1)) / denom;
            const m12 = (d0.x * (u2 - u1) + d1.x * (u0 - u2) + d2.x * (u1 - u0)) / denom;
            const m13 =
              (d0.x * (u1 * v2 - u2 * v1) + d1.x * (u2 * v0 - u0 * v2) + d2.x * (u0 * v1 - u1 * v0)) / denom;
            const m21 = (d0.y * (v1 - v2) + d1.y * (v2 - v0) + d2.y * (v0 - v1)) / denom;
            const m22 = (d0.y * (u2 - u1) + d1.y * (u0 - u2) + d2.y * (u1 - u0)) / denom;
            const m23 =
              (d0.y * (u1 * v2 - u2 * v1) + d1.y * (u2 * v0 - u0 * v2) + d2.y * (u0 * v1 - u1 * v0)) / denom;

            ctx.transform(m11, m21, m12, m22, m13, m23);
            ctx.drawImage(img, 0, 0);
            ctx.restore();
          };

          drawTri(p00, p10, p11, sx, sy, sx + sw, sy, sx + sw, sy + sh);
          drawTri(p00, p11, p01, sx, sy, sx + sw, sy + sh, sx, sy + sh);
        }
      }
      ctx.restore();
    };

    const drawSeg = (a: Pt3, b: Pt3, color: string, lineWidth = 1.2, dashed = false) => {
      const pa = project(a);
      const pb = project(b);
      ctx.save();
      ctx.beginPath();
      if (dashed) ctx.setLineDash([4, 4]);
      ctx.moveTo(pa.x, pa.y);
      ctx.lineTo(pb.x, pb.y);
      ctx.strokeStyle = color;
      ctx.lineWidth = lineWidth;
      ctx.stroke();
      ctx.restore();
    };

    const drawBadge = (p: Pt3, label: string, accent: string) => {
      const q = project(p);
      ctx.save();
      ctx.font = '600 10.5px ui-monospace, SFMono-Regular, Menlo, monospace';
      const tw = ctx.measureText(label).width;
      const boxW = tw + 14;
      const boxH = 20;
      const bx = clamp(q.x - boxW * 0.5, 8, cssW - boxW - 8);
      const by = clamp(q.y - boxH * 0.5, 8, cssH - boxH - 8);
      ctx.fillStyle = isLight ? 'rgba(255,255,255,0.94)' : 'rgba(9,17,33,0.92)';
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      if (typeof ctx.roundRect === 'function') {
        ctx.roundRect(bx, by, boxW, boxH, 5);
      } else {
        ctx.rect(bx, by, boxW, boxH);
      }
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = isLight ? '#0f172a' : '#f8fafc';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, bx + boxW * 0.5, by + boxH * 0.5);
      ctx.restore();
    };

    // Draw staggered leader-line labels pointing precisely at 3D objects without overlapping
    const renderCallouts = (items: CalloutCandidate[]) => {
      if (!showLabels || items.length === 0) return;
      ctx.save();
      ctx.font = '600 10.5px ui-monospace, SFMono-Regular, Menlo, monospace';

      const placed: Array<{ x: number; y: number; w: number; h: number }> = [];
      const sorted = [...items].sort((a, b) => a.priority - b.priority);

      for (const item of sorted) {
        const anchor = project(item.anchor);
        const tw = ctx.measureText(item.label).width;
        const boxW = tw + 14;
        const boxH = 20;
        let lx = clamp(anchor.x + 18, 10, cssW - boxW - 10);
        let ly = clamp(anchor.y - 26, 10, cssH - boxH - 42);

        // Nudge vertically if overlapping an existing callout
        for (let attempt = 0; attempt < 6; attempt++) {
          const overlaps = placed.some(
            (p) => lx < p.x + p.w + 6 && lx + boxW + 6 > p.x && ly < p.y + p.h + 5 && ly + boxH + 5 > p.y
          );
          if (!overlaps) break;
          ly = clamp(ly - (boxH + 6), 10, cssH - boxH - 42);
        }

        placed.push({ x: lx, y: ly, w: boxW, h: boxH });

        // Anchor dot & leader line
        ctx.beginPath();
        ctx.arc(anchor.x, anchor.y, 3.2, 0, Math.PI * 2);
        ctx.fillStyle = item.accent;
        ctx.fill();
        ctx.strokeStyle = isLight ? '#ffffff' : '#091121';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(anchor.x, anchor.y);
        ctx.lineTo(lx + (lx > anchor.x ? 2 : boxW - 2), ly + boxH * 0.5);
        ctx.strokeStyle = item.accent;
        ctx.lineWidth = 1.1;
        ctx.stroke();

        // Pill background
        ctx.fillStyle = isLight ? 'rgba(255,255,255,0.95)' : 'rgba(9,17,33,0.92)';
        ctx.strokeStyle = item.accent;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        if (typeof ctx.roundRect === 'function') {
          ctx.roundRect(lx, ly, boxW, boxH, 5);
        } else {
          ctx.rect(lx, ly, boxW, boxH);
        }
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = isLight ? '#0f172a' : '#f8fafc';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(item.label, lx + boxW * 0.5, ly + boxH * 0.5);
      }
      ctx.restore();
    };

    const nextHits: HitObject[] = [];

    // -------------------------------------------------------------------------
    // MODE 3: 3D EXPLODED NEURAL PIPELINE STACK (100% LIVE TELEMETRY)
    // -------------------------------------------------------------------------
    if (viewMode === 'stack') {
      const daeSub =
        telemetry?.daePsnrDb != null ? `${telemetry.daePsnrDb.toFixed(1)} dB Signal Recovery` : 'Awaiting DAE telemetry';
      const vaeSub =
        telemetry?.vaeKlTotal != null
          ? `KL ${telemetry.vaeKlTotal.toFixed(1)} nats${
              telemetry.vaeAnomalyScore != null ? ` · z=${telemetry.vaeAnomalyScore.toFixed(2)}` : ''
            }`
          : '64×8×8 Spatial Latent';
      const clsPrefix = predictedClass
        ? `${predictedClass}${telemetry?.clsConfidencePct != null ? ` (${telemetry.clsConfidencePct.toFixed(1)}%)` : ''}`
        : 'Land-Use Classifier';
      const genSub = telemetry?.targetClass
        ? `${telemetry.targetClass}${
            telemetry.ddimConfidencePct != null ? ` · DDIM ${telemetry.ddimConfidencePct.toFixed(1)}%` : ' Target'
          }`
        : 'Awaiting counterfactual';

      const stackLayers: Array<{
        z: number;
        label: string;
        sub: string;
        color: string;
        tex?: HTMLImageElement;
      }> = [
        {
          z: -0.1,
          label: '01 · Sensor Input (σ=0.15)',
          sub: '128×128 RGB',
          color: '#94a3b8',
          tex: loadedTexturesRef.current.noisy || loadedTexturesRef.current.original,
        },
        {
          z: 0.08,
          label: '02 · U-Net DAE Restored',
          sub: daeSub,
          color: '#38bdf8',
          tex: loadedTexturesRef.current.dae,
        },
        {
          z: 0.26,
          label: `03 · β-VAE + ${clsPrefix}`,
          sub: vaeSub,
          color: '#a78bfa',
          tex: loadedTexturesRef.current.heatmap || loadedTexturesRef.current.vae,
        },
        {
          z: 0.44,
          label: `04 · DCPR 3D Envelope (${maxHeightMeters}m)`,
          sub: `FSI ${fsi} · ${maxFloors} Floors`,
          color: '#10b981',
        },
        {
          z: 0.62,
          label: '05 · cDCGAN / DDIM Counterfactual',
          sub: genSub,
          color: '#f59e0b',
          tex: loadedTexturesRef.current.ddim || loadedTexturesRef.current.cdcgan,
        },
      ];

      const s = 0.38;
      [
        [-s, -s],
        [s, -s],
        [s, s],
        [-s, s],
      ].forEach(([cxp, cyp]) => {
        drawSeg({ x: cxp, y: cyp, z: -0.1 }, { x: cxp, y: cyp, z: 0.62 }, 'rgba(56,189,248,0.35)', 1.0, true);
      });

      stackLayers.forEach((layer) => {
        const c00 = project({ x: -s, y: -s, z: layer.z });
        const c10 = project({ x: s, y: -s, z: layer.z });
        const c11 = project({ x: s, y: s, z: layer.z });
        const c01 = project({ x: -s, y: s, z: layer.z });

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(c00.x, c00.y);
        ctx.lineTo(c10.x, c10.y);
        ctx.lineTo(c11.x, c11.y);
        ctx.lineTo(c01.x, c01.y);
        ctx.closePath();
        ctx.fillStyle = isLight ? 'rgba(255,255,255,0.78)' : 'rgba(15,23,42,0.78)';
        ctx.fill();
        ctx.strokeStyle = layer.color;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();

        if (layer.tex && layer.tex.complete && layer.tex.naturalWidth > 0) {
          drawTexturedPlane(layer.tex, layer.z + 0.002, s * 0.94, 6, 0.93);
        } else {
          const miniFaces: RenderFace[] = [];
          const miniN = 6;
          const mStep = (s * 1.8) / miniN;
          for (let r = 0; r < miniN; r++) {
            for (let c = 0; c < miniN; c++) {
              const cls = activeGrid.land_cover_grid[Math.min(r * 2, activeGrid.grid_size - 1)][
                Math.min(c * 2, activeGrid.grid_size - 1)
              ];
              if (cls !== 2 && cls !== 1) continue;
              const mx0 = -s * 0.9 + c * mStep + mStep * 0.15;
              const my0 = -s * 0.9 + r * mStep + mStep * 0.15;
              const mx1 = mx0 + mStep * 0.7;
              const my1 = my0 + mStep * 0.7;
              const mz1 = layer.z + (cls === 2 ? 0.065 : 0.025);
              const qTop = [
                project({ x: mx0, y: my0, z: mz1 }),
                project({ x: mx1, y: my0, z: mz1 }),
                project({ x: mx1, y: my1, z: mz1 }),
                project({ x: mx0, y: my1, z: mz1 }),
              ];
              miniFaces.push({
                pts: qTop,
                fill: cls === 2 ? '#34d399' : '#16a34a',
                stroke: 'rgba(15,23,42,0.35)',
                depth: qTop[0].depth,
                layer: 1,
              });
            }
          }
          miniFaces.sort((a, b) => b.depth - a.depth);
          miniFaces.forEach((f) => {
            ctx.beginPath();
            ctx.moveTo(f.pts[0].x, f.pts[0].y);
            f.pts.slice(1).forEach((p) => ctx.lineTo(p.x, p.y));
            ctx.closePath();
            ctx.fillStyle = f.fill;
            ctx.fill();
            if (f.stroke) {
              ctx.strokeStyle = f.stroke;
              ctx.stroke();
            }
          });
        }

        if (showLabels) {
          drawBadge({ x: s + 0.09, y: 0, z: layer.z + 0.01 }, `${layer.label} · ${layer.sub}`, layer.color);
        }
      });

      hitObjectsRef.current = [];
      ctx.restore();
      return;
    }

    // -------------------------------------------------------------------------
    // MODES 1 & 2: 3D CITY ZONING DIGITAL TWIN & 3D VAE ANOMALY RELIEF
    // -------------------------------------------------------------------------
    const faces: RenderFace[] = [];
    const sunDir = normalizeVec(SUN_PRESETS[sunTime].dir);

    const pushQuad = (
      p0: Pt3,
      p1: Pt3,
      p2: Pt3,
      p3: Pt3,
      fill: string,
      layer: number,
      stroke?: string,
      lineWidth = 0.7,
      cullBackface = true
    ) => {
      const q0 = project(p0);
      const q1 = project(p1);
      const q2 = project(p2);
      const q3 = project(p3);
      if (cullBackface && cross2D(q0, q1, q2) >= 0) return;
      faces.push({
        pts: [q0, q1, q2, q3],
        fill,
        stroke,
        lineWidth,
        depth: (q0.depth + q1.depth + q2.depth + q3.depth) * 0.25,
        layer,
      });
    };

    const pushBox = (
      x0: number,
      y0: number,
      z0: number,
      x1: number,
      y1: number,
      z1: number,
      colors: { top: string; front: string; right: string; back: string; left: string },
      layer: number,
      stroke?: string,
      lineWidth = 0.7
    ) => {
      pushQuad({ x: x0, y: y0, z: z1 }, { x: x1, y: y0, z: z1 }, { x: x1, y: y1, z: z1 }, { x: x0, y: y1, z: z1 }, colors.top, layer, stroke, lineWidth);
      pushQuad({ x: x0, y: y0, z: z0 }, { x: x1, y: y0, z: z0 }, { x: x1, y: y0, z: z1 }, { x: x0, y: y0, z: z1 }, colors.front, layer, stroke, lineWidth);
      pushQuad({ x: x1, y: y0, z: z0 }, { x: x1, y: y1, z: z0 }, { x: x1, y: y1, z: z1 }, { x: x1, y: y0, z: z1 }, colors.right, layer, stroke, lineWidth);
      pushQuad({ x: x1, y: y1, z: z0 }, { x: x0, y: y1, z: z0 }, { x: x0, y: y1, z: z1 }, { x: x1, y: y1, z: z1 }, colors.back, layer, stroke, lineWidth);
      pushQuad({ x: x0, y: y1, z: z0 }, { x: x0, y: y0, z: z0 }, { x: x0, y: y0, z: z1 }, { x: x0, y: y1, z: z1 }, colors.left, layer, stroke, lineWidth);
    };

    const pushCastShadow = (x0: number, y0: number, x1: number, y1: number, height: number, layer = 1) => {
      if (!showShadows) return;
      const sxOff = (-sunDir.x / Math.max(sunDir.z, 0.3)) * height * 0.48;
      const syOff = (-sunDir.y / Math.max(sunDir.z, 0.3)) * height * 0.48;
      pushQuad(
        { x: clamp(x0 + sxOff, -0.5, 0.5), y: clamp(y0 + syOff, -0.5, 0.5), z: 0.0026 },
        { x: clamp(x1 + sxOff, -0.5, 0.5), y: clamp(y0 + syOff, -0.5, 0.5), z: 0.0026 },
        { x: clamp(x1 + sxOff, -0.5, 0.5), y: clamp(y1 + syOff, -0.5, 0.5), z: 0.0026 },
        { x: clamp(x0 + sxOff, -0.5, 0.5), y: clamp(y1 + syOff, -0.5, 0.5), z: 0.0026 },
        isLight ? 'rgba(15, 23, 42, 0.16)' : 'rgba(2, 6, 23, 0.34)',
        layer,
        undefined,
        0,
        false
      );
    };

    // 1. Architectural Subsurface Plinth
    pushBox(
      -0.525,
      -0.525,
      -0.048,
      0.525,
      0.525,
      0,
      {
        top: isLight ? '#cbd5e1' : '#1e293b',
        front: isLight ? '#94a3b8' : '#0f172a',
        right: isLight ? '#64748b' : '#090e1a',
        back: isLight ? '#94a3b8' : '#0f172a',
        left: isLight ? '#cbd5e1' : '#172554',
      },
      0,
      isLight ? 'rgba(15,23,42,0.22)' : 'rgba(56,189,248,0.25)'
    );

    const N = activeGrid.grid_size;
    const cellStep = 1.0 / N;
    const isSustainable = scenarioState === 'sustainable';
    const callouts: CalloutCandidate[] = [];

    // Representative anchors for clean automatic callouts
    let bestSolarBuilding: { p: Pt3; floors: number; heightM: number } | null = null;
    let bestPlainBuilding: { p: Pt3; floors: number; heightM: number } | null = null;
    let bestCanopy: { p: Pt3; added: boolean } | null = null;
    let bestWaterCell: Pt3 | null = null;
    let peakAnomalyAnchor: { p: Pt3; r: number; c: number; val: number } | null = null;

    if (viewMode === 'anomaly') {
      const anom = activeGrid.anomaly_grid;
      for (let r = 0; r < N; r++) {
        for (let c = 0; c < N; c++) {
          const x0 = -0.5 + c * cellStep;
          const x1 = x0 + cellStep;
          const y0 = -0.5 + r * cellStep;
          const y1 = y0 + cellStep;
          const val = anom[r]?.[c] ?? 0;
          const h = 0.015 + val * 0.32;
          pushBox(
            x0 + cellStep * 0.04,
            y0 + cellStep * 0.04,
            0,
            x1 - cellStep * 0.04,
            y1 - cellStep * 0.04,
            h,
            {
              top: heatColor(val),
              front: heatColor(val * 0.85),
              right: heatColor(val * 0.72),
              back: heatColor(val * 0.8),
              left: heatColor(val * 0.9),
            },
            2,
            'rgba(255,255,255,0.16)'
          );

          const topPt = { x: (x0 + x1) * 0.5, y: (y0 + y1) * 0.5, z: h };
          const scr = project(topPt);
          nextHits.push({
            id: `anom-${r}-${c}`,
            kind: 'anomaly',
            title: `VAE Anomaly Column [R${r + 1}, C${c + 1}]`,
            subtitle: `Normalized Residual Disparity: ${val.toFixed(3)} · Relief ${((val * 100)).toFixed(1)}%`,
            sx: scr.x,
            sy: scr.y,
            radius: Math.max(9, baseScale * cellStep * 0.45),
            depth: scr.depth,
            anchor3D: topPt,
            accent: heatColor(val),
          });

          if (!peakAnomalyAnchor || val > peakAnomalyAnchor.val) {
            peakAnomalyAnchor = { p: topPt, r, c, val };
          }
        }
      }
      if (peakAnomalyAnchor) {
        callouts.push({
          anchor: peakAnomalyAnchor.p,
          label: `Peak VAE Residual @[R${peakAnomalyAnchor.r + 1},C${peakAnomalyAnchor.c + 1}]: ${peakAnomalyAnchor.val.toFixed(
            2
          )}`,
          accent: '#f43f5e',
          priority: 1,
        });
      }
    } else {
      const texImg = textureKey !== 'procedural' ? loadedTexturesRef.current[textureKey] : undefined;
      const useTexturedGround = Boolean(texImg && texImg.complete && texImg.naturalWidth > 0);

      if (!useTexturedGround) {
        for (let r = 0; r < N; r++) {
          for (let c = 0; c < N; c++) {
            const cls = activeGrid.land_cover_grid[r][c];
            const x0 = -0.5 + c * cellStep;
            const y0 = -0.5 + r * cellStep;
            const x1 = x0 + cellStep;
            const y1 = y0 + cellStep;

            let color = isLight ? '#64748b' : '#2b384c';
            if (cls === 0 && isSustainable && permeablePavementRatio > 0.15 && (r + c) % 2 === 0) {
              color = isLight ? '#475569' : '#3a4f68';
            } else if (cls === 1) {
              color = isLight ? '#22c55e' : '#15803d';
            } else if (cls === 2) {
              color = isLight ? '#94a3b8' : '#475569';
            } else if (cls === 3) {
              color = '#0284c7';
            }

            pushQuad(
              { x: x0, y: y0, z: 0.002 },
              { x: x1, y: y0, z: 0.002 },
              { x: x1, y: y1, z: 0.002 },
              { x: x0, y: y1, z: 0.002 },
              color,
              1,
              'rgba(15,23,42,0.14)',
              0.45
            );
          }
        }
      } else if (texImg) {
        drawTexturedPlane(texImg, 0.002, 0.5, 10, 1.0);
      }

      const parcelSpanM = Math.max(30, (widthMeters + heightMeters) * 0.5);
      const maxVisualHeight = clamp((maxHeightMeters / parcelSpanM) * 1.25, 0.075, 0.36);

      const extraGreenTarget = isSustainable ? Math.round(greenAdditionRatio * N * N) : 0;
      let extraTreesPlaced = 0;
      const floorBands: Array<{ a: Pt3; b: Pt3 }> = [];
      const roadLines: Array<{ a: Pt3; b: Pt3 }> = [];
      const roadRow = Math.floor(N / 2);
      const roadCol = Math.floor(N / 2);

      // Systematically planned orthogonal collector roads, sidewalks & zebra crosswalks
      const roadFill = isLight ? '#334155' : '#1e293b';
      const sidewalkFill =
        isSustainable && permeablePavementRatio > 0.1
          ? isLight
            ? '#64748b'
            : '#3b5169'
          : isLight
            ? '#cbd5e1'
            : '#475569';
      const rwY0 = -0.5 + roadRow * cellStep;
      const rwY1 = rwY0 + cellStep;
      const rwX0 = -0.5 + roadCol * cellStep;
      const rwX1 = rwX0 + cellStep;
      const sw = cellStep * 0.15;

      // East-West & North-South Collector Avenues
      pushQuad(
        { x: -0.5, y: rwY0, z: 0.0032 },
        { x: 0.5, y: rwY0, z: 0.0032 },
        { x: 0.5, y: rwY1, z: 0.0032 },
        { x: -0.5, y: rwY1, z: 0.0032 },
        roadFill,
        1,
        'rgba(15,23,42,0.35)',
        0.5
      );
      pushQuad(
        { x: rwX0, y: -0.5, z: 0.0033 },
        { x: rwX1, y: -0.5, z: 0.0033 },
        { x: rwX1, y: 0.5, z: 0.0033 },
        { x: rwX0, y: 0.5, z: 0.0033 },
        roadFill,
        1,
        'rgba(15,23,42,0.35)',
        0.5
      );
      // Sidewalk / Permeable Shoulder strips along the avenues
      for (const [sy0, sy1] of [
        [rwY0 - sw, rwY0],
        [rwY1, rwY1 + sw],
      ]) {
        pushQuad(
          { x: -0.5, y: sy0, z: 0.0046 },
          { x: 0.5, y: sy0, z: 0.0046 },
          { x: 0.5, y: sy1, z: 0.0046 },
          { x: -0.5, y: sy1, z: 0.0046 },
          sidewalkFill,
          1
        );
      }
      for (const [sx0, sx1] of [
        [rwX0 - sw, rwX0],
        [rwX1, rwX1 + sw],
      ]) {
        pushQuad(
          { x: sx0, y: -0.5, z: 0.0047 },
          { x: sx1, y: -0.5, z: 0.0047 },
          { x: sx1, y: 0.5, z: 0.0047 },
          { x: sx0, y: 0.5, z: 0.0047 },
          sidewalkFill,
          1
        );
      }
      // Zebra crosswalks at central intersection
      const cwColor = isLight ? 'rgba(248,250,252,0.88)' : 'rgba(226,232,240,0.68)';
      for (let k = 0; k < 4; k++) {
        const t0 = 0.14 + k * 0.21;
        const t1 = t0 + 0.1;
        // West & East crosswalks
        for (const cxArm of [rwX0 - cellStep * 0.22, rwX1 + cellStep * 0.08]) {
          pushQuad(
            { x: cxArm, y: rwY0 + cellStep * t0, z: 0.0052 },
            { x: cxArm + cellStep * 0.14, y: rwY0 + cellStep * t0, z: 0.0052 },
            { x: cxArm + cellStep * 0.14, y: rwY0 + cellStep * t1, z: 0.0052 },
            { x: cxArm, y: rwY0 + cellStep * t1, z: 0.0052 },
            cwColor,
            1
          );
        }
        // North & South crosswalks
        for (const cyArm of [rwY0 - cellStep * 0.22, rwY1 + cellStep * 0.08]) {
          pushQuad(
            { x: rwX0 + cellStep * t0, y: cyArm, z: 0.0052 },
            { x: rwX0 + cellStep * t1, y: cyArm, z: 0.0052 },
            { x: rwX0 + cellStep * t1, y: cyArm + cellStep * 0.14, z: 0.0052 },
            { x: rwX0 + cellStep * t0, y: cyArm + cellStep * 0.14, z: 0.0052 },
            cwColor,
            1
          );
        }
      }
      const intPt = { x: rwX0 + cellStep * 0.5, y: rwY0 + cellStep * 0.5, z: 0.005 };
      const intScr = project(intPt);
      nextHits.push({
        id: 'planned-road-grid',
        kind: 'road',
        title: 'Planned Collector Avenue & Crosswalk Grid',
        subtitle: `${isSustainable && permeablePavementRatio > 0.1 ? `Permeable shoulders (${(permeablePavementRatio * 100).toFixed(0)}%) · ` : ''}2-lane orthogonal street network`,
        sx: intScr.x,
        sy: intScr.y,
        radius: 16,
        depth: intScr.depth,
        anchor3D: intPt,
        accent: '#cbd5e1',
      });

      for (let r = 0; r < N; r++) {
        for (let c = 0; c < N; c++) {
          const isRoadCell = r === roadRow || c === roadCol;
          const cls = activeGrid.land_cover_grid[r][c];
          const weight = activeGrid.elevation_weights[r]?.[c] ?? 0.6;
          const x0 = -0.5 + c * cellStep;
          const y0 = -0.5 + r * cellStep;
          const cxCell = x0 + cellStep * 0.5;
          const cyCell = y0 + cellStep * 0.5;
          const hRand = deterministicHash(r + 11, c + 17);

          if (isRoadCell && cls !== 3) {
            if (r === roadRow && c !== roadCol) {
              roadLines.push({
                a: { x: x0 + cellStep * 0.2, y: cyCell, z: 0.0055 },
                b: { x: x0 + cellStep * 0.8, y: cyCell, z: 0.0055 },
              });
            }
            if (c === roadCol && r !== roadRow) {
              roadLines.push({
                a: { x: cxCell, y: y0 + cellStep * 0.2, z: 0.0055 },
                b: { x: cxCell, y: y0 + cellStep * 0.8, z: 0.0055 },
              });
            }
            continue;
          }

          if (cls === 3) {
            // Subtle water specular ripple highlight
            pushQuad(
              { x: x0 + cellStep * 0.12, y: y0 + cellStep * 0.3, z: 0.004 },
              { x: x0 + cellStep * 0.85, y: y0 + cellStep * 0.3, z: 0.004 },
              { x: x0 + cellStep * 0.85, y: y0 + cellStep * 0.38, z: 0.004 },
              { x: x0 + cellStep * 0.12, y: y0 + cellStep * 0.38, z: 0.004 },
              'rgba(186, 230, 253, 0.35)',
              1,
              undefined,
              0,
              false
            );
            const wPt = { x: cxCell, y: cyCell, z: 0.004 };
            const scr = project(wPt);
            nextHits.push({
              id: `water-${r}-${c}`,
              kind: 'water',
              title: `Water / Riparian Cell [R${r + 1}, C${c + 1}]`,
              subtitle: 'Open hydrologic channel / CRZ flood buffer',
              sx: scr.x,
              sy: scr.y,
              radius: Math.max(9, baseScale * cellStep * 0.45),
              depth: scr.depth,
              anchor3D: wPt,
              accent: '#0ea5e9',
            });
            if (!bestWaterCell) bestWaterCell = wPt;
          }

          if (cls === 2 && maxHeightMeters > 0) {
            const pad = cellStep * 0.12;
            const bx0 = x0 + pad;
            const by0 = y0 + pad;
            const bx1 = x0 + cellStep - pad;
            const by1 = y0 + cellStep - pad;
            const scaleFactor = 0.44 + 0.56 * weight;
            const bHeight = Math.max(0.036, maxVisualHeight * scaleFactor);
            const estHeightM = Number((maxHeightMeters * scaleFactor).toFixed(1));
            const floorsHere = Math.max(1, Math.min(Math.max(maxFloors, 1), Math.round(maxFloors * scaleFactor)));
            const isCoolRoof = isSustainable && hRand < coolRoofRatio;
            const hasSolar = isSustainable && hRand < solarRoofRatio;

            pushCastShadow(bx0, by0, bx1, by1, bHeight, 1);

            const wallPalette = shadedBoxColors(isLight ? '#cbd5e1' : '#7b8ca3', sunDir, isCoolRoof ? 1.15 : 1.0);
            if (isCoolRoof) {
              wallPalette.top = '#f8fafc';
            }

            pushBox(
              bx0,
              by0,
              0.003,
              bx1,
              by1,
              bHeight,
              wallPalette,
              2,
              isCoolRoof ? 'rgba(56,189,248,0.45)' : isLight ? 'rgba(15,23,42,0.28)' : 'rgba(226,232,240,0.22)'
            );

            // Roof parapet inset trim
            const pPad = cellStep * 0.16;
            pushQuad(
              { x: x0 + pPad, y: y0 + pPad, z: bHeight + 0.0015 },
              { x: x0 + cellStep - pPad, y: y0 + pPad, z: bHeight + 0.0015 },
              { x: x0 + cellStep - pPad, y: y0 + cellStep - pPad, z: bHeight + 0.0015 },
              { x: x0 + pPad, y: y0 + cellStep - pPad, z: bHeight + 0.0015 },
              isCoolRoof ? '#e0f2fe' : isLight ? '#94a3b8' : '#475569',
              2,
              undefined,
              0,
              false
            );

            // Architectural floor slab lines
            const visibleBands = Math.min(6, floorsHere);
            for (let fl = 1; fl < visibleBands; fl++) {
              const fz = 0.003 + (bHeight - 0.003) * (fl / visibleBands);
              floorBands.push({ a: { x: bx0, y: by0, z: fz }, b: { x: bx1, y: by0, z: fz } });
              floorBands.push({ a: { x: bx1, y: by0, z: fz }, b: { x: bx1, y: by1, z: fz } });
            }

            if (hasSolar) {
              const sPad = cellStep * 0.21;
              pushBox(
                x0 + sPad,
                y0 + sPad,
                bHeight + 0.002,
                x0 + cellStep - sPad,
                y0 + cellStep - sPad,
                bHeight + 0.016,
                shadedBoxColors('#2563eb', sunDir, 1.08),
                3,
                '#93c5fd',
                0.8
              );
            }

            const topPt = { x: cxCell, y: cyCell, z: bHeight + (hasSolar ? 0.016 : 0.003) };
            const scr = project(topPt);
            nextHits.push({
              id: `bldg-${r}-${c}`,
              kind: hasSolar ? 'solar_building' : 'building',
              title: `${hasSolar ? 'Solar PV Building' : isCoolRoof ? 'Cool Roof Building' : 'Building Mass'} [R${
                r + 1
              }, C${c + 1}]`,
              subtitle: `Est. ${estHeightM}m (${floorsHere}F) · Cool Roof: ${isCoolRoof ? 'SRI≥78' : 'Std'} · Solar PV: ${
                hasSolar ? 'Active' : 'No'
              }`,
              sx: scr.x,
              sy: scr.y,
              radius: Math.max(10, baseScale * cellStep * 0.45),
              depth: scr.depth,
              anchor3D: topPt,
              accent: hasSolar ? '#3b82f6' : isCoolRoof ? '#38bdf8' : '#94a3b8',
            });

            if (hasSolar && (!bestSolarBuilding || topPt.z > bestSolarBuilding.p.z)) {
              bestSolarBuilding = { p: topPt, floors: floorsHere, heightM: estHeightM };
            } else if (!hasSolar && (!bestPlainBuilding || topPt.z > bestPlainBuilding.p.z)) {
              bestPlainBuilding = { p: topPt, floors: floorsHere, heightM: estHeightM };
            }
          } else if (
            cls === 1 ||
            (isSustainable && cls === 0 && extraTreesPlaced < extraGreenTarget && hRand > 0.45)
          ) {
            const isAdded = cls === 0;
            if (isAdded) extraTreesPlaced++;
            const tH = 0.03 + 0.032 * weight;
            const trunkR = cellStep * 0.07;

            pushCastShadow(cxCell - cellStep * 0.22, cyCell - cellStep * 0.22, cxCell + cellStep * 0.22, cyCell + cellStep * 0.22, tH, 1);

            pushBox(
              cxCell - trunkR,
              cyCell - trunkR,
              0.002,
              cxCell + trunkR,
              cyCell + trunkR,
              tH * 0.42,
              shadedBoxColors('#78350f', sunDir),
              2
            );
            const crownR = cellStep * 0.27;
            pushBox(
              cxCell - crownR,
              cyCell - crownR,
              tH * 0.4,
              cxCell + crownR,
              cyCell + crownR,
              tH * 0.92,
              shadedBoxColors(isAdded ? '#22c55e' : '#16a34a', sunDir),
              2,
              'rgba(20,83,45,0.35)'
            );
            const upperR = cellStep * 0.17;
            pushBox(
              cxCell - upperR,
              cyCell - upperR,
              tH * 0.92,
              cxCell + upperR,
              cyCell + upperR,
              tH * 1.26,
              shadedBoxColors(isAdded ? '#4ade80' : '#22c55e', sunDir),
              2
            );

            const treeTop = { x: cxCell, y: cyCell, z: tH * 1.26 };
            const scr = project(treeTop);
            nextHits.push({
              id: `tree-${r}-${c}`,
              kind: isAdded ? 'added_tree' : 'tree',
              title: `${isAdded ? 'Added Retrofit Canopy' : 'Existing Urban Canopy'} [R${r + 1}, C${c + 1}]`,
              subtitle: isAdded ? 'Proposed green corridor addition (UHI + carbon sink)' : 'Measured ExG canopy cluster',
              sx: scr.x,
              sy: scr.y,
              radius: Math.max(9, baseScale * cellStep * 0.42),
              depth: scr.depth,
              anchor3D: treeTop,
              accent: isAdded ? '#4ade80' : '#16a34a',
            });
            if (!bestCanopy || (isAdded && !bestCanopy.added)) {
              bestCanopy = { p: treeTop, added: isAdded };
            }
          } else if (cls === 0 && (r === Math.floor(N / 2) || c === Math.floor(N / 2))) {
            // Subtle street centerline markings along major paved axes
            if (r === Math.floor(N / 2)) {
              roadLines.push({ a: { x: x0 + cellStep * 0.25, y: cyCell, z: 0.0035 }, b: { x: x0 + cellStep * 0.75, y: cyCell, z: 0.0035 } });
            } else {
              roadLines.push({ a: { x: cxCell, y: y0 + cellStep * 0.25, z: 0.0035 }, b: { x: cxCell, y: y0 + cellStep * 0.75, z: 0.0035 } });
            }
          }
        }
      }

      if (isSustainable && rainwaterRatio > 0.05) {
        // Vegetated Bioswale Trench along frontage
        pushBox(
          -0.48,
          -0.5,
          0.002,
          0.32,
          -0.455,
          0.016,
          shadedBoxColors('#0ea5e9', sunDir, 1.05),
          2,
          '#bae6fd'
        );
        const bioPt = { x: -0.1, y: -0.478, z: 0.018 };
        const bioScr = project(bioPt);
        nextHits.push({
          id: 'bioswale-main',
          kind: 'bioswale',
          title: 'Perimeter Stormwater Bioswale',
          subtitle: `${bioswaleLengthM > 0 ? `${bioswaleLengthM.toFixed(0)} m length · ` : ''}Infiltration trench`,
          sx: bioScr.x,
          sy: bioScr.y,
          radius: 16,
          depth: bioScr.depth,
          anchor3D: bioPt,
          accent: '#0ea5e9',
        });

        // Stepped RWH Retention Cistern Tank
        const tankH = clamp(0.052 + (rwhTankM3 / 800) * 0.035, 0.052, 0.095);
        pushCastShadow(0.37, -0.5, 0.49, -0.38, tankH, 1);
        pushBox(
          0.37,
          -0.5,
          0.002,
          0.49,
          -0.38,
          tankH,
          shadedBoxColors('#0284c7', sunDir, 1.08),
          2,
          '#e0f2fe'
        );
        const rwhPt = { x: 0.43, y: -0.44, z: tankH };
        const rwhScr = project(rwhPt);
        nextHits.push({
          id: 'rwh-tank',
          kind: 'rwh',
          title: 'Rainwater Harvesting Cistern',
          subtitle: rwhTankM3 > 0 ? `Design-storm capacity: ${rwhTankM3.toFixed(1)} m³` : `RWH capture ${(rainwaterRatio * 100).toFixed(0)}%`,
          sx: rwhScr.x,
          sy: rwhScr.y,
          radius: 15,
          depth: rwhScr.depth,
          anchor3D: rwhPt,
          accent: '#38bdf8',
        });

        callouts.push({
          anchor: rwhPt,
          label: rwhTankM3 > 0 ? `RWH Cistern (${rwhTankM3.toFixed(0)} m³)` : `RWH (${(rainwaterRatio * 100).toFixed(0)}%)`,
          accent: '#38bdf8',
          priority: 3,
        });
        callouts.push({
          anchor: bioPt,
          label: bioswaleLengthM > 0 ? `Bioswale (${bioswaleLengthM.toFixed(0)} m)` : 'Stormwater Bioswale',
          accent: '#0ea5e9',
          priority: 5,
        });
      }

      // Add high-signal object callouts
      if (bestSolarBuilding) {
        callouts.push({
          anchor: bestSolarBuilding.p,
          label: `Solar PV · ~${bestSolarBuilding.heightM}m (${bestSolarBuilding.floors}F)${solarKwp > 0 ? ` · ${solarKwp} kWp` : ''}`,
          accent: '#3b82f6',
          priority: 2,
        });
      } else if (bestPlainBuilding) {
        callouts.push({
          anchor: bestPlainBuilding.p,
          label: `Building · ~${bestPlainBuilding.heightM}m (${bestPlainBuilding.floors}F)`,
          accent: '#94a3b8',
          priority: 2,
        });
      }
      if (bestCanopy) {
        callouts.push({
          anchor: bestCanopy.p,
          label: `${bestCanopy.added ? 'Retrofit Canopy' : 'Urban Canopy'} (${(
            (greenRatio + (isSustainable ? greenAdditionRatio : 0)) *
            100
          ).toFixed(0)}%)`,
          accent: '#22c55e',
          priority: 4,
        });
      }
      if (bestWaterCell) {
        callouts.push({
          anchor: bestWaterCell,
          label: 'Water / Riparian Buffer',
          accent: '#0284c7',
          priority: 6,
        });
      }

      // Sort & render 3D polygons (painter's algorithm by layer then depth)
      faces.sort((a, b) => {
        if (a.layer !== b.layer) return a.layer - b.layer;
        return b.depth - a.depth;
      });
      for (const f of faces) {
        ctx.beginPath();
        ctx.moveTo(f.pts[0].x, f.pts[0].y);
        for (let i = 1; i < f.pts.length; i++) {
          ctx.lineTo(f.pts[i].x, f.pts[i].y);
        }
        ctx.closePath();
        ctx.fillStyle = f.fill;
        ctx.fill();
        if (f.stroke) {
          ctx.strokeStyle = f.stroke;
          ctx.lineWidth = f.lineWidth ?? 0.7;
          ctx.stroke();
        }
      }

      // Street markings
      if (roadLines.length > 0) {
        ctx.save();
        ctx.strokeStyle = isLight ? 'rgba(255,255,255,0.65)' : 'rgba(226,232,240,0.35)';
        ctx.lineWidth = 1.0;
        roadLines.forEach((seg) => {
          const pa = project(seg.a);
          const pb = project(seg.b);
          ctx.beginPath();
          ctx.moveTo(pa.x, pa.y);
          ctx.lineTo(pb.x, pb.y);
          ctx.stroke();
        });
        ctx.restore();
      }

      // Architectural floor slab lines
      ctx.save();
      ctx.strokeStyle = isLight ? 'rgba(30,41,59,0.24)' : 'rgba(15,23,42,0.45)';
      ctx.lineWidth = 0.65;
      floorBands.forEach((seg) => {
        const pa = project(seg.a);
        const pb = project(seg.b);
        ctx.beginPath();
        ctx.moveTo(pa.x, pa.y);
        ctx.lineTo(pb.x, pb.y);
        ctx.stroke();
      });
      ctx.restore();
    }

    if (viewMode === 'anomaly') {
      faces.sort((a, b) => {
        if (a.layer !== b.layer) return a.layer - b.layer;
        return b.depth - a.depth;
      });
      for (const f of faces) {
        ctx.beginPath();
        ctx.moveTo(f.pts[0].x, f.pts[0].y);
        for (let i = 1; i < f.pts.length; i++) {
          ctx.lineTo(f.pts[i].x, f.pts[i].y);
        }
        ctx.closePath();
        ctx.fillStyle = f.fill;
        ctx.fill();
        if (f.stroke) {
          ctx.strokeStyle = f.stroke;
          ctx.lineWidth = f.lineWidth ?? 0.7;
          ctx.stroke();
        }
      }
    }

    // Cardinal compass markers + dimensional edge scale ticks
    drawSeg({ x: -0.57, y: 0.34, z: 0.01 }, { x: -0.57, y: 0.49, z: 0.01 }, '#38bdf8', 2.0);
    drawBadge({ x: -0.57, y: 0.545, z: 0.015 }, 'N', '#38bdf8');
    drawBadge({ x: 0.56, y: 0, z: 0.01 }, 'E', '#64748b');

    // Scale tick marks along frontage & depth
    drawSeg({ x: -0.5, y: -0.555, z: 0.002 }, { x: 0.5, y: -0.555, z: 0.002 }, '#64748b', 1.1);
    drawSeg({ x: -0.5, y: -0.542, z: 0.002 }, { x: -0.5, y: -0.568, z: 0.002 }, '#64748b', 1.1);
    drawSeg({ x: 0.5, y: -0.542, z: 0.002 }, { x: 0.5, y: -0.568, z: 0.002 }, '#64748b', 1.1);
    if (showLabels) {
      drawBadge(
        { x: 0, y: -0.585, z: 0.01 },
        `${widthMeters.toFixed(0)}m × ${heightMeters.toFixed(0)}m (Setbacks ${setbacks.front}m/${setbacks.side}m/${setbacks.rear}m)`,
        '#64748b'
      );
    }

    // DCPR Zoning Setback & Height Envelope Wireframe
    if (showEnvelope && viewMode === 'zoning') {
      const sbFront = clamp(setbacks.front / Math.max(heightMeters, 20), 0.03, 0.18);
      const sbSide = clamp(setbacks.side / Math.max(widthMeters, 20), 0.03, 0.18);
      const sbRear = clamp(setbacks.rear / Math.max(heightMeters, 20), 0.03, 0.18);
      const parcelSpanM = Math.max(30, (widthMeters + heightMeters) * 0.5);
      const envZ = maxHeightMeters > 0 ? clamp((maxHeightMeters / parcelSpanM) * 1.25, 0.08, 0.37) : 0.02;

      const ex0 = -0.5 + sbSide;
      const ex1 = 0.5 - sbSide;
      const ey0 = -0.5 + sbFront;
      const ey1 = 0.5 - sbRear;

      const envColor = maxHeightMeters === 0 ? '#f43f5e' : '#38bdf8';
      drawSeg({ x: ex0, y: ey0, z: 0.005 }, { x: ex1, y: ey0, z: 0.005 }, envColor, 1.35, true);
      drawSeg({ x: ex1, y: ey0, z: 0.005 }, { x: ex1, y: ey1, z: 0.005 }, envColor, 1.35, true);
      drawSeg({ x: ex1, y: ey1, z: 0.005 }, { x: ex0, y: ey1, z: 0.005 }, envColor, 1.35, true);
      drawSeg({ x: ex0, y: ey1, z: 0.005 }, { x: ex0, y: ey0, z: 0.005 }, envColor, 1.35, true);

      if (maxHeightMeters > 0) {
        drawSeg({ x: ex0, y: ey0, z: envZ }, { x: ex1, y: ey0, z: envZ }, envColor, 1.35, true);
        drawSeg({ x: ex1, y: ey0, z: envZ }, { x: ex1, y: ey1, z: envZ }, envColor, 1.35, true);
        drawSeg({ x: ex1, y: ey1, z: envZ }, { x: ex0, y: ey1, z: envZ }, envColor, 1.35, true);
        drawSeg({ x: ex0, y: ey1, z: envZ }, { x: ex0, y: ey0, z: envZ }, envColor, 1.35, true);

        drawSeg({ x: ex0, y: ey0, z: 0.005 }, { x: ex0, y: ey0, z: envZ }, envColor, 1.35, true);
        drawSeg({ x: ex1, y: ey0, z: 0.005 }, { x: ex1, y: ey0, z: envZ }, envColor, 1.35, true);
        drawSeg({ x: ex1, y: ey1, z: 0.005 }, { x: ex1, y: ey1, z: envZ }, envColor, 1.35, true);
        drawSeg({ x: ex0, y: ey1, z: 0.005 }, { x: ex0, y: ey1, z: envZ }, envColor, 1.35, true);
      }

      callouts.push({
        anchor: { x: ex1, y: ey1, z: envZ },
        label: maxHeightMeters > 0 ? `DCPR Envelope ≤${maxHeightMeters}m (${maxFloors}F) · FSI ${fsi}` : 'No-Build Buffer (FSI 0.0)',
        accent: envColor,
        priority: 1,
      });
    }

    // Highlight active inspected/hovered 3D object
    if (activeInspect) {
      const target = nextHits.find((h) => h.id === activeInspect.id);
      if (target) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(target.sx, target.sy, Math.max(8, target.radius * 0.8), 0, Math.PI * 2);
        ctx.strokeStyle = target.accent;
        ctx.lineWidth = 2.2;
        ctx.setLineDash([4, 3]);
        ctx.stroke();
        ctx.restore();
      }
    }

    renderCallouts(callouts);
    hitObjectsRef.current = nextHits;
    ctx.restore();
  }, [
    yaw,
    pitch,
    zoom,
    pan,
    viewMode,
    scenarioState,
    textureKey,
    showEnvelope,
    showLabels,
    showShadows,
    sunTime,
    activeGrid,
    widthMeters,
    heightMeters,
    maxHeightMeters,
    maxFloors,
    fsi,
    setbacks,
    coolRoofRatio,
    solarRoofRatio,
    greenRatio,
    greenAdditionRatio,
    permeablePavementRatio,
    rainwaterRatio,
    rwhTankM3,
    bioswaleLengthM,
    solarKwp,
    telemetry,
    predictedClass,
    texVersion,
    effectiveHeight,
    activeInspect,
  ]);

  const findNearestHit = (clientX: number, clientY: number): HitObject | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    let best: HitObject | null = null;
    let bestScore = Infinity;
    for (const h of hitObjectsRef.current) {
      const d = Math.hypot(x - h.sx, y - h.sy);
      if (d <= h.radius + 6) {
        const score = d + h.depth * 4;
        if (score < bestScore) {
          bestScore = score;
          best = h;
        }
      }
    }
    return best;
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    setAutoRotate(false);
    const shouldPan = panMode || e.shiftKey || e.button === 2;
    dragRef.current = {
      active: true,
      mode: shouldPan ? 'pan' : 'orbit',
      moved: false,
      x: e.clientX,
      y: e.clientY,
      yaw0: yaw,
      pitch0: pitch,
      panX0: pan.x,
      panY0: pan.y,
    };
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragRef.current.active) {
      setHoveredObj(findNearestHit(e.clientX, e.clientY));
      return;
    }
    const dx = e.clientX - dragRef.current.x;
    const dy = e.clientY - dragRef.current.y;
    if (Math.hypot(dx, dy) > 4) {
      dragRef.current.moved = true;
    }
    if (dragRef.current.mode === 'pan') {
      setPan({
        x: clamp(dragRef.current.panX0 + dx, -320, 320),
        y: clamp(dragRef.current.panY0 + dy, -240, 240),
      });
    } else {
      setYaw(dragRef.current.yaw0 + dx * 0.008);
      setPitch(clamp(dragRef.current.pitch0 + dy * 0.007, 0.16, 1.48));
    }
  };

  const onPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const wasClick = dragRef.current.active && !dragRef.current.moved;
    dragRef.current.active = false;
    try {
      (e.target as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {}
    if (wasClick) {
      const hit = findNearestHit(e.clientX, e.clientY);
      setPinnedObj((prev) => (hit && prev?.id === hit.id ? null : hit));
    }
  };

  useEffect(() => {
    const handleWheel = (e: WheelEvent) => {
      const viewport = viewportRef.current;
      if (!viewport) return;
      const target = e.target as Node | null;
      if (!target || !viewport.contains(target)) return;
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
      let dy = e.deltaY;
      if (e.deltaMode === 1) dy *= 16;
      else if (e.deltaMode === 2) dy *= 400;
      const sensitivity = e.ctrlKey ? 0.008 : 0.0015;
      setZoom((prev) => clamp(prev * Math.exp(-dy * sensitivity), 0.55, 2.8));
    };
    window.addEventListener('wheel', handleWheel, { passive: false, capture: true });
    return () => window.removeEventListener('wheel', handleWheel, { capture: true });
  }, []);

  const cellCounts = activeGrid.grid_stats?.cell_counts;
  const peakAnom = activeGrid.grid_stats?.peak_anomaly_cell;

  const containerStyle: React.CSSProperties = isFullscreen
    ? {
        position: 'fixed',
        inset: 16,
        zIndex: 1000,
        margin: 0,
        overflowY: 'auto',
        boxShadow: '0 25px 60px rgba(0, 0, 0, 0.65)',
      }
    : { marginBottom: 20 };

  return (
    <div className="card" style={containerStyle}>
      {/* Header: Title + Data Source Provenance + View Modes */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 10,
          marginBottom: 10,
        }}
      >
        <div className="card-title" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <Box size={18} style={{ color: 'var(--accent)' }} />
          <span>{title}</span>
          {predictedClass && (
            <span
              style={{
                fontSize: '0.72rem',
                padding: '2px 8px',
                borderRadius: 999,
                background: 'var(--badge-blue-bg)',
                color: 'var(--badge-blue-text)',
                border: '1px solid var(--badge-blue-border)',
              }}
            >
              {predictedClass}
            </span>
          )}
          <span
            style={{
              fontSize: '0.68rem',
              fontFamily: 'var(--font-mono)',
              padding: '2px 8px',
              borderRadius: 999,
              background: isMeasuredRaster ? 'var(--badge-green-bg)' : 'var(--surface-inset)',
              color: isMeasuredRaster ? 'var(--badge-green-text)' : 'var(--muted)',
              border: `1px solid ${isMeasuredRaster ? 'var(--badge-green-border)' : 'var(--border)'}`,
            }}
          >
            {isMeasuredRaster
              ? `Measured ${activeGrid.grid_size}×${activeGrid.grid_size} Biophysical Grid`
              : 'Procedural Ward Massing (from Ratios)'}
          </span>
        </div>

        {/* View Mode & Scenario Toggles */}
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn"
            onClick={() => setViewMode('zoning')}
            style={{
              width: 'auto',
              margin: 0,
              padding: '5px 11px',
              fontSize: '0.76rem',
              background: viewMode === 'zoning' ? 'var(--accent)' : 'transparent',
              color: viewMode === 'zoning' ? 'var(--btn-text)' : 'var(--text)',
              border: '1px solid var(--border)',
            }}
          >
            3D City &amp; Zoning
          </button>
          {hasAnomalyData && (
            <button
              type="button"
              className="btn"
              onClick={() => setViewMode('anomaly')}
              style={{
                width: 'auto',
                margin: 0,
                padding: '5px 11px',
                fontSize: '0.76rem',
                background: viewMode === 'anomaly' ? '#f59e0b' : 'transparent',
                color: viewMode === 'anomaly' ? '#0f172a' : 'var(--text)',
                border: '1px solid var(--border)',
              }}
            >
              3D VAE Anomaly Relief
            </button>
          )}
          <button
            type="button"
            className="btn"
            onClick={() => setViewMode('stack')}
            style={{
              width: 'auto',
              margin: 0,
              padding: '5px 11px',
              fontSize: '0.76rem',
              background: viewMode === 'stack' ? '#8b5cf6' : 'transparent',
              color: viewMode === 'stack' ? '#ffffff' : 'var(--text)',
              border: '1px solid var(--border)',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
            }}
          >
            <Cpu size={13} /> 3D Neural Stack
          </button>

          {viewMode === 'zoning' && (
            <>
              <button
                type="button"
                className="btn"
                onClick={() => setScenarioState('baseline')}
                style={{
                  width: 'auto',
                  margin: 0,
                  padding: '5px 10px',
                  fontSize: '0.74rem',
                  background: scenarioState === 'baseline' ? 'var(--surface-inset)' : 'transparent',
                  color: 'var(--text)',
                  border: scenarioState === 'baseline' ? '1px solid var(--accent)' : '1px solid var(--border)',
                }}
              >
                Baseline
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => setScenarioState('sustainable')}
                style={{
                  width: 'auto',
                  margin: 0,
                  padding: '5px 10px',
                  fontSize: '0.74rem',
                  background: scenarioState === 'sustainable' ? '#10b981' : 'transparent',
                  color: scenarioState === 'sustainable' ? '#ffffff' : 'var(--text)',
                  border: '1px solid var(--border)',
                }}
              >
                Sustainable Retrofit
              </button>
            </>
          )}
        </div>
      </div>

      {/* Texture & Primary Camera Action Toolbar */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 8,
          marginBottom: 8,
          fontSize: '0.75rem',
        }}
      >
        {viewMode === 'zoning' ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
            <span style={{ color: 'var(--muted)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <Layers size={13} /> Ground:
            </span>
            {(
              [
                { k: 'procedural', label: 'Biophysical Grid', avail: true },
                { k: 'original', label: 'Original', avail: Boolean(textures?.original) },
                { k: 'dae', label: 'DAE Restored', avail: Boolean(textures?.dae) },
                { k: 'heatmap', label: 'VAE Anomaly Map', avail: Boolean(textures?.heatmap) },
                { k: 'cdcgan', label: 'cDCGAN Target', avail: Boolean(textures?.cdcgan) },
                { k: 'ddim', label: 'DDIM Target', avail: Boolean(textures?.ddim) },
              ] as const
            )
              .filter((t) => t.avail)
              .map((t) => (
                <button
                  key={t.k}
                  type="button"
                  onClick={() => setTextureKey(t.k)}
                  style={{
                    padding: '3px 8px',
                    borderRadius: 6,
                    cursor: 'pointer',
                    border: '1px solid var(--border)',
                    background: textureKey === t.k ? 'var(--active-tint)' : 'var(--bg)',
                    color: textureKey === t.k ? 'var(--accent)' : 'var(--muted)',
                    fontWeight: textureKey === t.k ? 600 : 400,
                  }}
                >
                  {t.label}
                </button>
              ))}
          </div>
        ) : (
          <div style={{ color: 'var(--muted)' }}>
            {viewMode === 'stack'
              ? hasNeuralTextures
                ? 'Exploded 3D pipeline stack driven by live telemetry across all neural stages.'
                : 'Exploded 3D pipeline stack — run inference to project live raster maps.'
              : peakAnom
              ? `Spatial β-VAE 3D relief · Peak error at [R${peakAnom.row + 1}, C${peakAnom.col + 1}] (${peakAnom.score.toFixed(
                  3
                )})`
              : '3D elevation extruded directly from Spatial β-VAE pixel reconstruction errors.'}
          </div>
        )}

        {/* Camera Presets + Rotation + Display Toggles + Zoom/Pan */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={resetCamera}
            title="Reset Camera & Pan"
            style={{
              padding: '3px 8px',
              borderRadius: 6,
              cursor: 'pointer',
              border: '1px solid var(--border)',
              background: 'var(--bg)',
              color: 'var(--text)',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
            }}
          >
            <RotateCcw size={12} /> Fit
          </button>
          <button
            type="button"
            onClick={() => {
              setAutoRotate(false);
              setYaw(0);
              setPitch(1.45);
              setZoom(1.08);
            }}
            style={{
              padding: '3px 8px',
              borderRadius: 6,
              cursor: 'pointer',
              border: '1px solid var(--border)',
              background: 'var(--bg)',
              color: 'var(--text)',
            }}
          >
            Top Plan
          </button>
          <button
            type="button"
            onClick={() => {
              setAutoRotate(false);
              setYaw(0.42);
              setPitch(0.28);
              setZoom(1.18);
            }}
            style={{
              padding: '3px 8px',
              borderRadius: 6,
              cursor: 'pointer',
              border: '1px solid var(--border)',
              background: 'var(--bg)',
              color: 'var(--text)',
            }}
          >
            Street
          </button>
          <button
            type="button"
            onClick={() => {
              setAutoRotate(false);
              setYaw((y) => y - Math.PI / 4);
            }}
            title="Rotate Left 45°"
            style={{
              padding: '3px 7px',
              borderRadius: 6,
              cursor: 'pointer',
              border: '1px solid var(--border)',
              background: 'var(--bg)',
              color: 'var(--text)',
              display: 'inline-flex',
              alignItems: 'center',
            }}
          >
            <RotateCcw size={12} /> 45°
          </button>
          <button
            type="button"
            onClick={() => {
              setAutoRotate(false);
              setYaw((y) => y + Math.PI / 4);
            }}
            title="Rotate Right 45°"
            style={{
              padding: '3px 7px',
              borderRadius: 6,
              cursor: 'pointer',
              border: '1px solid var(--border)',
              background: 'var(--bg)',
              color: 'var(--text)',
              display: 'inline-flex',
              alignItems: 'center',
            }}
          >
            <RotateCw size={12} /> 45°
          </button>

          {/* Zoom Controls */}
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              border: '1px solid var(--border)',
              borderRadius: 6,
              overflow: 'hidden',
              background: 'var(--bg)',
            }}
          >
            <button
              type="button"
              aria-label="Zoom Out"
              onClick={() => setZoom((z) => clamp(z - 0.18, 0.55, 2.8))}
              style={{ padding: '3px 7px', border: 'none', background: 'transparent', color: 'var(--text)', cursor: 'pointer' }}
            >
              <ZoomOut size={12} />
            </button>
            <span style={{ padding: '0 6px', fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: 'var(--muted)' }}>
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              aria-label="Zoom In"
              onClick={() => setZoom((z) => clamp(z + 0.18, 0.55, 2.8))}
              style={{ padding: '3px 7px', border: 'none', background: 'transparent', color: 'var(--text)', cursor: 'pointer' }}
            >
              <ZoomIn size={12} />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setPanMode((p) => !p)}
            title="Toggle Pan Drag Mode (or hold Shift+Drag)"
            style={{
              padding: '3px 8px',
              borderRadius: 6,
              cursor: 'pointer',
              border: '1px solid var(--border)',
              background: panMode ? 'var(--active-tint)' : 'var(--bg)',
              color: panMode ? 'var(--accent)' : 'var(--muted)',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
            }}
          >
            <Hand size={12} /> Pan
          </button>
          <button
            type="button"
            onClick={() => setShowLabels((l) => !l)}
            style={{
              padding: '3px 8px',
              borderRadius: 6,
              cursor: 'pointer',
              border: '1px solid var(--border)',
              background: showLabels ? 'var(--active-tint)' : 'var(--bg)',
              color: showLabels ? 'var(--accent)' : 'var(--muted)',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
            }}
          >
            <Tag size={12} /> Labels
          </button>
          {viewMode === 'zoning' && (
            <>
              <button
                type="button"
                onClick={() => setShowEnvelope((s) => !s)}
                style={{
                  padding: '3px 8px',
                  borderRadius: 6,
                  cursor: 'pointer',
                  border: '1px solid var(--border)',
                  background: showEnvelope ? 'var(--active-tint)' : 'var(--bg)',
                  color: showEnvelope ? 'var(--accent)' : 'var(--muted)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                }}
              >
                <Maximize2 size={12} /> Envelope
              </button>
              <button
                type="button"
                onClick={() => setShowShadows((s) => !s)}
                style={{
                  padding: '3px 8px',
                  borderRadius: 6,
                  cursor: 'pointer',
                  border: '1px solid var(--border)',
                  background: showShadows ? 'var(--active-tint)' : 'var(--bg)',
                  color: showShadows ? 'var(--accent)' : 'var(--muted)',
                }}
              >
                Shadows
              </button>
              <button
                type="button"
                onClick={() =>
                  setSunTime((cur) => (cur === 'morning' ? 'noon' : cur === 'noon' ? 'golden' : 'morning'))
                }
                title="Cycle Sun Azimuth"
                style={{
                  padding: '3px 8px',
                  borderRadius: 6,
                  cursor: 'pointer',
                  border: '1px solid var(--border)',
                  background: 'var(--bg)',
                  color: 'var(--text)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                }}
              >
                <Sun size={12} style={{ color: '#f59e0b' }} /> {SUN_PRESETS[sunTime].label}
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => setAutoRotate((r) => !r)}
            style={{
              padding: '3px 8px',
              borderRadius: 6,
              cursor: 'pointer',
              border: '1px solid var(--border)',
              background: autoRotate ? 'var(--active-tint)' : 'var(--bg)',
              color: autoRotate ? 'var(--accent)' : 'var(--muted)',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
            }}
          >
            <Compass size={12} /> {autoRotate ? 'Spinning' : 'Orbit'}
          </button>
          <button
            type="button"
            onClick={exportSnapshot}
            title="Download 3D PNG Snapshot"
            style={{
              padding: '3px 8px',
              borderRadius: 6,
              cursor: 'pointer',
              border: '1px solid var(--border)',
              background: 'var(--bg)',
              color: 'var(--text)',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
            }}
          >
            <Download size={12} /> PNG
          </button>
          <button
            type="button"
            onClick={() => setIsFullscreen((f) => !f)}
            title={isFullscreen ? 'Exit Fullscreen (ESC)' : 'Expand 3D Viewport'}
            style={{
              padding: '3px 8px',
              borderRadius: 6,
              cursor: 'pointer',
              border: '1px solid var(--border)',
              background: isFullscreen ? 'var(--active-tint)' : 'var(--bg)',
              color: isFullscreen ? 'var(--accent)' : 'var(--text)',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
            }}
          >
            {isFullscreen ? <Minimize2 size={12} /> : <Maximize2 size={12} />}
            {isFullscreen ? 'Exit' : 'Expand'}
          </button>
        </div>
      </div>

      {/* 3D Interactive Viewport */}
      <div
        ref={viewportRef}
        style={{
          position: 'relative',
          borderRadius: 10,
          overflow: 'hidden',
          border: '1px solid var(--border)',
          overscrollBehavior: 'contain',
          touchAction: 'none',
        }}
      >
        <canvas
          ref={canvasRef}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onContextMenu={(e) => e.preventDefault()}
          style={{
            width: '100%',
            height: effectiveHeight,
            display: 'block',
            cursor: panMode ? 'move' : hoveredObj ? 'pointer' : 'grab',
            touchAction: 'none',
          }}
        />

        {/* Top-Right Interactive Object Inspector HUD */}
        {activeInspect && (
          <div
            style={{
              position: 'absolute',
              top: 10,
              right: 12,
              maxWidth: 310,
              padding: '8px 12px',
              borderRadius: 8,
              background: 'rgba(9, 17, 33, 0.90)',
              border: `1px solid ${activeInspect.accent}`,
              color: '#f8fafc',
              fontSize: '0.75rem',
              backdropFilter: 'blur(6px)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
              <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: activeInspect.accent }}>
                <Info size={13} /> {activeInspect.title}
              </strong>
              {pinnedObj && (
                <button
                  type="button"
                  onClick={() => setPinnedObj(null)}
                  style={{
                    border: 'none',
                    background: 'transparent',
                    color: '#94a3b8',
                    cursor: 'pointer',
                    fontSize: '0.7rem',
                  }}
                >
                  Clear
                </button>
              )}
            </div>
            <div style={{ color: '#cbd5e1', marginTop: 3, lineHeight: 1.4 }}>{activeInspect.subtitle}</div>
          </div>
        )}

        {/* Bottom-Left Controls & Spatial Telemetry Strip */}
        <div
          style={{
            position: 'absolute',
            bottom: 10,
            left: 12,
            padding: '6px 11px',
            borderRadius: 7,
            background: 'rgba(9, 17, 33, 0.84)',
            color: '#e2e8f0',
            fontSize: '0.71rem',
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            flexWrap: 'wrap',
            pointerEvents: 'none',
            border: '1px solid rgba(148,163,184,0.2)',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <Eye size={12} /> Drag: Orbit 360°
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <Move size={12} /> Shift/Right-Drag: Pan
          </span>
          <span>Wheel / +/-: Zoom ({Math.round(zoom * 100)}%)</span>
          <span>Click Object: Inspect</span>
          <span style={{ color: '#38bdf8', fontFamily: 'var(--font-mono)' }}>
            {wardName} · {widthMeters.toFixed(0)}m × {heightMeters.toFixed(0)}m
          </span>
        </div>
      </div>

      {/* Comprehensive Architectural Legend & Cell Provenance */}
      <div
        style={{
          marginTop: 10,
          padding: '10px 12px',
          borderRadius: 8,
          background: 'var(--bg)',
          border: '1px solid var(--border)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 14,
          flexWrap: 'wrap',
          fontSize: '0.74rem',
          color: 'var(--muted)',
        }}
      >
        {viewMode === 'zoning' ? (
          <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', alignItems: 'center' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <span style={{ width: 10, height: 10, borderRadius: 2, background: '#94a3b8', display: 'inline-block' }} />
              Massing (≤{maxHeightMeters}m / {maxFloors}F{cellCounts ? ` · ${cellCounts.roof} cells` : ''})
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <span
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: 2,
                  background: '#f8fafc',
                  border: '1px solid #38bdf8',
                  display: 'inline-block',
                }}
              />
              Cool Roof SRI≥78 ({(coolRoofRatio * 100).toFixed(0)}%)
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Sun size={13} style={{ color: '#2563eb' }} />
              Solar PV ({(solarRoofRatio * 100).toFixed(0)}%{solarKwp > 0 ? ` · ${solarKwp} kWp` : ''})
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Trees size={13} style={{ color: '#16a34a' }} />
              Canopy ({((greenRatio + (scenarioState === 'sustainable' ? greenAdditionRatio : 0)) * 100).toFixed(0)}%
              {cellCounts ? ` · ${cellCounts.green} base cells` : ''})
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <span style={{ width: 10, height: 10, borderRadius: 2, background: '#334155', border: '1px dashed #e2e8f0', display: 'inline-block' }} />
              Planned Roads &amp; Crosswalks
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <span style={{ width: 10, height: 10, borderRadius: 2, background: '#3a4f68', display: 'inline-block' }} />
              Paved ({(pavedRatio * 100).toFixed(0)}% · Perm {(permeablePavementRatio * 100).toFixed(0)}%)
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Droplets size={13} style={{ color: '#0ea5e9' }} />
              Bioswale &amp; RWH ({bioswaleLengthM > 0 ? `${bioswaleLengthM}m · ` : ''}
              {rwhTankM3 > 0 ? `${rwhTankM3} m³` : `${(rainwaterRatio * 100).toFixed(0)}%`})
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <span
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: 2,
                  border: '1.5px dashed #38bdf8',
                  display: 'inline-block',
                }}
              />
              DCPR Setbacks ({setbacks.front}/{setbacks.side}/{setbacks.rear}m)
            </span>
          </div>
        ) : viewMode === 'anomaly' ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              <span>Low Residual</span>
              <span
                style={{
                  width: 110,
                  height: 10,
                  borderRadius: 4,
                  background: 'linear-gradient(90deg, rgb(20,20,245), rgb(245,190,45), rgb(255,35,25))',
                  display: 'inline-block',
                }}
              />
              <span>High Residual Spike</span>
            </span>
            <span>
              3D Spatial β-VAE pixel error surface ({activeGrid.grid_size}×{activeGrid.grid_size}) — height &amp; color track real |x − x̂|.
            </span>
          </div>
        ) : (
          <span>
            Exploded 3D Neural Stack: Input → DAE ({telemetry?.daePsnrDb != null ? `${telemetry.daePsnrDb.toFixed(1)} dB` : '—'}) → Spatial β-VAE → DCPR Envelope → Counterfactual Synthesis.
          </span>
        )}
      </div>
    </div>
  );
}
