import User, { SELF_REGISTER_ROLES } from '../models/User.js';
import env from '../config/env.js';
import ApiError from '../utils/ApiError.js';
import logger from '../utils/logger.js';
import { generateToken, sanitizeUser } from '../utils/token.js';
import {
  generatePasswordResetToken,
  hashPasswordResetToken,
  RESET_TOKEN_EXPIRY_MS,
} from '../utils/resetToken.js';
import { isSmtpConfigured, sendPasswordResetEmail } from '../services/emailService.js';
import {
  deleteAvatarFromCloudinary,
  isCloudinaryConfigured,
  uploadAvatarToCloudinary,
  validateImageBuffer,
} from '../services/cloudinaryService.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const GENERIC_FORGOT_PASSWORD_MESSAGE =
  'If an active account exists for that email, password reset instructions have been sent.';

/**
 * POST /api/auth/register
 * Registers a new user, hashes password via User model pre-save hook,
 * prevents self-registration as Admin, and returns JWT + safe user profile.
 */
export async function register(req, res, next) {
  try {
    const { name, email, password, role, department, phone, location } = req.body || {};

    if (!name || !String(name).trim()) {
      return next(new ApiError(400, 'Full name is required.'));
    }
    if (!email || !EMAIL_REGEX.test(String(email).trim())) {
      return next(new ApiError(400, 'A valid email address is required.'));
    }
    if (!password || String(password).length < 6) {
      return next(new ApiError(400, 'Password must be at least 6 characters.'));
    }

    const requestedRole = role ? String(role).trim() : 'Sales Representative';
    if (requestedRole === 'Admin') {
      return next(new ApiError(403, 'Self-registration as Admin is not permitted.'));
    }
    if (!SELF_REGISTER_ROLES.includes(requestedRole)) {
      return next(
        new ApiError(
          400,
          `Invalid role. Allowed roles: ${SELF_REGISTER_ROLES.join(', ')}.`
        )
      );
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return next(new ApiError(409, 'An account with this email already exists.'));
    }

    const user = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      password: String(password),
      role: requestedRole,
      department: department ? String(department).trim() : undefined,
      phone: phone ? String(phone).trim() : '',
      location: location ? String(location).trim() : '',
    });

    const token = generateToken(user);

    res.status(201).json({
      success: true,
      message: 'User registered successfully.',
      token,
      user: sanitizeUser(user),
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/auth/login
 * Authenticates an existing user using bcrypt password comparison
 * and returns a signed JWT + safe user profile.
 */
export async function login(req, res, next) {
  try {
    const { email, password } = req.body || {};

    if (!email || !password) {
      return next(new ApiError(400, 'Email and password are required.'));
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail }).select('+password');

    if (!user) {
      return next(new ApiError(401, 'Invalid email or password.'));
    }

    if (user.status === 'Inactive') {
      return next(new ApiError(403, 'Account is inactive. Contact an administrator.'));
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return next(new ApiError(401, 'Invalid email or password.'));
    }

    const token = generateToken(user);

    res.status(200).json({
      success: true,
      message: 'Login successful.',
      token,
      user: sanitizeUser(user),
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/auth/me (and /api/auth/profile)
 * Returns the currently authenticated user's profile without password hash.
 */
export function getProfile(req, res) {
  res.status(200).json({
    success: true,
    user: sanitizeUser(req.user),
  });
}

/**
 * PUT /api/auth/me (and /api/auth/profile)
 * Updates permitted profile fields while blocking unauthorized role or status changes.
 */
export async function updateProfile(req, res, next) {
  try {
    const body = req.body || {};

    if ('role' in body || 'status' in body || 'password' in body) {
      return next(
        new ApiError(403, 'You are not allowed to modify role, status, or password via profile update.')
      );
    }

    const allowedFields = ['name', 'email', 'department', 'phone', 'location'];
    const updates = {};

    for (const field of allowedFields) {
      if (body[field] !== undefined) {
        updates[field] = String(body[field]).trim();
      }
    }

    if (updates.name !== undefined && updates.name.length < 2) {
      return next(new ApiError(400, 'Name must be at least 2 characters.'));
    }

    if (updates.email !== undefined) {
      updates.email = updates.email.toLowerCase();
      if (!EMAIL_REGEX.test(updates.email)) {
        return next(new ApiError(400, 'Please provide a valid email address.'));
      }
      const existing = await User.findOne({
        email: updates.email,
        _id: { $ne: req.user._id },
      });
      if (existing) {
        return next(new ApiError(409, 'Email is already in use by another account.'));
      }
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      { $set: updates },
      { new: true, runValidators: true }
    );

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully.',
      user: sanitizeUser(updatedUser),
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/auth/forgot-password
 * Generates a single-use SHA-256 hashed reset token (15m TTL) and delivers
 * a reset link via SMTP without leaking whether the email exists.
 */
export function createForgotPasswordHandler({
  UserModel = User,
  smtpConfigured = isSmtpConfigured,
  sendResetEmail = sendPasswordResetEmail,
  config = env,
} = {}) {
  return async function forgotPassword(req, res, next) {
    try {
      const { email } = req.body || {};
      if (!email || typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
        return next(new ApiError(400, 'Please provide a valid email address.'));
      }

      if (!smtpConfigured(config)) {
        return next(
          new ApiError(
            503,
            'Password recovery email service is not configured. Contact an administrator.'
          )
        );
      }

      const normalizedEmail = email.trim().toLowerCase();
      const user = await UserModel.findOne({ email: normalizedEmail });

      if (!user || user.status === 'Inactive') {
        return res.status(200).json({
          success: true,
          message: GENERIC_FORGOT_PASSWORD_MESSAGE,
        });
      }

      const { rawToken, tokenHash, expiresAt } = generatePasswordResetToken(RESET_TOKEN_EXPIRY_MS);
      await UserModel.updateOne(
        { _id: user._id },
        {
          $set: {
            resetPasswordTokenHash: tokenHash,
            resetPasswordExpiresAt: expiresAt,
          },
        }
      );

      const resetUrl = `${config.passwordResetUrl}?token=${encodeURIComponent(rawToken)}`;

      try {
        await sendResetEmail({
          to: user.email,
          name: user.name,
          resetUrl,
          expiresMinutes: Math.round(RESET_TOKEN_EXPIRY_MS / 60_000),
        });
      } catch (emailErr) {
        await UserModel.updateOne(
          { _id: user._id },
          {
            $set: {
              resetPasswordTokenHash: null,
              resetPasswordExpiresAt: null,
            },
          }
        );

        logger.error('Failed to deliver password reset email', {
          requestId: req?.requestId || null,
          errorCode: emailErr?.code || null,
          message: emailErr?.message || 'SMTP delivery error',
        });

        // Return the same generic 200 response so per-account delivery failures
        // cannot be used to enumerate whether an email address is registered.
        return res.status(200).json({
          success: true,
          message: GENERIC_FORGOT_PASSWORD_MESSAGE,
        });
      }

      return res.status(200).json({
        success: true,
        message: GENERIC_FORGOT_PASSWORD_MESSAGE,
      });
    } catch (error) {
      next(error);
    }
  };
}

export const forgotPassword = createForgotPasswordHandler();

/**
 * POST /api/auth/reset-password
 * Atomically consumes a valid single-use reset token, updates password via bcrypt pre-save hook,
 * and records passwordChangedAt so existing JWT sessions are invalidated.
 */
export function createResetPasswordHandler({ UserModel = User } = {}) {
  return async function resetPassword(req, res, next) {
    try {
      const { token, newPassword, confirmPassword } = req.body || {};

      if (!token || typeof token !== 'string' || !token.trim()) {
        return next(new ApiError(400, 'Password reset token is required.'));
      }
      if (!newPassword || typeof newPassword !== 'string' || newPassword.length < 6) {
        return next(new ApiError(400, 'New password must be at least 6 characters.'));
      }
      if (confirmPassword !== undefined && newPassword !== confirmPassword) {
        return next(new ApiError(400, 'Password confirmation does not match.'));
      }

      const tokenHash = hashPasswordResetToken(token.trim());
      const user = await UserModel.findOneAndUpdate(
        {
          resetPasswordTokenHash: tokenHash,
          resetPasswordExpiresAt: { $gt: new Date() },
          status: { $ne: 'Inactive' },
        },
        {
          $set: {
            resetPasswordTokenHash: null,
            resetPasswordExpiresAt: null,
          },
        },
        { new: true }
      );

      if (!user) {
        return next(new ApiError(400, 'Password reset token is invalid or has expired.'));
      }

      user.password = newPassword;
      user.passwordChangedAt = new Date();
      await user.save();

      return res.status(200).json({
        success: true,
        message: 'Password has been reset successfully. You can now sign in.',
      });
    } catch (error) {
      next(error);
    }
  };
}

export const resetPassword = createResetPasswordHandler();

/**
 * PUT /api/auth/me/avatar
 * Validates image MIME type, magic bytes, and size (<=2MB), uploads to Cloudinary,
 * stores only the resulting URL + publicId on the authenticated user, and cleans up old image.
 */
export function createUploadAvatarHandler({
  UserModel = User,
  cloudinaryConfigured = isCloudinaryConfigured,
  uploadAvatar = uploadAvatarToCloudinary,
  deleteAvatar = deleteAvatarFromCloudinary,
  config = env,
} = {}) {
  return async function uploadUserAvatar(req, res, next) {
    try {
      const validation = validateImageBuffer(req.body, req.headers?.['content-type']);
      if (!validation.valid) {
        return next(new ApiError(400, validation.reason));
      }

      if (!cloudinaryConfigured(config)) {
        return next(
          new ApiError(
            503,
            'Profile image upload service is not configured. Contact an administrator.'
          )
        );
      }

      const existingUser = await UserModel.findById(req.user._id).select('+avatarPublicId');
      if (!existingUser) {
        return next(new ApiError(404, 'Authenticated user not found.'));
      }

      const previousPublicId = existingUser.avatarPublicId || '';
      const uploaded = await uploadAvatar(req.body, {
        contentType: validation.mime,
        userId: req.user._id,
      });

      const updatedUser = await UserModel.findByIdAndUpdate(
        req.user._id,
        {
          $set: {
            avatarUrl: uploaded.url,
            avatarPublicId: uploaded.publicId,
          },
        },
        { new: true, runValidators: true }
      );

      if (previousPublicId && previousPublicId !== uploaded.publicId) {
        await deleteAvatar(previousPublicId).catch((err) => {
          logger.warn('Failed to remove previous avatar from cloud storage', {
            requestId: req?.requestId || null,
            message: err?.message || 'Cleanup failed',
          });
        });
      }

      return res.status(200).json({
        success: true,
        message: 'Profile picture updated successfully.',
        user: sanitizeUser(updatedUser),
      });
    } catch (error) {
      next(error);
    }
  };
}

export const uploadAvatar = createUploadAvatarHandler();

/**
 * DELETE /api/auth/me/avatar
 * Removes the authenticated user's profile picture from cloud storage and clears avatar metadata.
 */
export function createDeleteAvatarHandler({
  UserModel = User,
  deleteAvatar = deleteAvatarFromCloudinary,
} = {}) {
  return async function deleteUserAvatar(req, res, next) {
    try {
      const existingUser = await UserModel.findById(req.user._id).select('+avatarPublicId');
      if (!existingUser) {
        return next(new ApiError(404, 'Authenticated user not found.'));
      }

      if (existingUser.avatarPublicId) {
        await deleteAvatar(existingUser.avatarPublicId).catch((err) => {
          logger.warn('Failed to remove avatar from cloud storage', {
            requestId: req?.requestId || null,
            message: err?.message || 'Cleanup failed',
          });
        });
      }

      const updatedUser = await UserModel.findByIdAndUpdate(
        req.user._id,
        {
          $set: {
            avatarUrl: '',
            avatarPublicId: '',
          },
        },
        { new: true }
      );

      return res.status(200).json({
        success: true,
        message: 'Profile picture removed.',
        user: sanitizeUser(updatedUser),
      });
    } catch (error) {
      next(error);
    }
  };
}

export const deleteAvatar = createDeleteAvatarHandler();
