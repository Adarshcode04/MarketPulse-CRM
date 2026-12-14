import { Router } from 'express';
import { createActivity, getActivities } from '../controllers/activityController.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';

const router = Router();

// All activity endpoints require authentication
router.use(authenticate);

router.get('/', getActivities);

router.post(
  '/',
  authorize('Admin', 'Sales Manager', 'Marketing Manager', 'Sales Representative'),
  createActivity
);

export default router;
