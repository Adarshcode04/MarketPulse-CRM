import Campaign from '../models/Campaign.js';
import CampaignAccount from '../models/CampaignAccount.js';
import Company from '../models/Company.js';
import Lead from '../models/Lead.js';
import Notification from '../models/Notification.js';
import ApiError from '../utils/ApiError.js';
import {
  buildPaginationMeta,
  escapeRegex,
  parsePagination,
} from '../utils/queryHelpers.js';

const ALLOWED_SORT_FIELDS = [
  'name',
  'startDate',
  'endDate',
  'status',
  'minIntentScore',
  'createdAt',
];

const CAMPAIGN_WRITE_FIELDS = [
  'name',
  'type',
  'description',
  'targetIndustry',
  'targetLocation',
  'minIntentScore',
  'startDate',
  'endDate',
  'status',
  'targetedCompanies',
  'targetedContacts',
  'enquiries',
  'convertedLeads',
  'budget',
  'performanceSeries',
];

function pickCampaignFields(body = {}) {
  const payload = {};
  for (const field of CAMPAIGN_WRITE_FIELDS) {
    if (body[field] !== undefined) {
      payload[field] = body[field];
    }
  }
  return payload;
}

/**
 * GET /api/campaigns
 * Lists campaigns with search, type/status/industry filters, sorting, and pagination.
 */
