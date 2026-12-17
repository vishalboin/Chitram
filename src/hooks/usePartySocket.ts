import { useCallback, useEffect, useRef, useState } from 'react';
import { LocalPartySession } from '../engine/localPartySession';
import {
  ClientToServerMessage,
  PartyRoomState,
  PublicRoomSummary,
  ServerToClientMessage,
} from '../types/party';

export type PartyTransportState = 'connecting' | 'ws' | 'http' | 'offline';

export function usePartySocket() {
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);
  const fallbackTimerRef = useRef<number | null>(null);
  const httpAbortRef = useRef<AbortController | null>(null);
  const httpClientIdRef = useRef<string | null>(null);
  const localSessionRef = useRef<LocalPartySession | null>(null);
  const unmountedRef = useRef(false);
  const transportRef = useRef<PartyTransportState>('connecting');

  const [transport, setTransport] = useState<PartyTransportState>('connecting');
  const [myPlayerId, setMyPlayerId] = useState<string | null>(null);
  const [roomState, setRoomState] = useState<PartyRoomState | null>(null);
  const [publicRooms, setPublicRooms] = useState<PublicRoomSummary[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [rejection, setRejection] = useState<{
    key: number;
    reason: string;
    isTrap: boolean;
  } | null>(null);

  const connected = transport === 'ws' || transport === 'http';

  const setTransportSync = useCallback((next: PartyTransportState) => {
    transportRef.current = next;
    if (!unmountedRef.current) {
      setTransport(next);
    }
  }, []);

  const handleServerMessage = useCallback((msg: ServerToClientMessage) => {
    if (unmountedRef.current) return;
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
  }, []);

  const clearTimers = useCallback(() => {
    if (reconnectTimerRef.current !== null) {
      window.clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }
    if (fallbackTimerRef.current !== null) {
      window.clearTimeout(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }
  }, []);

  const stopHttpTransport = useCallback(() => {
    httpAbortRef.current?.abort();
    httpAbortRef.current = null;
    httpClientIdRef.current = null;
  }, []);

  const startHttpTransport = useCallback(async () => {
    if (unmountedRef.current) return;
    if (transportRef.current === 'ws' || transportRef.current === 'http') return;
    if (httpAbortRef.current) return;

    const ac = new AbortController();
    httpAbortRef.current = ac;

    try {
      const res = await fetch('/api/party/session', {
        method: 'POST',
        credentials: 'same-origin',
        cache: 'no-store',
        signal: ac.signal,
      });
      if (!res.ok) {
        throw new Error(`HTTP session failed (${res.status})`);
      }
      const data = (await res.json()) as {
        clientId?: string;
        events?: ServerToClientMessage[];
      };
      if (unmountedRef.current || ac.signal.aborted) return;
      if (!data.clientId) {
        throw new Error('Missing clientId');
      }

      // Close stale connecting WebSocket if HTTP fallback won the race
      if (wsRef.current && wsRef.current.readyState !== 1) {
        try {
          wsRef.current.onopen = null;
          wsRef.current.onmessage = null;
          wsRef.current.onerror = null;
          wsRef.current.onclose = null;
          wsRef.current.close();
        } catch {
          // ignore
        }
        wsRef.current = null;
      }

      httpClientIdRef.current = data.clientId;
      setTransportSync('http');
      setErrorMessage(null);
      if (Array.isArray(data.events)) {
        for (const ev of data.events) {
          handleServerMessage(ev);
        }
      }

      let failures = 0;
      while (!unmountedRef.current && !ac.signal.aborted && httpClientIdRef.current) {
        try {
          const cid = httpClientIdRef.current;
          const pollRes = await fetch(
            `/api/party/poll?clientId=${encodeURIComponent(cid)}`,
            {
              credentials: 'same-origin',
              cache: 'no-store',
              signal: ac.signal,
            }
          );

          if (pollRes.status === 404) {
            // Re-establish HTTP session seamlessly
            httpClientIdRef.current = null;
            httpAbortRef.current = null;
            setTransportSync('connecting');
            void startHttpTransport();
            return;
          }
          if (!pollRes.ok) {
            throw new Error(`Poll failed (${pollRes.status})`);
          }

          failures = 0;
          const pollData = (await pollRes.json()) as { events?: ServerToClientMessage[] };
          if (Array.isArray(pollData.events)) {
            for (const ev of pollData.events) {
              handleServerMessage(ev);
            }
          }
        } catch (err) {
          if (ac.signal.aborted || unmountedRef.current) return;
          failures += 1;
          if (failures >= 3) {
            setTransportSync('offline');
          }
          await new Promise((r) => window.setTimeout(r, Math.min(2500, 500 * failures)));
        }
      }
    } catch {
      if (ac.signal.aborted || unmountedRef.current) return;
      httpAbortRef.current = null;
      httpClientIdRef.current = null;
      setTransportSync('offline');
      reconnectTimerRef.current = window.setTimeout(() => {
        if (!unmountedRef.current && transportRef.current === 'offline') {
          void startHttpTransport();
        }
      }, 2500);
    }
  }, [handleServerMessage, setTransportSync]);

  const connectWebSocket = useCallback(() => {
    if (typeof window === 'undefined' || unmountedRef.current) return;
    if (transportRef.current === 'http') return;
    if (wsRef.current && wsRef.current.readyState <= 1) return;

    clearTimers();

    // If WebSocket handshake stalls (e.g. strict iframe/proxy/Safari), fall back fast to HTTP long-poll
    fallbackTimerRef.current = window.setTimeout(() => {
      if (!unmountedRef.current && transportRef.current !== 'ws') {
        void startHttpTransport();
      }
    }, 700);

    try {
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${proto}//${window.location.host}/ws/party`);
      wsRef.current = ws;

      ws.onopen = () => {
        if (unmountedRef.current) {
          ws.close();
          return;
        }
        clearTimers();
        stopHttpTransport();
        setTransportSync('ws');
        setErrorMessage(null);
      };

      ws.onmessage = (ev) => {
        let msg: ServerToClientMessage;
        try {
          msg = JSON.parse(String(ev.data)) as ServerToClientMessage;
        } catch {
          return;
        }
        handleServerMessage(msg);
      };

      ws.onerror = () => {
        // Immediate fallback if WS fails during initial handshake
        if (transportRef.current !== 'ws' && !unmountedRef.current) {
          clearTimers();
          void startHttpTransport();
        }
      };

      ws.onclose = () => {
        wsRef.current = null;
        if (unmountedRef.current) return;
        const wasWs = transportRef.current === 'ws';
        if (wasWs) {
          setTransportSync('connecting');
          reconnectTimerRef.current = window.setTimeout(() => {
            void startHttpTransport();
          }, 300);
        } else {
          clearTimers();
          void startHttpTransport();
        }
      };
    } catch {
      clearTimers();
      void startHttpTransport();
    }
  }, [clearTimers, handleServerMessage, setTransportSync, startHttpTransport, stopHttpTransport]);

  useEffect(() => {
    unmountedRef.current = false;
    connectWebSocket();

    return () => {
      unmountedRef.current = true;
      clearTimers();
      if (httpClientIdRef.current && typeof navigator !== 'undefined' && navigator.sendBeacon) {
        try {
          const blob = new Blob(
            [JSON.stringify({ clientId: httpClientIdRef.current })],
            { type: 'application/json' }
          );
          navigator.sendBeacon('/api/party/leave', blob);
        } catch {
          // ignore
        }
      }
      stopHttpTransport();
      if (wsRef.current) {
        try {
          wsRef.current.close();
        } catch {
          // ignore
        }
        wsRef.current = null;
      }
      localSessionRef.current?.dispose();
      localSessionRef.current = null;
    };
  }, [clearTimers, connectWebSocket, stopHttpTransport]);

  const startLocalBotsMatch = useCallback(
    (msg: Extract<ClientToServerMessage, { type: 'room:quickplay' }>) => {
      localSessionRef.current?.dispose();
      const session = new LocalPartySession(handleServerMessage);
      localSessionRef.current = session;
      setMyPlayerId(session.playerId);
      setErrorMessage(null);
      session.startBotsMatch({
        playerName: msg.playerName,
        avatarId: msg.avatarId,
        maxPlayers: msg.maxPlayers,
        propTheme: msg.propTheme,
      });
    },
    [handleServerMessage]
  );

  const send = useCallback(
    (msg: ClientToServerMessage) => {
      // If a local-bots room is active, keep routing in-game messages locally
      if (localSessionRef.current) {
        if (msg.type === 'room:leave') {
          localSessionRef.current.dispose();
          localSessionRef.current = null;
          setRoomState(null);
          return;
        }
        if (
          msg.type === 'game:typing' ||
          msg.type === 'game:submit' ||
          msg.type === 'game:play-again'
        ) {
          localSessionRef.current.handleClientMessage(msg);
          return;
        }
      }

      // Play vs Bots must ALWAYS launch cleanly even if server transport is offline/connecting
      if (msg.type === 'room:quickplay' && msg.soloWithBots) {
        const wsOpen = transportRef.current === 'ws' && wsRef.current?.readyState === 1;
        const httpReady = transportRef.current === 'http' && Boolean(httpClientIdRef.current);
        if (!wsOpen && !httpReady) {
          startLocalBotsMatch(msg);
          return;
        }
      }

      if (transportRef.current === 'ws' && wsRef.current && wsRef.current.readyState === 1) {
        wsRef.current.send(JSON.stringify(msg));
        return;
      }

      if (transportRef.current === 'http' && httpClientIdRef.current) {
        const clientId = httpClientIdRef.current;
        void fetch('/api/party/message', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'same-origin',
          cache: 'no-store',
          body: JSON.stringify({ clientId, message: msg }),
        })
          .then(async (res) => {
            if (res.status === 404) {
              httpClientIdRef.current = null;
              stopHttpTransport();
              setTransportSync('connecting');
              void startHttpTransport();
              return;
            }
            if (!res.ok) return;
            const data = (await res.json()) as { events?: ServerToClientMessage[] };
            if (Array.isArray(data.events)) {
              for (const ev of data.events) {
                handleServerMessage(ev);
              }
            }
          })
          .catch(() => {
            // Poll loop will detect disconnect / recover
          });
      }
    },
    [handleServerMessage, setTransportSync, startHttpTransport, startLocalBotsMatch, stopHttpTransport]
  );

  const clearRoomState = useCallback(() => {
    localSessionRef.current?.dispose();
    localSessionRef.current = null;
    setRoomState(null);
    setRejection(null);
    setErrorMessage(null);
  }, []);

  return {
    connected,
    transport,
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
