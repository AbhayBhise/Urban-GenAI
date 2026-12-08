import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Box,
  Eye,
  Layers,
  RotateCcw,
  Sun,
  Trees,
  Droplets,
  Compass,
  Maximize2,
  Cpu,
} from 'lucide-react';

export interface Spatial3DGrid {
  grid_size: number;
  land_cover_grid: number[][]; // 0=paved, 1=green, 2=roof, 3=water
  elevation_weights: number[][];
  anomaly_grid: number[][];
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

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function deterministicHash(r: number, c: number): number {
  const n = Math.sin(r * 127.1 + c * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

/**
 * Generates a deterministic spatial grid when viewing ward-level sliders
 * (without an uploaded image) so building/green/paved ratios visibly map to 3D massing.
 */
function buildProceduralGrid(
  gridSize: number,
  greenRatio: number,
  roofRatio: number,
  waterRatio: number
): Spatial3DGrid {
  const lc: number[][] = [];
  const el: number[][] = [];
  const an: number[][] = [];

  const cells: Array<{ r: number; c: number; score: number }> = [];
  for (let r = 0; r < gridSize; r++) {
    lc.push(new Array(gridSize).fill(0));
    el.push(new Array(gridSize).fill(0));
    an.push(new Array(gridSize).fill(0));
    for (let c = 0; c < gridSize; c++) {
      const isRoad = r === Math.floor(gridSize / 2) || c === Math.floor(gridSize / 2);
      if (!isRoad) {
        cells.push({ r, c, score: deterministicHash(r + 1, c + 1) });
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

  return { grid_size: gridSize, land_cover_grid: lc, elevation_weights: el, anomaly_grid: an };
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
    textures,
    defaultViewMode = 'zoning',
    viewportHeight = 450,
  } = props;

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const loadedTexturesRef = useRef<Record<string, HTMLImageElement>>({});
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
  const [autoRotate, setAutoRotate] = useState(false);

  // Camera state: yaw (radians), pitch (radians above ground), zoom
  const [yaw, setYaw] = useState<number>(0.68);
  const [pitch, setPitch] = useState<number>(0.56);
  const [zoom, setZoom] = useState<number>(1.0);

  const dragRef = useRef<{ active: boolean; x: number; y: number; yaw0: number; pitch0: number }>({
    active: false,
    x: 0,
    y: 0,
    yaw0: 0.68,
    pitch0: 0.56,
  });

  useEffect(() => {
    if (textures?.dae && textureKey === 'procedural') {
      setTextureKey('dae');
    } else if (!textures?.dae && textureKey !== 'procedural') {
      setTextureKey('procedural');
    }
  }, [textures?.dae]);

  // Preload any base64 textures cleanly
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
      setYaw((prev) => prev + dt * 0.32);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [autoRotate]);

  const activeGrid: Spatial3DGrid = useMemo(() => {
    if (spatialGrid && spatialGrid.land_cover_grid?.length) {
      return spatialGrid;
    }
    return buildProceduralGrid(14, greenRatio, roofRatio, waterRatio);
  }, [spatialGrid, greenRatio, roofRatio, waterRatio]);

  // Main 3D Canvas Render Effect
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const cssW = canvas.clientWidth || 760;
    const cssH = canvas.clientHeight || viewportHeight;
    if (canvas.width !== Math.round(cssW * dpr) || canvas.height !== Math.round(cssH * dpr)) {
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
    }

    ctx.save();
    ctx.scale(dpr, dpr);

    const isLight =
      typeof document !== 'undefined' && document.documentElement.getAttribute('data-theme') === 'light';

    // Studio sky / atmospheric backdrop
    const bgGrad = ctx.createLinearGradient(0, 0, 0, cssH);
    if (isLight) {
      bgGrad.addColorStop(0, '#dbeafe');
      bgGrad.addColorStop(0.58, '#f8fafc');
      bgGrad.addColorStop(1, '#cbd5e1');
    } else {
      bgGrad.addColorStop(0, '#040914');
      bgGrad.addColorStop(0.55, '#0b1528');
      bgGrad.addColorStop(1, '#17253d');
    }
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, cssW, cssH);

    // Subtle radial ambient glow behind the 3D scene
    const glow = ctx.createRadialGradient(cssW * 0.5, cssH * 0.52, 20, cssW * 0.5, cssH * 0.52, cssW * 0.45);
    glow.addColorStop(0, isLight ? 'rgba(14, 165, 233, 0.12)' : 'rgba(56, 189, 248, 0.12)');
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, cssW, cssH);

    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    const cosP = Math.cos(pitch);
    const sinP = Math.sin(pitch);

    const aspectX = widthMeters >= heightMeters ? 1.0 : Math.max(0.58, widthMeters / Math.max(heightMeters, 1));
    const aspectY = heightMeters >= widthMeters ? 1.0 : Math.max(0.58, heightMeters / Math.max(widthMeters, 1));

    const cx = cssW * 0.5;
    const cy = viewMode === 'stack' ? cssH * 0.66 : cssH * 0.57;
    const baseScale = Math.min(cssW, cssH) * (viewMode === 'stack' ? 0.56 : 0.7) * zoom;
    const focal = 2.85;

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
      ctx.font = '600 11px ui-monospace, SFMono-Regular, Menlo, monospace';
      const tw = ctx.measureText(label).width;
      ctx.fillStyle = isLight ? 'rgba(255,255,255,0.92)' : 'rgba(10,18,34,0.90)';
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      if (typeof ctx.roundRect === 'function') {
        ctx.roundRect(q.x - tw * 0.5 - 7, q.y - 10, tw + 14, 20, 5);
      } else {
        ctx.rect(q.x - tw * 0.5 - 7, q.y - 10, tw + 14, 20);
      }
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = isLight ? '#0f172a' : '#f8fafc';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, q.x, q.y);
      ctx.restore();
    };

