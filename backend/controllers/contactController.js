import Company from '../models/Company.js';
import Contact from '../models/Contact.js';
import Lead from '../models/Lead.js';
import Activity from '../models/Activity.js';
import ApiError from '../utils/ApiError.js';
import {
  buildPaginationMeta,
  escapeRegex,
  parseObjectIdFilter,
  parsePagination,
} from '../utils/queryHelpers.js';

const CONTACT_WRITE_FIELDS = [
  'name',
  'email',
  'phone',
  'designation',
  'department',
  'company',
  'status',
  'lastContacted',
];

function pickContactFields(body = {}) {
  const payload = {};
  for (const field of CONTACT_WRITE_FIELDS) {
    if (body[field] !== undefined) {
      payload[field] = body[field];
    }
  }
  return payload;
}

/**
 * GET /api/contacts
 * Lists contacts with search, company/department/status filters, and pagination.
 */
export async function getContacts(req, res, next) {
  try {
    const { search, company, department, status } = req.query;
    const filter = {};

    if (search && String(search).trim()) {
      const regex = new RegExp(escapeRegex(String(search).trim()), 'i');
      filter.$or = [
        { name: regex },
        { email: regex },
        { designation: regex },
        { department: regex },
      ];
    }
    if (company) filter.company = parseObjectIdFilter(company, 'company');
    if (department) filter.department = String(department).trim();
    if (status) filter.status = String(status).trim();

    const { page, limit, skip } = parsePagination(req.query, 10);

    const [contacts, totalItems] = await Promise.all([
      Contact.find(filter)
        .populate('company', 'name industry location')
        .populate('createdBy', 'name email role')
        .sort({ createdAt: -1, _id: -1 })
        .skip(skip)
        .limit(limit),
      Contact.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      contacts,
      pagination: buildPaginationMeta(totalItems, page, limit),
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/contacts/:id
 * Returns a single contact with populated company details.
 */
export async function getContactById(req, res, next) {
  try {
    const contact = await Contact.findById(req.params.id)
      .populate('company', 'name industry location website')
      .populate('createdBy', 'name email role');

    if (!contact) {
      return next(new ApiError(404, 'Contact not found.'));
    }

    res.status(200).json({
      success: true,
      contact,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/contacts
 * Creates a contact after verifying the referenced company exists.
 */
export async function createContact(req, res, next) {
  try {
    const payload = pickContactFields(req.body);

    if (!payload.company) {
      return next(new ApiError(400, 'Associated company is required.'));
    }

    const companyExists = await Company.exists({ _id: payload.company });
    if (!companyExists) {
      return next(new ApiError(404, 'Associated company not found.'));
    }

    payload.createdBy = req.user._id;
    const created = await Contact.create(payload);
    const contact = await Contact.findById(created._id)
      .populate('company', 'name industry location')
      .populate('createdBy', 'name email role');

    res.status(201).json({
      success: true,
      message: 'Contact created successfully.',
      contact,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PUT /api/contacts/:id
 * Updates a contact and validates the referenced company if changed.
 */
export async function updateContact(req, res, next) {
  try {
    const updates = pickContactFields(req.body);

    if (updates.company) {
      const companyExists = await Company.exists({ _id: updates.company });
      if (!companyExists) {
        return next(new ApiError(404, 'Associated company not found.'));
      }
    }

    const contact = await Contact.findByIdAndUpdate(
      req.params.id,
      { $set: updates },
      { new: true, runValidators: true }
    )
      .populate('company', 'name industry location')
      .populate('createdBy', 'name email role');

    if (!contact) {
      return next(new ApiError(404, 'Contact not found.'));
    }

    res.status(200).json({
      success: true,
      message: 'Contact updated successfully.',
      contact,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * DELETE /api/contacts/:id
 * Deletes a contact only if no leads or activities reference it.
 */
export async function deleteContact(req, res, next) {
  try {
    const { id } = req.params;
    const contact = await Contact.findById(id);

    if (!contact) {
      return next(new ApiError(404, 'Contact not found.'));
    }

    const [leadCount, activityCount] = await Promise.all([
      Lead.countDocuments({ contact: id }),
      Activity.countDocuments({ contact: id }),
    ]);

    const dependencies = [];
    if (leadCount > 0) dependencies.push(`${leadCount} lead(s)`);
    if (activityCount > 0) dependencies.push(`${activityCount} activity record(s)`);

    if (dependencies.length > 0) {
      return next(
        new ApiError(
          409,
          `Cannot delete contact because it is referenced by ${dependencies.join(', ')}. Remove or reassign linked records first.`
        )
      );
    }

    await contact.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Contact deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
}
