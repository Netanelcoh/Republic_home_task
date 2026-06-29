export interface Level {
  price: number;
  amount: number;
  total: number;
}

export interface OrderBookSnapshot {
  bids: Level[];
  asks: Level[];
}

type PriceMap = Record<string, number>;

const bids: PriceMap = {};
const asks: PriceMap = {};

export function applyUpdate(
  side: 'buy' | 'sell',
  updates: Array<{ price: number; amount: number }>
): void {
  const map = side === 'buy' ? bids : asks;
  for (const { price, amount } of updates) {
    const key = String(price);
    if (amount === 0) {
      delete map[key];
    } else {
      map[key] = amount;
    }
  }
}

function toLevel(price: number, amount: number): Level {
  return { price, amount, total: price * amount };
}

export function getTopBids(n: number): Level[] {
  return Object.keys(bids)
    .map(Number)
    .sort((a, b) => b - a)
    .slice(0, n)
    .map((p) => toLevel(p, bids[String(p)]));
}

export function getTopAsks(n: number): Level[] {
  return Object.keys(asks)
    .map(Number)
    .sort((a, b) => a - b)
    .slice(0, n)
    .map((p) => toLevel(p, asks[String(p)]));
}

export function getStats(): { spread: number; midPrice: number } | null {
  const bidKeys = Object.keys(bids).map(Number);
  const askKeys = Object.keys(asks).map(Number);
  if (bidKeys.length === 0 || askKeys.length === 0) return null;

  const bestBid = Math.max(...bidKeys);
  const bestAsk = Math.min(...askKeys);
  return {
    spread: bestAsk - bestBid,
    midPrice: (bestBid + bestAsk) / 2,
  };
}

export function getSnapshot(depth = 20): OrderBookSnapshot {
  return {
    bids: getTopBids(depth),
    asks: getTopAsks(depth),
  };
}
