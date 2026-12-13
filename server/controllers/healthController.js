import { getDatabaseStatus } from '../config/db.js';
import env from '../config/env.js';

/**
 * GET /api/health
 * Returns API uptime, environment, and live MongoDB connection status.
 * Infrastructure host/database names are omitted in production.
 */
export function getHealth(_req, res) {
  const db = getDatabaseStatus();
  const isHealthy = db.readyState === 1;

  res.status(isHealthy ? 200 : 503).json({
    success: isHealthy,
    status: isHealthy ? 'ok' : 'degraded',
    service: 'marketpulse-backend',
    environment: env.nodeEnv,
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.round(process.uptime()),
    database: {
      status: db.state,
      ...(env.nodeEnv !== 'production' ? { host: db.host, name: db.name } : {}),
    },
  });
}
