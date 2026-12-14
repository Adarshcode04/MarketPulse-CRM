import ApiError from '../utils/ApiError.js';

/**
 * Catches requests to undefined routes and forwards a structured 404 error
 * to the centralized error handler.
 */
export function notFound(req, _res, next) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}
