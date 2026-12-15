import express, { Router } from 'express';
import {
  deleteAvatar,
  forgotPassword,
  getProfile,
  login,
  register,
  resetPassword,
  updateProfile,
  uploadAvatar,
} from '../controllers/authController.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';
import { createRateLimiter } from '../middleware/rateLimitMiddleware.js';

const router = Router();
const authRateLimiter = createRateLimiter({
  windowMs: 60_000,
  maxRequests: 30,
  message: 'Too many authentication attempts.',
});

// Public authentication routes
router.post('/register', authRateLimiter, register);
router.post('/login', authRateLimiter, login);
router.post('/forgot-password', authRateLimiter, forgotPassword);
router.post('/reset-password', authRateLimiter, resetPassword);

// Protected authenticated user profile routes
router.get('/me', authenticate, getProfile);
router.put('/me', authenticate, updateProfile);
router.put(
  '/me/avatar',
  authenticate,
  express.raw({ type: '*/*', limit: '2mb' }),
  uploadAvatar
);
router.delete('/me/avatar', authenticate, deleteAvatar);
router.get('/profile', authenticate, getProfile);
router.put('/profile', authenticate, updateProfile);
router.put(
  '/profile/avatar',
  authenticate,
  express.raw({ type: '*/*', limit: '2mb' }),
  uploadAvatar
);
router.delete('/profile/avatar', authenticate, deleteAvatar);

// Reusable RBAC verification route (Admin-only)
router.get('/admin-check', authenticate, authorize('Admin'), (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Admin role access verified.',
    role: req.user.role,
  });
});

export default router;
