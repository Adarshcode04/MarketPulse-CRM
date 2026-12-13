import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, Clock, Globe, LayoutList, Monitor, Table2 } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import SearchBar from '../../components/common/SearchBar';
import Select from '../../components/common/Select';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import DataTable from '../../components/tables/DataTable';
import EmptyState from '../../components/common/EmptyState';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { ACTIVITY_TYPES } from '../../data/activitiesData';
import { useDebounce } from '../../hooks/useDebounce';
import { getActivities } from '../../services/activityService';
import { formatDateTime } from '../../utils/formatters';

export default function ActivitiesPage() {
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [viewMode, setViewMode] = useState('table');
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [impactFilter, setImpactFilter] = useState('');

  const debouncedSearch = useDebounce(search, 250);

  const loadActivities = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getActivities({
        search: debouncedSearch,
        activityType: typeFilter,
        intentImpact: impactFilter,
        limit: 50,
      });
      setActivities(res.activities || []);
    } catch (err) {
      setError(err?.message || 'Failed to load activities.');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, typeFilter, impactFilter]);

  useEffect(() => {
    loadActivities();
  }, [loadActivities]);

  const filteredActivities = activities;

  const columns = [
    {
      key: 'activityType',
      label: 'Activity Type',
      render: (row) => (
        <div className="flex items-center gap-2">
          <Badge variant={row.intentImpact === 'High' ? 'success' : row.intentImpact === 'Medium' ? 'primary' : 'neutral'}>
            {row.activityType}
          </Badge>
        </div>
      ),
    },
    {
      key: 'companyName',
      label: 'Company / Visitor',
      render: (row) => {
        const companyId = typeof row.company === 'object' ? row.company?._id : row.company;
        const companyName =
          typeof row.company === 'object' ? row.company?.name : row.companyName || 'Unknown';
        return (
          <div>
            {companyId ? (
              <Link
                to={`/companies/${companyId}`}
                className="font-semibold text-[#0F172A] dark:text-[#F1F5F9] hover:text-[#5B5CE2] dark:hover:text-[#818CF8] block"
              >
                {companyName}
              </Link>
            ) : (
              <span className="font-semibold text-[#0F172A] dark:text-[#F1F5F9] block">{companyName}</span>
            )}
            <span className="text-xs text-[#64748B] dark:text-[#94A3B8]">{row.visitorName}</span>
          </div>
        );
      },
    },
    {
      key: 'visitedPage',
      label: 'Visited Page',
      render: (row) => (
        <span className="font-mono text-xs text-[#334155] dark:text-[#CBD5E1] bg-[#F1F5F9] dark:bg-[#1B2940] px-2 py-1 rounded">
          {row.visitedPage}
        </span>
      ),
    },
    {
      key: 'sessionInfo',
      label: 'Session Information',
      render: (row) => (
        <div className="text-xs text-[#475569] dark:text-[#CBD5E1]">
          <p className="font-medium text-[#1E293B] dark:text-[#F1F5F9]">
            {row.sessionDuration} · {row.device}
          </p>
          <p className="text-[#94A3B8] dark:text-[#64748B]">
            {row.location} ({row.sessionId})
          </p>
        </div>
      ),
    },
    {
      key: 'intentImpact',
      label: 'Intent Signal',
      render: (row) => <Badge dot>{row.intentImpact}</Badge>,
    },
    {
      key: 'timestamp',
      label: 'Timestamp',
      render: (row) => (
        <span className="text-xs text-[#475569] dark:text-[#CBD5E1] tabular-nums">{formatDateTime(row.timestamp)}</span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Visitor Activities"
        subtitle="Live stream of website visits, pricing views, and buyer intent touchpoints."
        actions={
          <div className="inline-flex rounded-lg border border-[#E2E8F0] dark:border-[#263449] bg-white dark:bg-[#151F32] p-0.5 shadow-sm">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                viewMode === 'table'
                  ? 'bg-[#5B5CE2] dark:bg-[#818CF8] text-white dark:text-[#0B1120]'
                  : 'text-[#475569] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
              }`}
            >
              <Table2 className="w-3.5 h-3.5" />
              Table
            </button>
            <button
              type="button"
              onClick={() => setViewMode('timeline')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                viewMode === 'timeline'
                  ? 'bg-[#5B5CE2] dark:bg-[#818CF8] text-white dark:text-[#0B1120]'
                  : 'text-[#475569] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
              }`}
            >
              <LayoutList className="w-3.5 h-3.5" />
              Timeline
            </button>
          </div>
        }
      />

      <Card noPadding>
        <div className="p-4 border-b border-[#EDF2F7] dark:border-[#263449] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="sm:col-span-2 lg:col-span-2">
            <SearchBar
              value={search}
              onChange={setSearch}
              placeholder="Search company, visitor, page URL..."
            />
          </div>
          <Select
            aria-label="Filter by activity type"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            placeholder="All Activity Types"
            options={ACTIVITY_TYPES}
          />
          <Select
            aria-label="Filter by intent signal"
            value={impactFilter}
            onChange={(e) => setImpactFilter(e.target.value)}
            placeholder="All Signal Levels"
            options={['High', 'Medium', 'Low']}
          />
        </div>

        {error && (
          <div className="mx-4 mt-4 rounded-lg border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 px-3 py-2 text-xs text-rose-700 dark:text-[#FB7185]">
            {error}
          </div>
        )}

        {loading ? (
          <div className="py-12">
            <LoadingSpinner label="Loading activities..." />
          </div>
        ) : viewMode === 'table' ? (
          <DataTable
            columns={columns}
            data={filteredActivities}
            emptyTitle="No activities recorded"
            emptyDescription="No visitor events match your current filters."
            emptyAction={
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setSearch('');
                  setTypeFilter('');
                  setImpactFilter('');
                }}
              >
                Reset Filters
              </Button>
            }
          />
        ) : filteredActivities.length > 0 ? (
          <div className="p-5 space-y-4">
            {filteredActivities.map((item) => {
              const companyId =
                typeof item.company === 'object' ? item.company?._id : item.company || item.companyId;
              const companyName =
                typeof item.company === 'object' ? item.company?.name : item.companyName || 'Unknown';
              return (
                <div
                  key={item._id || item.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl border border-[#E2E8F0] dark:border-[#263449] bg-[#F8FAFC] dark:bg-[#0F172A] hover:bg-white dark:hover:bg-[#1B2940] transition-colors"
                >
                  <div className="flex items-start gap-3.5">
                    <div className="w-9 h-9 rounded-lg bg-[#EEF2FF] dark:bg-[#252B55] text-[#5B5CE2] dark:text-[#818CF8] flex items-center justify-center shrink-0 mt-0.5">
                      <Activity className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        {companyId ? (
                          <Link
                            to={`/companies/${companyId}`}
                            className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9] hover:text-[#5B5CE2] dark:hover:text-[#818CF8]"
                          >
                            {companyName}
                          </Link>
                        ) : (
                          <span className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">{companyName}</span>
                        )}
                        <Badge>{item.activityType}</Badge>
                        <Badge dot>{item.intentImpact} Signal</Badge>
                      </div>
                      <p className="text-xs text-[#475569] dark:text-[#CBD5E1] mt-1">
                        {item.visitorName} visited{' '}
                        <span className="font-mono bg-[#F1F5F9] dark:bg-[#1B2940] px-1.5 py-0.5 rounded text-[#0F172A] dark:text-[#F1F5F9]">
                          {item.visitedPage}
                        </span>
                      </p>
                      <div className="flex flex-wrap items-center gap-4 text-[11px] text-[#64748B] dark:text-[#94A3B8] mt-2">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          {item.sessionDuration}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Monitor className="w-3.5 h-3.5" />
                          {item.device}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Globe className="w-3.5 h-3.5" />
                          {item.location} · {item.sessionId}
                        </span>
                      </div>
                    </div>
                  </div>
                  <span className="text-xs text-[#64748B] dark:text-[#94A3B8] tabular-nums shrink-0">
                    {formatDateTime(item.timestamp)}
                  </span>
                </div>
              );
            })}
          </div>
        ) : (
          <EmptyState
            title="No activities recorded"
            description="Adjust your search or activity filters."
          />
        )}
      </Card>
    </div>
  );
}
