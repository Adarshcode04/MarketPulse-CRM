import { Router } from 'express';
import {
  generateAccountSummary,
  generateCampaignDraft,
  naturalLanguageSearch,
  salesAssistant,
} from '../controllers/aiController.js';
import { authenticate } from '../middleware/authMiddleware.js';
import { createRateLimiter } from '../middleware/rateLimitMiddleware.js';

const router = Router();
const aiRateLimiter = createRateLimiter({ windowMs: 60_000, maxRequests: 20 });

router.use(authenticate);
router.use(aiRateLimiter);

router.post('/account-summary/:companyId', generateAccountSummary);
router.post('/sales-assistant', salesAssistant);
router.post('/search', naturalLanguageSearch);
router.post('/generate-campaign', generateCampaignDraft);

export default router;
