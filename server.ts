import http from 'node:http';
import path from 'node:path';
import express from 'express';
import { WebSocketServer } from 'ws';
import { PartyRoomManager } from './src/server/partyRoomManager';

function readCliFlag(flag: string): string | undefined {
  const idx = process.argv.indexOf(flag);
  if (idx !== -1 && idx + 1 < process.argv.length) {
    return process.argv[idx + 1];
  }
  const eqPrefix = `${flag}=`;
  const eqArg = process.argv.find((a) => a.startsWith(eqPrefix));
  return eqArg ? eqArg.slice(eqPrefix.length) : undefined;
}

const PORT = Number(readCliFlag('--port')) || Number(process.env.PORT) || 3000;
const HOST = readCliFlag('--host') || process.env.HOST || '0.0.0.0';
const IS_PROD = process.env.NODE_ENV === 'production';
const DISABLE_HMR = process.env.DISABLE_HMR === 'true';

const NO_HMR_VITE_CLIENT = `
const sheetsMap = new Map();
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  } else {
    style.textContent = content;
  }
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    style.remove();
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  return {
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
    data: {},
  };
}
export function injectQuery(url) { return url; }
export class ErrorOverlay {}
`;

async function startServer() {
  const app = express();
  const server = http.createServer(app);
  const roomManager = new PartyRoomManager();

  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, rooms: roomManager.getPublicRoomSummaries().length });
  });

  app.get('/api/party/rooms', (_req, res) => {
    res.json({ rooms: roomManager.getPublicRoomSummaries() });
  });

  app.post('/api/party/session', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const created = roomManager.createHttpSession();
    res.json(created);
  });

  app.post('/api/party/message', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const clientId = typeof req.body?.clientId === 'string' ? req.body.clientId : '';
    const message = req.body?.message;
    if (!clientId || !roomManager.hasSession(clientId)) {
      res.status(404).json({ ok: false, error: 'session_not_found' });
      return;
    }
    if (!message || typeof message !== 'object') {
      res.status(400).json({ ok: false, error: 'invalid_message' });
      return;
    }
    roomManager.handleMessage(clientId, JSON.stringify(message));
    res.json({ ok: true, events: roomManager.drainImmediate(clientId) });
  });

  app.get('/api/party/poll', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const clientId = typeof req.query.clientId === 'string' ? req.query.clientId : '';
    if (!clientId || !roomManager.hasSession(clientId)) {
      res.status(404).json({ ok: false, error: 'session_not_found' });
      return;
    }
    const ac = new AbortController();
    res.on('close', () => {
      if (!res.writableEnded) {
        ac.abort();
      }
    });
    const events = await roomManager.waitForHttpEvents(clientId, 12_000, ac.signal);
    if (!res.writableEnded) {
      res.json({ ok: true, events });
    }
  });

  app.post('/api/party/leave', (req, res) => {
    const clientId = typeof req.body?.clientId === 'string' ? req.body.clientId : '';
    if (clientId && roomManager.hasSession(clientId)) {
      roomManager.handleDisconnect(clientId);
    }
    res.json({ ok: true });
  });

  const wss = new WebSocketServer({ server, path: '/ws/party' });
  wss.on('connection', (ws) => {
    const clientId = roomManager.handleConnection(ws);
    ws.on('message', (data) => {
      roomManager.handleMessage(clientId, data.toString());
    });
    ws.on('close', () => {
      roomManager.handleDisconnect(clientId);
    });
  });

  if (IS_PROD) {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    if (DISABLE_HMR) {
      app.get('/@vite/client', (_req, res) => {
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache');
        res.send(NO_HMR_VITE_CLIENT);
      });
    }
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        hmr: !DISABLE_HMR,
        ws: DISABLE_HMR ? (false as const) : undefined,
        watch: DISABLE_HMR ? null : undefined,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  server.listen(PORT, HOST, () => {
    console.log(`CHITRAM server listening on http://${HOST}:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start CHITRAM server:', err);
  process.exit(1);
});
