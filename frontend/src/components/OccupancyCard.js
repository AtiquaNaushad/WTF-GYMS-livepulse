import React from 'react';

function getOccupancyColor(pct) {
  if (pct > 85) return 'var(--accent-red)';
  if (pct > 60) return 'var(--accent-yellow)';
  return 'var(--accent-green)';
}

export default function OccupancyCard({ live, loading }) {
  if (loading) return (
    <div className="card">
      <div className="skeleton" style={{ width: '40%', marginBottom: 12 }} />
      <div className="skeleton" style={{ width: '60%', height: 48 }} />
    </div>
  );

  const pct = live?.capacity_pct || 0;
  const color = getOccupancyColor(pct);

  return (
    <div className="card">
      <div style={{ color: 'var(--text-secondary)', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '12px' }}>
        Live Occupancy
      </div>
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: '12px' }}>
        <span style={{ fontSize: '48px', fontWeight: 700, color, lineHeight: 1 }}>
          {live?.current_occupancy ?? 0}
        </span>
        <span style={{ fontSize: '16px', color: 'var(--text-secondary)', marginBottom: '8px' }}>
          / {live?.gym?.capacity ?? 0} members
        </span>
      </div>
      <div style={{ marginTop: '16px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
          <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Capacity</span>
          <span style={{ fontSize: '12px', color, fontWeight: 600 }}>{pct}%</span>
        </div>
        <div style={{ background: 'var(--bg-primary)', borderRadius: '4px', height: '8px' }}>
          <div style={{
            width: `${Math.min(pct, 100)}%`, height: '8px',
            background: color, borderRadius: '4px',
            transition: 'width 0.5s ease, background 0.3s ease',
          }} />
        </div>
      </div>
    </div>
  );
}