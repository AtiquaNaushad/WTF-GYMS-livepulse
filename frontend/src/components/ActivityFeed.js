import React from 'react';

const typeColors = {
  'CHECK-IN':  'var(--accent-green)',
  'CHECK-OUT': 'var(--text-secondary)',
  'PAYMENT':   'var(--accent)',
};

export default function ActivityFeed({ feed }) {
  return (
    <div className="card" style={{ maxHeight: '340px', overflowY: 'auto' }}>
      <div style={{ color: 'var(--text-secondary)', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '16px' }}>
        Live Activity Feed
      </div>
      {feed.length === 0 && (
        <div style={{ color: 'var(--text-secondary)', fontSize: '13px' }}>
          Start the simulator to see live events...
        </div>
      )}
      {feed.map(event => (
        <div key={event.id} style={{
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          padding: '8px 0', borderBottom: '1px solid var(--border)',
        }}>
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
            <span style={{ color: typeColors[event.type] || 'var(--accent)', fontSize: '10px', fontWeight: 700, width: '70px' }}>
              {event.type}
            </span>
            <div>
              <div style={{ fontSize: '13px' }}>{event.member_name}</div>
              <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>{event.gym_name}</div>
            </div>
          </div>
          <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
            {new Date(event.timestamp).toLocaleTimeString()}
          </div>
        </div>
      ))}
    </div>
  );
} 