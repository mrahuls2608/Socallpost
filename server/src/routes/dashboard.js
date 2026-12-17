import { Router } from 'express';
import { getDashboard } from '../services/dashboard.js';

const router = Router();

router.get('/', async (req, res) => {
  res.json(await getDashboard(req.userId));
});

export default router;
