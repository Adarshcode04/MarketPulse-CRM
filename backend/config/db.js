import dns from 'node:dns';
import mongoose from 'mongoose';
import env from './env.js';
import logger, { redactString } from '../utils/logger.js';

const registeredConnections = new WeakSet();

function sanitizeMongoErrorText(text) {
  return redactString(text);
}

export function registerDatabaseEventListeners(connection = mongoose.connection) {
  if (!connection || typeof connection.on !== 'function' || registeredConnections.has(connection)) {
    return;
  }
  registeredConnections.add(connection);

  connection.on('connected', () => {
    logger.info('MongoDB connected', {
      host: connection.host || null,
      database: connection.name || null,
    });
  });

  connection.on('disconnected', () => {
    logger.warn('MongoDB disconnected from database');
  });

  connection.on('reconnected', () => {
    logger.info('MongoDB reconnected to database', {
      host: connection.host || null,
      database: connection.name || null,
    });
  });

  connection.on('error', (err) => {
    logger.error('MongoDB connection error', {
      message: sanitizeMongoErrorText(err?.message || 'Unknown database error'),
    });
  });
}

function getServerSelectionDetail(error) {
  if (error?.reason?.servers instanceof Map) {
    for (const [host, desc] of error.reason.servers.entries()) {
      const shardMsg = desc?.error?.message;
      if (shardMsg) {
        return `${host}: ${sanitizeMongoErrorText(shardMsg)}`;
      }
    }
  }
  return sanitizeMongoErrorText(error?.message || 'Unknown server selection error');
}

/**
 * Connect to MongoDB (local instance or MongoDB Atlas) using Mongoose.
 * Registers connection lifecycle listeners for clear diagnostics.
 */
export async function connectDB() {
  if (!env.mongoUri) {
    throw new Error('Cannot connect to MongoDB: MONGO_URI is not configured.');
  }

  // Ensure SRV lookups succeed on Windows when c-ares defaults to 127.0.0.1:53
  if (process.platform === 'win32' && env.mongoUri.startsWith('mongodb+srv://')) {
    dns.setServers(['8.8.8.8', '1.1.1.1']);
  }

  mongoose.set('strictQuery', true);
  registerDatabaseEventListeners(mongoose.connection);

  try {
    const conn = await mongoose.connect(env.mongoUri, {
      serverSelectionTimeoutMS: 12000,
    });

    return conn;
  } catch (error) {
    const msg = error?.message || 'Unknown database connection error';
    if (msg.includes('bad auth') || msg.includes('Authentication failed')) {
      throw new Error(
        'MongoDB authentication failed. Verify the database username, URL-encoded password, and user roles in MONGO_URI.'
      );
    }
    if (msg.includes('querySrv')) {
      throw new Error(
        'MongoDB Atlas DNS SRV lookup failed. Check internet connectivity and cluster hostname.'
      );
    }
    if (error?.name === 'MongooseServerSelectionError' || msg.includes('whitelist')) {
      const detail = getServerSelectionDetail(error);
      throw new Error(
        `Unable to reach MongoDB servers (${detail}). Verify Render outbound IP ranges are in Atlas Network Access, the cluster is active, and outbound port 27017/TLS succeeds.`
      );
    }
    throw new Error(sanitizeMongoErrorText(msg));
  }
}

export function getDatabaseStatus() {
  const states = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };
  const readyState = mongoose.connection.readyState;
  return {
    state: states[readyState] || 'unknown',
    readyState,
    host: mongoose.connection.host || null,
    name: mongoose.connection.name || null,
  };
}
