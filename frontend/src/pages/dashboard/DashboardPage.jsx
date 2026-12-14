import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Building2,
  Clock,
  Flame,
  Megaphone,
  Target,
  Users,
} from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import EmptyState from '../../components/common/EmptyState';
import { DashboardSkeleton } from '../../components/common/Skeleton';
import StatCard from '../../components/dashboard/StatCard';
import IntentScoreBadge from '../../components/dashboard/IntentScoreBadge';
import {
  CampaignPerformanceChart,
  CompaniesByIndustryChart,
  HighIntentCompaniesChart,
  LeadsByStatusChart,
  MonthlyLeadGenerationChart,
  SalesRepPerformanceChart,
} from '../../components/dashboard/DashboardCharts';
import { getDashboardSummary } from '../../services/dashboardService';
import { formatCurrency, formatDate, formatDateTime } from '../../utils/formatters';
import { useAuth } from '../../hooks/useAuth';

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getDashboardSummary();
      setSummary(res);
    } catch (err) {
      setError(err?.message || 'Failed to load dashboard summary.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  if (loading) {
    return <DashboardSkeleton />;
  }

  if (error || !summary) {
    return (
      <Card>
        <div className="py-12 text-center space-y-3">
          <p className="text-sm text-rose-600 dark:text-[#FB7185]">
            {error || 'Unable to load dashboard.'}
          </p>
          <Button variant="secondary" size="sm" onClick={loadDashboard}>
            Retry
          </Button>
        </div>
      </Card>
    );
  }

  const payload = summary.summary || summary;
  const kpis = payload.kpis || {};
  const charts = payload.charts || {};
  const feeds = payload.feeds || {};
  const highIntentAccounts = feeds.highIntentCompanies || charts.highIntentCompanies || [];
  const activeCampaignsCount = kpis.activeCampaigns ?? 0;
  const convertedLeadsCount = kpis.convertedLeads ?? 0;
  const winRate = kpis.winRate ?? 0;
  const leadsByStatusData = (charts.leadsByStatus || []).map((item) => ({
    status: item.status || item._id,
    count: item.count,
  }));
  const companiesByIndustryData = (charts.companiesByIndustry || []).map((item) => ({
    industry: item.industry || item._id,
    count: item.count,
  }));
  const monthlyLeadGenerationData = charts.monthlyLeadGeneration || [];
  const salesRepPerformanceData = charts.salesRepPerformance || [];
  const campaignPerformanceData = (charts.campaignPerformance || []).map((c) => ({
    name: c.name,
    shortName: c.shortName || String(c.name || '').split(' ').slice(0, 2).join(' '),
    enquiries: c.enquiries ?? 0,
    convertedLeads: c.convertedLeads ?? 0,
  }));
  const highIntentChartData = (charts.highIntentCompanies || highIntentAccounts).slice(0, 6).map((c) => ({
    name: c.name,
    intentScore: c.intentScore ?? 0,
  }));
  const recentActivities = feeds.recentActivities || [];
  const recentLeads = feeds.recentLeads || [];
  const upcomingTasks = feeds.upcomingTasks || [];

  const todayFormatted = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  });

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb={todayFormatted}
        title={user ? `${getGreeting()}, ${user.name}` : 'Executive Intelligence Overview'}
        subtitle={`${kpis.totalCompanies ?? 0} tracked accounts · ${kpis.totalLeads ?? 0} active pipeline leads · ${highIntentAccounts.length} high-intent accounts (80+)`}
        actions={
          <>
            {user && <Badge variant="primary">{user.role}</Badge>}
            <Link to="/companies">
              <Button variant="secondary" size="sm">
                Explore Accounts
              </Button>
            </Link>
            <Link to="/campaigns">
              <Button size="sm">Manage Campaigns</Button>
            </Link>
          </>
        }
      />

      {/* 4 Focused Primary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          title="Total Companies"
          value={kpis.totalCompanies ?? 0}
          delta={`${highIntentAccounts.length} high-intent`}
          deltaLabel="active CRM accounts"
          icon={Building2}
          accent="brand"
        />
        <StatCard
          title="Total Contacts"
          value={kpis.totalContacts ?? 0}
          deltaLabel="verified decision makers"
          icon={Users}
          accent="sky"
        />
        <StatCard
          title="Active Leads"
          value={kpis.totalLeads ?? 0}
          delta={`${convertedLeadsCount} won (${winRate}%)`}
          deltaLabel="pipeline opportunities"
          icon={Target}
          accent="emerald"
        />
        <StatCard
          title="Active Campaigns"
          value={activeCampaignsCount}
          delta={`${campaignPerformanceData.length} total`}
          deltaLabel="multi-channel outreach"
          icon={Megaphone}
          accent="violet"
        />
      </div>

      {/* Top Asymmetric Chart Bento (8 + 4) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 min-w-0">
          <MonthlyLeadGenerationChart data={monthlyLeadGenerationData} />
        </div>
        <div className="lg:col-span-4 min-w-0">
          <LeadsByStatusChart data={leadsByStatusData} />
        </div>
      </div>

      {/* Secondary Analytical Charts (2 x 2 balanced grid) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <CompaniesByIndustryChart data={companiesByIndustryData} />
        <CampaignPerformanceChart data={campaignPerformanceData} />
        <HighIntentCompaniesChart data={highIntentChartData} />
        <SalesRepPerformanceChart data={salesRepPerformanceData} />
      </div>

      {/* Operational Intelligence Feeds */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        {/* High-Intent Companies */}
        <Card
          title="High-Intent Companies"
          subtitle="Accounts showing strong buying signals (80+)"
          action={
            <Link
              to="/companies"
              className="text-xs font-medium text-[#5B5CE2] dark:text-[#818CF8] hover:underline inline-flex items-center gap-1"
            >
              <span>View all</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          }
          noPadding
        >
          <div className="divide-y divide-[#EDF2F7] dark:divide-[#263449]">
            {highIntentAccounts.length > 0 ? (
              highIntentAccounts.slice(0, 5).map((company) => {
                const companyId = company._id || company.id;
                return (
                  <Link
                    key={companyId}
                    to={`/companies/${companyId}`}
                    className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-[#F8FAFC] dark:hover:bg-[#1B2940]/60 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9] truncate">
                        {company.name}
                      </p>
                      <p className="text-xs text-[#64748B] dark:text-[#94A3B8] truncate">
                        {company.industry} · {company.location}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <Badge>{company.accountStatus}</Badge>
                      <IntentScoreBadge score={company.intentScore} />
                    </div>
                  </Link>
                );
              })
            ) : (
              <EmptyState
                icon={Flame}
                title="No high-intent accounts yet"
                description="Accounts with intent scores of 80+ will appear here."
              />
            )}
          </div>
        </Card>

        {/* Recent Leads */}
        <Card
          title="Recent Leads"
          subtitle="Latest opportunities entering the pipeline"
          action={
            <Link
              to="/leads"
              className="text-xs font-medium text-[#5B5CE2] dark:text-[#818CF8] hover:underline inline-flex items-center gap-1"
            >
              <span>View all</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          }
          noPadding
        >
          <div className="divide-y divide-[#EDF2F7] dark:divide-[#263449]">
            {recentLeads.length > 0 ? (
              recentLeads.slice(0, 5).map((lead) => (
                <div
                  key={lead._id || lead.id}
                  className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-[#F8FAFC] dark:hover:bg-[#1B2940]/60 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9] truncate">
                      {lead.title || lead.leadName}
                    </p>
                    <p className="text-xs text-[#64748B] dark:text-[#94A3B8] truncate">
                      {(typeof lead.company === 'object' ? lead.company?.name : lead.companyName) ||
                        'Unassigned'}{' '}
                      · Rep:{' '}
                      {(typeof lead.assignedRep === 'object'
                        ? lead.assignedRep?.name
                        : lead.assignedRep) || 'Unassigned'}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-xs font-mono font-semibold text-[#334155] dark:text-[#CBD5E1] tabular-nums hidden sm:inline">
                      {formatCurrency(lead.estimatedValue)}
                    </span>
                    <Badge>{lead.status}</Badge>
                  </div>
                </div>
              ))
            ) : (
              <EmptyState
                icon={Target}
                title="No leads yet"
                description="Create a lead to start tracking deals across your pipeline."
              />
            )}
          </div>
        </Card>

        {/* Recent Activities */}
        <Card
          title="Recent Activities"
          subtitle="Live website visitor & intent touchpoints"
          action={
            <Link
              to="/activities"
              className="text-xs font-medium text-[#5B5CE2] dark:text-[#818CF8] hover:underline inline-flex items-center gap-1"
            >
              <span>View timeline</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          }
          noPadding
        >
          <div className="divide-y divide-[#EDF2F7] dark:divide-[#263449]">
            {recentActivities.length > 0 ? (
              recentActivities.slice(0, 5).map((act) => (
                <div
                  key={act._id || act.id}
                  className="px-5 py-3.5 flex items-start justify-between gap-3 hover:bg-[#F8FAFC] dark:hover:bg-[#1B2940]/60 transition-colors"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-[#EEF2FF] dark:bg-[#252B55] text-[#5B5CE2] dark:text-[#818CF8] flex items-center justify-center shrink-0 mt-0.5">
                      <Activity className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9] truncate">
                        {act.company?.name || act.companyName || 'Account'} ·{' '}
                        <span className="text-[#5B5CE2] dark:text-[#818CF8]">
                          {act.activityType}
                        </span>
                      </p>
                      <p className="text-xs text-[#64748B] dark:text-[#94A3B8] truncate">
                        {act.visitorName} visited {act.visitedPage}
                      </p>
                    </div>
                  </div>
                  <span className="text-[11px] font-mono text-[#64748B] dark:text-[#94A3B8] whitespace-nowrap tabular-nums">
                    {formatDateTime(act.timestamp || act.createdAt)}
                  </span>
                </div>
              ))
            ) : (
              <EmptyState
                icon={Activity}
                title="No activities recorded"
                description="Visitor touchpoints and intent signals will appear here."
              />
            )}
          </div>
        </Card>

        {/* Upcoming Tasks */}
        <Card
          title="Upcoming Tasks"
          subtitle="Open follow-ups across sales representatives"
          action={
            <Link
              to="/tasks"
              className="text-xs font-medium text-[#5B5CE2] dark:text-[#818CF8] hover:underline inline-flex items-center gap-1"
            >
              <span>Open tasks</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          }
          noPadding
        >
          <div className="divide-y divide-[#EDF2F7] dark:divide-[#263449]">
            {upcomingTasks.length > 0 ? (
              upcomingTasks.map((task) => (
                <div
                  key={task._id || task.id}
                  className="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-[#F8FAFC] dark:hover:bg-[#1B2940]/60 transition-colors"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-[#F1F5F9] dark:bg-[#1B2940] text-[#475569] dark:text-[#CBD5E1] flex items-center justify-center shrink-0 mt-0.5">
                      <Clock className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9] truncate">
                        {task.title}
                      </p>
                      <p className="text-xs text-[#64748B] dark:text-[#94A3B8] truncate">
                        {(typeof task.company === 'object'
                          ? task.company?.name
                          : task.companyName) || 'General'}{' '}
                        ·{' '}
                        {(typeof task.assignedUser === 'object'
                          ? task.assignedUser?.name
                          : task.assignedTo?.name || task.assignedUser) || 'Team'}{' '}
                        · Due {formatDate(task.dueDate)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Badge>{task.priority}</Badge>
                    <Badge>{task.status}</Badge>
                  </div>
                </div>
              ))
            ) : (
              <EmptyState
                icon={Clock}
                title="No upcoming tasks"
                description="Schedule follow-up actions to keep pipeline momentum high."
              />
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
