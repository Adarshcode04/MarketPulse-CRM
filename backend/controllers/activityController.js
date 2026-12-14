import Activity from '../models/Activity.js';
import Company from '../models/Company.js';
import Contact from '../models/Contact.js';
import ApiError from '../utils/ApiError.js';
import {
  buildPaginationMeta,
  escapeRegex,
  parseObjectIdFilter,
  parsePagination,
} from '../utils/queryHelpers.js';

const ALLOWED_SORT_FIELDS = ['timestamp', 'activityType', 'intentImpact', 'createdAt'];

const ACTIVITY_WRITE_FIELDS = [
  'activityType',
  'company',
  'contact',
  'visitorName',
  'visitedPage',
  'timestamp',
  'sessionDuration',
  'device',
  'location',
  'sessionId',
  'intentImpact',
];

function pickActivityFields(body = {}) {
  const payload = {};
  for (const field of ACTIVITY_WRITE_FIELDS) {
    if (body[field] !== undefined) {
      payload[field] = body[field];
    }
  }
  return payload;
}

/**
 * GET /api/activities
 * Lists visitor/account activities with activityType, intentImpact, company, contact, and search filters.
 */
export async function getActivities(req, res, next) {
  try {
    const {
      search,
      activityType,
      intentImpact,
      company,
      contact,
      sortBy = 'timestamp',
      sortOrder = 'desc',
    } = req.query;

    const filter = {};
    if (search && String(search).trim()) {
      const regex = new RegExp(escapeRegex(String(search).trim()), 'i');
      const matchingCompanies = await Company.find({ name: regex }).select('_id').lean();
      const matchingCompanyIds = matchingCompanies.map((item) => item._id);
      filter.$or = [
        { visitorName: regex },
        { visitedPage: regex },
        { sessionId: regex },
        { location: regex },
        ...(matchingCompanyIds.length > 0 ? [{ company: { $in: matchingCompanyIds } }] : []),
      ];
    }
    if (activityType) filter.activityType = String(activityType).trim();
    if (intentImpact) filter.intentImpact = String(intentImpact).trim();
    if (company) filter.company = parseObjectIdFilter(company, 'company');
    if (contact) filter.contact = parseObjectIdFilter(contact, 'contact');

    const safeSortField = ALLOWED_SORT_FIELDS.includes(sortBy) ? sortBy : 'timestamp';
    const safeSortDir = String(sortOrder).toLowerCase() === 'asc' ? 1 : -1;

    const { page, limit, skip } = parsePagination(req.query, 10);

    const [activities, totalItems] = await Promise.all([
      Activity.find(filter)
        .populate('company', 'name industry location')
        .populate('contact', 'name email designation')
        .sort({ [safeSortField]: safeSortDir, _id: -1 })
        .skip(skip)
        .limit(limit),
      Activity.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      activities,
      pagination: buildPaginationMeta(totalItems, page, limit),
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/activities
 * Records a website/account activity event after validating Company and optional Contact.
 */
export async function createActivity(req, res, next) {
  try {
    const payload = pickActivityFields(req.body);

    if (!payload.company) {
      return next(new ApiError(400, 'Associated company is required.'));
    }

    const companyExists = await Company.exists({ _id: payload.company });
    if (!companyExists) {
      return next(new ApiError(404, 'Associated company not found.'));
    }

    if (payload.contact) {
      const contactDoc = await Contact.findById(payload.contact);
      if (!contactDoc) {
        return next(new ApiError(404, 'Associated contact not found.'));
      }
      if (contactDoc.company.toString() !== String(payload.company)) {
        return next(new ApiError(400, 'Selected contact does not belong to the specified company.'));
      }
      if (!payload.visitorName) {
        payload.visitorName = `${contactDoc.name} (Identified)`;
      }
    }

    const created = await Activity.create(payload);
    const activity = await Activity.findById(created._id)
      .populate('company', 'name industry location')
      .populate('contact', 'name email designation');

    res.status(201).json({
      success: true,
      message: 'Activity recorded successfully.',
      activity,
    });
  } catch (error) {
    next(error);
  }
}
