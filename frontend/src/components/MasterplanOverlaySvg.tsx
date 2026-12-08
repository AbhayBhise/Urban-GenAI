import React from 'react';

export interface MasterplanCell {
  row: number;
  col: number;
  role: 'solar_building' | 'cool_building' | 'tree_park' | 'permeable_road';
  label: string;
  benefit: string;
  vae_latent_energy: number;
}

interface OverlayProps {
  grid: MasterplanCell[];
  selectedCell: MasterplanCell | null;
  onSelectCell: (cell: MasterplanCell) => void;
}

export const MasterplanOverlaySvg: React.FC<OverlayProps> = ({
  grid,
  selectedCell,
  onSelectCell,
}) => (
  <svg
    viewBox="0 0 800 800"
    style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
    aria-label="Sustainable Masterplan Blueprint Overlay"
  >
    {grid.map((cell) => {
      const x = cell.col * 100;
      const y = cell.row * 100;
      const isSel = selectedCell?.row === cell.row && selectedCell?.col === cell.col;
      return (
        <g
          key={`${cell.row}-${cell.col}`}
          onClick={(e) => {
            e.stopPropagation();
            onSelectCell(cell);
          }}
          style={{ cursor: 'pointer' }}
        >
          {cell.role === 'permeable_road' && (
            <>
              <rect x={x} y={y} width={100} height={100} fill="rgba(30, 41, 59, 0.72)" />
              <line x1={x + 50} y1={y} x2={x + 50} y2={y + 100} stroke="#38bdf8" strokeWidth={2.5} strokeDasharray="8,6" opacity={0.85} />
              <line x1={x} y1={y + 50} x2={x + 100} y2={y + 50} stroke="#38bdf8" strokeWidth={2.5} strokeDasharray="8,6" opacity={0.85} />
              <rect x={x + 4} y={y + 4} width={10} height={92} rx={3} fill="rgba(34, 197, 94, 0.55)" />
            </>
          )}

          {cell.role === 'tree_park' && (
            <>
              <rect x={x + 2} y={y + 2} width={96} height={96} rx={10} fill="rgba(22, 163, 74, 0.44)" stroke="rgba(134, 239, 172, 0.6)" strokeWidth={1.5} />
              <circle cx={x + 30} cy={y + 34} r={18} fill="#15803d" opacity={0.92} />
              <circle cx={x + 26} cy={y + 30} r={11} fill="#22c55e" />
              <circle cx={x + 68} cy={y + 36} r={16} fill="#166534" opacity={0.92} />
              <circle cx={x + 64} cy={y + 32} r={10} fill="#4ade80" />
              <circle cx={x + 48} cy={y + 70} r={19} fill="#15803d" opacity={0.94} />
              <circle cx={x + 44} cy={y + 66} r={12} fill="#22c55e" />
            </>
          )}

          {cell.role === 'cool_building' && (
            <>
              <rect x={x + 3} y={y + 3} width={94} height={94} rx={8} fill="rgba(148, 163, 184, 0.25)" />
              <rect x={x + 16} y={y + 18} width={70} height={68} rx={4} fill="rgba(15, 23, 42, 0.45)" />
              <rect x={x + 12} y={y + 14} width={70} height={68} rx={4} fill="#f8fafc" stroke="#475569" strokeWidth={2.5} />
              <line x1={x + 12} y1={y + 48} x2={x + 82} y2={y + 48} stroke="#cbd5e1" strokeWidth={2} />
              <rect x={x + 22} y={y + 22} width={18} height={16} rx={2} fill="#e2e8f0" />
              <rect x={x + 54} y={y + 22} width={18} height={16} rx={2} fill="#e2e8f0" />
            </>
          )}

          {cell.role === 'solar_building' && (
            <>
              <rect x={x + 3} y={y + 3} width={94} height={94} rx={8} fill="rgba(148, 163, 184, 0.28)" />
              <rect x={x + 16} y={y + 18} width={70} height={68} rx={4} fill="rgba(15, 23, 42, 0.48)" />
              <rect x={x + 12} y={y + 14} width={70} height={68} rx={4} fill="#f1f5f9" stroke="#334155" strokeWidth={2.5} />
              <rect x={x + 20} y={y + 22} width={54} height={48} rx={3} fill="#1d4ed8" stroke="#93c5fd" strokeWidth={1.5} />
              <line x1={x + 38} y1={y + 22} x2={x + 38} y2={y + 70} stroke="#bfdbfe" strokeWidth={1.2} />
              <line x1={x + 56} y1={y + 22} x2={x + 56} y2={y + 70} stroke="#bfdbfe" strokeWidth={1.2} />
              <line x1={x + 20} y1={y + 46} x2={x + 74} y2={y + 46} stroke="#bfdbfe" strokeWidth={1.2} />
            </>
          )}

          {isSel && (
            <rect x={x + 2} y={y + 2} width={96} height={96} fill="none" stroke="#facc15" strokeWidth={4} rx={6} />
          )}
        </g>
      );
    })}
  </svg>
);

export const MasterplanLegend: React.FC<{ counts?: Record<string, number> | null }> = ({ counts }) => (
  <div style={{ display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap', fontSize: '0.72rem', color: 'var(--text)' }}>
    <span>🟦 <strong>Solar Houses</strong> ({counts?.solar_building ?? 0})</span>
    <span>⬜ <strong>Cool-Roof Houses</strong> ({counts?.cool_building ?? 0})</span>
    <span>🌳 <strong>Tree Canopy</strong> ({counts?.tree_park ?? 0})</span>
    <span>🛣️ <strong>Permeable Roads</strong> ({counts?.permeable_road ?? 0})</span>
  </div>
);

export const MasterplanParcelInspector: React.FC<{ cell: MasterplanCell }> = ({ cell }) => (
  <div style={{ padding: 12, borderRadius: 8, background: 'var(--badge-blue-bg)', border: '1px solid var(--badge-blue-border)' }}>
    <div style={{ fontSize: '0.73rem', fontWeight: 700, color: 'var(--badge-blue-text)', marginBottom: 3 }}>
      Selected Masterplan Parcel ({cell.row + 1}, {cell.col + 1}): {cell.label}
    </div>
    <div style={{ fontSize: '0.81rem', color: 'var(--text)', lineHeight: 1.5 }}>
      {cell.benefit}
    </div>
    <div style={{ fontSize: '0.72rem', color: 'var(--muted)', marginTop: 4, fontFamily: 'var(--font-mono)' }}>
      Model Activation Score: {cell.vae_latent_energy} (Spatial β-VAE + DDPM SDEdit)
    </div>
  </div>
);
