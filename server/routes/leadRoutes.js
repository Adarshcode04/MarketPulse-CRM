import { Router } from 'express';
import {
  createLead,
  deleteLead,
  getLeadById,
  getLeads,
  updateLead,
} from '../controllers/leadController.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';

const router = Router();

// All lead endpoints require authentication
router.use(authenticate);

router.get('/', getLeads);
router.get('/:id', getLeadById);

router.post(
  '/',
  authorize('Admin', 'Sales Manager', 'Marketing Manager', 'Sales Representative'),
  createLead
);

router.put(
  '/:id',
  authorize('Admin', 'Sales Manager', 'Marketing Manager', 'Sales Representative'),
  updateLead
);

router.delete('/:id', authorize('Admin', 'Sales Manager'), deleteLead);

export default router;
