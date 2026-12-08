import { useState, useEffect } from 'react';
import { Cpu, HardDrive, Terminal, AlertCircle, ChevronDown, ChevronUp, Shield } from 'lucide-react';
import { apiFetch } from '../lib/api';

interface AuditEvent {
  timestamp: string;
  category: string;
  method: string;
  path: string;
  status_code: number;
  outcome: string;
  duration_ms: number;
}

export default function SystemInformation() {
  const [sysInfo, setSysInfo] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [showAudit, setShowAudit] = useState(false);
  const [auditData, setAuditData] = useState<{ total_logged: number; error_count: number; events: AuditEvent[] } | null>(null);
  const [auditLoading, setAuditLoading] = useState(false);

  const toggleAudit = async () => {
    const next = !showAudit;
    setShowAudit(next);
    if (next && !auditData) {
      setAuditLoading(true);
      try {
        const res = await apiFetch('/audit/logs?limit=30');
        if (res.ok) setAuditData(await res.json());
      } finally {
        setAuditLoading(false);
      }
    }
  };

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
              <span className="metric-value" style={{ fontSize: '1rem' }}>{sysInfo?.cpu || '—'}</span>
            </div>
            <div className="metric">
              <span className="metric-label">System RAM</span>
              <span className="metric-value" style={{ fontSize: '1.2rem' }}>{sysInfo?.ram || '—'}</span>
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
              <span className="metric-value" style={{ fontSize: '1rem' }}>{sysInfo?.gpu || '—'}</span>
            </div>
            <div className="metric">
              <span className="metric-label">CUDA Version</span>
              <span className="metric-value" style={{ fontSize: '1.2rem' }}>{sysInfo?.cuda || '—'}</span>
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
            <span className="metric-value" style={{ fontSize: '1rem' }}>{sysInfo?.os || '—'}</span>
          </div>
          <div className="metric">
            <span className="metric-label">PyTorch Version</span>
            <span className="metric-value" style={{ fontSize: '1rem' }}>{sysInfo?.pytorch || '—'}</span>
          </div>
        </div>
      </div>

      {/* Progressive Disclosure: Secondary Activity & Audit Trail (Collapsed by Default) */}
      <div className="card" style={{ marginTop: '24px', borderColor: 'var(--border)', opacity: 0.92 }}>
        <button
          type="button"
          onClick={toggleAudit}
          style={{
            width: '100%',
            background: 'transparent',
            border: 'none',
            padding: 0,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            cursor: 'pointer',
            color: 'var(--muted)',
            fontSize: '0.86rem',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            <Shield size={15} /> Activity &amp; Audit Trail (Diagnostics)
          </span>
          {showAudit ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </button>

        {showAudit && (
          <div style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid var(--border)' }}>
            {auditLoading && <div style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>Loading audit events…</div>}
            {!auditLoading && auditData && (
              <>
                <div style={{ fontSize: '0.78rem', color: 'var(--muted)', marginBottom: 10 }}>
                  Total logged events: <strong style={{ color: 'var(--text)' }}>{auditData.total_logged}</strong> ·
                  Errors/Rejections: <strong style={{ color: 'var(--text)' }}>{auditData.error_count}</strong>
                </div>
                <div style={{ maxHeight: 260, overflowY: 'auto', fontFamily: 'var(--font-mono)', fontSize: '0.74rem' }}>
                  {auditData.events.length === 0 ? (
                    <div style={{ color: 'var(--muted)' }}>No audited events recorded yet.</div>
                  ) : (
                    auditData.events.map((ev, i) => (
                      <div key={i} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, padding: '5px 0', borderBottom: '1px solid var(--border)' }}>
                        <span style={{ color: 'var(--muted)' }}>{ev.timestamp}</span>
                        <span style={{ color: 'var(--text)', flex: 1 }}>{ev.method} {ev.path}</span>
                        <span style={{ color: ev.status_code < 400 ? 'var(--success)' : 'var(--danger)' }}>{ev.status_code}</span>
                        <span style={{ color: 'var(--muted)' }}>{ev.duration_ms} ms</span>
                      </div>
                    ))
                  )}
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </>
  );
}
