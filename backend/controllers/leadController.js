import Lead from '../models/Lead.js';
import Company from '../models/Company.js';
import Contact from '../models/Contact.js';
import User from '../models/User.js';
import Campaign from '../models/Campaign.js';
import Task from '../models/Task.js';
import Notification from '../models/Notification.js';
import ApiError from '../utils/ApiError.js';
import {
  buildPaginationMeta,
  escapeRegex,
  parseObjectIdFilter,
  parsePagination,
} from '../utils/queryHelpers.js';

const ALLOWED_SORT_FIELDS = [
  'leadName',
  'estimatedValue',
  'status',
  'priority',
  'createdAt',
];

const LEAD_WRITE_FIELDS = [
  'leadName',
  'company',
  'contact',
  'email',
  'assignedRep',
  'campaign',
  'source',
  'status',
  'priority',
  'estimatedValue',
];

function pickLeadFields(body = {}) {
  const payload = {};
  for (const field of LEAD_WRITE_FIELDS) {
    if (body[field] !== undefined) {
      payload[field] = body[field];
    }
  }
  return payload;
}

async function validateLeadReferences({ companyId, contactId, assignedRepId, campaignId }) {
  if (companyId) {
    const companyExists = await Company.exists({ _id: companyId });
    if (!companyExists) {
      throw new ApiError(404, 'Associated company not found.');
    }
  }

  let resolvedContact = null;
  if (contactId) {
    resolvedContact = await Contact.findById(contactId);
    if (!resolvedContact) {
      throw new ApiError(404, 'Associated contact not found.');
    }
    if (companyId && resolvedContact.company.toString() !== String(companyId)) {
      throw new ApiError(400, 'Selected contact does not belong to the specified company.');
    }
  }

  if (assignedRepId) {
    const repExists = await User.exists({ _id: assignedRepId });
    if (!repExists) {
      throw new ApiError(404, 'Assigned sales representative not found.');
    }
  }

  if (campaignId) {
    const campaignExists = await Campaign.exists({ _id: campaignId });
    if (!campaignExists) {
      throw new ApiError(404, 'Associated campaign not found.');
    }
  }

  return resolvedContact;
}

/**
 * GET /api/leads
 * Lists leads with search, stage/priority/source/rep/company filters, sorting, and pagination.
 */
