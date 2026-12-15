import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load variables from server/.env without hardcoding secrets in code
dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

function parseCorsOrigins(rawOrigin) {
  const origins = String(rawOrigin || 'http://localhost:5173')
    .split(',')
    .map((item) => item.trim().replace(/\/+$/, ''))
    .filter(Boolean);
  return origins.length > 0 ? origins : ['http://localhost:5173'];
}

const rawMongoUri = process.env.MONGO_URI || process.env.MONGODB_URI || '';
const rawCorsOrigin = process.env.CORS_ORIGIN || process.env.CLIENT_URL || 'http://localhost:5173';
const corsOrigins = parseCorsOrigins(rawCorsOrigin);

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 5000,
  corsOrigin: corsOrigins[0],
  corsOrigins,
  mongoUri: rawMongoUri,
  jwtSecret: process.env.JWT_SECRET || '',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  bcryptSaltRounds: Number(process.env.BCRYPT_SALT_ROUNDS) || 10,
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  geminiModel: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
  smtpHost: (process.env.SMTP_HOST || '').trim(),
  smtpPort: Number(process.env.SMTP_PORT) || 587,
  smtpSecure:
    String(process.env.SMTP_SECURE || '').toLowerCase() === 'true' ||
    Number(process.env.SMTP_PORT) === 465,
  smtpUser: (process.env.SMTP_USER || '').trim(),
  smtpPass: process.env.SMTP_PASS || '',
  smtpFrom: (process.env.SMTP_FROM || process.env.SMTP_USER || '').trim(),
  passwordResetUrl: (
    process.env.PASSWORD_RESET_URL || 'http://localhost:5173/reset-password'
  )
    .trim()
    .replace(/\/+$/, ''),
  cloudinaryCloudName: (process.env.CLOUDINARY_CLOUD_NAME || '').trim(),
  cloudinaryApiKey: (process.env.CLOUDINARY_API_KEY || '').trim(),
  cloudinaryApiSecret: process.env.CLOUDINARY_API_SECRET || '',
  cloudinaryFolder: (process.env.CLOUDINARY_FOLDER || 'marketpulse/avatars').trim(),
};

/**
 * Validate required environment variables at startup so misconfiguration
 * fails immediately with a clear message.
 */
export function validateEnv() {
  if (!env.mongoUri) {
    throw new Error('MONGO_URI (or MONGODB_URI) is missing. Set it in server/.env (see server/.env.example).');
  }
  if (!env.jwtSecret) {
    throw new Error('JWT_SECRET is missing. Set it in server/.env (see server/.env.example).');
  }
  if (env.nodeEnv === 'production') {
    if (env.jwtSecret === 'replace_with_a_long_random_secret_key') {
      throw new Error('JWT_SECRET cannot use the example placeholder value in production.');
    }
    if (env.jwtSecret.length < 32) {
      throw new Error('JWT_SECRET must be at least 32 characters long in production.');
    }
    const configuredCorsOrigin = String(
      process.env.CORS_ORIGIN || process.env.CLIENT_URL || ''
    ).trim();
    if (!configuredCorsOrigin) {
      throw new Error(
        'CORS_ORIGIN (or CLIENT_URL) is required in production to allow the deployed frontend origin.'
      );
    }
  }
}

export default env;
