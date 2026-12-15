import crypto from 'node:crypto';

const SENSITIVE_KEY_PATTERN =
  /^(password|currentpassword|newpassword|confirmpassword|resettoken|token|jwt|authorization|cookie|set-cookie|apikey|geminiapikey|smtppass|smtpuser|cloudinaryapisecret|cloudinaryapikey|mongouri|jwtsecret|secret)$/i;

export function createRequestId() {
  return crypto.randomUUID();
}

export function redactString(value) {
  return String(value ?? '')
    .replace(/mongodb(\+srv)?:\/\/[^\s'"]+/gi, '[REDACTED_URI]')
    .replace(/Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi, 'Bearer [REDACTED]')
    .replace(/\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/g, '[REDACTED_JWT]')
    .replace(/\bAIza[0-9A-Za-z_-]{10,}\b/g, '[REDACTED_API_KEY]');
}

export function redactSensitive(value, depth = 0) {
  if (value === null || value === undefined) {
    return value;
  }
  if (typeof value === 'string') {
    return redactString(value);
  }
  if (typeof value !== 'object') {
    return value;
  }
  if (depth >= 4) {
    return '[TRUNCATED]';
  }
  if (Array.isArray(value)) {
    return value.map((item) => redactSensitive(item, depth + 1));
  }

  const sanitized = {};
  for (const [key, entry] of Object.entries(value)) {
    if (SENSITIVE_KEY_PATTERN.test(key)) {
      sanitized[key] = '[REDACTED]';
    } else {
      sanitized[key] = redactSensitive(entry, depth + 1);
    }
  }
  return sanitized;
}

export function formatLogEntry(level, message, meta) {
  const timestamp = new Date().toISOString();
  const safeMessage = redactString(message);
  if (meta && typeof meta === 'object' && Object.keys(meta).length > 0) {
    return `${timestamp} [${level}] ${safeMessage} ${JSON.stringify(redactSensitive(meta))}`;
  }
  return `${timestamp} [${level}] ${safeMessage}`;
}

export const logger = {
  info(message, meta) {
    console.log(formatLogEntry('INFO', message, meta));
  },
  warn(message, meta) {
    console.warn(formatLogEntry('WARN', message, meta));
  },
  error(message, meta) {
    console.error(formatLogEntry('ERROR', message, meta));
  },
};

export default logger;
