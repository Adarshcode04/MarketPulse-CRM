import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  Calendar,
  CheckCircle2,
  MapPin,
  Megaphone,
  Target,
  Trash2,
  TrendingUp,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useTheme } from '../../hooks/useTheme';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import SearchBar from '../../components/common/SearchBar';
import EmptyState from '../../components/common/EmptyState';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import StatCard from '../../components/dashboard/StatCard';
import IntentScoreBadge from '../../components/dashboard/IntentScoreBadge';
import { useAuth } from '../../hooks/useAuth';
import {
  enrollCampaignAccounts,
  getCampaignById,
  removeCampaignAccount,
} from '../../services/campaignService';
import { getCompanies } from '../../services/companyService';
import { formatDate } from '../../utils/formatters';

const ALLOWED_MANAGE_ROLES = ['Admin', 'Sales Manager', 'Marketing Manager'];

export default function CampaignDetailsPage() {
  const { isDark } = useTheme();
  const { id } = useParams();
  const { user } = useAuth();

  const [campaign, setCampaign] = useState(null);
  const [enrolledAccounts, setEnrolledAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [allCompanies, setAllCompanies] = useState([]);
  const [companiesLoading, setCompaniesLoading] = useState(true);
  const [companiesError, setCompaniesError] = useState('');

  const [companySearch, setCompanySearch] = useState('');
  const [selectedCompanyIds, setSelectedCompanyIds] = useState([]);
  const [enrolling, setEnrolling] = useState(false);

  const [confirmingRemoval, setConfirmingRemoval] = useState(null);
  const [removingCompanyId, setRemovingCompanyId] = useState('');

  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const canManageAccounts = ALLOWED_MANAGE_ROLES.includes(user?.role);

  const fetchCampaignDetails = useCallback(async () => {
    const res = await getCampaignById(id);
    setCampaign(res.campaign || null);
    setEnrolledAccounts(res.enrolledAccounts || res.accounts || []);
    return res;
  }, [id]);

  const loadCompanies = useCallback(async () => {
    setCompaniesLoading(true);
    setCompaniesError('');
    try {
      const firstPage = await getCompanies({ page: 1, limit: 100 });
      const collected = [...(firstPage.companies || [])];
      const totalPages = firstPage.pagination?.totalPages || 1;

      for (let page = 2; page <= totalPages; page += 1) {
        const nextPage = await getCompanies({ page, limit: 100 });
        if (nextPage.companies?.length) {
          collected.push(...nextPage.companies);
        }
      }

      setAllCompanies(collected);
    } catch (err) {
      setCompaniesError(err?.message || 'Unable to load companies.');
    } finally {
      setCompaniesLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function init() {
      setLoading(true);
      setError('');
      try {
        const res = await getCampaignById(id);
        if (!active) return;
        setCampaign(res.campaign || null);
        setEnrolledAccounts(res.enrolledAccounts || res.accounts || []);
      } catch (err) {
        if (!active) return;
        setError(err?.message || 'Unable to load campaign details.');
        setCampaign(null);
      } finally {
        if (active) setLoading(false);
      }
    }
    init();
    loadCompanies();
    return () => {
      active = false;
    };
  }, [id, loadCompanies]);

  const associatedAccounts = useMemo(
    () =>
      enrolledAccounts
        .map((item) => {
          const companyObj = item.company && typeof item.company === 'object' ? item.company : null;
          const companyId = companyObj?._id || companyObj?.id || item.company;
          if (!companyId) return null;
          return {
            enrollmentId: item._id || item.id || String(companyId),
            companyId: String(companyId),
            company: companyObj || { _id: companyId, name: 'Unknown Company' },
            engagementStatus: item.engagementStatus || 'Targeted',
          };
        })
        .filter(Boolean),
    [enrolledAccounts]
  );

  const enrolledCompanyIdSet = useMemo(
    () => new Set(associatedAccounts.map((item) => item.companyId)),
    [associatedAccounts]
  );

  const eligibleCompanies = useMemo(
    () =>
      allCompanies.filter((company) => {
        const cmpId = String(company._id || company.id || '');
        return cmpId && !enrolledCompanyIdSet.has(cmpId);
      }),
    [allCompanies, enrolledCompanyIdSet]
  );

  const filteredEligibleCompanies = useMemo(() => {
    const term = companySearch.trim().toLowerCase();
    if (!term) return eligibleCompanies;
    return eligibleCompanies.filter((company) =>
      [company.name, company.industry, company.location, company.companySize]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term))
    );
  }, [eligibleCompanies, companySearch]);

  // Keep selections valid whenever enrolled accounts update
  useEffect(() => {
    setSelectedCompanyIds((prev) =>
      prev.filter((companyId) => !enrolledCompanyIdSet.has(String(companyId)))
    );
  }, [enrolledCompanyIdSet]);

  const toggleCompanySelection = (companyId) => {
    if (enrolling) return;
    const normalizedId = String(companyId);
    setSelectedCompanyIds((prev) =>
      prev.includes(normalizedId)
        ? prev.filter((item) => item !== normalizedId)
        : [...prev, normalizedId]
    );
  };

  const visibleEligibleIds = useMemo(
    () => filteredEligibleCompanies.map((c) => String(c._id || c.id)),
    [filteredEligibleCompanies]
  );

  const allVisibleSelected =
    visibleEligibleIds.length > 0 &&
    visibleEligibleIds.every((cmpId) => selectedCompanyIds.includes(cmpId));

  const handleToggleSelectAllVisible = () => {
    if (enrolling || visibleEligibleIds.length === 0) return;
    if (allVisibleSelected) {
      setSelectedCompanyIds((prev) => prev.filter((item) => !visibleEligibleIds.includes(item)));
    } else {
      setSelectedCompanyIds((prev) => Array.from(new Set([...prev, ...visibleEligibleIds])));
    }
  };

  const handleEnrollSelected = async () => {
    if (enrolling || selectedCompanyIds.length === 0) return;

    const idsToEnroll = selectedCompanyIds.filter(
      (cmpId) => !enrolledCompanyIdSet.has(String(cmpId))
    );
    if (idsToEnroll.length === 0) {
      setSelectedCompanyIds([]);
      return;
    }

    setEnrolling(true);
    setFeedback({ type: '', message: '' });

    let enrolledCount = 0;
    let conflictCount = 0;
    const failedIds = [];
    let firstErrorMessage = '';

    // Enroll sequentially to keep backend targetedCompanies count updates consistent
    for (const cmpId of idsToEnroll) {
      try {
        await enrollCampaignAccounts(id, cmpId);
        enrolledCount += 1;
      } catch (err) {
        if (err?.status === 409) {
          conflictCount += 1;
          if (!firstErrorMessage) firstErrorMessage = err.message;
        } else {
          failedIds.push(cmpId);
          if (!firstErrorMessage) {
            firstErrorMessage = err?.message || 'Unable to enroll selected company.';
          }
          if (err?.status === 403 || err?.status === 404 || err?.status === 0) {
            const remaining = idsToEnroll.slice(idsToEnroll.indexOf(cmpId) + 1);
            failedIds.push(...remaining);
            break;
          }
        }
      }
    }

    if (enrolledCount > 0 || conflictCount > 0) {
      try {
        await fetchCampaignDetails();
      } catch {
        // Ignore refresh error after partial mutation; existing feedback still displays
      }
    }

    setSelectedCompanyIds(failedIds);

    if (enrolledCount > 0 && failedIds.length === 0 && conflictCount === 0) {
      setFeedback({
        type: 'success',
        message:
          enrolledCount === 1
            ? 'Enrolled 1 company in this campaign.'
            : `Enrolled ${enrolledCount} companies in this campaign.`,
      });
    } else if (enrolledCount > 0) {
      const notes = [];
      if (conflictCount > 0) notes.push(`${conflictCount} already enrolled (409 conflict)`);
      if (failedIds.length > 0) notes.push(`${failedIds.length} failed (${firstErrorMessage})`);
      setFeedback({
        type: failedIds.length > 0 ? 'error' : 'success',
        message: `Enrolled ${enrolledCount} company(ies); ${notes.join('; ')}.`,
      });
    } else if (conflictCount > 0 && failedIds.length === 0) {
      setFeedback({
        type: 'error',
        message:
          conflictCount === 1
            ? firstErrorMessage || 'Company is already enrolled in this campaign (409 conflict).'
            : `${conflictCount} selected companies were already enrolled in this campaign (409 conflict).`,
      });
    } else {
      setFeedback({
        type: 'error',
        message: firstErrorMessage || 'Unable to enroll selected companies.',
      });
    }

    setEnrolling(false);
  };

  const handleConfirmRemove = async () => {
    if (!confirmingRemoval || removingCompanyId) return;
    const target = confirmingRemoval;

    setRemovingCompanyId(target.companyId);
    setFeedback({ type: '', message: '' });

    try {
      await removeCampaignAccount(id, target.companyId);
      await fetchCampaignDetails();
      setFeedback({
        type: 'success',
        message: `Removed "${target.companyName}" from this campaign.`,
      });
    } catch (err) {
      if (err?.status === 409) {
        setFeedback({
          type: 'error',
          message: `Conflict (409): ${err.message || 'Cannot remove company due to a conflict.'}`,
        });
      } else {
        setFeedback({
          type: 'error',
          message: err?.message || `Unable to remove "${target.companyName}" from campaign.`,
        });
        if (err?.status === 404) {
          fetchCampaignDetails().catch(() => {});
        }
      }
    } finally {
      setRemovingCompanyId('');
      setConfirmingRemoval(null);
    }
  };

  if (loading) {
    return (
      <Card>
        <div className="py-16">
          <LoadingSpinner label="Loading campaign details..." />
        </div>
      </Card>
    );
  }

  if (error || !campaign) {
    return (
      <Card>
        <EmptyState
          icon={Megaphone}
          title={error ? 'Unable to load campaign' : 'Campaign not found'}
          description={error || 'The requested campaign does not exist.'}
          action={
            <Link to="/campaigns">
              <Button variant="secondary" icon={ArrowLeft}>
                Back to Campaigns
              </Button>
            </Link>
          }
        />
      </Card>
    );
  }

  const conversionRate =
    campaign.enquiries > 0
      ? `${((campaign.convertedLeads / campaign.enquiries) * 100).toFixed(1)}%`
      : '0.0%';

  return (
    <div className="space-y-6">
      <PageHeader
        title={campaign.name}
        subtitle={campaign.description}
        breadcrumb={
          <Link
            to="/campaigns"
            className="inline-flex items-center gap-1 text-xs font-medium text-[#5B5CE2] dark:text-[#818CF8] hover:text-[#4F46E5] dark:hover:text-[#A5B4FC]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Campaigns</span>
          </Link>
        }
        actions={<Badge dot>{campaign.status}</Badge>}
      />

      {/* Campaign KPI Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard
          title="Targeted Companies"
          value={campaign.targetedCompanies}
          icon={Building2}
          accent="brand"
        />
        <StatCard
          title="Targeted Contacts"
          value={campaign.targetedContacts}
          icon={Users}
          accent="sky"
        />
        <StatCard
          title="Enquiries"
          value={campaign.enquiries}
          icon={Target}
          accent="amber"
        />
        <StatCard
          title="Converted Leads"
          value={campaign.convertedLeads}
          icon={CheckCircle2}
          accent="emerald"
        />
        <StatCard
          title="Conversion Rate"
          value={conversionRate}
          icon={TrendingUp}
          accent="violet"
        />
      </div>

      {/* Overview & Visualization */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Card title="Campaign Overview & Audience" subtitle="Targeting criteria and schedule">
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between gap-2">
              <dt className="text-[#64748B] dark:text-[#94A3B8]">Campaign Type</dt>
              <dd className="font-medium text-[#0F172A] dark:text-[#F1F5F9] text-right">{campaign.type}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[#64748B] dark:text-[#94A3B8]">Target Industry</dt>
              <dd className="font-medium text-[#0F172A] dark:text-[#F1F5F9] text-right">{campaign.targetIndustry}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[#64748B] dark:text-[#94A3B8] flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-[#94A3B8] dark:text-[#64748B] shrink-0" />
                Target Location
              </dt>
              <dd className="font-medium text-[#0F172A] dark:text-[#F1F5F9] text-right">{campaign.targetLocation}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[#64748B] dark:text-[#94A3B8]">Min Intent Score</dt>
              <dd className="font-semibold text-[#5B5CE2] dark:text-[#818CF8] tabular-nums">
                {campaign.minIntentScore}+
              </dd>
            </div>
            <div className="flex justify-between gap-2 pt-2 border-t border-[#EDF2F7] dark:border-[#263449]">
              <dt className="text-[#64748B] dark:text-[#94A3B8] flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-[#94A3B8] dark:text-[#64748B] shrink-0" />
                Duration
              </dt>
              <dd className="text-[#334155] dark:text-[#CBD5E1] tabular-nums text-xs text-right">
                {formatDate(campaign.startDate)} – {formatDate(campaign.endDate)}
              </dd>
            </div>
          </dl>
        </Card>

        <Card
          title="Weekly Campaign Performance"
          subtitle="Enquiries vs converted leads across campaign weeks"
          className="lg:col-span-2"
        >
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={campaign.performanceSeries || []}
                margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke={isDark ? '#1E293B' : '#E2E8F0'}
                  vertical={false}
                />
                <XAxis
                  dataKey="week"
                  tick={{ fontSize: 11, fill: isDark ? '#94A3B8' : '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: isDark ? '#94A3B8' : '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: isDark ? '#1E293B' : '#F8FAFC' }}
                  contentStyle={{
                    backgroundColor: isDark ? '#1B2940' : '#0F172A',
                    border: `1px solid ${isDark ? '#263449' : '#1E293B'}`,
                    borderRadius: '10px',
                    color: '#F1F5F9',
                    fontSize: '12px',
                  }}
                />
                <Legend
                  iconType="circle"
                  wrapperStyle={{ fontSize: '12px', color: isDark ? '#CBD5E1' : '#475569' }}
                />
                <Bar
                  dataKey="enquiries"
                  name="Enquiries"
                  fill={isDark ? '#818CF8' : '#5B5CE2'}
                  radius={[4, 4, 0, 0]}
                  maxBarSize={36}
                />
                <Bar
                  dataKey="conversions"
                  name="Converted Leads"
                  fill={isDark ? '#34D399' : '#10B981'}
                  radius={[4, 4, 0, 0]}
                  maxBarSize={36}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Shared Enrollment & Removal Feedback Banner */}
      {feedback.message && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs font-medium ${
            feedback.type === 'success'
              ? 'border-emerald-200 dark:border-emerald-500/30 bg-emerald-50 dark:bg-emerald-500/10 text-emerald-800 dark:text-[#34D399]'
              : 'border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-[#FB7185]'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span className="break-words">{feedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback({ type: '', message: '' })}
            aria-label="Dismiss notification"
            className="p-1 rounded-md hover:bg-black/5 shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Enrolled Companies */}
      <Card
        title={`Associated Target Companies (${associatedAccounts.length})`}
        subtitle="Matched accounts currently enrolled in this campaign"
        noPadding
      >
        {associatedAccounts.length > 0 ? (
          <div className="divide-y divide-[#EDF2F7] dark:divide-[#263449]">
            {associatedAccounts.map((item) => {
              const cmp = item.company;
              const isRemoving = removingCompanyId === item.companyId;
              return (
                <div
                  key={item.enrollmentId}
                  className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#F8FAFC] dark:hover:bg-[#1B2940]/60 transition-colors"
                >
                  <div className="min-w-0">
                    <Link
                      to={`/companies/${item.companyId}`}
                      className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9] hover:text-[#5B5CE2] dark:hover:text-[#818CF8] transition-colors block truncate"
                    >
                      {cmp.name}
                    </Link>
                    <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5 truncate">
                      {[cmp.industry, cmp.location].filter(Boolean).join(' · ') || 'CRM Account'}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    {cmp.accountStatus && <Badge>{cmp.accountStatus}</Badge>}
                    {item.engagementStatus && <Badge variant="primary">{item.engagementStatus}</Badge>}
                    <IntentScoreBadge score={cmp.intentScore ?? 0} />
                    {canManageAccounts && (
                      <Button
                        variant="ghost"
                        size="sm"
                        icon={Trash2}
                        disabled={isRemoving || Boolean(removingCompanyId)}
                        onClick={() =>
                          setConfirmingRemoval({
                            companyId: item.companyId,
                            companyName: cmp.name || 'this company',
                          })
                        }
                        aria-label={`Remove ${cmp.name || 'company'} from campaign`}
                        className="text-[#64748B] dark:text-[#94A3B8] hover:text-rose-600 dark:hover:text-[#FB7185] hover:bg-rose-50 dark:hover:bg-rose-500/15"
                      >
                        {isRemoving ? 'Removing...' : 'Remove'}
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <EmptyState
            icon={Building2}
            title="No associated companies"
            description="Select eligible accounts below to enroll them in this campaign."
          />
        )}
      </Card>

      {/* Enroll Companies */}
      <Card
        title="Enroll Companies"
        subtitle="Select one or more eligible CRM accounts not yet enrolled in this campaign."
        action={
          canManageAccounts ? (
            <div className="flex flex-wrap items-center gap-2">
              {filteredEligibleCompanies.length > 0 && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={handleToggleSelectAllVisible}
                  disabled={enrolling || companiesLoading}
                >
                  {allVisibleSelected ? 'Deselect All' : 'Select All'}
                </Button>
              )}
              <Button
                size="sm"
                icon={UserPlus}
                onClick={handleEnrollSelected}
                disabled={selectedCompanyIds.length === 0 || enrolling || companiesLoading}
              >
                {enrolling
                  ? 'Enrolling...'
                  : selectedCompanyIds.length > 0
                    ? `Enroll Selected (${selectedCompanyIds.length})`
                    : 'Enroll Selected'}
              </Button>
            </div>
          ) : null
        }
        noPadding
      >
        <div className="p-4 border-b border-[#EDF2F7] dark:border-[#263449] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="w-full sm:max-w-md">
            <SearchBar
              value={companySearch}
              onChange={setCompanySearch}
              placeholder="Search eligible companies by name, industry, location..."
            />
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B] dark:text-[#94A3B8] tabular-nums">
            <span>
              {eligibleCompanies.length} eligible · {selectedCompanyIds.length} selected
            </span>
            {!canManageAccounts && (
              <span className="rounded-md bg-[#F1F5F9] dark:bg-[#1B2940] px-2 py-0.5 text-[11px] text-[#475569] dark:text-[#CBD5E1]">
                Requires Manager or Admin role
              </span>
            )}
          </div>
        </div>

        {companiesLoading ? (
          <div className="py-10">
            <LoadingSpinner label="Loading eligible companies..." />
          </div>
        ) : companiesError ? (
          <EmptyState
            icon={Building2}
            title="Unable to load eligible companies"
            description={companiesError}
            action={
              <Button variant="secondary" size="sm" onClick={loadCompanies}>
                Retry
              </Button>
            }
          />
        ) : allCompanies.length === 0 ? (
          <EmptyState
            icon={Building2}
            title="No companies available"
            description="Add target companies in the Companies module before enrolling them here."
            action={
              <Link to="/companies">
                <Button variant="secondary" size="sm">
                  Go to Companies
                </Button>
              </Link>
            }
          />
        ) : eligibleCompanies.length === 0 ? (
          <EmptyState
            icon={CheckCircle2}
            title="All companies are already enrolled"
            description="Every CRM company account is currently enrolled in this campaign."
          />
        ) : filteredEligibleCompanies.length === 0 ? (
          <EmptyState
            icon={Building2}
            title="No matching eligible companies"
            description="Try a different search keyword or clear your filter."
            action={
              <Button variant="secondary" size="sm" onClick={() => setCompanySearch('')}>
                Clear Search
              </Button>
            }
          />
        ) : (
          <div className="divide-y divide-[#EDF2F7] dark:divide-[#263449] max-h-96 overflow-y-auto">
            {filteredEligibleCompanies.map((company) => {
              const cmpId = String(company._id || company.id);
              const isSelected = selectedCompanyIds.includes(cmpId);
              return (
                <label
                  key={cmpId}
                  className={`px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    canManageAccounts ? 'cursor-pointer' : 'cursor-default opacity-80'
                  } transition-colors ${
                    isSelected ? 'bg-[#EEF2FF]/70 dark:bg-[#252B55]/50' : 'hover:bg-[#F8FAFC] dark:hover:bg-[#1B2940]/60'
                  }`}
                >
                  <div className="flex items-start sm:items-center gap-3 min-w-0">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      disabled={enrolling || !canManageAccounts}
                      onChange={() => canManageAccounts && toggleCompanySelection(cmpId)}
                      className="mt-1 sm:mt-0 h-4 w-4 rounded border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0F172A] text-[#5B5CE2] dark:text-[#818CF8] focus:ring-[#5B5CE2] shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9] truncate">{company.name}</p>
                      <p className="text-xs text-[#64748B] dark:text-[#94A3B8] truncate">
                        {[company.industry, company.location, company.companySize]
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 pl-7 sm:pl-0 shrink-0">
                    {company.accountStatus && <Badge>{company.accountStatus}</Badge>}
                    <IntentScoreBadge score={company.intentScore ?? 0} />
                  </div>
                </label>
              );
            })}
          </div>
        )}
      </Card>

      <ConfirmDialog
        isOpen={Boolean(confirmingRemoval)}
        onClose={() => {
          if (!removingCompanyId) setConfirmingRemoval(null);
        }}
        onConfirm={handleConfirmRemove}
        title="Remove Enrolled Company"
        confirmText="Remove"
        message={`Remove "${confirmingRemoval?.companyName || 'this company'}" from this campaign? You can re-enroll it anytime later.`}
      />
    </div>
  );
}
