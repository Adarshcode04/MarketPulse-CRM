import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Edit2, Eye, Plus, Sparkles, Trash2 } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import SearchBar from '../../components/common/SearchBar';
import Select from '../../components/common/Select';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import Pagination from '../../components/common/Pagination';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import DataTable from '../../components/tables/DataTable';
import CampaignFormModal from '../../components/forms/CampaignFormModal';
import { CAMPAIGN_STATUSES, CAMPAIGN_TYPES } from '../../data/campaignsData';
import { useDebounce } from '../../hooks/useDebounce';
import { useAuth } from '../../hooks/useAuth';
import {
  createCampaign,
  deleteCampaign,
  getCampaigns,
  updateCampaign,
} from '../../services/campaignService';
import { generateAiCampaign } from '../../services/aiService';
import { formatDate } from '../../utils/formatters';

const PAGE_SIZE = 6;

export default function CampaignsPage() {
  const { user } = useAuth();
  const canManageCampaigns = ['Admin', 'Sales Manager', 'Marketing Manager'].includes(user?.role);
  const [campaigns, setCampaigns] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: PAGE_SIZE,
    totalItems: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [editingCampaign, setEditingCampaign] = useState(null);
  const [deletingCampaign, setDeletingCampaign] = useState(null);

  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [aiGoal, setAiGoal] = useState('');
  const [aiLoading, setAiLoading] = useState(false);

  const debouncedSearch = useDebounce(search, 250);

  const loadCampaigns = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getCampaigns({
        search: debouncedSearch,
        status: statusFilter,
        type: typeFilter,
        page: currentPage,
        limit: PAGE_SIZE,
      });
      setCampaigns(res.campaigns || []);
      setPagination(
        res.pagination || {
          page: currentPage,
          limit: PAGE_SIZE,
          totalItems: (res.campaigns || []).length,
          totalPages: 1,
        }
      );
    } catch (err) {
      setError(err?.message || 'Failed to load campaigns.');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, statusFilter, typeFilter, currentPage]);

  useEffect(() => {
    loadCampaigns();
  }, [loadCampaigns]);

  const resetPage = () => setCurrentPage(1);

  const handleSave = async (payload) => {
    setActionError('');
    if (editingCampaign && (editingCampaign._id || editingCampaign.id)) {
      await updateCampaign(editingCampaign._id || editingCampaign.id, payload);
    } else {
      await createCampaign(payload);
    }
    setEditingCampaign(null);
    await loadCampaigns();
  };

  const handleDelete = async () => {
    if (!deletingCampaign) return;
    setActionError('');
    try {
      await deleteCampaign(deletingCampaign._id || deletingCampaign.id);
      setDeletingCampaign(null);
      await loadCampaigns();
    } catch (err) {
      setActionError(err?.message || 'Unable to delete campaign.');
      setDeletingCampaign(null);
    }
  };

  const handleGenerateDraft = async (e) => {
    e.preventDefault();
    if (!aiGoal.trim() || aiLoading) return;
    setAiLoading(true);
    setActionError('');
    try {
      const res = await generateAiCampaign({ goal: aiGoal.trim() });
      const draft = res.draft || {};
      setEditingCampaign({
        name: draft.name || '',
        type: draft.type || 'Email Outreach',
        description: draft.suggestedContent
          ? `${draft.description || ''}\n\nSuggested Copy:\n${draft.suggestedContent}`
          : draft.description || '',
        targetIndustry: draft.targetIndustry || 'Cloud Software',
        targetLocation: draft.targetLocation || 'North America',
        minIntentScore: draft.minIntentScore ?? 70,
        status: 'Scheduled',
      });
      setAiModalOpen(false);
      setAiGoal('');
      setFormOpen(true);
    } catch (err) {
      setActionError(err?.message || 'Unable to generate campaign draft.');
    } finally {
      setAiLoading(false);
    }
  };

  const columns = [
    {
      key: 'name',
      label: 'Campaign',
      render: (row) => (
        <div className="max-w-xs">
          <Link
            to={`/campaigns/${row._id || row.id}`}
            className="font-semibold text-[#0F172A] dark:text-[#F1F5F9] hover:text-[#5B5CE2] dark:hover:text-[#818CF8] block truncate"
          >
            {row.name}
          </Link>
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8] truncate mt-0.5">{row.description}</p>
        </div>
      ),
    },
    { key: 'type', label: 'Type' },
    {
      key: 'targeting',
      label: 'Target Segment',
      render: (row) => (
        <div className="text-xs">
          <p className="font-medium text-[#1E293B] dark:text-[#F1F5F9]">{row.targetIndustry}</p>
          <p className="text-[#64748B] dark:text-[#94A3B8]">
            {row.targetLocation} · Intent ≥ {row.minIntentScore}
          </p>
        </div>
      ),
    },
    {
      key: 'schedule',
      label: 'Schedule',
      render: (row) => (
        <span className="text-xs text-[#475569] dark:text-[#CBD5E1] tabular-nums">
          {formatDate(row.startDate)} – {formatDate(row.endDate)}
        </span>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (row) => <Badge dot>{row.status}</Badge>,
    },
    {
      key: 'performance',
      label: 'Performance',
      render: (row) => {
        const rate =
          row.enquiries > 0 ? ((row.convertedLeads / row.enquiries) * 100).toFixed(1) : '0.0';
        return (
          <div className="text-xs tabular-nums">
            <p className="font-medium text-[#1E293B] dark:text-[#F1F5F9]">
              {row.enquiries} enquiries · {row.convertedLeads} won
            </p>
            <p className="text-emerald-600 dark:text-[#34D399] font-medium">{rate}% conversion</p>
          </div>
        );
      },
    },
    {
      key: 'actions',
      label: 'Actions',
      align: 'right',
      render: (row) => (
        <div className="inline-flex items-center justify-end gap-1">
          <Link
            to={`/campaigns/${row._id || row.id}`}
            title="View campaign details"
            className="p-1.5 rounded-lg text-slate-500 dark:text-[#94A3B8] hover:text-brand-600 dark:hover:text-[#818CF8] hover:bg-brand-50 dark:hover:bg-[#252B55]"
          >
            <Eye className="w-4 h-4" />
          </Link>
          {canManageCampaigns && (
            <>
              <button
                type="button"
                title="Edit campaign"
                onClick={() => {
                  setEditingCampaign(row);
                  setFormOpen(true);
                }}
                className="p-1.5 rounded-lg text-slate-500 dark:text-[#94A3B8] hover:text-slate-900 dark:hover:text-[#F1F5F9] hover:bg-slate-100 dark:hover:bg-[#1B2940]"
              >
                <Edit2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                title="Delete campaign"
                onClick={() => setDeletingCampaign(row)}
                className="p-1.5 rounded-lg text-slate-500 dark:text-[#94A3B8] hover:text-rose-600 dark:hover:text-[#FB7185] hover:bg-rose-50 dark:hover:bg-rose-500/15"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Campaigns"
        subtitle="Plan intent-based ABM outreach and measure enquiry-to-lead conversion."
        actions={
          canManageCampaigns ? (
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="secondary"
                icon={Sparkles}
                onClick={() => setAiModalOpen(true)}
              >
                AI Campaign Generator
              </Button>
              <Button
                icon={Plus}
                onClick={() => {
                  setEditingCampaign(null);
                  setFormOpen(true);
                }}
              >
                Create Campaign
              </Button>
            </div>
          ) : null
        }
      />

      <Card noPadding>
        <div className="p-4 border-b border-[#EDF2F7] dark:border-[#263449] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="sm:col-span-2 lg:col-span-2">
            <SearchBar
              value={search}
              onChange={(val) => {
                setSearch(val);
                resetPage();
              }}
              placeholder="Search campaign name, industry, region..."
            />
          </div>
          <Select
            aria-label="Filter by campaign type"
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value);
              resetPage();
            }}
            placeholder="All Campaign Types"
            options={CAMPAIGN_TYPES}
          />
          <Select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              resetPage();
            }}
            placeholder="All Statuses"
            options={CAMPAIGN_STATUSES}
          />
        </div>

        {(error || actionError) && (
          <div className="mx-4 mt-4 rounded-lg border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 px-3 py-2 text-xs text-rose-700 dark:text-[#FB7185]">
            {actionError || error}
          </div>
        )}

        {loading ? (
          <div className="py-12">
            <LoadingSpinner label="Loading campaigns..." />
          </div>
        ) : (
          <>
            <DataTable
              columns={columns}
              data={campaigns}
              emptyTitle="No campaigns found"
              emptyDescription="Adjust your campaign filters or launch a new campaign."
              emptyAction={
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setSearch('');
                    setStatusFilter('');
                    setTypeFilter('');
                    resetPage();
                  }}
                >
                  Reset Filters
                </Button>
              }
            />

            <Pagination
              currentPage={pagination.page || currentPage}
              totalPages={pagination.totalPages || 1}
              totalItems={pagination.totalItems || 0}
              pageSize={pagination.limit || PAGE_SIZE}
              onPageChange={setCurrentPage}
            />
          </>
        )}
      </Card>

      <Modal
        isOpen={aiModalOpen}
        onClose={() => setAiModalOpen(false)}
        title="AI Campaign Generator"
        subtitle="Describe your campaign goal and review/edit the generated draft before saving."
        size="md"
      >
        <form onSubmit={handleGenerateDraft} className="space-y-4">
          <textarea
            rows={3}
            value={aiGoal}
            onChange={(e) => setAiGoal(e.target.value)}
            placeholder="e.g., Target high-intent FinTech VP of Engineering accounts in North America for a security demo"
            className="w-full rounded-lg border border-[#E2E8F0] dark:border-[#263449] bg-white dark:bg-[#0F172A] px-3 py-2 text-sm text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#94A3B8] dark:placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#5B5CE2]/20 dark:focus:ring-[#818CF8]/25 focus:border-[#5B5CE2] dark:focus:border-[#818CF8]"
            required
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" type="button" onClick={() => setAiModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" icon={Sparkles} disabled={aiLoading}>
              {aiLoading ? 'Generating...' : 'Generate Draft'}
            </Button>
          </div>
        </form>
      </Modal>

      <CampaignFormModal
        isOpen={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingCampaign(null);
        }}
        onSave={handleSave}
        initialData={editingCampaign}
      />

      <ConfirmDialog
        isOpen={Boolean(deletingCampaign)}
        onClose={() => setDeletingCampaign(null)}
        onConfirm={handleDelete}
        title="Delete Campaign"
        message={`Are you sure you want to delete "${deletingCampaign?.name}"?`}
      />
    </div>
  );
}
