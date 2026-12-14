import env, { validateEnv } from './config/env.js';
import { connectDB } from './config/db.js';
import './models/index.js';
import app from './app.js';

async function startServer() {
  try {
    validateEnv();
    await connectDB();

    const server = app.listen(env.port, () => {
      console.log(
        `[MarketPulse API] Listening on http://localhost:${env.port} (${env.nodeEnv})`
      );
    });

    const shutdown = (signal) => {
      console.log(`[MarketPulse API] ${signal} received. Shutting down gracefully...`);
      server.close(() => {
        process.exit(0);
      });
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (error) {
    console.error(`[MarketPulse API] Startup failed: ${error.message}`);
    process.exit(1);
  }
}

startServer();
