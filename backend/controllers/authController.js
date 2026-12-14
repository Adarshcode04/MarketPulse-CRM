import User, { SELF_REGISTER_ROLES } from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import { generateToken, sanitizeUser } from '../utils/token.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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
