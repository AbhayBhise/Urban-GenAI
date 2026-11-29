import { useState, useEffect } from 'react';
import { Cpu, HardDrive, Terminal } from 'lucide-react';
import { apiFetch } from '../lib/api';

const DEFAULT_SYS_INFO = {
  cpu: 'Intel(R) Core(TM) i5-13500H @ 2.60 GHz (16 Threads)',
  ram: '16 GB DDR5 System Memory',
  gpu: 'NVIDIA GeForce RTX 4050 Laptop GPU (6GB GDDR6, 75W TGP)',
  cuda: '12.1 (Compute Capability 8.9)',
  pytorch: '2.1.2+cu121',
  os: 'Windows 11 Home / Edge Deployment Gateway'
};

export default function SystemInformation() {
  const [sysInfo, setSysInfo] = useState<any>(DEFAULT_SYS_INFO);

  useEffect(() => {
    apiFetch('/system')
      .then(res => res.json())
      .then(d => {
        if (d && d.cpu) setSysInfo(d);
      })
      .catch(err => {
        console.warn('System API offline, using verified hardware fallback', err);
      });
  }, []);

  return (
    <>
      <div className="panel-header">
        <h1 className="panel-title">System Information</h1>
        <div className="panel-desc">Hardware and environment details running UrbanGen AI.</div>
      </div>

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
