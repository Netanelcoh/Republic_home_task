import WebSocket from 'ws';
import { v4 as uuidv4 } from 'uuid';
import { createToken, revokeToken } from './auth';
import { applyUpdate, getSnapshot, OrderBookSnapshot } from './orderbook';

const WS_URL = 'wss://gw-client-api-ws.uat.inx.co';
const MARKET = 'BTC-USD';
const DEPTH = 20;
const RECONNECT_DELAY_MS = 3000;

type UpdateListener = (snapshot: OrderBookSnapshot) => void;

const listeners = new Set<UpdateListener>();

export function onUpdate(fn: UpdateListener): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function broadcast(): void {
  if (listeners.size === 0) return;
  const snapshot = getSnapshot(DEPTH);
  listeners.forEach((fn) => fn(snapshot));
}

let ws: WebSocket | null = null;
let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

export async function startClient(apiKeyId: string, apiSecret: string): Promise<void> {
  if (reconnectTimer) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }
  let token: string;
  try {
    await revokeToken(apiKeyId, apiSecret);
    token = await createToken(apiKeyId, apiSecret);
  } catch (err) {
    console.error('[INX] Auth failed:', err);
    scheduleReconnect(apiKeyId, apiSecret);
    return;
  }

  console.log('[INX] Connecting to WebSocket...');
  ws = new WebSocket(WS_URL, {
    headers: {
      authorization: token,
      apiKey: apiKeyId,
    },
  });


  ws.on('open', () => {
    console.log('[INX] Connected. Subscribing to', MARKET, 'order book...');
    ws!.send(
      JSON.stringify({
        event: 'orderBook/subscribeOrderBook',
        data: {
          marketName: MARKET,
          depth: DEPTH,
          clientRequestId: uuidv4(),
        },
      })
    );
  });

  ws.on('message', (raw: WebSocket.RawData) => {
    const msg = raw.toString();

    if (msg === 'ping') {
      ws!.send('pong');
      return;
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(msg);
    } catch {
      return;
    }

    const data = parsed as Record<string, unknown>;

    if (data.event === 'ORDER_BOOK') {
      console.log(data);
      const buy = data.buy as Array<{ price: number; amount: number }> | undefined;
      const sell = data.sell as Array<{ price: number; amount: number }> | undefined;
      if (buy) applyUpdate('buy', buy);
      if (sell) applyUpdate('sell', sell);
      broadcast();
    }
  });

  ws.on('error', (err) => {
    console.error('[INX] WebSocket error:', err.message);
  });

  ws.on('close', (code, reason) => {
    console.warn(`[INX] WebSocket closed (${code}): ${reason.toString()}. Reconnecting...`);
    scheduleReconnect(apiKeyId, apiSecret);
  });
}

function scheduleReconnect(apiKeyId: string, apiSecret: string): void {
  reconnectTimer = setTimeout(() => startClient(apiKeyId, apiSecret), RECONNECT_DELAY_MS);
}
