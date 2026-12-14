import env, { validateEnv } from './config/env.js';
import { connectDB } from './config/db.js';
import './models/index.js';
import app from './app.js';
import logger from './utils/logger.js';

async function startServer() {
  try {
    validateEnv();
    await connectDB();

    const server = app.listen(env.port, () => {
      logger.info('MarketPulse API server listening', {
        port: env.port,
        environment: env.nodeEnv,
      });
    });

    const shutdown = (signal) => {
      logger.info('Shutdown signal received, closing server', { signal });
      server.close(() => {
        process.exit(0);
      });
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (error) {
    logger.error('MarketPulse API startup failed', {
      message: error?.message || 'Unknown startup error',
    });
    process.exit(1);
  }
}

startServer();
