import mongoose from 'mongoose';
import Activity from '../models/Activity.js';
import CampaignAccount from '../models/CampaignAccount.js';
import Company from '../models/Company.js';
import Contact from '../models/Contact.js';
import Lead from '../models/Lead.js';
import ApiError from '../utils/ApiError.js';
import { escapeRegex } from '../utils/queryHelpers.js';
import { extractJsonObject, generateWithGemini } from '../services/aiService.js';

const ALLOWED_LEAD_STATUSES = [
  'New',
  'Contacted',
  'Qualified',
  'Proposal',
  'Negotiation',
  'Converted',
  'Lost',
];

const ALLOWED_COMPANY_STATUSES = ['Active', 'Target Account', 'Prospect', 'Inactive'];

/**
 * POST /api/ai/account-summary/:companyId
 * Generates an AI account summary (with deterministic fallback) from real CRM data.
 */
export async function generateAccountSummary(req, res, next) {
  try {
    const { companyId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(companyId)) {
      return next(new ApiError(400, 'Invalid company ID.'));
    }

    const company = await Company.findById(companyId);
    if (!company) {
      return next(new ApiError(404, 'Company not found.'));
    }

    const [contacts, leads, activities, enrollments] = await Promise.all([
      Contact.find({ company: companyId }).select('name designation department status').limit(10),
      Lead.find({ company: companyId }).select('leadName status priority estimatedValue').limit(10),
      Activity.find({ company: companyId })
        .select('activityType visitedPage intentImpact timestamp')
        .sort({ timestamp: -1 })
        .limit(10),
      CampaignAccount.find({ company: companyId }).populate('campaign', 'name status').limit(10),
    ]);

    const fallback = {
      overview: `${company.name} is a ${company.companySize} ${company.industry} account (${company.location}) with an intent score of ${company.intentScore}/100 and status "${company.accountStatus}".`,
      opportunities: [
        leads.length > 0
          ? `${leads.length} active lead(s) — top stage: ${leads[0].status} (${leads[0].priority} priority).`
          : 'No active leads yet; high-intent signals warrant outbound qualification.',
        contacts.length > 0
          ? `${contacts.length} key contact(s) mapped, including ${contacts[0].name} (${contacts[0].designation}).`
          : 'Identify and map decision-maker contacts.',
      ],
      risks: [
        activities.length === 0
          ? 'No recent website or engagement activities recorded.'
          : `${activities.filter((a) => a.intentImpact === 'High').length} high-impact activities recorded recently.`,
        enrollments.length === 0
          ? 'Not enrolled in any active marketing campaigns.'
          : `Enrolled in ${enrollments.length} campaign(s).`,
      ],
      recommendedActions: [
        'Schedule a targeted discovery call with primary decision-makers.',
        'Share a tailored case study relevant to their industry.',
      ],
    };

    const prompt = `You are a B2B revenue intelligence analyst. Summarize this account in JSON with keys: "overview" (string), "opportunities" (array of 2-3 strings), "risks" (array of 2 strings), "recommendedActions" (array of 2-3 strings).
Company: ${company.name}, Industry: ${company.industry}, Size: ${company.companySize}, Status: ${company.accountStatus}, Intent: ${company.intentScore}/100.
Contacts (${contacts.length}): ${contacts.map((c) => `${c.name} (${c.designation})`).join(', ') || 'None'}.
Leads (${leads.length}): ${leads.map((l) => `${l.leadName} [${l.status}, ${l.priority}]`).join(', ') || 'None'}.
Recent Activities (${activities.length}): ${activities.map((a) => `${a.activityType} (${a.intentImpact})`).join(', ') || 'None'}.
Campaigns (${enrollments.length}): ${enrollments.map((e) => e.campaign?.name || 'Campaign').join(', ') || 'None'}.`;

    const aiResult = await generateWithGemini(prompt, { temperature: 0.25, maxOutputTokens: 500 });
    const parsed = aiResult.ok ? extractJsonObject(aiResult.text) : null;

    res.status(200).json({
      success: true,
      summary: parsed && parsed.overview ? parsed : fallback,
      source: parsed && parsed.overview ? aiResult.model : 'deterministic-fallback',
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/ai/sales-assistant
 * Provides contextual sales recommendations for a lead, company, or question.
 */
export async function salesAssistant(req, res, next) {
  try {
    const { question, leadId, companyId } = req.body || {};
    if (!question || String(question).trim().length < 3) {
      return next(new ApiError(400, 'Please provide a question (at least 3 characters).'));
    }
    if (String(question).length > 800) {
      return next(new ApiError(400, 'Question must be 800 characters or fewer.'));
    }

    let contextText = '';
    if (leadId && mongoose.Types.ObjectId.isValid(leadId)) {
      const lead = await Lead.findById(leadId)
        .populate('company', 'name industry intentScore')
        .populate('contact', 'name designation');
      if (lead) {
        contextText += `Lead: ${lead.leadName}, Stage: ${lead.status}, Priority: ${lead.priority}, Company: ${lead.company?.name || 'N/A'} (Intent ${lead.company?.intentScore ?? 'N/A'}). `;
      }
    }
    if (companyId && mongoose.Types.ObjectId.isValid(companyId)) {
      const company = await Company.findById(companyId).select('name industry intentScore accountStatus');
      if (company) {
        contextText += `Company: ${company.name} (${company.industry}, Status: ${company.accountStatus}, Intent: ${company.intentScore}/100). `;
      }
    }

    const fallbackReply = `Recommended next steps${contextText ? ` for ${contextText.trim()}` : ''}:
1. Lead with a concise value proposition tied to their industry pain points.
2. Reference recent engagement signals and propose a 15-minute discovery call.
3. Confirm decision-makers, budget timeline, and next milestone before sending a proposal.`;

    const prompt = `You are MarketPulse AI Sales Assistant. Answer concisely with 3 actionable B2B sales recommendations.
Context: ${contextText || 'General B2B sales pipeline.'}
User Question: ${String(question).trim()}`;

    const aiResult = await generateWithGemini(prompt, { temperature: 0.35, maxOutputTokens: 450 });

    res.status(200).json({
      success: true,
      answer: aiResult.ok ? aiResult.text : fallbackReply,
      source: aiResult.ok ? aiResult.model : 'deterministic-fallback',
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/ai/search
 * Converts natural language into safe, validated Mongoose filters.
 */
export async function naturalLanguageSearch(req, res, next) {
  try {
    const { query } = req.body || {};
    if (!query || String(query).trim().length < 2) {
      return next(new ApiError(400, 'Search query is required.'));
    }
    if (String(query).length > 300) {
      return next(new ApiError(400, 'Search query must be 300 characters or fewer.'));
    }

    const rawQuery = String(query).trim();
    const lower = rawQuery.toLowerCase();

    // Deterministic intent parser fallback
    let parsedFilter = {
      entity: lower.includes('lead') ? 'leads' : lower.includes('contact') ? 'contacts' : 'companies',
      keyword: '',
      minIntentScore: lower.includes('high intent') ? 75 : null,
      industry: null,
      status: null,
    };

    const prompt = `Convert this CRM search query into a strict JSON object with keys:
- "entity": one of "companies", "leads", "contacts"
- "keyword": short search keyword string or ""
- "minIntentScore": number 0-100 or null
- "industry": string or null
- "status": string or null
Query: "${rawQuery}"`;

    const aiResult = await generateWithGemini(prompt, { temperature: 0.1, maxOutputTokens: 200 });
    const aiJson = aiResult.ok ? extractJsonObject(aiResult.text) : null;
    if (aiJson && ['companies', 'leads', 'contacts'].includes(aiJson.entity)) {
      parsedFilter = {
        entity: aiJson.entity,
        keyword: typeof aiJson.keyword === 'string' ? aiJson.keyword.slice(0, 80) : '',
        minIntentScore:
          typeof aiJson.minIntentScore === 'number' &&
          aiJson.minIntentScore >= 0 &&
          aiJson.minIntentScore <= 100
            ? aiJson.minIntentScore
            : null,
        industry: typeof aiJson.industry === 'string' ? aiJson.industry.slice(0, 60) : null,
        status: typeof aiJson.status === 'string' ? aiJson.status.slice(0, 40) : null,
      };
    }

    // Build safe, allowlisted Mongoose query
    let results = [];
    if (parsedFilter.entity === 'companies') {
      const filter = {};
      if (parsedFilter.keyword) {
        const rx = new RegExp(escapeRegex(parsedFilter.keyword), 'i');
        filter.$or = [{ name: rx }, { industry: rx }, { location: rx }];
      }
      if (parsedFilter.minIntentScore !== null) {
        filter.intentScore = { $gte: parsedFilter.minIntentScore };
      }
      if (parsedFilter.industry) {
        filter.industry = new RegExp(escapeRegex(parsedFilter.industry), 'i');
      }
      if (parsedFilter.status && ALLOWED_COMPANY_STATUSES.includes(parsedFilter.status)) {
        filter.accountStatus = parsedFilter.status;
      }
      results = await Company.find(filter)
        .select('name industry location companySize accountStatus intentScore')
        .sort({ intentScore: -1 })
        .limit(12);
    } else if (parsedFilter.entity === 'leads') {
      const filter = {};
      if (parsedFilter.keyword) {
        const rx = new RegExp(escapeRegex(parsedFilter.keyword), 'i');
        filter.$or = [{ leadName: rx }, { source: rx }, { email: rx }];
      }
      if (parsedFilter.status && ALLOWED_LEAD_STATUSES.includes(parsedFilter.status)) {
        filter.status = parsedFilter.status;
      }
      results = await Lead.find(filter)
        .populate('company', 'name industry intentScore')
        .select('leadName status priority estimatedValue source')
        .sort({ createdAt: -1 })
        .limit(12);
    } else {
      const filter = {};
      const kw = parsedFilter.keyword || rawQuery;
      const rx = new RegExp(escapeRegex(kw), 'i');
      filter.$or = [{ name: rx }, { email: rx }, { designation: rx }, { department: rx }];
      results = await Contact.find(filter)
        .populate('company', 'name industry')
        .select('name email designation department status')
        .sort({ createdAt: -1 })
        .limit(12);
    }

    res.status(200).json({
      success: true,
      interpretedFilter: parsedFilter,
      results,
      source: aiJson ? aiResult.model : 'deterministic-fallback',
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/ai/generate-campaign
 * Generates a structured B2B campaign draft for user review before saving.
 */
export async function generateCampaignDraft(req, res, next) {
  try {
    const {
      goal,
      targetIndustry = 'Cloud Software',
      targetLocation = 'North America',
      campaignType = 'Email Outreach',
    } = req.body || {};

    if (!goal || String(goal).trim().length < 5) {
      return next(new ApiError(400, 'Please describe your campaign goal (at least 5 characters).'));
    }

    const fallbackDraft = {
      name: `${targetIndustry} ${campaignType}`,
      type: campaignType,
      description: `Targeted ${campaignType.toLowerCase()} campaign focused on: ${String(goal).trim()}.`,
      targetIndustry,
      targetLocation,
      minIntentScore: 70,
      suggestedContent: `Subject: Solving key ${targetIndustry} bottlenecks\n\nHi {{first_name}},\nWe noticed your team is evaluating solutions in ${targetIndustry}. Let's schedule a brief 15-minute walkthrough tailored to ${targetLocation} teams.`,
    };

    const prompt = `Generate a B2B marketing campaign draft as JSON with keys: "name", "type" (one of "Account-Based Marketing", "Email Outreach", "Webinar Series", "LinkedIn Paid", "Content Syndication"), "description", "targetIndustry", "targetLocation", "minIntentScore" (number 0-100), "suggestedContent" (short email/ad copy).
Goal: ${String(goal).trim()}
Preferred Industry: ${targetIndustry}
Preferred Location: ${targetLocation}
Preferred Type: ${campaignType}`;

    const aiResult = await generateWithGemini(prompt, { temperature: 0.4, maxOutputTokens: 500 });
    const parsed = aiResult.ok ? extractJsonObject(aiResult.text) : null;

    res.status(200).json({
      success: true,
      draft: parsed && parsed.name ? parsed : fallbackDraft,
      source: parsed && parsed.name ? aiResult.model : 'deterministic-fallback',
    });
  } catch (error) {
    next(error);
  }
}
