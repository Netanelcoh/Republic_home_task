import { Router, Request, Response } from 'express';
import { getStats } from '../orderbook';

const router = Router();

router.get('/', (_req: Request, res: Response) => {
  const stats = getStats();
  if (!stats) {
    res.status(503).json({ error: 'Order book not yet populated' });
    return;
  }
  res.json(stats);
});

export default router;
