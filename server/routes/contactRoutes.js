import { Router } from 'express';
import {
  createContact,
  deleteContact,
  getContactById,
  getContacts,
  updateContact,
} from '../controllers/contactController.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';

const router = Router();

// All contact endpoints require authentication
router.use(authenticate);

router.get('/', getContacts);
router.get('/:id', getContactById);

router.post(
  '/',
  authorize('Admin', 'Sales Manager', 'Marketing Manager', 'Sales Representative'),
  createContact
);

router.put(
  '/:id',
  authorize('Admin', 'Sales Manager', 'Marketing Manager', 'Sales Representative'),
  updateContact
);

router.delete('/:id', authorize('Admin', 'Sales Manager'), deleteContact);

export default router;
