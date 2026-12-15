import nodemailer from 'nodemailer';
import env from '../config/env.js';

export function isSmtpConfigured(config = env) {
  return Boolean(
    config?.smtpHost &&
      config?.smtpPort &&
      config?.smtpUser &&
      config?.smtpPass &&
      config?.smtpFrom
  );
}

export function createSmtpTransporter(config = env) {
  return nodemailer.createTransport({
    host: config.smtpHost,
    port: Number(config.smtpPort) || 587,
    secure: Boolean(config.smtpSecure),
    auth: {
      user: config.smtpUser,
      pass: config.smtpPass,
    },
    tls: {
      minVersion: 'TLSv1.2',
    },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
  });
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Send a password-reset email via SMTP.
 * Throws if SMTP is not configured or delivery fails so callers never falsely report success.
 */
export async function sendPasswordResetEmail(
  { to, name, resetUrl, expiresMinutes = 15 },
  { config = env, transportFactory = createSmtpTransporter } = {}
) {
  if (!isSmtpConfigured(config)) {
    const err = new Error('SMTP email service is not configured.');
    err.code = 'SMTP_NOT_CONFIGURED';
    throw err;
  }

  const transporter = transportFactory(config);
  const safeName = escapeHtml(name || 'MarketPulse User');
  const safeUrl = escapeHtml(resetUrl);

  const info = await transporter.sendMail({
    from: config.smtpFrom,
    to,
    subject: 'MarketPulse CRM — Password Reset Request',
    text: [
      `Hello ${name || 'MarketPulse User'},`,
      '',
      'We received a request to reset your MarketPulse CRM password.',
      `Open the link below within ${expiresMinutes} minutes to set a new password:`,
      resetUrl,
      '',
      'If you did not request this reset, you can safely ignore this email.',
    ].join('\n'),
    html: [
      `<p>Hello ${safeName},</p>`,
      '<p>We received a request to reset your MarketPulse CRM password.</p>',
      `<p>This link expires in <strong>${expiresMinutes} minutes</strong> and can only be used once:</p>`,
      `<p><a href="${safeUrl}">Reset your MarketPulse CRM password</a></p>`,
      '<p>If you did not request this reset, you can safely ignore this email.</p>',
    ].join(''),
  });

  if (Array.isArray(info?.rejected) && info.rejected.length > 0) {
    const err = new Error('SMTP server rejected the recipient address.');
    err.code = 'SMTP_DELIVERY_REJECTED';
    throw err;
  }

  return {
    messageId: info?.messageId || null,
    accepted: info?.accepted || [],
  };
}
