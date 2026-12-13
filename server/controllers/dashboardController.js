import Activity from '../models/Activity.js';
import Campaign from '../models/Campaign.js';
import Company from '../models/Company.js';
import Contact from '../models/Contact.js';
import Lead from '../models/Lead.js';
import Notification from '../models/Notification.js';
import Task from '../models/Task.js';

/**
 * GET /api/dashboard/summary
 * Aggregates live database counts, chart breakdowns, and recent operational feeds.
 */
export async function getDashboardSummary(req, res, next) {
  try {
    const [
      totalCompanies,
      highIntentAccountsCount,
      totalContacts,
      totalLeads,
      convertedLeadsCount,
      totalCampaigns,
      activeCampaignsCount,
      totalTasks,
      totalActivities,
      unreadNotificationsCount,
      leadsByStatusAgg,
      tasksByStatusAgg,
      companiesByIndustryAgg,
      monthlyLeadGenerationAgg,
      salesRepPerformanceAgg,
      campaignPerformance,
      highIntentCompanies,
      recentLeads,
      recentActivities,
      upcomingTasks,
    ] = await Promise.all([
      Company.countDocuments(),
      Company.countDocuments({ intentScore: { $gte: 80 } }),
      Contact.countDocuments(),
      Lead.countDocuments(),
      Lead.countDocuments({ status: 'Converted' }),
      Campaign.countDocuments(),
      Campaign.countDocuments({ status: 'Active' }),
      Task.countDocuments(),
      Activity.countDocuments(),
      Notification.countDocuments({ recipient: req.user._id, isRead: false }),
      Lead.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } },
        { $project: { _id: 0, status: '$_id', count: 1 } },
      ]),
      Task.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } },
        { $project: { _id: 0, status: '$_id', count: 1 } },
      ]),
      Company.aggregate([
        { $group: { _id: '$industry', count: { $sum: 1 } } },
        { $project: { _id: 0, industry: '$_id', count: 1 } },
        { $sort: { count: -1 } },
      ]),
      Lead.aggregate([
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
            leads: { $sum: 1 },
            qualified: {
              $sum: {
                $cond: [
                  { $in: ['$status', ['Qualified', 'Proposal', 'Negotiation', 'Converted']] },
                  1,
                  0,
                ],
              },
            },
            converted: {
              $sum: { $cond: [{ $eq: ['$status', 'Converted'] }, 1, 0] },
            },
          },
        },
        { $sort: { _id: 1 } },
        { $limit: 6 },
        { $project: { _id: 0, month: '$_id', leads: 1, qualified: 1, converted: 1 } },
      ]),
      Lead.aggregate([
        { $match: { assignedRep: { $ne: null } } },
        {
          $group: {
            _id: '$assignedRep',
            activeDeals: {
              $sum: { $cond: [{ $not: [{ $in: ['$status', ['Converted', 'Lost']] }] }, 1, 0] },
            },
            converted: {
              $sum: { $cond: [{ $eq: ['$status', 'Converted'] }, 1, 0] },
            },
            totalValue: { $sum: '$estimatedValue' },
          },
        },
        {
          $lookup: {
            from: 'users',
            localField: '_id',
            foreignField: '_id',
            as: 'repUser',
          },
        },
        { $unwind: { path: '$repUser', preserveNullAndEmptyArrays: true } },
        {
          $project: {
            _id: 0,
            repId: '$_id',
            rep: { $ifNull: ['$repUser.name', 'Unassigned'] },
            activeDeals: 1,
            converted: 1,
            pipelineK: { $round: [{ $divide: ['$totalValue', 1000] }, 0] },
          },
        },
      ]),
      Campaign.find()
        .select('name enquiries convertedLeads status')
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
      Company.find({ intentScore: { $gte: 80 } })
        .select('name industry location accountStatus intentScore intentTrend')
        .sort({ intentScore: -1 })
        .limit(6)
        .lean(),
      Lead.find()
        .populate('company', 'name')
        .populate('assignedRep', 'name')
        .select('leadName status priority estimatedValue createdAt company assignedRep')
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
      Activity.find()
        .populate('company', 'name')
        .select('activityType visitorName visitedPage timestamp intentImpact company')
        .sort({ timestamp: -1 })
        .limit(5)
        .lean(),
      Task.find({ status: { $ne: 'Completed' } })
        .populate('company', 'name')
        .populate('assignedUser', 'name')
        .select('title dueDate priority status company assignedUser')
        .sort({ dueDate: 1 })
        .limit(5)
        .lean(),
    ]);

    const winRate =
      totalLeads > 0 ? Number(((convertedLeadsCount / totalLeads) * 100).toFixed(1)) : 0;

    res.status(200).json({
      success: true,
      summary: {
        kpis: {
          totalCompanies,
          totalContacts,
          totalLeads,
          highIntentAccounts: highIntentAccountsCount,
          totalCampaigns,
          activeCampaigns: activeCampaignsCount,
          convertedLeads: convertedLeadsCount,
          totalTasks,
          totalActivities,
          unreadNotifications: unreadNotificationsCount,
          winRate,
        },
        charts: {
          leadsByStatus: leadsByStatusAgg,
          tasksByStatus: tasksByStatusAgg,
          companiesByIndustry: companiesByIndustryAgg,
          monthlyLeadGeneration: monthlyLeadGenerationAgg,
          campaignPerformance: campaignPerformance.map((c) => ({
            id: c._id,
            name: c.name,
            shortName: c.name.split(' ').slice(0, 2).join(' '),
            enquiries: c.enquiries,
            convertedLeads: c.convertedLeads,
            status: c.status,
          })),
          highIntentCompanies,
          salesRepPerformance: salesRepPerformanceAgg,
        },
        feeds: {
          highIntentCompanies: highIntentCompanies.slice(0, 5),
          recentLeads,
          recentActivities,
          upcomingTasks,
        },
      },
    });
  } catch (error) {
    next(error);
  }
}
