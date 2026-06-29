import { useEffect, useRef, useState } from 'react';

export interface Level {
  price: number;
  amount: number;
  total: number;
}

export interface OrderBookData {
  bids: Level[];
  asks: Level[];
}

const DISPLAY_LEVELS = 10;

export function useOrderBook() {
  const [data, setData] = useState<OrderBookData>({ bids: [], asks: [] });
  const [connected, setConnected] = useState(false);
  const esRef = useRef<EventSource | null>(null);
  const pendingRef = useRef<OrderBookData | null>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const es = new EventSource('/api/orderbook/stream');
    esRef.current = es;

    es.onopen = () => setConnected(true);

    es.onmessage = (e) => {
      const raw: OrderBookData = JSON.parse(e.data);
      pendingRef.current = {
        bids: raw.bids.slice(0, DISPLAY_LEVELS),
        asks: raw.asks.slice(0, DISPLAY_LEVELS),
      };

      if (rafRef.current === null) {
        rafRef.current = requestAnimationFrame(() => {
          if (pendingRef.current) setData(pendingRef.current);
          rafRef.current = null;
        });
      }
    };

    es.onerror = () => setConnected(false);

    return () => {
      es.close();
      esRef.current = null;
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  return { data, connected };
}
