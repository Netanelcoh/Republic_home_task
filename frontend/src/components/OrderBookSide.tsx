import { memo } from 'react';
import type { Level } from '../hooks/useOrderBook';
import './OrderBookSide.css';

interface Props {
  levels: Level[];
  side: 'bid' | 'ask';
}

function fmt(n: number, decimals = 2): string {
  const [int, dec] = n.toFixed(decimals).split('.');
  return int.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (dec ? '.' + dec : '');
}

const OrderBookSide = memo(function OrderBookSide({ levels, side }: Props) {
  return (
    <div className={`ob-side ob-side--${side}`}>
      <div className="ob-side__header">
        <span>Price (USD)</span>
        <span>Amount (BTC)</span>
        <span>Total (USD)</span>
      </div>
      <div className="ob-side__rows">
        {levels.map((level) => (
          <div key={level.price} className="ob-row">
            <span className={`ob-row__price ob-row__price--${side}`}>{fmt(level.price)}</span>
            <span className="ob-row__amount">{fmt(level.amount, 6)}</span>
            <span className="ob-row__total">{fmt(level.total)}</span>
          </div>
        ))}
      </div>
    </div>
  );
});

export default OrderBookSide;
