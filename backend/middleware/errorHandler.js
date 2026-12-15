import env from '../config/env.js';
import logger from '../utils/logger.js';

/**
 * Centralized Express error-handling middleware.
 * Normalizes Mongoose validation, cast, duplicate-key, and custom ApiError objects.
 */
export function errorHandler(err, req, res, _next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';
  let details = err.details || null;
  let isOperational = Boolean(err.isOperational || (err.statusCode && err.statusCode < 500));

  // Mongoose invalid ObjectId cast error
  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid ${err.path}: ${err.value}`;
    isOperational = true;
  }

  // Mongoose schema validation error
  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = 'Validation failed.';
    details = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    isOperational = true;
  }

  // MongoDB duplicate key error
  if (err.code === 11000) {
    statusCode = 409;
    const duplicateField = Object.keys(err.keyPattern || {})[0] || 'field';
    message = `Duplicate value for ${duplicateField}.`;
    isOperational = true;
  }

  // Malformed JSON request body
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    statusCode = 400;
    message = 'Invalid JSON payload.';
    isOperational = true;
  }

  // Oversized upload / request payload
  if (err.type === 'entity.too.large' || err.status === 413) {
    statusCode = 413;
    message = 'Uploaded file or payload exceeds the maximum allowed size (2 MB).';
    isOperational = true;
  }

  if (statusCode >= 500) {
    logger.error('Unhandled server error', {
      requestId: req?.requestId || null,
      method: req?.method || null,
      route: String(req?.originalUrl || req?.url || '').split('?')[0] || null,
      statusCode,
      errorName: err?.name || 'Error',
      message: err?.message || 'Unknown error',
    });

    if (env.nodeEnv === 'production' && !isOperational) {
      message = 'Internal Server Error';
      details = null;
    }
  }

  const response = {
    success: false,
    message,
    ...(req?.requestId ? { requestId: req.requestId } : {}),
    ...(details ? { details } : {}),
    ...(env.nodeEnv === 'development' && err.stack ? { stack: err.stack } : {}),
  };

  res.status(statusCode).json(response);
}
