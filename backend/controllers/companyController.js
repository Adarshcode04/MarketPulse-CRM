import Company from '../models/Company.js';
import Contact from '../models/Contact.js';
import Lead from '../models/Lead.js';
import Activity from '../models/Activity.js';
import CampaignAccount from '../models/CampaignAccount.js';
import Task from '../models/Task.js';
import Notification from '../models/Notification.js';
import ApiError from '../utils/ApiError.js';
import { calculateCompanyIntentScore } from '../services/intentScoringService.js';
import {
  buildPaginationMeta,
  escapeRegex,
  parsePagination,
} from '../utils/queryHelpers.js';

const ALLOWED_SORT_FIELDS = [
  'name',
  'industry',
  'location',
  'employeeCount',
  'annualRevenue',
  'intentScore',
  'createdAt',
];

const COMPANY_WRITE_FIELDS = [
  'name',
  'website',
  'industry',
  'location',
  'employeeCount',
  'annualRevenue',
  'companySize',
  'accountStatus',
  'intentScore',
  'intentTrend',
  'description',
  'intentBreakdown',
];

function pickCompanyFields(body = {}) {
  const payload = {};
  for (const field of COMPANY_WRITE_FIELDS) {
    if (body[field] !== undefined) {
      payload[field] = body[field];
    }
  }
  return payload;
}

/**
 * GET /api/companies
 * Lists companies with search, filters, sorting, and pagination.
 */
export async function getCompanies(req, res, next) {
  try {
    const {
      search,
      industry,
      location,
      companySize,
      accountStatus,
      sortBy = 'intentScore',
      sortOrder = 'desc',
    } = req.query;

    const filter = {};

    if (search && String(search).trim()) {
      const regex = new RegExp(escapeRegex(String(search).trim()), 'i');
      filter.$or = [{ name: regex }, { website: regex }, { industry: regex }, { location: regex }];
    }
    if (industry) filter.industry = String(industry).trim();
    if (location) filter.location = new RegExp(`^${escapeRegex(String(location).trim())}$`, 'i');
    if (companySize) filter.companySize = String(companySize).trim();
    if (accountStatus) filter.accountStatus = String(accountStatus).trim();

    const safeSortField = ALLOWED_SORT_FIELDS.includes(sortBy) ? sortBy : 'intentScore';
    const safeSortDir = String(sortOrder).toLowerCase() === 'asc' ? 1 : -1;

    const { page, limit, skip } = parsePagination(req.query, 10);

    const [companies, totalItems] = await Promise.all([
      Company.find(filter)
        .populate('owner', 'name email role')
        .sort({ [safeSortField]: safeSortDir, _id: -1 })
        .skip(skip)
        .limit(limit),
      Company.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      companies,
      pagination: buildPaginationMeta(totalItems, page, limit),
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/companies/:id
 * Returns company profile along with associated contacts, leads, activities, and tasks.
 */
export async function getCompanyById(req, res, next) {
  try {
    const { id } = req.params;
    const company = await Company.findById(id).populate('owner', 'name email role');

    if (!company) {
      return next(new ApiError(404, 'Company not found.'));
    }

    const [contacts, leads, activities, tasks] = await Promise.all([
      Contact.find({ company: id }).sort({ createdAt: -1 }),
      Lead.find({ company: id })
        .populate('contact', 'name email designation')
        .populate('assignedRep', 'name email role')
        .sort({ createdAt: -1 }),
      Activity.find({ company: id }).sort({ timestamp: -1 }).limit(20),
      Task.find({ company: id })
        .populate('assignedUser', 'name email role')
        .sort({ dueDate: 1 }),
    ]);

    res.status(200).json({
      success: true,
      company,
      contacts,
      leads,
      activities,
      tasks,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/companies
 * Creates a new company account.
 */
export async function createCompany(req, res, next) {
  try {
    const payload = pickCompanyFields(req.body);
    payload.owner = req.user._id;

    const company = await Company.create(payload);

    res.status(201).json({
      success: true,
      message: 'Company created successfully.',
      company,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PUT /api/companies/:id
 * Updates an existing company account.
 */
export async function updateCompany(req, res, next) {
  try {
    const updates = pickCompanyFields(req.body);

    const company = await Company.findByIdAndUpdate(
      req.params.id,
      { $set: updates },
      { new: true, runValidators: true }
    ).populate('owner', 'name email role');

    if (!company) {
      return next(new ApiError(404, 'Company not found.'));
    }

    res.status(200).json({
      success: true,
      message: 'Company updated successfully.',
      company,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * DELETE /api/companies/:id
 * Deletes a company only if no dependent records reference it,
 * preventing orphaned references and unintended cascading deletions.
 */
export async function deleteCompany(req, res, next) {
  try {
    const { id } = req.params;
    const company = await Company.findById(id);

    if (!company) {
      return next(new ApiError(404, 'Company not found.'));
    }

    const [
      contactCount,
      leadCount,
      activityCount,
      campaignAccountCount,
      taskCount,
      notificationCount,
    ] = await Promise.all([
      Contact.countDocuments({ company: id }),
      Lead.countDocuments({ company: id }),
      Activity.countDocuments({ company: id }),
      CampaignAccount.countDocuments({ company: id }),
      Task.countDocuments({ company: id }),
      Notification.countDocuments({ relatedCompany: id }),
    ]);

    const dependencies = [];
    if (contactCount > 0) dependencies.push(`${contactCount} contact(s)`);
    if (leadCount > 0) dependencies.push(`${leadCount} lead(s)`);
    if (activityCount > 0) dependencies.push(`${activityCount} activity record(s)`);
    if (campaignAccountCount > 0) dependencies.push(`${campaignAccountCount} campaign enrollment(s)`);
    if (taskCount > 0) dependencies.push(`${taskCount} task(s)`);
    if (notificationCount > 0) dependencies.push(`${notificationCount} notification(s)`);

    if (dependencies.length > 0) {
      return next(
        new ApiError(
          409,
          `Cannot delete company because it is referenced by ${dependencies.join(', ')}. Remove or reassign linked records first.`
        )
      );
    }

    await company.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Company deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/companies/:id/recalculate-intent
 * Deterministically recalculates and persists a company's buying intent score.
 */
export async function recalculateCompanyIntent(req, res, next) {
  try {
    const company = await Company.findById(req.params.id);
    if (!company) {
      return next(new ApiError(404, 'Company not found.'));
    }

    const includeExplanation = Boolean(req.body?.includeExplanation);
    const result = await calculateCompanyIntentScore(company, { includeExplanation });

    company.intentScore = result.score;
    company.intentBreakdown = result.breakdown.map((item) => ({
      signal: item.label,
      score: item.score,
      maxScore: item.max,
      detail: item.detail || '',
    }));
    await company.save();

    res.status(200).json({
      success: true,
      intentScore: result.score,
      breakdown: result.breakdown,
      explanation: result.explanation,
      explanationSource: result.explanationSource,
      company,
    });
  } catch (error) {
    next(error);
  }
}
