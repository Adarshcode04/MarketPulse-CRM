import { Router } from 'express';
import {
  changePassword,
  createUser,
  deleteUser,
  getUserById,
  getUsers,
  updateUser,
} from '../controllers/userController.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';

const router = Router();

// Authenticated users can update their own password
router.put('/change-password', authenticate, changePassword);

// All User Management endpoints require Admin authentication
router.use(authenticate, authorize('Admin'));

router.get('/', getUsers);
router.post('/', createUser);
router.get('/:id', getUserById);
router.put('/:id', updateUser);
router.delete('/:id', deleteUser);

export default router;
