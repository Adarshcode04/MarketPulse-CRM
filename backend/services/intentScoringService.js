import Activity from '../models/Activity.js';
import CampaignAccount from '../models/CampaignAccount.js';
import Lead from '../models/Lead.js';
import { generateWithGemini } from './aiService.js';

export const INTENT_WEIGHTS = {
  activityImpact: {
    High: 16,
    Medium: 9,
    Low: 4,
  },
  activityCap: 45,
  recencyWindowDays: 14,
  recencyPointsPerEvent: 5,
  recencyCap: 20,
  campaignStatusPoints: {
    Converted: 15,
    Enquired: 12,
    Engaged: 8,
    Targeted: 4,
    'Opted Out': 0,
  },
  campaignCap: 15,
  leadStatusPoints: {
    Converted: 20,
    Negotiation: 18,
    Proposal: 15,
    Qualified: 12,
    Contacted: 8,
    New: 5,
    Lost: 1,
  },
  leadCap: 20,
};

/**
 * Computes a deterministic, transparent buying-intent score (0-100) from real CRM data.
 */
export async function calculateCompanyIntentScore(company, { includeExplanation = false } = {}) {
  const companyId = company._id;
  const [activities, campaignAccounts, leads] = await Promise.all([
    Activity.find({ company: companyId }).sort({ timestamp: -1 }).limit(50),
    CampaignAccount.find({ company: companyId }),
    Lead.find({ company: companyId }),
  ]);

  const now = Date.now();
  const recencyCutoff = now - INTENT_WEIGHTS.recencyWindowDays * 24 * 60 * 60 * 1000;

  let rawActivityPoints = 0;
  let recentEvents = 0;
  for (const act of activities) {
    rawActivityPoints += INTENT_WEIGHTS.activityImpact[act.intentImpact] || 4;
    const ts = act.timestamp ? new Date(act.timestamp).getTime() : 0;
    if (ts >= recencyCutoff) {
      recentEvents += 1;
    }
  }

  const activityScore = Math.min(INTENT_WEIGHTS.activityCap, rawActivityPoints);
  const recencyScore = Math.min(
    INTENT_WEIGHTS.recencyCap,
    recentEvents * INTENT_WEIGHTS.recencyPointsPerEvent
  );

  let rawCampaignPoints = 0;
  for (const ca of campaignAccounts) {
    const statusKey = ca.engagementStatus || ca.status;
    rawCampaignPoints += INTENT_WEIGHTS.campaignStatusPoints[statusKey] ?? 4;
  }
  const campaignScore = Math.min(INTENT_WEIGHTS.campaignCap, rawCampaignPoints);

  let bestLeadPoints = 0;
  for (const lead of leads) {
    const pts = INTENT_WEIGHTS.leadStatusPoints[lead.status] || 0;
    if (pts > bestLeadPoints) bestLeadPoints = pts;
  }
  const leadScore = Math.min(INTENT_WEIGHTS.leadCap, bestLeadPoints);

  const totalScore = Math.max(
    0,
    Math.min(100, Math.round(activityScore + recencyScore + campaignScore + leadScore))
  );

  const breakdown = [
    {
      label: 'Activity History & Impact',
      score: activityScore,
      max: INTENT_WEIGHTS.activityCap,
      detail: `${activities.length} recorded activities`,
    },
    {
      label: `Recent Interactions (${INTENT_WEIGHTS.recencyWindowDays}d)`,
      score: recencyScore,
      max: INTENT_WEIGHTS.recencyCap,
      detail: `${recentEvents} recent touchpoints`,
    },
    {
      label: 'Campaign Engagement',
      score: campaignScore,
      max: INTENT_WEIGHTS.campaignCap,
      detail: `${campaignAccounts.length} enrolled campaigns`,
    },
    {
      label: 'Lead Stage Progression',
      score: leadScore,
      max: INTENT_WEIGHTS.leadCap,
      detail: `${leads.length} associated leads`,
    },
  ];

  let explanation = `${company.name} scored ${totalScore}/100 based on ${activities.length} activities (${recentEvents} recent), ${campaignAccounts.length} campaign enrollments, and ${leads.length} leads.`;
  let explanationSource = 'deterministic';

  if (includeExplanation) {
    const prompt = `Explain this B2B buying-intent score in 2 concise sentences without changing any numbers.
Company: ${company.name} (${company.industry})
Score: ${totalScore}/100
Breakdown: Activity ${activityScore}/${INTENT_WEIGHTS.activityCap}, Recency ${recencyScore}/${INTENT_WEIGHTS.recencyCap}, Campaign ${campaignScore}/${INTENT_WEIGHTS.campaignCap}, Lead Stage ${leadScore}/${INTENT_WEIGHTS.leadCap}.`;
    const aiResult = await generateWithGemini(prompt, { temperature: 0.2, maxOutputTokens: 160 });
    if (aiResult.ok) {
      explanation = aiResult.text;
      explanationSource = aiResult.model;
    }
  }

  return {
    score: totalScore,
    breakdown,
    explanation,
    explanationSource,
  };
}
