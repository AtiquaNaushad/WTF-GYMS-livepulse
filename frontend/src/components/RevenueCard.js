import React from 'react';

export default function RevenueCard({ live, loading }) {
  if (loading) return (
    <div className="card">
      <div className="skeleton" style={{ width: '40%', marginBottom: 12 }} />
      <div className="skeleton" style={{ width: '70%', height: 48 }} />
    </div>
  );

  const revenue = live?.today_revenue ?? 0;

  return (
    <div className="card">
      <div style={{ color: 'var(--text-secondary)', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '12px' }}>
        Today's Revenue
      </div>
      <div style={{ fontSize: '48px', fontWeight: 700, color: 'var(--accent-green)', lineHeight: 1 }}>
        ₹{parseFloat(revenue).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
      </div>
      <div style={{ marginTop: '8px', fontSize: '12px', color: 'var(--text-secondary)' }}>
        {live?.gym?.name}
      </div>
    </div>
  );
}