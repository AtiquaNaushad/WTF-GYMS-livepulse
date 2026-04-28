import React from 'react';

export default function Navbar({ gyms, selectedGymId, onSelectGym, page, setPage, connected, anomalyCount }) {
  return (
    <nav style={{
      background: 'var(--bg-card)',
      borderBottom: '1px solid var(--border)',
      padding: '0 24px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      height: '60px',
      position: 'sticky',
      top: 0,
      zIndex: 100,
    }}>
      {/* Logo */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <span style={{ fontSize: '18px', fontWeight: 700, color: 'var(--accent)', letterSpacing: '1px' }}>
          ⚡ WTF LIVEPULSE
        </span>
        <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
          <span className={`pulse-dot ${connected ? 'connected' : 'disconnected'}`} />
          {connected ? 'LIVE' : 'RECONNECTING...'}
        </span>
      </div>

      {/* Gym Selector */}
      <select
        value={selectedGymId || ''}
        onChange={e => onSelectGym(e.target.value)}
        style={{
          background: 'var(--bg-primary)',
          border: '1px solid var(--border)',
          color: 'var(--text-primary)',
          padding: '6px 12px',
          borderRadius: '8px',
          fontSize: '13px',
          cursor: 'pointer',
        }}
      >
        {gyms.map(g => (
          <option key={g.id} value={g.id}>{g.name}</option>
        ))}
      </select>

      {/* Nav Links */}
      <div style={{ display: 'flex', gap: '4px' }}>
        {['dashboard', 'analytics', 'anomalies'].map(p => (
          <button
            key={p}
            onClick={() => setPage(p)}
            style={{
              background: page === p ? 'var(--accent)' : 'transparent',
              color: page === p ? '#000' : 'var(--text-secondary)',
              border: 'none',
              padding: '6px 16px',
              borderRadius: '6px',
              cursor: 'pointer',
              fontWeight: 600,
              fontSize: '13px',
              textTransform: 'capitalize',
              position: 'relative',
            }}
          >
            {p}
            {p === 'anomalies' && anomalyCount > 0 && (
              <span style={{
                position: 'absolute', top: '-4px', right: '-4px',
                background: 'var(--accent-red)', color: '#fff',
                borderRadius: '50%', width: '16px', height: '16px',
                fontSize: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                {anomalyCount}
              </span>
            )}
          </button>
        ))}
      </div>
    </nav>
  );
}