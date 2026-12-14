import mongoose from 'mongoose';
import ApiError from './ApiError.js';

/**
 * Validate ObjectId query filters and reject non-string operator objects (e.g. {$ne}).
 */
export function parseObjectIdFilter(value, fieldName = 'id') {
  if (typeof value !== 'string') {
    throw new ApiError(400, `Invalid ${fieldName} filter value.`);
  }
  const trimmed = value.trim();
  if (!mongoose.Types.ObjectId.isValid(trimmed)) {
    throw new ApiError(400, `Invalid ${fieldName}: ${trimmed}`);
  }
  return trimmed;
}

/**
 * Escape special regex characters in user-supplied search strings
 * to prevent invalid regex errors or ReDoS.
 */
export function escapeRegex(value = '') {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Parse page and limit query parameters with safe bounds.
 */
export function parsePagination(query = {}, defaultLimit = 10) {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const rawLimit = Number.parseInt(query.limit, 10) || defaultLimit;
  const limit = Math.min(100, Math.max(1, rawLimit));
  const skip = (page - 1) * limit;

  return { page, limit, skip };
}

/**
 * Build consistent pagination metadata matching frontend expectations.
 */
export function buildPaginationMeta(totalItems, page, limit) {
  const totalPages = Math.max(1, Math.ceil(totalItems / limit));
  return {
    totalItems,
    totalPages,
    currentPage: page,
    pageSize: limit,
  };
}
