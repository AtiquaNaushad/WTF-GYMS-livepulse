import React from 'react';

export default function SummaryBar({ gyms, anomalyCount }) {
  const totalOccupancy = gyms.reduce((s, g) => s + (parseInt(g.current_occupancy) || 0), 0);
  const totalRevenue = gyms.reduce((s, g) => s + (parseFloat(g.today_revenue) || 0), 0);

  return (
    <div style={{
      display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)',
      gap: '16px', marginBottom: '4px',
    }}>
      {[
        { label: 'Members In Gyms Right Now', value: totalOccupancy, color: 'var(--accent)' },
        { label: "Today's Total Revenue", value: `₹${totalRevenue.toLocaleString('en-IN')}`, color: 'var(--accent-green)' },
        { label: 'Active Anomalies', value: anomalyCount, color: anomalyCount > 0 ? 'var(--accent-red)' : 'var(--accent-green)' },
      ].map(({ label, value, color }) => (
        <div key={label} className="card" style={{ textAlign: 'center' }}>
          <div style={{ color: 'var(--text-secondary)', fontSize: '11px', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '1px' }}>{label}</div>
          <div style={{ fontSize: '32px', fontWeight: 700, color }}>{value}</div>
        </div>
      ))}
    </div>
  );
}