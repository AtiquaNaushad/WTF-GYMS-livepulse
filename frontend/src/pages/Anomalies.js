import React from 'react';
import axios from 'axios';
import { useApp } from '../store/AppContext';

const API = 'http://localhost:3001/api';

export default function Anomalies() {
  const { state, dispatch } = useApp();
  const anomalies = state.anomalies;

  async function dismiss(id) {
    try {
      await axios.patch(`${API}/anomalies/${id}/dismiss`);
      dispatch({ type: 'SET_ANOMALIES', payload: anomalies.map(a => a.id === id ? { ...a, dismissed: true } : a) });
    } catch (err) {
      alert(err.response?.data?.error || 'Cannot dismiss');
    }
  }

  return (
    <div className="card">
      <div style={{ color: 'var(--text-secondary)', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '20px' }}>
        Anomaly Log
      </div>

      {anomalies.length === 0 && (
        <div style={{ color: 'var(--text-secondary)' }}>No anomalies detected yet.</div>
      )}

      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr style={{ color: 'var(--text-secondary)', fontSize: '11px', textTransform: 'uppercase' }}>
            {['Gym', 'Type', 'Severity', 'Detected', 'Status', 'Action'].map(h => (
              <th key={h} style={{ textAlign: 'left', padding: '8px 12px', borderBottom: '1px solid var(--border)' }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {anomalies.map(a => (
            <tr key={a.id || a.anomaly_id} style={{ borderBottom: '1px solid var(--border)' }}>
              <td style={{ padding: '12px' }}>{a.gym_name}</td>
              <td style={{ padding: '12px', fontSize: '12px' }}>{a.type || a.anomaly_type}</td>
              <td style={{ padding: '12px' }}>
                <span className={`badge badge-${a.severity}`}>{a.severity}</span>
              </td>
              <td style={{ padding: '12px', fontSize: '12px', color: 'var(--text-secondary)' }}>
                {new Date(a.detected_at || Date.now()).toLocaleString()}
              </td>
              <td style={{ padding: '12px' }}>
                <span className={`badge ${a.resolved ? 'badge-ok' : 'badge-warning'}`}>
                  {a.resolved ? 'Resolved' : 'Active'}
                </span>
              </td>
              <td style={{ padding: '12px' }}>
                {!a.resolved && a.severity !== 'critical' && (
                  <button onClick={() => dismiss(a.id)} style={{
                    padding: '4px 12px', borderRadius: '4px', border: '1px solid var(--border)',
                    background: 'transparent', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: '12px',
                  }}>
                    Dismiss
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}