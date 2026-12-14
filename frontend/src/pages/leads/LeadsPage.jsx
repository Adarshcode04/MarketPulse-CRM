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
import LeadFormModal from '../../components/forms/LeadFormModal';
import { LEAD_PRIORITIES, LEAD_SOURCES, LEAD_STAGES } from '../../data/leadsData';
import { useDebounce } from '../../hooks/useDebounce';
import { useAuth } from '../../hooks/useAuth';
import { getCompanies } from '../../services/companyService';
import { getContacts } from '../../services/contactService';
import { createLead, deleteLead, getLeads, updateLead } from '../../services/leadService';
import { askSalesAssistant } from '../../services/aiService';
import { formatCurrency, formatDate } from '../../utils/formatters';

const PAGE_SIZE = 6;

export default function LeadsPage() {
  const { user } = useAuth();
  const canDelete = ['Admin', 'Sales Manager'].includes(user?.role);
  const [leads, setLeads] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [contacts, setContacts] = useState([]);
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
  const [priorityFilter, setPriorityFilter] = useState('');
  const [sourceFilter, setSourceFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [editingLead, setEditingLead] = useState(null);
  const [viewingLead, setViewingLead] = useState(null);
  const [deletingLead, setDeletingLead] = useState(null);

  const [assistantOpen, setAssistantOpen] = useState(false);
  const [assistantQuestion, setAssistantQuestion] = useState('');
  const [assistantAnswer, setAssistantAnswer] = useState('');
  const [assistantLoading, setAssistantLoading] = useState(false);

  const debouncedSearch = useDebounce(search, 250);

  const loadMeta = useCallback(async () => {
    try {
      const [compRes, contRes] = await Promise.all([
        getCompanies({ limit: 100, sortBy: 'name', sortOrder: 'asc' }),
        getContacts({ limit: 100 }),
      ]);
      setCompanies(compRes.companies || []);
      setContacts(contRes.contacts || []);
    } catch {
      // Non-blocking
    }
  }, []);

  const loadLeads = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getLeads({
        search: debouncedSearch,
        status: statusFilter,
        priority: priorityFilter,
        source: sourceFilter,
        page: currentPage,
        limit: PAGE_SIZE,
      });
      setLeads(res.leads || []);
      setPagination(
        res.pagination || {
          page: currentPage,
          limit: PAGE_SIZE,
          totalItems: (res.leads || []).length,
          totalPages: 1,
        }
      );
    } catch (err) {
      setError(err?.message || 'Failed to load leads.');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, statusFilter, priorityFilter, sourceFilter, currentPage]);

  useEffect(() => {
    loadMeta();
  }, [loadMeta]);

  useEffect(() => {
    loadLeads();
  }, [loadLeads]);

  const resetPage = () => setCurrentPage(1);

  const handleSave = async (payload) => {
    setActionError('');
    if (editingLead) {
      await updateLead(editingLead._id || editingLead.id, payload);
    } else {
      await createLead(payload);
    }
    setEditingLead(null);
    await loadLeads();
  };

  const handleDelete = async () => {
    if (!deletingLead) return;
    setActionError('');
    try {
      await deleteLead(deletingLead._id || deletingLead.id);
      setDeletingLead(null);
      await loadLeads();
    } catch (err) {
      setActionError(err?.message || 'Unable to delete lead.');
      setDeletingLead(null);
    }
  };

  const handleAskAssistant = async (e) => {
    e.preventDefault();
    if (!assistantQuestion.trim() || assistantLoading) return;
    setAssistantLoading(true);
    try {
      const res = await askSalesAssistant({ question: assistantQuestion.trim() });
      setAssistantAnswer(res.answer || '');
    } catch (err) {
      setAssistantAnswer(err?.message || 'Unable to get AI recommendations.');
    } finally {
      setAssistantLoading(false);
    }
  };

  const columns = [
    {
      key: 'leadName',
      label: 'Lead Name',
      render: (row) => (
        <div>
          <p className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">{row.title || row.leadName}</p>
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8] tabular-nums">
            Est. {formatCurrency(row.estimatedValue)}
          </p>
        </div>
      ),
    },
    {
      key: 'companyName',
      label: 'Company',
      render: (row) => {
        const companyId = typeof row.company === 'object' ? row.company?._id : row.company;
        const companyName =
          typeof row.company === 'object' ? row.company?.name : row.companyName || 'Unknown';
        return companyId ? (
          <Link to={`/companies/${companyId}`} className="font-medium text-[#5B5CE2] dark:text-[#818CF8] hover:text-[#4F46E5] dark:hover:text-[#A5B4FC]">
            {companyName}
          </Link>
        ) : (
          <span className="text-[#475569] dark:text-[#CBD5E1]">{companyName}</span>
        );
      },
    },
    {
      key: 'contactName',
      label: 'Contact',
      render: (row) => (
        <div>
          <p className="text-[#0F172A] dark:text-[#F1F5F9]">
            {typeof row.contact === 'object' ? row.contact?.name : row.contactName || 'Unassigned'}
          </p>
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
            {(typeof row.contact === 'object' ? row.contact?.email : null) || row.email}
          </p>
        </div>
      ),
    },
    {
      key: 'assignedRep',
      label: 'Sales Rep',
      render: (row) => (
        <span className="text-[#334155] dark:text-[#CBD5E1]">
          {typeof row.assignedRep === 'object' ? row.assignedRep?.name || 'Unassigned' : row.assignedRep || 'Unassigned'}
        </span>
      ),
    },
    { key: 'source', label: 'Lead Source' },
    {
      key: 'status',
      label: 'Status',
      render: (row) => <Badge dot>{row.status}</Badge>,
    },
    {
      key: 'priority',
      label: 'Priority',
      render: (row) => <Badge>{row.priority}</Badge>,
    },
    {
      key: 'actions',
      label: 'Actions',
      align: 'right',
      render: (row) => (
        <div className="inline-flex items-center justify-end gap-1">
          <button
            type="button"
            title="View lead details"
            onClick={() => setViewingLead(row)}
            className="p-1.5 rounded-lg text-slate-500 dark:text-[#94A3B8] hover:text-brand-600 dark:hover:text-[#818CF8] hover:bg-brand-50 dark:hover:bg-[#252B55]"
          >
            <Eye className="w-4 h-4" />
          </button>
          <button
            type="button"
            title="Edit lead"
            onClick={() => {
              setEditingLead(row);
              setFormOpen(true);
            }}
            className="p-1.5 rounded-lg text-slate-500 dark:text-[#94A3B8] hover:text-slate-900 dark:hover:text-[#F1F5F9] hover:bg-slate-100 dark:hover:bg-[#1B2940]"
          >
            <Edit2 className="w-4 h-4" />
          </button>
          {canDelete && (
            <button
              type="button"
              title="Delete lead"
              onClick={() => setDeletingLead(row)}
              className="p-1.5 rounded-lg text-slate-500 dark:text-[#94A3B8] hover:text-rose-600 dark:hover:text-[#FB7185] hover:bg-rose-50 dark:hover:bg-rose-500/15"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Leads Pipeline"
        subtitle="Track opportunities from New through Converted across sales representatives."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              icon={Sparkles}
              onClick={() => setAssistantOpen(true)}
            >
              AI Sales Assistant
            </Button>
            <Button
              icon={Plus}
              onClick={() => {
                setEditingLead(null);
                setFormOpen(true);
              }}
            >
              Add Lead
            </Button>
          </div>
        }
      />

      {/* Pipeline Stage Quick Pills */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => {
            setStatusFilter('');
            resetPage();
          }}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
            statusFilter === ''
              ? 'bg-[#0F172A] dark:bg-[#F1F5F9] text-white dark:text-[#0F172A] border-[#0F172A] dark:border-[#F1F5F9]'
              : 'bg-white dark:bg-[#151F32] text-[#475569] dark:text-[#CBD5E1] border-[#E2E8F0] dark:border-[#263449] hover:bg-[#F8FAFC] dark:hover:bg-[#1B2940]'
          }`}
        >
          All Stages ({leads.length})
        </button>
        {LEAD_STAGES.map((stage) => {
          const count = leads.filter((l) => l.status === stage).length;
          return (
            <button
              key={stage}
              type="button"
              onClick={() => {
                setStatusFilter(stage);
                resetPage();
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                statusFilter === stage
                  ? 'bg-[#5B5CE2] dark:bg-[#818CF8] text-white dark:text-[#0B1120] border-[#5B5CE2] dark:border-[#818CF8]'
                  : 'bg-white dark:bg-[#151F32] text-[#475569] dark:text-[#CBD5E1] border-[#E2E8F0] dark:border-[#263449] hover:bg-[#F8FAFC] dark:hover:bg-[#1B2940]'
              }`}
            >
              {stage} ({count})
            </button>
          );
        })}
      </div>

      <Card noPadding>
        <div className="p-4 border-b border-[#EDF2F7] dark:border-[#263449] grid grid-cols-1 sm:grid-cols-3 xl:grid-cols-6 gap-3">
          <div className="sm:col-span-3 xl:col-span-3">
            <SearchBar
              value={search}
              onChange={(val) => {
                setSearch(val);
                resetPage();
              }}
              placeholder="Search lead, company, contact..."
            />
          </div>
          <Select
            aria-label="Filter by priority"
            value={priorityFilter}
            onChange={(e) => {
              setPriorityFilter(e.target.value);
              resetPage();
            }}
            placeholder="All Priorities"
            options={LEAD_PRIORITIES}
          />
          <Select
            aria-label="Filter by source"
            value={sourceFilter}
            onChange={(e) => {
              setSourceFilter(e.target.value);
              resetPage();
            }}
            placeholder="All Sources"
            options={LEAD_SOURCES}
          />
          <Select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              resetPage();
            }}
            placeholder="All Stages"
            options={LEAD_STAGES}
          />
        </div>

        {(error || actionError) && (
          <div className="mx-4 mt-4 rounded-lg border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 px-3 py-2 text-xs text-rose-700 dark:text-[#FB7185]">
            {actionError || error}
          </div>
        )}

        {loading ? (
          <div className="py-12">
            <LoadingSpinner label="Loading leads..." />
          </div>
        ) : (
          <>
            <DataTable
              columns={columns}
              data={leads}
              emptyTitle="No leads match your filters"
              emptyDescription="Reset filters or create a new lead opportunity."
              emptyAction={
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setSearch('');
                    setStatusFilter('');
                    setPriorityFilter('');
                    setSourceFilter('');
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

      <LeadFormModal
        isOpen={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingLead(null);
        }}
        onSave={handleSave}
        initialData={editingLead}
        companies={companies}
        contacts={contacts}
      />

      <Modal
        isOpen={assistantOpen}
        onClose={() => setAssistantOpen(false)}
        title="AI Sales Assistant"
        subtitle="Ask for contextual next steps, objection handling, or deal strategy."
        size="md"
      >
        <form onSubmit={handleAskAssistant} className="space-y-4">
          <textarea
            rows={3}
            value={assistantQuestion}
            onChange={(e) => setAssistantQuestion(e.target.value)}
            placeholder="e.g., How should I follow up with a high-intent SaaS prospect in Proposal stage?"
            className="w-full rounded-lg border border-[#E2E8F0] dark:border-[#263449] bg-white dark:bg-[#0F172A] px-3 py-2 text-sm text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#94A3B8] dark:placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#5B5CE2]/20 dark:focus:ring-[#818CF8]/25 focus:border-[#5B5CE2] dark:focus:border-[#818CF8]"
            required
          />
          <div className="flex justify-end">
            <Button type="submit" icon={Sparkles} disabled={assistantLoading}>
              {assistantLoading ? 'Thinking...' : 'Get Recommendations'}
            </Button>
          </div>
          {assistantAnswer && (
            <div className="rounded-xl border ai-surface p-3.5 text-xs text-[#334155] dark:text-[#CBD5E1] whitespace-pre-line leading-relaxed">
              <div className="flex items-center gap-1.5 font-semibold text-[#5B5CE2] dark:text-[#818CF8] mb-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>AI Sales Recommendations</span>
              </div>
              {assistantAnswer}
            </div>
          )}
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(viewingLead)}
        onClose={() => setViewingLead(null)}
        title="Lead Summary"
        size="md"
        footer={
          <Button variant="secondary" onClick={() => setViewingLead(null)}>
            Close
          </Button>
        }
      >
        {viewingLead && (
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between gap-2">
              <dt className="text-[#64748B] dark:text-[#94A3B8]">Lead Name</dt>
              <dd className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">{viewingLead.leadName}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[#64748B] dark:text-[#94A3B8]">Company</dt>
              <dd className="font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                {typeof viewingLead.company === 'object' ? viewingLead.company?.name : viewingLead.companyName || 'Unassigned'}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[#64748B] dark:text-[#94A3B8]">Contact</dt>
              <dd className="text-[#0F172A] dark:text-[#F1F5F9]">
                {(typeof viewingLead.contact === 'object' ? viewingLead.contact?.name : viewingLead.contactName) || 'Contact'}{' '}
                ({(typeof viewingLead.contact === 'object' ? viewingLead.contact?.email : null) || viewingLead.email})
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[#64748B] dark:text-[#94A3B8]">Assigned Rep</dt>
              <dd className="text-[#0F172A] dark:text-[#F1F5F9]">
                {typeof viewingLead.assignedRep === 'object' ? viewingLead.assignedRep?.name || 'Unassigned' : viewingLead.assignedRep || 'Unassigned'}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[#64748B] dark:text-[#94A3B8]">Lead Source</dt>
              <dd className="text-[#0F172A] dark:text-[#F1F5F9]">{viewingLead.source}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[#64748B] dark:text-[#94A3B8]">Estimated Value</dt>
              <dd className="font-semibold text-[#0F172A] dark:text-[#F1F5F9] tabular-nums">
                {formatCurrency(viewingLead.estimatedValue)}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[#64748B] dark:text-[#94A3B8]">Created On</dt>
              <dd className="text-[#334155] dark:text-[#CBD5E1]">{formatDate(viewingLead.createdAt)}</dd>
            </div>
            <div className="flex justify-between gap-2 pt-2 border-t border-[#EDF2F7] dark:border-[#263449]">
              <dt className="text-[#64748B] dark:text-[#94A3B8]">Stage & Priority</dt>
              <dd className="flex items-center gap-2">
                <Badge>{viewingLead.status}</Badge>
                <Badge>{viewingLead.priority}</Badge>
              </dd>
            </div>
          </dl>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deletingLead)}
        onClose={() => setDeletingLead(null)}
        onConfirm={handleDelete}
        title="Delete Lead"
        message={`Are you sure you want to delete "${deletingLead?.leadName}"?`}
      />
    </div>
  );
}
