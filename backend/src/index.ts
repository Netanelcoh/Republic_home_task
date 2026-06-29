import 'dotenv/config';
import express, { Request, Response } from 'express';
import cors from 'cors';
import { startClient, onUpdate } from './inxClient';
import { getSnapshot } from './orderbook';
import statsRouter from './routes/stats';

const PORT = process.env.PORT ? parseInt(process.env.PORT) : 3001;
const API_KEY_ID = process.env.API_KEY_ID ?? '';
const API_SECRET = process.env.API_SECRET ?? '';

if (!API_KEY_ID || !API_SECRET) {
  console.error('Missing API_KEY_ID or API_SECRET in environment. Copy .env.example to .env and fill in your credentials.');
  process.exit(1);
}

const app = express();
app.use(cors());
app.use(express.json());

// SSE: stream order book updates to frontend
app.get('/api/orderbook/stream', (req: Request, res: Response) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  // Send current snapshot immediately on connect
  const initial = getSnapshot(20);
  res.write(`data: ${JSON.stringify(initial)}\n\n`);

  const unsubscribe = onUpdate((snapshot) => {
    res.write(`data: ${JSON.stringify(snapshot)}\n\n`);
  });

  req.on('close', unsubscribe);
});

app.use('/api/orderbook/stats', statsRouter);

app.listen(PORT, () => {
  console.log(`[server] Listening on http://localhost:${PORT}`);
  startClient(API_KEY_ID, API_SECRET);
});
