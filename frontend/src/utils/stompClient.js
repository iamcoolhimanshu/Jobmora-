import { Client } from '@stomp/stompjs';

// Resolves ws:// or wss:// WebSocket URL from VITE_API_URL (default ws://localhost:8080/ws).
export function resolveWsUrl() {
  const apiBase = import.meta.env.VITE_API_URL || 'http://localhost:8080/api';
  const httpOrigin = apiBase.replace(/\/api\/?$/, '');
  const wsOrigin = httpOrigin.replace(/^http:/i, 'ws:').replace(/^https:/i, 'wss:');
  return `${wsOrigin}/ws`;
}

// Creates a preconfigured STOMP over WebSocket client authenticating with the stored Bearer JWT on CONNECT.
export function createAuthenticatedStompClient({ onConnect, onDisconnect, onStompError }) {
  const token = localStorage.getItem('jobmora_token') || '';

  const client = new Client({
    brokerURL: resolveWsUrl(),
    connectHeaders: token ? { Authorization: `Bearer ${token}` } : {},
    reconnectDelay: 3500,
    heartbeatIncoming: 10000,
    heartbeatOutgoing: 10000,
    onConnect: (frame) => {
      if (onConnect) onConnect(client, frame);
    },
    onWebSocketClose: () => {
      if (onDisconnect) onDisconnect();
    },
    onStompError: (frame) => {
      if (onStompError) onStompError(frame);
    },
  });

  return client;
}
