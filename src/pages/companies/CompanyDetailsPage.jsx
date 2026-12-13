import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Activity,
  ArrowLeft,
  Building2,
  CheckSquare,
  ExternalLink,
  Flame,
  Globe,
  Mail,
  MapPin,
  RefreshCw,
  Sparkles,
  Target,
  Users,
} from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import EmptyState from '../../components/common/EmptyState';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { getCompanyById } from '../../services/companyService';
import { getAiAccountSummary, recalculateCompanyIntent } from '../../services/aiService';
import {
  formatCurrency,
  formatDate,
  formatDateTime,
  formatNumber,
  getIntentMeta,
} from '../../utils/formatters';

export default function CompanyDetailsPage() {
  const { id } = useParams();
  const [company, setCompany] = useState(null);
  const [associatedContacts, setAssociatedContacts] = useState([]);
  const [associatedLeads, setAssociatedLeads] = useState([]);
  const [companyActivities, setCompanyActivities] = useState([]);
  const [relatedTasks, setRelatedTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [aiSummary, setAiSummary] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [intentLoading, setIntentLoading] = useState(false);
  const [intentExplanation, setIntentExplanation] = useState('');
  const [aiError, setAiError] = useState('');

  useEffect(() => {
    let active = true;
    async function loadDetails() {
      setLoading(true);
      setError('');
      try {
        const data = await getCompanyById(id);
        if (!active) return;
        setCompany(data.company || null);
        setAssociatedContacts(data.contacts || []);
        setAssociatedLeads(data.leads || []);
        setCompanyActivities(data.activities || []);
        setRelatedTasks(data.tasks || []);
      } catch (err) {
        if (!active) return;
        setError(err?.message || 'Unable to load company details.');
        setCompany(null);
      } finally {
        if (active) setLoading(false);
      }
    }
    loadDetails();
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <Card>
        <div className="py-16">
          <LoadingSpinner label="Loading company profile..." />
        </div>
      </Card>
    );
  }

  if (error || !company) {
    return (
      <Card>
        <EmptyState
          icon={Building2}
          title={error ? 'Unable to load company' : 'Company not found'}
          description={error || 'The requested company profile does not exist.'}
          action={
            <Link to="/companies">
              <Button variant="secondary" icon={ArrowLeft}>
                Back to Companies
              </Button>
            </Link>
          }
        />
      </Card>
    );
  }

  const intentMeta = getIntentMeta(company.intentScore);

  const handleGenerateAiSummary = async () => {
    setAiLoading(true);
    setAiError('');
    try {
      const res = await getAiAccountSummary(company._id || id);
      setAiSummary({ ...(res.summary || {}), source: res.source });
    } catch (err) {
      setAiError(err?.message || 'Unable to generate AI summary.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleRecalculateIntent = async () => {
    setIntentLoading(true);
    setAiError('');
    try {
      const res = await recalculateCompanyIntent(company._id || id, true);
      if (res.company) setCompany(res.company);
      if (res.explanation) setIntentExplanation(res.explanation);
    } catch (err) {
      setAiError(err?.message || 'Unable to recalculate intent score.');
    } finally {
      setIntentLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={company.name}
        subtitle={company.description}
        breadcrumb={
          <Link
            to="/companies"
            className="inline-flex items-center gap-1 text-xs font-medium text-[#5B5CE2] dark:text-[#818CF8] hover:text-[#4F46E5] dark:hover:text-[#A5B4FC]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Companies</span>
          </Link>
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              icon={RefreshCw}
              onClick={handleRecalculateIntent}
              disabled={intentLoading}
            >
              {intentLoading ? 'Scoring...' : 'Recalculate Intent'}
            </Button>
            <Button
              size="sm"
              icon={Sparkles}
              onClick={handleGenerateAiSummary}
              disabled={aiLoading}
            >
              {aiLoading ? 'Analyzing...' : 'AI Account Summary'}
            </Button>
            <a href={company.website} target="_blank" rel="noreferrer">
              <Button variant="secondary" size="sm" icon={ExternalLink}>
                Visit Website
              </Button>
            </a>
          </div>
        }
      />

      {aiError && (
        <div className="rounded-lg border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 px-3 py-2 text-xs text-rose-700 dark:text-[#FB7185]">
          {aiError}
        </div>
      )}

      {intentExplanation && (
        <Card
          title="Intent Score Analysis"
          subtitle="Deterministic weighted scoring"
          className="ai-surface"
          action={<Badge variant="primary">Weighted Model</Badge>}
        >
          <p className="text-sm text-[#334155] dark:text-[#CBD5E1] leading-relaxed">{intentExplanation}</p>
        </Card>
      )}

      {aiSummary && (
        <Card
          title="AI Account Summary"
          subtitle={`Generated via ${aiSummary.source || 'MarketPulse AI'}`}
          className="ai-surface"
          action={<Badge variant="primary">AI Insights</Badge>}
        >
          <div className="space-y-4 text-sm">
            <p className="text-[#334155] dark:text-[#CBD5E1]">{aiSummary.overview}</p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <h4 className="font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5">Opportunities</h4>
                <ul className="list-disc pl-4 space-y-1 text-[#475569] dark:text-[#CBD5E1] text-xs">
                  {(aiSummary.opportunities || []).map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h4 className="font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5">Risks</h4>
                <ul className="list-disc pl-4 space-y-1 text-[#475569] dark:text-[#CBD5E1] text-xs">
                  {(aiSummary.risks || []).map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h4 className="font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5">Recommended Actions</h4>
                <ul className="list-disc pl-4 space-y-1 text-[#475569] dark:text-[#CBD5E1] text-xs">
                  {(aiSummary.recommendedActions || []).map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </Card>
      )}

      {/* Top Overview + Intent Score Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Card title="Company Profile" subtitle="Firmographics & account classification">
          <dl className="space-y-3 text-sm">
            <div className="flex items-center justify-between gap-2">
              <dt className="text-[#64748B] dark:text-[#94A3B8] flex items-center gap-2">
                <Building2 className="w-4 h-4 text-[#94A3B8] dark:text-[#64748B]" />
                Industry
              </dt>
              <dd className="font-medium text-[#0F172A] dark:text-[#F1F5F9]">{company.industry}</dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-[#64748B] dark:text-[#94A3B8] flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#94A3B8] dark:text-[#64748B]" />
                Location
              </dt>
              <dd className="font-medium text-[#0F172A] dark:text-[#F1F5F9]">{company.location}</dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-[#64748B] dark:text-[#94A3B8] flex items-center gap-2">
                <Users className="w-4 h-4 text-[#94A3B8] dark:text-[#64748B]" />
                Company Size
              </dt>
              <dd className="font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                {company.companySize} ({formatNumber(company.employeeCount)} employees)
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-[#64748B] dark:text-[#94A3B8] flex items-center gap-2">
                <Globe className="w-4 h-4 text-[#94A3B8] dark:text-[#64748B]" />
                Website
              </dt>
              <dd>
                <a
                  href={company.website}
                  target="_blank"
                  rel="noreferrer"
                  className="font-medium text-[#5B5CE2] dark:text-[#818CF8] hover:underline"
                >
                  {company.website.replace(/^https?:\/\//, '')}
                </a>
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-[#64748B] dark:text-[#94A3B8]">Annual Revenue</dt>
              <dd className="font-semibold text-[#0F172A] dark:text-[#F1F5F9] tabular-nums">
                {formatCurrency(company.annualRevenue)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#EDF2F7] dark:border-[#263449]">
              <dt className="text-[#64748B] dark:text-[#94A3B8]">Account Status</dt>
              <dd>
                <Badge dot>{company.accountStatus}</Badge>
              </dd>
            </div>
          </dl>
        </Card>

        <Card
          title="Buying Intent Score & Breakdown"
          subtitle="Deterministic weighted intent model with AI-powered analysis"
          className="lg:col-span-2"
          action={<Badge variant={intentMeta.variant}>{intentMeta.label}</Badge>}
        >
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 pb-5 mb-5 border-b border-[#EDF2F7] dark:border-[#263449]">
            <div className="flex items-center gap-3">
              <div className="w-14 h-14 rounded-2xl bg-[#EEF2FF] dark:bg-[#252B55] text-[#5B5CE2] dark:text-[#818CF8] flex items-center justify-center font-bold text-xl tabular-nums">
                {company.intentScore}
              </div>
              <div>
                <p className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9] flex items-center gap-1.5">
                  <Flame className="w-4 h-4 text-amber-500" />
                  Composite Buying Intent ({company.intentTrend} 7d)
                </p>
                <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
                  Aggregated from website activities, campaign engagement, and pipeline progression.
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-3.5">
            {company.intentBreakdown.map((item) => {
              const pct = Math.round((item.score / item.maxScore) * 100);
              return (
                <div key={item.signal}>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-medium text-[#1E293B] dark:text-[#F1F5F9]">{item.signal}</span>
                    <span className="text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                      {item.detail} ·{' '}
                      <strong className="text-[#0F172A] dark:text-[#F1F5F9]">
                        {item.score}/{item.maxScore}
                      </strong>
                    </span>
                  </div>
                  <div className="h-2 bg-[#F1F5F9] dark:bg-[#1B2940] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#5B5CE2] dark:bg-[#818CF8] rounded-full"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      {/* Associated Contacts & Leads */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card title={`Associated Contacts (${associatedContacts.length})`} noPadding>
          {associatedContacts.length > 0 ? (
            <div className="divide-y divide-[#EDF2F7] dark:divide-[#263449]">
              {associatedContacts.map((contact) => (
                <div key={contact._id || contact.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9]">{contact.name}</p>
                    <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">{contact.designation}</p>
                    <p className="text-xs text-[#64748B] dark:text-[#94A3B8] inline-flex items-center gap-1 mt-1">
                      <Mail className="w-3 h-3" />
                      {contact.email}
                    </p>
                  </div>
                  <Badge>{contact.status}</Badge>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState title="No contacts linked" description="Add contacts for this account from the Contacts module." />
          )}
        </Card>

        <Card title={`Associated Leads (${associatedLeads.length})`} noPadding>
          {associatedLeads.length > 0 ? (
            <div className="divide-y divide-[#EDF2F7] dark:divide-[#263449]">
              {associatedLeads.map((lead) => (
                <div key={lead._id || lead.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9] flex items-center gap-1.5 truncate">
                      <Target className="w-3.5 h-3.5 text-[#5B5CE2] dark:text-[#818CF8] shrink-0" />
                      <span className="truncate">{lead.leadName}</span>
                    </p>
                    <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
                      Rep:{' '}
                      {typeof lead.assignedRep === 'object'
                        ? lead.assignedRep?.name || 'Unassigned'
                        : lead.assignedRep || 'Unassigned'}{' '}
                      · Value {formatCurrency(lead.estimatedValue)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Badge>{lead.priority}</Badge>
                    <Badge>{lead.status}</Badge>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState title="No active leads" description="No leads are currently attached to this company." />
          )}
        </Card>
      </div>

      {/* Activity Timeline & Related Tasks */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card title={`Activity Timeline (${companyActivities.length})`} noPadding>
          {companyActivities.length > 0 ? (
            <div className="divide-y divide-[#EDF2F7] dark:divide-[#263449]">
              {companyActivities.map((act) => (
                <div key={act._id || act.id} className="px-5 py-3.5 flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-[#EEF2FF] dark:bg-[#252B55] text-[#5B5CE2] dark:text-[#818CF8] flex items-center justify-center shrink-0">
                      <Activity className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9]">{act.activityType}</p>
                      <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                        {act.visitorName} · {act.visitedPage}
                      </p>
                      <p className="text-[11px] text-[#94A3B8] dark:text-[#64748B] mt-0.5">
                        Session {act.sessionDuration} · {act.device}
                      </p>
                    </div>
                  </div>
                  <span className="text-[11px] text-[#94A3B8] dark:text-[#64748B] whitespace-nowrap tabular-nums">
                    {formatDateTime(act.timestamp)}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState title="No visitor activities" description="No tracked site visits recorded yet." />
          )}
        </Card>

        <Card title={`Related Tasks (${relatedTasks.length})`} noPadding>
          {relatedTasks.length > 0 ? (
            <div className="divide-y divide-[#EDF2F7] dark:divide-[#263449]">
              {relatedTasks.map((task) => (
                <div key={task._id || task.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-[#F1F5F9] dark:bg-[#1B2940] text-[#475569] dark:text-[#CBD5E1] flex items-center justify-center shrink-0">
                      <CheckSquare className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9] truncate">{task.title}</p>
                      <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                        {typeof task.assignedUser === 'object'
                          ? task.assignedUser?.name || 'Unassigned'
                          : task.assignedUser || 'Unassigned'}{' '}
                        · Due {formatDate(task.dueDate)}
                      </p>
                    </div>
                  </div>
                  <Badge>{task.status}</Badge>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState title="No related tasks" description="All follow-up actions for this company are clear." />
          )}
        </Card>
      </div>
    </div>
  );
}