    // -------------------------------------------------------------------------
    // MODE 3: 3D EXPLODED NEURAL PIPELINE STACK (ALL 6 MODELS IN 3D)
    // -------------------------------------------------------------------------
    if (viewMode === 'stack') {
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
          sub: '30.7 dB Signal Recovery',
          color: '#38bdf8',
          tex: loadedTexturesRef.current.dae,
        },
        {
          z: 0.26,
          label: '03 · Spatial β-VAE + ResNet-18',
          sub: '64×8×8 Latent & Anomaly',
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
          sub: 'Target Sustainable Morphology',
          color: '#f59e0b',
          tex: loadedTexturesRef.current.ddim || loadedTexturesRef.current.cdcgan,
        },
      ];

      // Vertical data-flow rays connecting corners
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

        // Translucent card base
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(c00.x, c00.y);
        ctx.lineTo(c10.x, c10.y);
        ctx.lineTo(c11.x, c11.y);
        ctx.lineTo(c01.x, c01.y);
        ctx.closePath();
        ctx.fillStyle = isLight ? 'rgba(255,255,255,0.72)' : 'rgba(15,23,42,0.75)';
        ctx.fill();
        ctx.strokeStyle = layer.color;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();

        if (layer.tex && layer.tex.complete && layer.tex.naturalWidth > 0) {
          drawTexturedPlane(layer.tex, layer.z + 0.002, s * 0.94, 6, 0.92);
        } else {
          // Mini 3D massing preview on Layer 04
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

        drawBadge({ x: s + 0.08, y: 0, z: layer.z + 0.01 }, `${layer.label} · ${layer.sub}`, layer.color);
      });

      ctx.restore();
      return;
    }

    // -------------------------------------------------------------------------
    // MODES 1 & 2: 3D CITY ZONING DIGITAL TWIN & 3D VAE ANOMALY RELIEF
    // -------------------------------------------------------------------------
    const faces: RenderFace[] = [];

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
      stroke?: string
    ) => {
      pushQuad({ x: x0, y: y0, z: z1 }, { x: x1, y: y0, z: z1 }, { x: x1, y: y1, z: z1 }, { x: x0, y: y1, z: z1 }, colors.top, layer, stroke);
      pushQuad({ x: x0, y: y0, z: z0 }, { x: x1, y: y0, z: z0 }, { x: x1, y: y0, z: z1 }, { x: x0, y: y0, z: z1 }, colors.front, layer, stroke);
      pushQuad({ x: x1, y: y0, z: z0 }, { x: x1, y: y1, z: z0 }, { x: x1, y: y1, z: z1 }, { x: x1, y: y0, z: z1 }, colors.right, layer, stroke);
      pushQuad({ x: x1, y: y1, z: z0 }, { x: x0, y: y1, z: z0 }, { x: x0, y: y1, z: z1 }, { x: x1, y: y1, z: z1 }, colors.back, layer, stroke);
      pushQuad({ x: x0, y: y1, z: z0 }, { x: x0, y: y0, z: z0 }, { x: x0, y: y0, z: z1 }, { x: x0, y: y1, z: z1 }, colors.left, layer, stroke);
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
      isLight ? 'rgba(15,23,42,0.2)' : 'rgba(56,189,248,0.22)'
    );

    const N = activeGrid.grid_size;
    const cellStep = 1.0 / N;
    const isSustainable = scenarioState === 'sustainable';

    if (viewMode === 'anomaly') {
      const anom = activeGrid.anomaly_grid;
      for (let r = 0; r < N; r++) {
        for (let c = 0; c < N; c++) {
          const x0 = -0.5 + c * cellStep;
          const x1 = x0 + cellStep;
          const y0 = -0.5 + r * cellStep;
          const y1 = y0 + cellStep;
          const val = anom[r]?.[c] ?? 0;
          const h = 0.015 + val * 0.3;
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
            'rgba(255,255,255,0.14)'
          );
        }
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

            let color = isLight ? '#64748b' : '#293548';
            if (cls === 0 && isSustainable && permeablePavementRatio > 0.2 && (r + c) % 2 === 0) {
              color = '#3b4d63';
            } else if (cls === 1) {
              color = '#15803d';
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
              'rgba(15,23,42,0.12)',
              0.45
            );
          }
        }
      } else if (texImg) {
        drawTexturedPlane(texImg, 0.002, 0.5, 10, 1.0);
      }

      const parcelSpanM = Math.max(30, (widthMeters + heightMeters) * 0.5);
      const maxVisualHeight = clamp((maxHeightMeters / parcelSpanM) * 1.2, 0.07, 0.35);

      const extraGreenTarget = isSustainable ? Math.round(greenAdditionRatio * N * N) : 0;
      let extraTreesPlaced = 0;
      const floorBands: Array<{ a: Pt3; b: Pt3 }> = [];

      for (let r = 0; r < N; r++) {
        for (let c = 0; c < N; c++) {
          const cls = activeGrid.land_cover_grid[r][c];
          const weight = activeGrid.elevation_weights[r]?.[c] ?? 0.6;
          const x0 = -0.5 + c * cellStep;
          const y0 = -0.5 + r * cellStep;
          const cxCell = x0 + cellStep * 0.5;
          const cyCell = y0 + cellStep * 0.5;
          const hRand = deterministicHash(r + 11, c + 17);

          if (cls === 2 && maxHeightMeters > 0) {
            const pad = cellStep * 0.13;
            const bx0 = x0 + pad;
            const by0 = y0 + pad;
            const bx1 = x0 + cellStep - pad;
            const by1 = y0 + cellStep - pad;
            const bHeight = Math.max(0.032, maxVisualHeight * (0.45 + 0.55 * weight));
            const isCoolRoof = isSustainable && hRand < coolRoofRatio;
            const hasSolar = isSustainable && hRand < solarRoofRatio;

            // Ground ambient shadow
            pushQuad(
              { x: bx0 + 0.008, y: by0 + 0.008, z: 0.003 },
              { x: bx1 + 0.012, y: by0 + 0.008, z: 0.003 },
              { x: bx1 + 0.012, y: by1 + 0.012, z: 0.003 },
              { x: bx0 + 0.008, y: by1 + 0.012, z: 0.003 },
              'rgba(2, 6, 23, 0.28)',
              1,
              undefined,
              0,
              false
            );

            const roofColor = isCoolRoof ? '#f8fafc' : isLight ? '#cbd5e1' : '#94a3b8';
            pushBox(
              bx0,
              by0,
              0.003,
              bx1,
              by1,
              bHeight,
              {
                top: roofColor,
                front: isLight ? '#94a3b8' : '#64748b',
                right: isLight ? '#475569' : '#334155',
                back: isLight ? '#94a3b8' : '#475569',
                left: isLight ? '#cbd5e1' : '#7c8ca1',
              },
              2,
              isLight ? 'rgba(15,23,42,0.3)' : 'rgba(226,232,240,0.22)'
            );

            // Architectural floor slab lines
            const floorsHere = Math.max(1, Math.min(6, Math.round(maxFloors * (0.45 + 0.55 * weight))));
            for (let fl = 1; fl < floorsHere; fl++) {
              const fz = 0.003 + (bHeight - 0.003) * (fl / floorsHere);
              floorBands.push({ a: { x: bx0, y: by0, z: fz }, b: { x: bx1, y: by0, z: fz } });
              floorBands.push({ a: { x: bx1, y: by0, z: fz }, b: { x: bx1, y: by1, z: fz } });
            }

            if (hasSolar) {
              const sPad = cellStep * 0.22;
              pushBox(
                x0 + sPad,
                y0 + sPad,
                bHeight,
                x0 + cellStep - sPad,
                y0 + cellStep - sPad,
                bHeight + 0.012,
                {
                  top: '#1d4ed8',
                  front: '#1e3a8a',
                  right: '#172554',
                  back: '#1e3a8a',
                  left: '#2563eb',
                },
                3,
                '#93c5fd'
              );
            }
          } else if (
            cls === 1 ||
            (isSustainable && cls === 0 && extraTreesPlaced < extraGreenTarget && hRand > 0.45)
          ) {
            if (cls === 0) extraTreesPlaced++;
            const tH = 0.028 + 0.03 * weight;
            const trunkR = cellStep * 0.075;
            pushBox(
              cxCell - trunkR,
              cyCell - trunkR,
              0.002,
              cxCell + trunkR,
              cyCell + trunkR,
              tH * 0.42,
              {
                top: '#78350f',
                front: '#78350f',
                right: '#451a03',
                back: '#78350f',
                left: '#92400e',
              },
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
              {
                top: cls === 0 ? '#22c55e' : '#16a34a',
                front: '#15803d',
                right: '#166534',
                back: '#15803d',
                left: '#22c55e',
              },
              2,
              'rgba(20,83,45,0.35)'
            );
            // Upper crown tier for natural silhouette
            const upperR = cellStep * 0.17;
            pushBox(
              cxCell - upperR,
              cyCell - upperR,
              tH * 0.92,
              cxCell + upperR,
              cyCell + upperR,
              tH * 1.24,
              {
                top: '#4ade80',
                front: '#22c55e',
                right: '#16a34a',
                back: '#22c55e',
                left: '#4ade80',
              },
              2
            );
          }
        }
      }

      if (isSustainable && rainwaterRatio > 0.05) {
        pushBox(
          -0.48,
          -0.5,
          0.002,
          0.32,
          -0.46,
          0.014,
          {
            top: '#0ea5e9',
            front: '#0284c7',
            right: '#0369a1',
            back: '#0284c7',
            left: '#38bdf8',
          },
          2,
          '#bae6fd'
        );
        pushBox(
          0.38,
          -0.5,
          0.002,
          0.49,
          -0.39,
          0.068,
          {
            top: '#38bdf8',
            front: '#0284c7',
            right: '#0369a1',
            back: '#0284c7',
            left: '#0ea5e9',
          },
          2,
          '#e0f2fe'
        );
      }

      // Sort & render 3D polygons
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

      // Draw subtle architectural floor window lines on front/right faces
      ctx.save();
      ctx.strokeStyle = isLight ? 'rgba(30,41,59,0.22)' : 'rgba(15,23,42,0.45)';
      ctx.lineWidth = 0.6;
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

    // 3D North Compass Arrow on Plinth Corner
    drawSeg({ x: -0.57, y: 0.36, z: 0.01 }, { x: -0.57, y: 0.49, z: 0.01 }, '#38bdf8', 2.0);
    drawBadge({ x: -0.57, y: 0.54, z: 0.015 }, 'N', '#38bdf8');

    // DCPR Zoning Setback & Height Envelope Wireframe
    if (showEnvelope && viewMode === 'zoning') {
      const sbFront = clamp(setbacks.front / Math.max(heightMeters, 20), 0.03, 0.18);
      const sbSide = clamp(setbacks.side / Math.max(widthMeters, 20), 0.03, 0.18);
      const sbRear = clamp(setbacks.rear / Math.max(heightMeters, 20), 0.03, 0.18);
      const parcelSpanM = Math.max(30, (widthMeters + heightMeters) * 0.5);
      const envZ = maxHeightMeters > 0 ? clamp((maxHeightMeters / parcelSpanM) * 1.2, 0.08, 0.36) : 0.02;

      const ex0 = -0.5 + sbSide;
      const ex1 = 0.5 - sbSide;
      const ey0 = -0.5 + sbFront;
      const ey1 = 0.5 - sbRear;

      const envColor = maxHeightMeters === 0 ? '#f43f5e' : '#38bdf8';
      drawSeg({ x: ex0, y: ey0, z: 0.005 }, { x: ex1, y: ey0, z: 0.005 }, envColor, 1.3, true);
      drawSeg({ x: ex1, y: ey0, z: 0.005 }, { x: ex1, y: ey1, z: 0.005 }, envColor, 1.3, true);
      drawSeg({ x: ex1, y: ey1, z: 0.005 }, { x: ex0, y: ey1, z: 0.005 }, envColor, 1.3, true);
      drawSeg({ x: ex0, y: ey1, z: 0.005 }, { x: ex0, y: ey0, z: 0.005 }, envColor, 1.3, true);

      if (maxHeightMeters > 0) {
        drawSeg({ x: ex0, y: ey0, z: envZ }, { x: ex1, y: ey0, z: envZ }, envColor, 1.3, true);
        drawSeg({ x: ex1, y: ey0, z: envZ }, { x: ex1, y: ey1, z: envZ }, envColor, 1.3, true);
        drawSeg({ x: ex1, y: ey1, z: envZ }, { x: ex0, y: ey1, z: envZ }, envColor, 1.3, true);
        drawSeg({ x: ex0, y: ey1, z: envZ }, { x: ex0, y: ey0, z: envZ }, envColor, 1.3, true);

        drawSeg({ x: ex0, y: ey0, z: 0.005 }, { x: ex0, y: ey0, z: envZ }, envColor, 1.3, true);
        drawSeg({ x: ex1, y: ey0, z: 0.005 }, { x: ex1, y: ey0, z: envZ }, envColor, 1.3, true);
        drawSeg({ x: ex1, y: ey1, z: 0.005 }, { x: ex1, y: ey1, z: envZ }, envColor, 1.3, true);
        drawSeg({ x: ex0, y: ey1, z: 0.005 }, { x: ex0, y: ey1, z: envZ }, envColor, 1.3, true);
      }

      drawBadge(
        { x: ex1, y: ey1, z: envZ + 0.04 },
        maxHeightMeters > 0 ? `Max ${maxHeightMeters}m (${maxFloors}F) · FSI ${fsi}` : 'No-Build Buffer (FSI 0.0)',
        envColor
      );
      drawBadge(
        { x: 0, y: -0.57, z: 0.02 },
        `${widthMeters.toFixed(0)} m Frontage (Setback ${setbacks.front}m)`,
        '#94a3b8'
      );
      if (isSustainable && rwhTankM3 > 0) {
        drawBadge({ x: 0.44, y: -0.45, z: 0.11 }, `RWH ${rwhTankM3} m³`, '#38bdf8');
      }
    }

    ctx.restore();
  }, [
    yaw,
    pitch,
    zoom,
    viewMode,
    scenarioState,
    textureKey,
    showEnvelope,
    activeGrid,
    widthMeters,
    heightMeters,
    maxHeightMeters,
    maxFloors,
    fsi,
    setbacks,
    coolRoofRatio,
    solarRoofRatio,
    greenAdditionRatio,
    permeablePavementRatio,
    rainwaterRatio,
    rwhTankM3,
    texVersion,
    viewportHeight,
  ]);

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    setAutoRotate(false);
    dragRef.current = { active: true, x: e.clientX, y: e.clientY, yaw0: yaw, pitch0: pitch };
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.x;
    const dy = e.clientY - dragRef.current.y;
    setYaw(dragRef.current.yaw0 + dx * 0.008);
    setPitch(clamp(dragRef.current.pitch0 + dy * 0.007, 0.2, 1.48));
  };

  const onPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    dragRef.current.active = false;
    try {
      (e.target as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {}
  };

  const onWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    setZoom((prev) => clamp(prev - e.deltaY * 0.001, 0.65, 1.95));
  };

  return (
    <div className="card" style={{ marginBottom: 20 }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 10,
          marginBottom: 12,
        }}
      >
        <div className="card-title" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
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

      {/* Texture & Camera Preset Toolbar */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 10,
          marginBottom: 10,
          fontSize: '0.76rem',
        }}
      >
        {viewMode === 'zoning' ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <span style={{ color: 'var(--muted)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <Layers size={13} /> Ground Layer:
            </span>
            {(
              [
                { k: 'procedural', label: 'Biophysical Grid', avail: true },
                { k: 'original', label: 'Original Upload', avail: Boolean(textures?.original) },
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
                    padding: '3px 9px',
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
                ? 'Exploded 3D view of all live neural outputs (Input → DAE → VAE → 3D Massing → Counterfactual)'
                : '3D architectural pipeline stack — upload or select a sample tile to project live neural layers'
              : '3D elevation surface extruded directly from Spatial β-VAE pixel reconstruction errors'}
          </div>
        )}

        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => {
              setYaw(0.68);
              setPitch(0.56);
              setZoom(1.0);
            }}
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
            <RotateCcw size={12} /> Iso
          </button>
          <button
            type="button"
            onClick={() => {
              setYaw(0);
              setPitch(1.45);
              setZoom(1.05);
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
              setYaw(0.42);
              setPitch(0.28);
              setZoom(1.1);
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
            Street Level
          </button>
          {viewMode === 'zoning' && (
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
            <Compass size={12} /> {autoRotate ? 'Spinning' : 'Auto-Orbit'}
          </button>
        </div>
      </div>

      {/* 3D Interactive Viewport */}
      <div style={{ position: 'relative', borderRadius: 10, overflow: 'hidden', border: '1px solid var(--border)' }}>
        <canvas
          ref={canvasRef}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onWheel={onWheel}
          style={{
            width: '100%',
            height: viewportHeight,
            display: 'block',
            cursor: 'grab',
            touchAction: 'none',
          }}
        />
        <div
          style={{
            position: 'absolute',
            bottom: 10,
            left: 12,
            padding: '5px 10px',
            borderRadius: 6,
            background: 'rgba(15, 23, 42, 0.8)',
            color: '#e2e8f0',
            fontSize: '0.72rem',
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            flexWrap: 'wrap',
            pointerEvents: 'none',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <Eye size={12} /> Drag to Orbit 360° · Scroll to Zoom
          </span>
          <span>
            {wardName} · {widthMeters.toFixed(0)}m × {heightMeters.toFixed(0)}m
          </span>
        </div>
      </div>

      {/* 3D Legend Strip */}
      <div
        style={{
          display: 'flex',
          gap: 16,
          flexWrap: 'wrap',
          marginTop: 10,
          fontSize: '0.76rem',
          color: 'var(--muted)',
        }}
      >
        {viewMode === 'zoning' ? (
          <>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <span style={{ width: 10, height: 10, borderRadius: 2, background: '#94a3b8', display: 'inline-block' }} />
              Building Massing (≤ {maxHeightMeters}m / {maxFloors}F)
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Sun size={13} style={{ color: '#2563eb' }} />
              Solar PV ({(solarRoofRatio * 100).toFixed(0)}%{solarKwp > 0 ? ` · ${solarKwp} kWp` : ''})
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Trees size={13} style={{ color: '#16a34a' }} />
              Canopy ({((greenRatio + (scenarioState === 'sustainable' ? greenAdditionRatio : 0)) * 100).toFixed(0)}%)
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <span style={{ width: 10, height: 10, borderRadius: 2, background: '#475569', display: 'inline-block' }} />
              Paved ({(pavedRatio * 100).toFixed(0)}%)
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Droplets size={13} style={{ color: '#0ea5e9' }} />
              Bioswale &amp; RWH ({bioswaleLengthM > 0 ? `${bioswaleLengthM}m · ` : ''}
              {rwhTankM3 > 0 ? `${rwhTankM3} m³` : `${(rainwaterRatio * 100).toFixed(0)}%`})
            </span>
          </>
        ) : viewMode === 'anomaly' ? (
          <span>
            Spatial β-VAE 3D Elevation Surface: height &amp; thermal color (navy → amber → crimson) reflect pixel-wise reconstruction residual disparity.
          </span>
        ) : (
          <span>
            Exploded 3D Neural Stack: drag to orbit all 5 spatial stages from noisy input through DAE restoration, VAE anomaly map, 3D DCPR massing, and counterfactual target.
          </span>
        )}
      </div>
    </div>
  );
}
