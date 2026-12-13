import Notification from '../models/Notification.js';
import ApiError from '../utils/ApiError.js';
import { buildPaginationMeta, parsePagination } from '../utils/queryHelpers.js';

const ALLOWED_SORT_FIELDS = ['timestamp', 'createdAt', 'isRead', 'type'];

/**
 * GET /api/notifications
 * Returns notifications belonging strictly to the authenticated user.
 */
export async function getNotifications(req, res, next) {
  try {
    const { isRead, type, sortBy = 'timestamp', sortOrder = 'desc' } = req.query;

    const filter = { recipient: req.user._id };

    if (isRead === 'true') filter.isRead = true;
    if (isRead === 'false') filter.isRead = false;
    if (type) filter.type = String(type).trim();

    const safeSortField = ALLOWED_SORT_FIELDS.includes(sortBy) ? sortBy : 'timestamp';
    const safeSortDir = String(sortOrder).toLowerCase() === 'asc' ? 1 : -1;

    const { page, limit, skip } = parsePagination(req.query, 10);

    const [notifications, totalItems, unreadCount] = await Promise.all([
      Notification.find(filter)
        .populate('relatedCompany', 'name industry')
        .populate('relatedLead', 'leadName status')
        .populate('relatedTask', 'title status')
        .populate('relatedCampaign', 'name status')
        .sort({ [safeSortField]: safeSortDir, _id: -1 })
        .skip(skip)
        .limit(limit),
      Notification.countDocuments(filter),
      Notification.countDocuments({ recipient: req.user._id, isRead: false }),
    ]);

    res.status(200).json({
      success: true,
      notifications,
      unreadCount,
      pagination: buildPaginationMeta(totalItems, page, limit),
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PATCH /api/notifications/:id/read
 * Marks a single notification as read after verifying ownership.
 */
export async function markNotificationAsRead(req, res, next) {
  try {
    const notification = await Notification.findById(req.params.id);

    if (!notification) {
      return next(new ApiError(404, 'Notification not found.'));
    }

    if (notification.recipient.toString() !== req.user._id.toString()) {
      return next(new ApiError(403, 'Access denied. This notification belongs to another user.'));
    }

    if (!notification.isRead) {
      notification.isRead = true;
      await notification.save();
    }

    res.status(200).json({
      success: true,
      message: 'Notification marked as read.',
      notification,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PATCH /api/notifications/read-all
 * Marks all unread notifications belonging to the authenticated user as read.
 */
export async function markAllNotificationsAsRead(req, res, next) {
  try {
    const result = await Notification.updateMany(
      { recipient: req.user._id, isRead: false },
      { $set: { isRead: true } }
    );

    res.status(200).json({
      success: true,
      message: 'All notifications marked as read.',
      modifiedCount: result.modifiedCount,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * DELETE /api/notifications/:id
 * Deletes a notification only if it belongs to the authenticated user.
 */
export async function deleteNotification(req, res, next) {
  try {
    const notification = await Notification.findById(req.params.id);

    if (!notification) {
      return next(new ApiError(404, 'Notification not found.'));
    }

    if (notification.recipient.toString() !== req.user._id.toString()) {
      return next(new ApiError(403, 'Access denied. This notification belongs to another user.'));
    }

    await notification.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Notification deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
}
