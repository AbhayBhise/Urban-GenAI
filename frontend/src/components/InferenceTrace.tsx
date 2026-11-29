import { useEffect } from 'react';
import { Cpu, CheckCircle2, AlertTriangle, Loader2, Activity } from 'lucide-react';
import { API_URL } from '../lib/api';

export interface InferenceTraceProps {
  isRunning: boolean;
  endpoint: string;
  pipelineSteps: string[];
  activeStepIndex?: number;
  executionInfo?: {
    status: 'success' | 'error';
    latencyMs?: number;
    method?: string;
    errorMessage?: string;
  } | null;
}

export default function InferenceTrace({
  isRunning,
  endpoint,
  pipelineSteps,
  activeStepIndex = 0,
  executionInfo,
}: InferenceTraceProps) {
  useEffect(() => {
    if (isRunning) {
      console.log(`[UrbanGen AI] Inference started -> POST ${API_URL}${endpoint}`);
    } else if (executionInfo?.status === 'success') {
      console.log(
        `[UrbanGen AI] Inference completed <- POST ${API_URL}${endpoint} (${executionInfo.latencyMs?.toFixed(0) ?? '?'} ms)`,
        executionInfo.method || ''
      );
    } else if (executionInfo?.status === 'error') {
      console.error(
        `[UrbanGen AI] Inference failed <- POST ${API_URL}${endpoint}:`,
        executionInfo.errorMessage
      );
    }
  }, [isRunning, endpoint, executionInfo]);

  if (!isRunning && !executionInfo) {
    return null;
  }

  if (isRunning) {
    return (
      <div
        style={{
          marginTop: 14,
          padding: '14px 16px',
          borderRadius: 8,
          border: '1px solid var(--accent)',
          background: 'var(--active-tint)',
          fontSize: '0.82rem',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            fontWeight: 700,
            color: 'var(--accent)',
            marginBottom: 10,
          }}
        >
          <Loader2 size={15} className="spin" />
          <span>Processing Parcel Through Neural Pipeline...</span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {pipelineSteps.map((step, idx) => {
            const done = idx < activeStepIndex;
            const current = idx === activeStepIndex;
            return (
              <div
                key={idx}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  color: done ? 'var(--success)' : current ? 'var(--text)' : 'var(--muted)',
                  fontWeight: current ? 600 : 400,
                  fontSize: '0.8rem',
                }}
              >
                <span>{done ? '✓' : current ? '▶' : '○'}</span>
                <span>{step}</span>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (executionInfo?.status === 'error') {
    return (
      <div
        style={{
          marginTop: 14,
          padding: '14px 16px',
          borderRadius: 8,
          border: '1px solid var(--danger)',
          background: 'var(--danger-wash)',
          color: 'var(--danger)',
          fontSize: '0.83rem',
          lineHeight: 1.5,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, marginBottom: 4 }}>
          <AlertTriangle size={16} />
          <span>Model Inference Service Unavailable</span>
        </div>
        <div style={{ fontSize: '0.8rem', color: 'var(--text)' }}>
          {executionInfo.errorMessage || 'Unable to reach the inference server. Please verify the backend service is running and try again.'}
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        marginTop: 14,
        padding: '12px 16px',
        borderRadius: 8,
        border: '1px solid var(--border)',
        background: 'var(--surface-inset)',
        fontSize: '0.82rem',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600, color: 'var(--success)' }}>
          <CheckCircle2 size={15} />
          <span>Inference Complete</span>
        </div>
        {executionInfo?.latencyMs !== undefined && (
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.76rem', color: 'var(--muted)' }}>
            <Cpu size={12} style={{ display: 'inline', marginRight: 4 }} />
            {executionInfo.latencyMs.toFixed(0)} ms
          </span>
        )}
      </div>
      {executionInfo?.method && (
        <div style={{ marginTop: 6, fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 6 }}>
          <Activity size={13} style={{ color: 'var(--accent)', flexShrink: 0 }} />
          <span>{executionInfo.method}</span>
        </div>
      )}
    </div>
  );
}
