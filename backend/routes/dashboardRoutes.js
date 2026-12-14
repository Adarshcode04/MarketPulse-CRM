import { Router } from 'express';
import { getDashboardSummary } from '../controllers/dashboardController.js';
import { authenticate } from '../middleware/authMiddleware.js';

const router = Router();

// Protected dashboard summary endpoint for authenticated users
router.get('/summary', authenticate, getDashboardSummary);

export default router;
