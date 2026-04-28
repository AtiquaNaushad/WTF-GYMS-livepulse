import { useEffect, useRef, useState } from 'react';

export function useWebSocket(onMessage) {
  const ws = useRef(null);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    function connect() {
    const wsUrl = window.location.hostname === 'localhost' 
  ? 'ws://localhost:3001' 
  : `ws://${window.location.hostname}:3001`;
const socket = new WebSocket(wsUrl);

      socket.onopen = () => {
        console.log('WebSocket connected');
        setConnected(true);
      };

      socket.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          onMessage(data);
        } catch (e) {
          console.error('WS parse error', e);
        }
      };

      socket.onclose = () => {
        setConnected(false);
        console.log('WS disconnected, retrying in 3s...');
        setTimeout(connect, 3000); // auto-reconnect
      };

      socket.onerror = (err) => {
        console.error('WS error', err);
        socket.close();
      };

      ws.current = socket;
    }

    connect();
    return () => ws.current?.close();
  }, []);

  return connected;
}