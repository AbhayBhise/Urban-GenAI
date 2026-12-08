import { useState, useEffect } from 'react';
import { Database, CheckCircle2, AlertCircle, ShieldCheck } from 'lucide-react';
import { apiFetch } from '../lib/api';

export default function DatasetExplorer() {
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    apiFetch('/datasets')
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((d) => {
        setData(d);
        setError(null);
      })
      .catch((err) => {
        setError(err?.message || 'Failed to connect to backend /datasets endpoint');
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <>
      <div className="panel-header">
        <h1 className="panel-title">Dataset Explorer</h1>
        <div className="panel-desc">Live on-disk inspection of the remote sensing datasets used for training and evaluation.</div>
      </div>

      {error && (
        <div className="card" style={{ borderColor: 'var(--danger)', marginBottom: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--danger)' }}>
            <AlertCircle size={18} />
            <span>Live dataset metadata unavailable: {error}</span>
          </div>
        </div>
      )}

      <div style={{
        background: 'var(--surface)',
        border: '1px solid var(--border)',
        borderRadius: 8,
        padding: '12px 16px',
        marginBottom: 20,
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        fontSize: '0.85rem',
        color: 'var(--text)'
      }}>
        <ShieldCheck size={18} style={{ color: 'var(--success)' }} />
        <span>
          <strong>Benchmark Split Protocol:</strong> AID (Aerial Image Dataset) 30 scene classes with deterministic class-stratified 70/15/15 split (7,000 train / 1,502 val / 1,498 test).
        </span>
      </div>

      <div className="grid-2">
        {/* AID Dataset */}
        <div className="card">
          <div className="card-title">
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Database size={18} /> AID Aerial Dataset (Primary Benchmark)
            </div>
            {loading ? (
              <span style={{ color: 'var(--muted)' }}>Loading...</span>
            ) : data?.aid?.exists ? (
              <span style={{ color: 'var(--success)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                <CheckCircle2 size={16} /> Available
              </span>
            ) : (
              <span style={{ color: 'var(--danger)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                <AlertCircle size={16} /> Unavailable
              </span>
            )}
          </div>
          <div style={{ margin: '15px 0' }}>
            <div style={{ color: 'var(--muted)', fontSize: '0.9rem', marginBottom: '10px' }}>
              Multi-source aerial RGB scene dataset (600&times;600 native resized to 128&times;128 for generative models; 224&times;224 for ResNet-18) across 30 classes.
            </div>
            <div className="metric" style={{ marginBottom: '10px' }}>
              <span className="metric-label">Location</span>
              <span className="metric-value" style={{ fontSize: '0.92rem' }}>{data?.aid?.path ?? '—'}</span>
            </div>
            <div className="metric">
              <span className="metric-label">Classes / Tiles</span>
              <span className="metric-value" style={{ fontSize: '1.2rem' }}>
                {data?.aid ? `${data.aid.classes} classes (${data.aid.tiles} tiles)` : '—'}
              </span>
            </div>
          </div>
        </div>

        {/* Pune Datasets */}
        <div className="card">
          <div className="card-title">
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Database size={18} /> Pune Urban Datasets
            </div>
            {loading ? (
              <span style={{ color: 'var(--muted)' }}>Loading...</span>
            ) : data?.pune_datasets?.exists ? (
              <span style={{ color: 'var(--success)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                <CheckCircle2 size={16} /> Available
              </span>
            ) : (
              <span style={{ color: 'var(--danger)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                <AlertCircle size={16} /> Unavailable
              </span>
            )}
          </div>
          <div style={{ margin: '15px 0' }}>
            <div style={{ color: 'var(--muted)', fontSize: '0.9rem', marginBottom: '10px' }}>
              OpenStreetMap GIS boundary shapefiles and cached spatial catchment statistics for Pune Municipal Corporation (PMC) wards.
            </div>
            <div className="metric" style={{ marginBottom: '10px' }}>
              <span className="metric-label">Location</span>
              <span className="metric-value" style={{ fontSize: '0.92rem' }}>{data?.pune_datasets?.path ?? '—'}</span>
            </div>
            <div className="metric">
              <span className="metric-label">Files Count</span>
              <span className="metric-value" style={{ fontSize: '1.2rem' }}>
                {typeof data?.pune_datasets?.files === 'number' ? `${data.pune_datasets.files} files` : '—'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