export async function getCampaigns(req, res, next) {
  try {
    const {
      search,
      status,
      type,
      targetIndustry,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = req.query;

    const filter = {};
    if (search && String(search).trim()) {
      const regex = new RegExp(escapeRegex(String(search).trim()), 'i');
      filter.$or = [
        { name: regex },
        { description: regex },
        { targetIndustry: regex },
        { targetLocation: regex },
      ];
    }
    if (status) filter.status = String(status).trim();
    if (type) filter.type = String(type).trim();
    if (targetIndustry) filter.targetIndustry = String(targetIndustry).trim();

    const safeSortField = ALLOWED_SORT_FIELDS.includes(sortBy) ? sortBy : 'createdAt';
    const safeSortDir = String(sortOrder).toLowerCase() === 'asc' ? 1 : -1;

    const { page, limit, skip } = parsePagination(req.query, 10);

    const [campaigns, totalItems] = await Promise.all([
      Campaign.find(filter)
        .populate('createdBy', 'name email role')
        .sort({ [safeSortField]: safeSortDir, _id: -1 })
        .skip(skip)
        .limit(limit),
      Campaign.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      campaigns,
      pagination: buildPaginationMeta(totalItems, page, limit),
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/campaigns/:id
 * Returns campaign overview along with enrolled CampaignAccount companies.
 */
export async function getCampaignById(req, res, next) {
  try {
    const { id } = req.params;
    const campaign = await Campaign.findById(id).populate('createdBy', 'name email role');

    if (!campaign) {
      return next(new ApiError(404, 'Campaign not found.'));
    }

    const enrolledAccounts = await CampaignAccount.find({ campaign: id })
      .populate('company', 'name website industry location companySize accountStatus intentScore')
      .populate('enrolledBy', 'name email role')
      .sort({ enrolledAt: -1 });

    res.status(200).json({
      success: true,
      campaign,
      accounts: enrolledAccounts,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/campaigns
 * Creates a new marketing campaign.
 */
export async function createCampaign(req, res, next) {
  try {
    const payload = pickCampaignFields(req.body);
    payload.createdBy = req.user._id;

    const created = await Campaign.create(payload);
    const campaign = await Campaign.findById(created._id).populate(
      'createdBy',
      'name email role'
    );

    res.status(201).json({
      success: true,
      message: 'Campaign created successfully.',
      campaign,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PUT /api/campaigns/:id
 * Updates a campaign and validates start/end date order across existing & new values.
 */
export async function updateCampaign(req, res, next) {
  try {
    const existing = await Campaign.findById(req.params.id);
    if (!existing) {
      return next(new ApiError(404, 'Campaign not found.'));
    }

    const updates = pickCampaignFields(req.body);
    const effectiveStart = updates.startDate ? new Date(updates.startDate) : existing.startDate;
    const effectiveEnd = updates.endDate ? new Date(updates.endDate) : existing.endDate;

    if (
      Number.isNaN(effectiveStart.getTime()) ||
      Number.isNaN(effectiveEnd.getTime())
    ) {
      return next(new ApiError(400, 'Invalid startDate or endDate value.'));
    }
    if (effectiveEnd < effectiveStart) {
      return next(new ApiError(400, 'End date must be on or after start date.'));
    }

    const campaign = await Campaign.findByIdAndUpdate(
      req.params.id,
      { $set: updates },
      { new: true, runValidators: true }
    ).populate('createdBy', 'name email role');

    res.status(200).json({
      success: true,
      message: 'Campaign updated successfully.',
      campaign,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * DELETE /api/campaigns/:id
 * Deletes a campaign only if no CampaignAccount, Lead, or Notification records reference it.
 */
export async function deleteCampaign(req, res, next) {
  try {
    const { id } = req.params;
    const campaign = await Campaign.findById(id);

    if (!campaign) {
      return next(new ApiError(404, 'Campaign not found.'));
    }

    const [accountCount, leadCount, notificationCount] = await Promise.all([
      CampaignAccount.countDocuments({ campaign: id }),
      Lead.countDocuments({ campaign: id }),
      Notification.countDocuments({ relatedCampaign: id }),
    ]);

    const dependencies = [];
    if (accountCount > 0) dependencies.push(`${accountCount} enrolled company account(s)`);
    if (leadCount > 0) dependencies.push(`${leadCount} lead(s)`);
    if (notificationCount > 0) dependencies.push(`${notificationCount} notification(s)`);

    if (dependencies.length > 0) {
      return next(
        new ApiError(
          409,
          `Cannot delete campaign because it is referenced by ${dependencies.join(', ')}. Remove or unenroll linked records first.`
        )
      );
    }

    await campaign.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Campaign deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/campaigns/:id/accounts
 * Enrolls a Company into a Campaign via CampaignAccount, preventing duplicates.
 */
export async function enrollCampaignAccount(req, res, next) {
  try {
    const { id: campaignId } = req.params;
    const { company: companyId, engagementStatus, intentScoreAtEnrollment, touchesCount } =
      req.body || {};

    if (!companyId) {
      return next(new ApiError(400, 'Company ID is required.'));
    }

    const [campaign, company] = await Promise.all([
      Campaign.findById(campaignId),
      Company.findById(companyId),
    ]);

    if (!campaign) {
      return next(new ApiError(404, 'Campaign not found.'));
    }
    if (!company) {
      return next(new ApiError(404, 'Company not found.'));
    }

    const existingEnrollment = await CampaignAccount.findOne({
      campaign: campaignId,
      company: companyId,
    });
    if (existingEnrollment) {
      return next(new ApiError(409, 'Company is already enrolled in this campaign.'));
    }

    const created = await CampaignAccount.create({
      campaign: campaignId,
      company: companyId,
      engagementStatus: engagementStatus || 'Targeted',
      intentScoreAtEnrollment:
        intentScoreAtEnrollment !== undefined ? intentScoreAtEnrollment : company.intentScore,
      touchesCount: touchesCount !== undefined ? touchesCount : 0,
      enrolledBy: req.user._id,
    });

    const enrolledCount = await CampaignAccount.countDocuments({ campaign: campaignId });
    await Campaign.findByIdAndUpdate(campaignId, { $set: { targetedCompanies: enrolledCount } });

    const enrollment = await CampaignAccount.findById(created._id)
      .populate('company', 'name website industry location companySize accountStatus intentScore')
      .populate('enrolledBy', 'name email role');

    res.status(201).json({
      success: true,
      message: 'Company enrolled in campaign successfully.',
      enrollment,
      targetedCompanies: enrolledCount,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * DELETE /api/campaigns/:id/accounts
 * Unenrolls a Company from a Campaign (accepts company ID in body.company or query.company).
 */
export async function removeCampaignAccount(req, res, next) {
  try {
    const { id: campaignId } = req.params;
    const companyId = req.body?.company || req.query?.company;

    if (!companyId) {
      return next(new ApiError(400, 'Company ID is required to unenroll.'));
    }

    const campaignExists = await Campaign.exists({ _id: campaignId });
    if (!campaignExists) {
      return next(new ApiError(404, 'Campaign not found.'));
    }

    const deleted = await CampaignAccount.findOneAndDelete({
      campaign: campaignId,
      company: companyId,
    });

    if (!deleted) {
      return next(new ApiError(404, 'Company enrollment not found for this campaign.'));
    }

    const enrolledCount = await CampaignAccount.countDocuments({ campaign: campaignId });
    await Campaign.findByIdAndUpdate(campaignId, { $set: { targetedCompanies: enrolledCount } });

    res.status(200).json({
      success: true,
      message: 'Company removed from campaign successfully.',
      targetedCompanies: enrolledCount,
    });
  } catch (error) {
    next(error);
  }
}
