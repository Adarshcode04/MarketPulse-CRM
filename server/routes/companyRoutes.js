import { Router } from 'express';
import {
  createCompany,
  deleteCompany,
  getCompanies,
  getCompanyById,
  recalculateCompanyIntent,
  updateCompany,
} from '../controllers/companyController.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';

const router = Router();

// All company endpoints require authentication
router.use(authenticate);

router.get('/', getCompanies);
router.get('/:id', getCompanyById);

router.post(
  '/',
  authorize('Admin', 'Sales Manager', 'Marketing Manager', 'Sales Representative'),
  createCompany
);

router.put(
  '/:id',
  authorize('Admin', 'Sales Manager', 'Marketing Manager', 'Sales Representative'),
  updateCompany
);

router.post(
  '/:id/recalculate-intent',
  authorize('Admin', 'Sales Manager', 'Marketing Manager', 'Sales Representative'),
  recalculateCompanyIntent
);

router.delete('/:id', authorize('Admin', 'Sales Manager'), deleteCompany);

export default router;
