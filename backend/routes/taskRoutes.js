import { Router } from 'express';
import {
  createTask,
  deleteTask,
  getTaskById,
  getTasks,
  updateTask,
  updateTaskStatus,
} from '../controllers/taskController.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';

const router = Router();

// All task endpoints require authentication
router.use(authenticate);

router.get('/', getTasks);
router.get('/:id', getTaskById);

router.post(
  '/',
  authorize('Admin', 'Sales Manager', 'Marketing Manager', 'Sales Representative'),
  createTask
);

router.put(
  '/:id',
  authorize('Admin', 'Sales Manager', 'Marketing Manager', 'Sales Representative'),
  updateTask
);

router.patch(
  '/:id/status',
  authorize('Admin', 'Sales Manager', 'Marketing Manager', 'Sales Representative'),
  updateTaskStatus
);

router.delete('/:id', authorize('Admin', 'Sales Manager'), deleteTask);

export default router;
