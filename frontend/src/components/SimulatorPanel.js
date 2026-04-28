import React, { useState } from 'react';
import axios from 'axios';

const API = 'http://localhost:3001/api';

export default function SimulatorPanel() {
  const [running, setRunning] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [loading, setLoading] = useState(false);

  async function handleStart() {
    setLoading(true);
    await axios.post(`${API}/simulator/start`, { speed });
    setRunning(true);
    setLoading(false);
  }

  async function handleStop() {
    setLoading(true);
    await axios.post(`${API}/simulator/stop`);
    setRunning(false);
    setLoading(false);
  }

  async function handleReset() {
    setLoading(true);
    await axios.post(`${API}/simulator/reset`);
    setRunning(false);
    setLoading(false);
  }

  return (
    <div className="card">
      <div style={{ color: 'var(--text-secondary)', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '16px' }}>
        Simulator Control
      </div>

      <div style={{ marginBottom: '16px' }}>
        <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '8px' }}>Speed</div>
        <div style={{ display: 'flex', gap: '8px' }}>
          {[1, 5, 10].map(s => (
            <button key={s} onClick={() => setSpeed(s)} style={{
              flex: 1, padding: '8px',
              background: speed === s ? 'var(--accent)' : 'var(--bg-primary)',
              color: speed === s ? '#000' : 'var(--text-primary)',
              border: '1px solid var(--border)', borderRadius: '6px',
              cursor: 'pointer', fontWeight: 600, fontSize: '13px',
            }}>
              {s}x
            </button>
          ))}
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <button onClick={running ? handleStop : handleStart} disabled={loading} style={{
          padding: '10px', borderRadius: '8px', border: 'none', cursor: 'pointer',
          background: running ? 'var(--accent-red)' : 'var(--accent-green)',
          color: '#000', fontWeight: 700, fontSize: '14px',
        }}>
          {loading ? '...' : running ? '⏸ Pause' : '▶ Start'}
        </button>
        <button onClick={handleReset} disabled={loading} style={{
          padding: '10px', borderRadius: '8px', border: '1px solid var(--border)',
          background: 'transparent', color: 'var(--text-secondary)', cursor: 'pointer',
        }}>
          ↺ Reset
        </button>
      </div>

      <div style={{ marginTop: '12px', fontSize: '11px', color: running ? 'var(--accent-green)' : 'var(--text-secondary)' }}>
        {running ? `● Generating events at ${speed}x speed` : '○ Simulator paused'}
      </div>
    </div>
  );
}