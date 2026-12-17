import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ClientToServerMessage,
  PartyRoomState,
  PublicRoomSummary,
  ServerToClientMessage,
} from '../types/party';

export function usePartySocket() {
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);
  const shouldConnectRef = useRef(true);

  const [connected, setConnected] = useState(false);
  const [myPlayerId, setMyPlayerId] = useState<string | null>(null);
  const [roomState, setRoomState] = useState<PartyRoomState | null>(null);
  const [publicRooms, setPublicRooms] = useState<PublicRoomSummary[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [rejection, setRejection] = useState<{
    key: number;
    reason: string;
    isTrap: boolean;
  } | null>(null);

  const connect = useCallback(() => {
    if (typeof window === 'undefined') return;
    if (wsRef.current && wsRef.current.readyState <= WebSocket.OPEN) return;

    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${proto}//${window.location.host}/ws/party`);
    wsRef.current = ws;

    ws.onopen = () => {
      setConnected(true);
      setErrorMessage(null);
    };

    ws.onmessage = (ev) => {
      let msg: ServerToClientMessage;
      try {
        msg = JSON.parse(String(ev.data)) as ServerToClientMessage;
      } catch {
        return;
      }

      switch (msg.type) {
        case 'session:welcome':
          setMyPlayerId(msg.playerId);
          break;
        case 'rooms:list':
          setPublicRooms(msg.rooms);
          break;
        case 'room:state':
          setRoomState(msg.state);
          setErrorMessage(null);
          break;
        case 'room:error':
          setErrorMessage(msg.message);
          break;
        case 'game:reject':
          setRejection({
            key: Date.now(),
            reason: msg.reason,
            isTrap: msg.isTrap,
          });
          break;
      }
    };

    ws.onclose = () => {
      setConnected(false);
      wsRef.current = null;
      if (shouldConnectRef.current) {
        reconnectTimerRef.current = window.setTimeout(() => {
          connect();
        }, 1200);
      }
    };
  }, []);

  useEffect(() => {
    shouldConnectRef.current = true;
    connect();
    return () => {
      shouldConnectRef.current = false;
      if (reconnectTimerRef.current !== null) {
        window.clearTimeout(reconnectTimerRef.current);
      }
      wsRef.current?.close();
      wsRef.current = null;
    };
  }, [connect]);

  const send = useCallback((msg: ClientToServerMessage) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(msg));
    }
  }, []);

  const clearRoomState = useCallback(() => {
    setRoomState(null);
    setRejection(null);
    setErrorMessage(null);
  }, []);

  return {
    connected,
    myPlayerId,
    roomState,
    publicRooms,
    errorMessage,
    rejection,
    send,
    clearRoomState,
    clearError: () => setErrorMessage(null),
  };
}
