import 'dotenv/config';
import path from 'path';
import express, { Request, Response } from 'express';
import cors from 'cors';
import { startClient, stopClient, onUpdate, DEPTH } from './inxClient';
import { getSnapshot } from './orderbook';
import statsRouter from './routes/stats';

if (!process.env.API_KEY_ID || !process.env.API_SECRET) {
  console.error('Missing API_KEY_ID or API_SECRET in environment. Copy .env.example to .env and fill in your credentials.');
  process.exit(1);
}

const PORT = process.env.PORT ? parseInt(process.env.PORT) : 3001;

const app = express();
app.use(cors());
app.use(express.json());

app.get('/api/orderbook/stream', (req: Request, res: Response) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  res.write(`data: ${JSON.stringify(getSnapshot(DEPTH))}\n\n`);

  const unsubscribe = onUpdate((snapshot) => {
    res.write(`data: ${JSON.stringify(snapshot)}\n\n`);
  });

  req.on('close', unsubscribe);
});

app.use('/api/orderbook/stats', statsRouter);

const publicDir = path.join(__dirname, '..', 'public');
app.use(express.static(publicDir));
app.get('*', (_req, res) => {
  res.sendFile(path.join(publicDir, 'index.html'));
});

const server = app.listen(PORT, () => {
  console.log(`[server] Listening on http://localhost:${PORT}`);
  startClient();
});

function shutdown() {
  console.log('[server] Shutting down...');
  stopClient();
  server.close(() => process.exit(0));
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
