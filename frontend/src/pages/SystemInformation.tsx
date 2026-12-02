import { useState, useEffect } from 'react';
import { Cpu, HardDrive, Terminal, AlertCircle } from 'lucide-react';
import { apiFetch } from '../lib/api';

export default function SystemInformation() {
  const [sysInfo, setSysInfo] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch('/system')
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((d) => {
        setSysInfo(d);
        setError(null);
      })
      .catch((err) => {
        setError(err?.message || 'Unable to fetch live hardware telemetry from /system');
      });
  }, []);

  return (
    <>
      <div className="panel-header">
        <h1 className="panel-title">System Information</h1>
        <div className="panel-desc">Live hardware and software environment probed from the backend host.</div>
      </div>

      {error && (
        <div className="card" style={{ borderColor: 'var(--danger)', marginBottom: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--danger)' }}>
            <AlertCircle size={18} />
            <span>Live system probe unavailable: {error}</span>
          </div>
        </div>
      )}

      <div className="grid-2">
        {/* CPU & Memory */}
        <div className="card">
          <div className="card-title">
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Cpu size={18} /> CPU & Memory
            </div>
          </div>
          <div style={{ margin: '15px 0' }}>
            <div className="metric" style={{ marginBottom: '10px' }}>
              <span className="metric-label">Processor</span>
              <span className="metric-value" style={{ fontSize: '1rem' }}>{sysInfo?.cpu}</span>
            </div>
            <div className="metric">
              <span className="metric-label">System RAM</span>
              <span className="metric-value" style={{ fontSize: '1.2rem' }}>{sysInfo?.ram}</span>
            </div>
          </div>
        </div>

        {/* GPU & CUDA */}
        <div className="card">
          <div className="card-title">
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <HardDrive size={18} /> GPU Compute
            </div>
          </div>
          <div style={{ margin: '15px 0' }}>
            <div className="metric" style={{ marginBottom: '10px' }}>
              <span className="metric-label">Graphics Card</span>
              <span className="metric-value" style={{ fontSize: '1rem' }}>{sysInfo?.gpu}</span>
            </div>
            <div className="metric">
              <span className="metric-label">CUDA Version</span>
              <span className="metric-value" style={{ fontSize: '1.2rem' }}>{sysInfo?.cuda}</span>
            </div>
          </div>
        </div>
      </div>
      
      <div className="card" style={{ marginTop: '30px' }}>
        <div className="card-title">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Terminal size={18} /> Software Environment
          </div>
        </div>
        <div style={{ margin: '15px 0', display: 'flex', gap: '40px' }}>
          <div className="metric">
            <span className="metric-label">OS</span>
            <span className="metric-value" style={{ fontSize: '1rem' }}>{sysInfo?.os}</span>
          </div>
          <div className="metric">
            <span className="metric-label">PyTorch Version</span>
            <span className="metric-value" style={{ fontSize: '1rem' }}>{sysInfo?.pytorch}</span>
          </div>
        </div>
      </div>
    </>
  );
}
