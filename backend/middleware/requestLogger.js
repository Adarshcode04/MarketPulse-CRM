import { createRequestId, logger } from '../utils/logger.js';

const SAFE_REQUEST_ID_PATTERN = /^[A-Za-z0-9._-]{4,64}$/;

export function resolveRequestId(req) {
  const incoming = req?.headers?.['x-request-id'];
  if (typeof incoming === 'string' && SAFE_REQUEST_ID_PATTERN.test(incoming.trim())) {
    return incoming.trim();
  }
  return createRequestId();
}

export function requestLogger(req, res, next) {
  const requestId = resolveRequestId(req);
  const startNs = process.hrtime.bigint();

  req.requestId = requestId;
  if (typeof res.setHeader === 'function') {
    res.setHeader('X-Request-Id', requestId);
  }

  res.on('finish', () => {
    const durationMs = Math.round(Number(process.hrtime.bigint() - startNs) / 1e6);
    const route = String(req.originalUrl || req.url || '/').split('?')[0];
    const meta = {
      requestId,
      method: req.method,
      route,
      statusCode: res.statusCode,
      durationMs,
    };

    if (res.statusCode >= 400) {
      logger.warn('HTTP request completed with error status', meta);
    } else {
      logger.info('HTTP request completed', meta);
    }
  });

  next();
}
