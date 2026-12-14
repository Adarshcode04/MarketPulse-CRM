import Task, { TASK_STATUSES } from '../models/Task.js';
import Company from '../models/Company.js';
import User from '../models/User.js';
import Lead from '../models/Lead.js';
import Notification from '../models/Notification.js';
import ApiError from '../utils/ApiError.js';
import {
  buildPaginationMeta,
  escapeRegex,
  parseObjectIdFilter,
  parsePagination,
} from '../utils/queryHelpers.js';

const ALLOWED_SORT_FIELDS = ['title', 'dueDate', 'priority', 'status', 'createdAt'];

const TASK_WRITE_FIELDS = [
  'title',
  'assignedUser',
  'company',
  'lead',
  'dueDate',
  'priority',
  'status',
  'notes',
];

function pickTaskFields(body = {}) {
  const payload = {};
  for (const field of TASK_WRITE_FIELDS) {
    if (body[field] !== undefined) {
      payload[field] = body[field];
    }
  }
  return payload;
}

async function validateTaskReferences({ assignedUserId, companyId, leadId }) {
  if (assignedUserId) {
    const userExists = await User.exists({ _id: assignedUserId });
    if (!userExists) {
      throw new ApiError(404, 'Assigned user not found.');
    }
  }

  if (companyId) {
    const companyExists = await Company.exists({ _id: companyId });
    if (!companyExists) {
      throw new ApiError(404, 'Associated company not found.');
    }
  }

  if (leadId) {
    const leadDoc = await Lead.findById(leadId);
    if (!leadDoc) {
      throw new ApiError(404, 'Associated lead not found.');
    }
    if (companyId && leadDoc.company.toString() !== String(companyId)) {
      throw new ApiError(400, 'Selected lead does not belong to the specified company.');
    }
  }
}

/**
 * GET /api/tasks
 * Lists tasks with status, priority, assignee, company, and search filters + pagination.
 */
export async function getTasks(req, res, next) {
  try {
    const {
      search,
      status,
      priority,
      assignedUser,
      company,
      lead,
      sortBy = 'dueDate',
      sortOrder = 'asc',
    } = req.query;

    const filter = {};
    if (search && String(search).trim()) {
      const regex = new RegExp(escapeRegex(String(search).trim()), 'i');
      const [matchingCompanies, matchingLeads] = await Promise.all([
        Company.find({ name: regex }).select('_id').lean(),
        Lead.find({ leadName: regex }).select('_id').lean(),
      ]);
      const companyIds = matchingCompanies.map((c) => c._id);
      const leadIds = matchingLeads.map((l) => l._id);
      filter.$or = [
        { title: regex },
        { notes: regex },
        ...(companyIds.length > 0 ? [{ company: { $in: companyIds } }] : []),
        ...(leadIds.length > 0 ? [{ lead: { $in: leadIds } }] : []),
      ];
    }
    if (status) filter.status = String(status).trim();
    if (priority) filter.priority = String(priority).trim();
    if (assignedUser) filter.assignedUser = parseObjectIdFilter(assignedUser, 'assignedUser');
    if (company) filter.company = parseObjectIdFilter(company, 'company');
    if (lead) filter.lead = parseObjectIdFilter(lead, 'lead');

    const safeSortField = ALLOWED_SORT_FIELDS.includes(sortBy) ? sortBy : 'dueDate';
    const safeSortDir = String(sortOrder).toLowerCase() === 'desc' ? -1 : 1;

    const { page, limit, skip } = parsePagination(req.query, 10);

    const [tasks, totalItems] = await Promise.all([
      Task.find(filter)
        .populate('assignedUser', 'name email role')
        .populate('company', 'name industry location')
        .populate('lead', 'leadName status priority')
        .sort({ [safeSortField]: safeSortDir, _id: -1 })
        .skip(skip)
        .limit(limit),
      Task.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      tasks,
      pagination: buildPaginationMeta(totalItems, page, limit),
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/tasks/:id
 * Returns a single task with populated assignee, company, and lead.
 */
export async function getTaskById(req, res, next) {
  try {
    const task = await Task.findById(req.params.id)
      .populate('assignedUser', 'name email role')
      .populate('company', 'name industry location')
      .populate('lead', 'leadName status priority');

    if (!task) {
      return next(new ApiError(404, 'Task not found.'));
    }

    res.status(200).json({
      success: true,
      task,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/tasks
 * Creates a follow-up task after validating User, Company, and optional Lead references.
 */
export async function createTask(req, res, next) {
  try {
    const payload = pickTaskFields(req.body);

    if (!payload.company) {
      return next(new ApiError(400, 'Associated company is required.'));
    }
    if (!payload.assignedUser) {
      payload.assignedUser = req.user._id;
    }

    await validateTaskReferences({
      assignedUserId: payload.assignedUser,
      companyId: payload.company,
      leadId: payload.lead,
    });

    const created = await Task.create(payload);
    const task = await Task.findById(created._id)
      .populate('assignedUser', 'name email role')
      .populate('company', 'name industry location')
      .populate('lead', 'leadName status priority');

    res.status(201).json({
      success: true,
      message: 'Task created successfully.',
      task,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PUT /api/tasks/:id
 * Updates a task and validates any changed User, Company, or Lead references.
 */
export async function updateTask(req, res, next) {
  try {
    const existing = await Task.findById(req.params.id);
    if (!existing) {
      return next(new ApiError(404, 'Task not found.'));
    }

    const updates = pickTaskFields(req.body);
    const effectiveCompany = updates.company || existing.company;
    const effectiveLead = updates.lead !== undefined ? updates.lead : existing.lead;

    await validateTaskReferences({
      assignedUserId: updates.assignedUser,
      companyId: updates.company || (updates.lead ? effectiveCompany : null),
      leadId: updates.lead || (updates.company ? effectiveLead : null),
    });

    const task = await Task.findByIdAndUpdate(
      req.params.id,
      { $set: updates },
      { new: true, runValidators: true }
    )
      .populate('assignedUser', 'name email role')
      .populate('company', 'name industry location')
      .populate('lead', 'leadName status priority');

    res.status(200).json({
      success: true,
      message: 'Task updated successfully.',
      task,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PATCH /api/tasks/:id/status
 * Updates only the status of a task.
 */
export async function updateTaskStatus(req, res, next) {
  try {
    const { status } = req.body || {};

    if (!status || !TASK_STATUSES.includes(String(status).trim())) {
      return next(
        new ApiError(400, `Invalid status. Allowed values: ${TASK_STATUSES.join(', ')}.`)
      );
    }

    const task = await Task.findByIdAndUpdate(
      req.params.id,
      { $set: { status: String(status).trim() } },
      { new: true, runValidators: true }
    )
      .populate('assignedUser', 'name email role')
      .populate('company', 'name industry location')
      .populate('lead', 'leadName status priority');

    if (!task) {
      return next(new ApiError(404, 'Task not found.'));
    }

    res.status(200).json({
      success: true,
      message: 'Task status updated successfully.',
      task,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * DELETE /api/tasks/:id
 * Deletes a task only if no notifications reference it.
 */
export async function deleteTask(req, res, next) {
  try {
    const { id } = req.params;
    const task = await Task.findById(id);

    if (!task) {
      return next(new ApiError(404, 'Task not found.'));
    }

    const notificationCount = await Notification.countDocuments({ relatedTask: id });
    if (notificationCount > 0) {
      return next(
        new ApiError(
          409,
          `Cannot delete task because it is referenced by ${notificationCount} notification(s).`
        )
      );
    }

    await task.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Task deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
}
