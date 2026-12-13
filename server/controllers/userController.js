import User, { USER_ROLES, USER_STATUSES } from '../models/User.js';
import Company from '../models/Company.js';
import Contact from '../models/Contact.js';
import Lead from '../models/Lead.js';
import Campaign from '../models/Campaign.js';
import CampaignAccount from '../models/CampaignAccount.js';
import Task from '../models/Task.js';
import Notification from '../models/Notification.js';
import ApiError from '../utils/ApiError.js';
import { sanitizeUser } from '../utils/token.js';
import {
  buildPaginationMeta,
  escapeRegex,
  parsePagination,
} from '../utils/queryHelpers.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ALLOWED_SORT_FIELDS = ['name', 'email', 'role', 'status', 'joinedAt', 'createdAt'];

/**
 * GET /api/users (Admin only)
 * Lists workspace users with search, role/status filters, sorting, and pagination.
 */
export async function getUsers(req, res, next) {
  try {
    const {
      search,
      role,
      status,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = req.query;

    const filter = {};
    if (search && String(search).trim()) {
      const regex = new RegExp(escapeRegex(String(search).trim()), 'i');
      filter.$or = [
        { name: regex },
        { email: regex },
        { department: regex },
        { location: regex },
      ];
    }
    if (role) filter.role = String(role).trim();
    if (status) filter.status = String(status).trim();

    const safeSortField = ALLOWED_SORT_FIELDS.includes(sortBy) ? sortBy : 'createdAt';
    const safeSortDir = String(sortOrder).toLowerCase() === 'asc' ? 1 : -1;

    const { page, limit, skip } = parsePagination(req.query, 10);

    const [users, totalItems] = await Promise.all([
      User.find(filter)
        .sort({ [safeSortField]: safeSortDir, _id: -1 })
        .skip(skip)
        .limit(limit),
      User.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      users: users.map(sanitizeUser),
      pagination: buildPaginationMeta(totalItems, page, limit),
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/users/:id (Admin only)
 * Returns a single user's profile without password hash.
 */
export async function getUserById(req, res, next) {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return next(new ApiError(404, 'User not found.'));
    }

    res.status(200).json({
      success: true,
      user: sanitizeUser(user),
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/users (Admin only)
 * Creates a new user account, reusing User model bcrypt password hashing.
 */
export async function createUser(req, res, next) {
  try {
    const { name, email, password, role, status, department, phone, location } = req.body || {};

    if (!name || !String(name).trim()) {
      return next(new ApiError(400, 'Full name is required.'));
    }
    if (!email || !EMAIL_REGEX.test(String(email).trim())) {
      return next(new ApiError(400, 'A valid email address is required.'));
    }
    if (!password || String(password).length < 6) {
      return next(new ApiError(400, 'Password must be at least 6 characters.'));
    }

    const resolvedRole = role ? String(role).trim() : 'Sales Representative';
    if (!USER_ROLES.includes(resolvedRole)) {
      return next(new ApiError(400, `Invalid role. Allowed roles: ${USER_ROLES.join(', ')}.`));
    }

    const resolvedStatus = status ? String(status).trim() : 'Active';
    if (!USER_STATUSES.includes(resolvedStatus)) {
      return next(
        new ApiError(400, `Invalid status. Allowed statuses: ${USER_STATUSES.join(', ')}.`)
      );
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return next(new ApiError(409, 'An account with this email already exists.'));
    }

    const user = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      password: String(password),
      role: resolvedRole,
      status: resolvedStatus,
      department: department ? String(department).trim() : undefined,
      phone: phone ? String(phone).trim() : '',
      location: location ? String(location).trim() : '',
    });

    res.status(201).json({
      success: true,
      message: 'User created successfully.',
      user: sanitizeUser(user),
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PUT /api/users/:id (Admin only)
 * Updates permitted user fields; prevents password updates and Admin self-demotion/lockout.
 */
export async function updateUser(req, res, next) {
  try {
    const body = req.body || {};
    if ('password' in body) {
      return next(
        new ApiError(403, 'Password cannot be modified through user management updates.')
      );
    }

    const existing = await User.findById(req.params.id);
    if (!existing) {
      return next(new ApiError(404, 'User not found.'));
    }

    const isSelf = existing._id.toString() === req.user._id.toString();
    if (isSelf) {
      if (body.role !== undefined && body.role !== existing.role) {
        return next(new ApiError(400, 'You cannot change your own Admin role.'));
      }
      if (body.status !== undefined && body.status === 'Inactive') {
        return next(new ApiError(400, 'You cannot deactivate your own Admin account.'));
      }
    }

    const allowedFields = ['name', 'email', 'role', 'status', 'department', 'phone', 'location'];
    const updates = {};
    for (const field of allowedFields) {
      if (body[field] !== undefined) {
        updates[field] = String(body[field]).trim();
      }
    }

    if (updates.email !== undefined) {
      updates.email = updates.email.toLowerCase();
      if (!EMAIL_REGEX.test(updates.email)) {
        return next(new ApiError(400, 'Please provide a valid email address.'));
      }
      const emailTaken = await User.findOne({
        email: updates.email,
        _id: { $ne: existing._id },
      });
      if (emailTaken) {
        return next(new ApiError(409, 'Email is already in use by another account.'));
      }
    }

    const updated = await User.findByIdAndUpdate(
      req.params.id,
      { $set: updates },
      { new: true, runValidators: true }
    );

    res.status(200).json({
      success: true,
      message: 'User updated successfully.',
      user: sanitizeUser(updated),
    });
  } catch (error) {
    next(error);
  }
}

/**
 * DELETE /api/users/:id (Admin only)
 * Prevents self-deletion and blocks deletion if referenced by any CRM/system records.
 */
export async function deleteUser(req, res, next) {
  try {
    const { id } = req.params;

    if (id === req.user._id.toString()) {
      return next(new ApiError(400, 'You cannot delete your own Admin account.'));
    }

    const user = await User.findById(id);
    if (!user) {
      return next(new ApiError(404, 'User not found.'));
    }

    const [
      companyCount,
      contactCount,
      leadCount,
      campaignCount,
      campaignAccountCount,
      taskCount,
      notificationCount,
    ] = await Promise.all([
      Company.countDocuments({ owner: id }),
      Contact.countDocuments({ createdBy: id }),
      Lead.countDocuments({ assignedRep: id }),
      Campaign.countDocuments({ createdBy: id }),
      CampaignAccount.countDocuments({ enrolledBy: id }),
      Task.countDocuments({ assignedUser: id }),
      Notification.countDocuments({ recipient: id }),
    ]);

    const dependencies = [];
    if (companyCount > 0) dependencies.push(`${companyCount} company(ies)`);
    if (contactCount > 0) dependencies.push(`${contactCount} contact(s)`);
    if (leadCount > 0) dependencies.push(`${leadCount} lead(s)`);
    if (campaignCount > 0) dependencies.push(`${campaignCount} campaign(s)`);
    if (campaignAccountCount > 0) dependencies.push(`${campaignAccountCount} campaign enrollment(s)`);
    if (taskCount > 0) dependencies.push(`${taskCount} task(s)`);
    if (notificationCount > 0) dependencies.push(`${notificationCount} notification(s)`);

    if (dependencies.length > 0) {
      return next(
        new ApiError(
          409,
          `Cannot delete user because they are referenced by ${dependencies.join(', ')}. Reassign or remove linked records first.`
        )
      );
    }

    await user.deleteOne();

    res.status(200).json({
      success: true,
      message: 'User deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PUT /api/users/change-password
 * Allows the currently authenticated user to securely update their own password.
 */
export async function changePassword(req, res, next) {
  try {
    const { currentPassword, newPassword, confirmPassword } = req.body || {};

    if (!currentPassword || !newPassword || !confirmPassword) {
      return next(
        new ApiError(400, 'Current password, new password, and confirmation are required.')
      );
    }

    const nextPwd = String(newPassword);
    if (nextPwd.length < 6) {
      return next(new ApiError(400, 'New password must be at least 6 characters.'));
    }
    if (nextPwd.length > 128) {
      return next(new ApiError(400, 'New password cannot exceed 128 characters.'));
    }
    if (nextPwd !== String(confirmPassword)) {
      return next(new ApiError(400, 'New password and confirmation do not match.'));
    }
    if (nextPwd === String(currentPassword)) {
      return next(
        new ApiError(400, 'New password must be different from your current password.')
      );
    }

    const user = await User.findById(req.user._id).select('+password');
    if (!user) {
      return next(new ApiError(404, 'Authenticated user not found.'));
    }

    const isCurrentValid = await user.comparePassword(String(currentPassword));
    if (!isCurrentValid) {
      return next(new ApiError(401, 'Current password is incorrect.'));
    }

    user.password = nextPwd;
    await user.save();

    res.status(200).json({
      success: true,
      message: 'Password updated successfully.',
    });
  } catch (error) {
    next(error);
  }
}
