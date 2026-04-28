import React, { useEffect } from 'react';
import axios from 'axios';
import { useApp } from '../store/AppContext';
import OccupancyCard from '../components/OccupancyCard';
import RevenueCard from '../components/RevenueCard';
import ActivityFeed from '../components/ActivityFeed';
import SummaryBar from '../components/SummaryBar';
import SimulatorPanel from '../components/SimulatorPanel';

const API = 'http://localhost:3001/api';

export default function Dashboard() {
  const { state, dispatch } = useApp();
  const { selectedGymId, liveData, loading } = state;

  useEffect(() => {
    if (!selectedGymId) return;
    axios.get(`${API}/gyms/${selectedGymId}/live`)
      .then(res => dispatch({ type: 'SET_LIVE_DATA', gymId: selectedGymId, payload: res.data }))
      .catch(err => console.error('Failed to load live data', err));
  }, [selectedGymId]);

  const live = liveData[selectedGymId];
  const gym = live?.gym;

  return (
    <div>
      <SummaryBar gyms={state.gyms} anomalyCount={state.anomalies.filter(a => !a.resolved).length} />

      <div style={{ marginTop: '24px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
        <OccupancyCard live={live} loading={!live} />
        <RevenueCard live={live} loading={!live} />
      </div>

      <div style={{ marginTop: '20px', display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '20px' }}>
        <ActivityFeed feed={state.activityFeed} />
        <SimulatorPanel />
      </div>
    </div>
  );
}