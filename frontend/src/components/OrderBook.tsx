import { useOrderBook } from '../hooks/useOrderBook';
import OrderBookSide from './OrderBookSide';
import './OrderBook.css';

export default function OrderBook() {
  const { data, connected } = useOrderBook();

  return (
    <div className="ob-container">
      <div className="ob-header">
        <h1 className="ob-title">BTC / USD Order Book</h1>
        <span className={`ob-status ${connected ? 'ob-status--live' : 'ob-status--offline'}`}>
          {connected ? '● LIVE' : '○ Connecting…'}
        </span>
      </div>

      <div className="ob-columns">
        <div className="ob-column">
          <div className="ob-column-label ob-column-label--bid">Bids</div>
          <OrderBookSide levels={data.bids} side="bid" />
        </div>

        <div className="ob-divider" />

        <div className="ob-column">
          <div className="ob-column-label ob-column-label--ask">Asks</div>
          <OrderBookSide levels={data.asks} side="ask" />
        </div>
      </div>

      {data.bids.length > 0 && data.asks.length > 0 && (
        <div className="ob-spread">
          Spread:{' '}
          <span className="ob-spread__value">
            ${(data.asks[0].price - data.bids[0].price).toFixed(2)}
          </span>
          &nbsp;&nbsp;Mid:{' '}
          <span className="ob-spread__value">
            ${((data.bids[0].price + data.asks[0].price) / 2).toFixed(2)}
          </span>
        </div>
      )}
    </div>
  );
}
