import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useApp } from '../store/AppContext';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend
} from 'recharts';

const API = 'http://localhost:3001/api';
const DAYS = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const HOURS = Array.from({ length: 24 }, (_, i) => `${i}:00`);
const PIE_COLORS = ['#00F5D4', '#FFD32A', '#FF4757'];

export default function Analytics() {
  const { state } = useApp();
  const { selectedGymId } = state;
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState('30d');

  useEffect(() => {
    if (!selectedGymId) return;
    setLoading(true);
    axios.get(`${API}/analytics/gym/${selectedGymId}?dateRange=${dateRange}`)
      .then(res => { setData(res.data); setLoading(false); })
      .catch(() => setLoading(false));
  }, [selectedGymId, dateRange]);

  if (loading) return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
      {[1,2,3,4].map(i => <div key={i} className="card"><div className="skeleton" style={{ height: 200 }} /></div>)}
    </div>
  );

  // Build heatmap grid
  const heatmapMap = {};
  (data?.heatmap || []).forEach(r => {
    heatmapMap[`${r.day_of_week}-${r.hour_of_day}`] = parseInt(r.checkin_count);
  });
  const maxCount = Math.max(...Object.values(heatmapMap), 1);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>

      {/* Date Range Filter */}
      <div style={{ display: 'flex', gap: '8px' }}>
        {['7d','30d','90d'].map(d => (
          <button key={d} onClick={() => setDateRange(d)} style={{
            padding: '6px 16px', borderRadius: '6px', border: '1px solid var(--border)',
            background: dateRange === d ? 'var(--accent)' : 'transparent',
            color: dateRange === d ? '#000' : 'var(--text-secondary)',
            cursor: 'pointer', fontWeight: 600,
          }}>{d}</button>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>

        {/* Heatmap */}
        <div className="card" style={{ gridColumn: '1 / -1' }}>
          <div style={{ color: 'var(--text-secondary)', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '16px' }}>
            Peak Hours Heatmap (7-Day)
          </div>
          <div style={{ overflowX: 'auto' }}>
            <div style={{ display: 'grid', gridTemplateColumns: `60px repeat(24, 1fr)`, gap: '2px', minWidth: '700px' }}>
              <div />
              {HOURS.map(h => <div key={h} style={{ fontSize: '9px', color: 'var(--text-secondary)', textAlign: 'center' }}>{h}</div>)}
              {DAYS.map((day, d) => (
                <React.Fragment key={day}>
                  <div style={{ fontSize: '11px', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center' }}>{day}</div>
                  {Array.from({ length: 24 }, (_, h) => {
                    const val = heatmapMap[`${d}-${h}`] || 0;
                    const intensity = val / maxCount;
                    return (
                      <div key={h} title={`${val} check-ins`} style={{
                        height: '24px', borderRadius: '3px',
                        background: `rgba(0, 245, 212, ${intensity})`,
                        border: '1px solid rgba(0,245,212,0.1)',
                      }} />
                    );
                  })}
                </React.Fragment>
              ))}
            </div>
          </div>
        </div>

        {/* Revenue by Plan */}
        <div className="card">
          <div style={{ color: 'var(--text-secondary)', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '16px' }}>
            Revenue by Plan Type
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={data?.revenue_by_plan || []}>
              <XAxis dataKey="plan_type" stroke="var(--text-secondary)" fontSize={11} />
              <YAxis stroke="var(--text-secondary)" fontSize={11} />
              <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', color: 'var(--text-primary)' }} />
              <Bar dataKey="total" fill="var(--accent)" radius={[4,4,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* New vs Renewal */}
        <div className="card">
          <div style={{ color: 'var(--text-secondary)', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '16px' }}>
            New vs Renewal
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie data={data?.new_vs_renewal || []} dataKey="count" nameKey="payment_type" cx="50%" cy="50%" outerRadius={70}>
                {(data?.new_vs_renewal || []).map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
              </Pie>
              <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }} />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Churn Risk */}
        <div className="card" style={{ gridColumn: '1 / -1', maxHeight: '300px', overflowY: 'auto' }}>
          <div style={{ color: 'var(--text-secondary)', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '16px' }}>
            Churn Risk Members ({data?.churn_risk?.length || 0} at risk)
          </div>
          {(data?.churn_risk || []).length === 0
            ? <div style={{ color: 'var(--text-secondary)' }}>No members at risk</div>
            : (data.churn_risk || []).map(m => (
              <div key={m.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                <span>{m.name}</span>
                <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                  Last: {m.last_checkin_at ? new Date(m.last_checkin_at).toLocaleDateString() : 'Never'}
                </span>
                <span className={`badge badge-${m.risk_level}`}>{m.risk_level}</span>
              </div>
            ))
          }
        </div>

      </div>
    </div>
  );
}