# INX BTC/USD Order Book

A real-time BTC/USD order book built with a Node.js/TypeScript backend and a React frontend. The backend connects to the INX WebSocket API, maintains an in-memory order book, and streams updates to the browser via Server-Sent Events. In production the backend also serves the compiled frontend — a single process on a single port.

---

## Running with Docker (recommended)

### Prerequisites

- Docker and Docker Compose
- INX API credentials

### Steps

```bash
cp backend/.env.example backend/.env
# Edit backend/.env and fill in API_KEY_ID and API_SECRET

docker compose up --build
```

Open `http://localhost:3001` in your browser. To stop: `docker compose down`.

---

## Running Locally (development)

### Prerequisites

- Node.js 18+
- INX API credentials (`API_KEY_ID` and `API_SECRET`)

### 1. Configure the backend

```bash
cd backend
cp .env.example .env
```

Edit `.env` and fill in your credentials:

```
API_KEY_ID=your-api-key-uuid-here
API_SECRET=your-api-secret-here
PORT=3001
```

### 2. Start the backend

```bash
cd backend
npm install
npm run dev
```

The server starts on `http://localhost:3001`. You should see:

```
[server] Listening on http://localhost:3001
[INX] Connecting to WebSocket...
[INX] Connected. Subscribing to BTC-USD order book...
```

### 3. Start the frontend

In a separate terminal:

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser. The order book will appear as soon as the backend receives its first snapshot from INX.

### API endpoints

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/orderbook/stream` | SSE stream of live order book snapshots |
| `GET` | `/api/orderbook/stats` | JSON: `{ spread, midPrice }` |

---

## How WebSocket Delta Updates Are Handled

The INX WebSocket sends two kinds of messages: `ping` and `ORDER_BOOK`;
`ping` - keep the connection alive. The system expects a `pong` message as a response from the user,

`ORDER_BOOK` - contains order book data and send two types of messages:
- **Snapshot** — the initial full state of the book (all price levels) successful subscription.
- **Delta** — incremental updates where each entry is either a price level change or a removal (amount = 0).
Both are handled by the same `applyUpdate` function in [`backend/src/orderbook.ts`](backend/src/orderbook.ts):

```
amount > 0  →  set map[price] = amount
amount === 0 →  delete map[price]
```

The book is stored in two plain objects (`bids`, `asks`) keyed by price string. This makes O(1) updates and removals without any sorting on write. Sorted slices are only computed on read (`getTopBids` / `getTopAsks`), which keeps each delta application cheap.

After every delta the backend calls `broadcast()`, which serialises the top-20 levels into a snapshot and pushes it to every connected SSE client via `/api/orderbook/stream`. The backend also responds to INX `ping` frames with `pong` to keep the connection alive, and reconnects automatically with exponential back-off (3 s → 60 s cap) if the socket drops.

---

## How UI Performance Is Optimised

Frequent WebSocket deltas can arrive faster than the browser can paint, causing redundant renders and visible flickering. Three techniques eliminate this:

### 1. `requestAnimationFrame` batching (`useOrderBook` hook)

Rather than calling `setData` on every incoming SSE message, the hook stores the latest payload in a ref (`pendingRef`) and schedules a single `requestAnimationFrame`. If several messages arrive in one frame only the last one is applied — the intermediate states are discarded and never rendered.

```ts
es.onmessage = (e) => {
  pendingRef.current = parse(e.data);
  if (rafRef.current === null) {
    rafRef.current = requestAnimationFrame(() => {
      setData(pendingRef.current!);
      rafRef.current = null;
    });
  }
};
```

This caps React re-renders to the browser's refresh rate (~60 fps) regardless of how fast updates arrive.

### 2. `React.memo` on `OrderBookSide`

`OrderBookSide` is wrapped in `memo`. When the bids array reference changes but the asks array is identical (or vice versa), only the affected side re-renders. Without this, every update would re-render both columns even when only one changed.

### 3. Slicing at the boundary, not in the render

The hook slices `raw.bids/asks` to 10 levels before storing them in state. This keeps the state object small and means the memoisation comparison is O(10) rather than O(depth).
