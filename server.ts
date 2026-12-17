import http from 'node:http';
import path from 'node:path';
import express from 'express';
import { WebSocketServer } from 'ws';
import { PartyRoomManager } from './src/server/partyRoomManager';

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  const server = http.createServer(app);
  const roomManager = new PartyRoomManager();

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, rooms: roomManager.getPublicRoomSummaries().length });
  });

  app.get('/api/party/rooms', (_req, res) => {
    res.json({ rooms: roomManager.getPublicRoomSummaries() });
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
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`CHITRAM server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start CHITRAM server:', err);
  process.exit(1);
});