export async function getLeads(req, res, next) {
  try {
    const {
      search,
      status,
      priority,
      source,
      assignedRep,
      company,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = req.query;

    const filter = {};
    if (search && String(search).trim()) {
      const regex = new RegExp(escapeRegex(String(search).trim()), 'i');
      const [matchingCompanies, matchingContacts] = await Promise.all([
        Company.find({ name: regex }).select('_id').lean(),
        Contact.find({ name: regex }).select('_id').lean(),
      ]);
      const companyIds = matchingCompanies.map((c) => c._id);
      const contactIds = matchingContacts.map((c) => c._id);
      filter.$or = [
        { leadName: regex },
        { email: regex },
        ...(companyIds.length > 0 ? [{ company: { $in: companyIds } }] : []),
        ...(contactIds.length > 0 ? [{ contact: { $in: contactIds } }] : []),
      ];
    }
    if (status) filter.status = String(status).trim();
    if (priority) filter.priority = String(priority).trim();
    if (source) filter.source = String(source).trim();
    if (assignedRep) filter.assignedRep = parseObjectIdFilter(assignedRep, 'assignedRep');
    if (company) filter.company = parseObjectIdFilter(company, 'company');

    const safeSortField = ALLOWED_SORT_FIELDS.includes(sortBy) ? sortBy : 'createdAt';
    const safeSortDir = String(sortOrder).toLowerCase() === 'asc' ? 1 : -1;

    const { page, limit, skip } = parsePagination(req.query, 10);

    const [leads, totalItems] = await Promise.all([
      Lead.find(filter)
        .populate('company', 'name industry location')
        .populate('contact', 'name email designation')
        .populate('assignedRep', 'name email role')
        .populate('campaign', 'name status')
        .sort({ [safeSortField]: safeSortDir, _id: -1 })
        .skip(skip)
        .limit(limit),
      Lead.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      leads,
      pagination: buildPaginationMeta(totalItems, page, limit),
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/leads/:id
 * Returns a single lead with populated company, contact, rep, and campaign details.
 */
export async function getLeadById(req, res, next) {
  try {
    const lead = await Lead.findById(req.params.id)
      .populate('company', 'name industry location website')
      .populate('contact', 'name email phone designation')
      .populate('assignedRep', 'name email role')
      .populate('campaign', 'name type status');

    if (!lead) {
      return next(new ApiError(404, 'Lead not found.'));
    }

    res.status(200).json({
      success: true,
      lead,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/leads
 * Creates a new lead after validating Company, Contact, and User references.
 */
export async function createLead(req, res, next) {
  try {
    const payload = pickLeadFields(req.body);

    if (!payload.company) {
      return next(new ApiError(400, 'Associated company is required.'));
    }
    if (!payload.contact) {
      return next(new ApiError(400, 'Associated contact is required.'));
    }

    const contactDoc = await validateLeadReferences({
      companyId: payload.company,
      contactId: payload.contact,
      assignedRepId: payload.assignedRep,
      campaignId: payload.campaign,
    });

    if (!payload.email && contactDoc) {
      payload.email = contactDoc.email;
    }
    if (!payload.assignedRep) {
      payload.assignedRep = req.user._id;
    }

    const created = await Lead.create(payload);
    const lead = await Lead.findById(created._id)
      .populate('company', 'name industry location')
      .populate('contact', 'name email designation')
      .populate('assignedRep', 'name email role')
      .populate('campaign', 'name status');

    res.status(201).json({
      success: true,
      message: 'Lead created successfully.',
      lead,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PUT /api/leads/:id
 * Updates a lead and validates any changed Company, Contact, User, or Campaign references.
 */
export async function updateLead(req, res, next) {
  try {
    const existing = await Lead.findById(req.params.id);
    if (!existing) {
      return next(new ApiError(404, 'Lead not found.'));
    }

    const updates = pickLeadFields(req.body);
    const effectiveCompany = updates.company || existing.company;
    const effectiveContact = updates.contact || existing.contact;

    await validateLeadReferences({
      companyId: updates.company || (updates.contact ? effectiveCompany : null),
      contactId: updates.contact || (updates.company ? effectiveContact : null),
      assignedRepId: updates.assignedRep,
      campaignId: updates.campaign,
    });

    const lead = await Lead.findByIdAndUpdate(
      req.params.id,
      { $set: updates },
      { new: true, runValidators: true }
    )
      .populate('company', 'name industry location')
      .populate('contact', 'name email designation')
      .populate('assignedRep', 'name email role')
      .populate('campaign', 'name status');

    res.status(200).json({
      success: true,
      message: 'Lead updated successfully.',
      lead,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * DELETE /api/leads/:id
 * Deletes a lead only if no tasks or notifications reference it.
 */
export async function deleteLead(req, res, next) {
  try {
    const { id } = req.params;
    const lead = await Lead.findById(id);

    if (!lead) {
      return next(new ApiError(404, 'Lead not found.'));
    }

    const [taskCount, notificationCount] = await Promise.all([
      Task.countDocuments({ lead: id }),
      Notification.countDocuments({ relatedLead: id }),
    ]);

    const dependencies = [];
    if (taskCount > 0) dependencies.push(`${taskCount} task(s)`);
    if (notificationCount > 0) dependencies.push(`${notificationCount} notification(s)`);

    if (dependencies.length > 0) {
      return next(
        new ApiError(
          409,
          `Cannot delete lead because it is referenced by ${dependencies.join(', ')}. Remove or reassign linked records first.`
        )
      );
    }

    await lead.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Lead deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
}
