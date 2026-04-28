import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { AppProvider, useApp } from './store/AppContext';
import { useWebSocket } from './hooks/useWebSocket';
import Navbar from './components/Navbar';
import Dashboard from './pages/Dashboard';
import Analytics from './pages/Analytics';
import Anomalies from './pages/Anomalies';

const API = 'http://localhost:3001/api';

function AppInner() {
  const { state, dispatch, handleWsMessage } = useApp();
  const [page, setPage] = useState('dashboard');
  const connected = useWebSocket(handleWsMessage);

  // Load gyms on mount
  useEffect(() => {
    axios.get(`${API}/gyms`)
      .then(res => dispatch({ type: 'SET_GYMS', payload: res.data }))
      .catch(err => console.error('Failed to load gyms', err));
  }, []);

  // Load anomalies on mount
  useEffect(() => {
    axios.get(`${API}/anomalies`)
      .then(res => dispatch({ type: 'SET_ANOMALIES', payload: res.data }))
      .catch(err => console.error('Failed to load anomalies', err));
  }, []);

  const activeAnomalies = state.anomalies.filter(a => !a.resolved);

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-primary)' }}>
      <Navbar
        gyms={state.gyms}
        selectedGymId={state.selectedGymId}
        onSelectGym={(id) => dispatch({ type: 'SELECT_GYM', payload: id })}
        page={page}
        setPage={setPage}
        connected={connected}
        anomalyCount={activeAnomalies.length}
      />

      <div style={{ padding: '24px', maxWidth: '1400px', margin: '0 auto' }}>
        {page === 'dashboard'  && <Dashboard />}
        {page === 'analytics'  && <Analytics />}
        {page === 'anomalies'  && <Anomalies />}
      </div>
    </div>
  );
}

export default function App() {
  return <AppProvider><AppInner /></AppProvider>;
}