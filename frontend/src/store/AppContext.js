import React, { createContext, useContext, useReducer, useCallback } from 'react';

const AppContext = createContext();

const initialState = {
  gyms: [],
  selectedGymId: null,
  liveData: {},        // keyed by gym_id
  anomalies: [],
  activityFeed: [],
  loading: true,
};

function reducer(state, action) {
  switch (action.type) {

    case 'SET_GYMS':
      return {
        ...state,
        gyms: action.payload,
        selectedGymId: state.selectedGymId || action.payload[0]?.id,
        loading: false,
      };

    case 'SELECT_GYM':
      return { ...state, selectedGymId: action.payload };

    case 'SET_LIVE_DATA':
      return {
        ...state,
        liveData: { ...state.liveData, [action.gymId]: action.payload },
      };

    case 'WS_CHECKIN':
    case 'WS_CHECKOUT': {
      const { gym_id, current_occupancy, capacity_pct, member_name, gym_name, timestamp } = action.payload;
      const isCheckin = action.type === 'WS_CHECKIN';

      // Update gym occupancy in gyms list
      const updatedGyms = state.gyms.map(g =>
        g.id === gym_id ? { ...g, current_occupancy } : g
      );

      // Add to activity feed (keep last 20)
      const feedItem = {
        id: Date.now(),
        type: isCheckin ? 'CHECK-IN' : 'CHECK-OUT',
        member_name,
        gym_name,
        timestamp,
      };
      const newFeed = [feedItem, ...state.activityFeed].slice(0, 20);

      // Update liveData if this is the selected gym
      const prevLive = state.liveData[gym_id] || {};
      const newLiveData = {
        ...state.liveData,
        [gym_id]: { ...prevLive, current_occupancy, capacity_pct },
      };

      return { ...state, gyms: updatedGyms, activityFeed: newFeed, liveData: newLiveData };
    }

    case 'WS_PAYMENT': {
      const { gym_id, today_total } = action.payload;
      const updatedGyms = state.gyms.map(g =>
        g.id === gym_id ? { ...g, today_revenue: today_total } : g
      );
      const prevLive = state.liveData[gym_id] || {};
      return {
        ...state,
        gyms: updatedGyms,
        liveData: { ...state.liveData, [gym_id]: { ...prevLive, today_revenue: today_total } },
        activityFeed: [
          { id: Date.now(), type: 'PAYMENT', member_name: action.payload.member_name, gym_name: action.payload.gym_name, timestamp: action.payload.timestamp },
          ...state.activityFeed,
        ].slice(0, 20),
      };
    }

    case 'WS_ANOMALY_DETECTED':
      return {
        ...state,
        anomalies: [action.payload, ...state.anomalies],
      };

    case 'WS_ANOMALY_RESOLVED':
      return {
        ...state,
        anomalies: state.anomalies.map(a =>
          a.anomaly_id === action.payload.anomaly_id
            ? { ...a, resolved: true }
            : a
        ),
      };

    case 'SET_ANOMALIES':
      return { ...state, anomalies: action.payload };

    default:
      return state;
  }
}

export function AppProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, initialState);

  const handleWsMessage = useCallback((msg) => {
    switch (msg.type) {
      case 'CHECKIN_EVENT':  dispatch({ type: 'WS_CHECKIN',          payload: msg }); break;
      case 'CHECKOUT_EVENT': dispatch({ type: 'WS_CHECKOUT',         payload: msg }); break;
      case 'PAYMENT_EVENT':  dispatch({ type: 'WS_PAYMENT',          payload: msg }); break;
      case 'ANOMALY_DETECTED': dispatch({ type: 'WS_ANOMALY_DETECTED', payload: msg }); break;
      case 'ANOMALY_RESOLVED': dispatch({ type: 'WS_ANOMALY_RESOLVED', payload: msg }); break;
      default: break;
    }
  }, []);

  return (
    <AppContext.Provider value={{ state, dispatch, handleWsMessage }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  return useContext(AppContext);
}