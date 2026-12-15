import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import { verifyToken } from '../utils/token.js';

/**
 * Verifies the Bearer JWT from the Authorization header and attaches
 * the authenticated user document (without password) to req.user.
 */
export async function authenticate(req, _res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return next(new ApiError(401, 'Authentication required. Provide a Bearer token.'));
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return next(new ApiError(401, 'Authentication token is missing.'));
    }

    let decoded;
    try {
      decoded = verifyToken(token);
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        return next(new ApiError(401, 'Session expired. Please sign in again.'));
      }
      return next(new ApiError(401, 'Invalid authentication token.'));
    }

    const user = await User.findById(decoded.id);
    if (!user) {
      return next(new ApiError(401, 'Authenticated user no longer exists.'));
    }

    if (user.status === 'Inactive') {
      return next(new ApiError(403, 'Account is inactive. Contact an administrator.'));
    }

    if (
      user.passwordChangedAt &&
      decoded.iat &&
      decoded.iat * 1000 < new Date(user.passwordChangedAt).getTime() - 1000
    ) {
      return next(
        new ApiError(401, 'Session expired after password change. Please sign in again.')
      );
    }

    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
}

/**
 * Reusable Role-Based Access Control (RBAC) middleware.
 * Usage: router.get('/admin-route', authenticate, authorize('Admin', 'Sales Manager'), handler)
 */
export function authorize(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new ApiError(401, 'Authentication required.'));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new ApiError(403, `Access denied. Required role: ${allowedRoles.join(' or ')}.`)
      );
    }

    next();
  };
}
