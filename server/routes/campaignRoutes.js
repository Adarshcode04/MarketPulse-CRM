import { Router } from 'express';
import {
  createCampaign,
  deleteCampaign,
  enrollCampaignAccount,
  getCampaignById,
  getCampaigns,
  removeCampaignAccount,
  updateCampaign,
} from '../controllers/campaignController.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';

const router = Router();

// All campaign endpoints require authentication
router.use(authenticate);

router.get('/', getCampaigns);
router.get('/:id', getCampaignById);

router.post('/', authorize('Admin', 'Sales Manager', 'Marketing Manager'), createCampaign);
router.put('/:id', authorize('Admin', 'Sales Manager', 'Marketing Manager'), updateCampaign);
router.delete('/:id', authorize('Admin', 'Sales Manager', 'Marketing Manager'), deleteCampaign);

// CampaignAccounts enrollment endpoints
router.post(
  '/:id/accounts',
  authorize('Admin', 'Sales Manager', 'Marketing Manager'),
  enrollCampaignAccount
);
router.delete(
  '/:id/accounts',
  authorize('Admin', 'Sales Manager', 'Marketing Manager'),
  removeCampaignAccount
);

export default router;
