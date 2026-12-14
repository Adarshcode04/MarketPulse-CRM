import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Edit2, ExternalLink, Eye, Plus, Trash2 } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import SearchBar from '../../components/common/SearchBar';
import Select from '../../components/common/Select';
import Badge from '../../components/common/Badge';
import Pagination from '../../components/common/Pagination';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import DataTable from '../../components/tables/DataTable';
import IntentScoreBadge from '../../components/dashboard/IntentScoreBadge';
import CompanyFormModal from '../../components/forms/CompanyFormModal';
import {
  COMPANY_INDUSTRIES,
  COMPANY_SIZES,
  COMPANY_STATUSES,
} from '../../data/companiesData';
import { useDebounce } from '../../hooks/useDebounce';
import { useAuth } from '../../hooks/useAuth';
import {
  createCompany,
  deleteCompany,
  getCompanies,
  updateCompany,
} from '../../services/companyService';
import { formatCurrency, formatNumber } from '../../utils/formatters';

const PAGE_SIZE = 6;

export default function CompaniesPage() {
  const { user } = useAuth();
  const canDelete = ['Admin', 'Sales Manager'].includes(user?.role);
  const [companies, setCompanies] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: PAGE_SIZE,
    totalItems: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');
  const [actionError, setActionError] = useState('');
  const [deleting, setDeleting] = useState(false);

  const [search, setSearch] = useState('');
  const [industryFilter, setIndustryFilter] = useState('');
  const [locationFilter, setLocationFilter] = useState('');
  const [sizeFilter, setSizeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [sortConfig, setSortConfig] = useState({ key: 'intentScore', direction: 'desc' });

  const [formOpen, setFormOpen] = useState(false);
  const [editingCompany, setEditingCompany] = useState(null);
  const [deletingCompany, setDeletingCompany] = useState(null);

  const debouncedSearch = useDebounce(search, 250);

  const loadCompanies = useCallback(async () => {
    setLoading(true);
    setFetchError('');
    try {
      const response = await getCompanies({
        search: debouncedSearch,
        industry: industryFilter,
        location: locationFilter,
        companySize: sizeFilter,
        accountStatus: statusFilter,
        sortBy: sortConfig.key,
        sortOrder: sortConfig.direction,
        page: currentPage,
        limit: PAGE_SIZE,
      });
      setCompanies(response.companies || []);
      setPagination(
        response.pagination || {
          page: currentPage,
          limit: PAGE_SIZE,
          totalItems: (response.companies || []).length,
          totalPages: 1,
        }
      );
    } catch (error) {
      setFetchError(error?.message || 'Failed to load companies.');
    } finally {
      setLoading(false);
    }
  }, [
    debouncedSearch,
    industryFilter,
    locationFilter,
    sizeFilter,
    statusFilter,
    sortConfig.key,
    sortConfig.direction,
    currentPage,
  ]);

  useEffect(() => {
    loadCompanies();
  }, [loadCompanies]);

  const locations = useMemo(
    () => [...new Set(companies.map((c) => c.location).filter(Boolean))].sort(),
    [companies]
  );

  const resetPage = () => setCurrentPage(1);

  const handleSort = (key) => {
    setSortConfig((prev) => ({
      key,
      direction: prev.key === key && prev.direction === 'desc' ? 'asc' : 'desc',
    }));
    setCurrentPage(1);
  };

  const handleSaveCompany = async (payload) => {
    setActionError('');
    if (editingCompany) {
      await updateCompany(editingCompany._id || editingCompany.id, payload);
    } else {
      await createCompany(payload);
    }
    setEditingCompany(null);
    await loadCompanies();
  };

  const handleDeleteCompany = async () => {
    if (!deletingCompany || deleting) return;
    setDeleting(true);
    setActionError('');
    try {
      await deleteCompany(deletingCompany._id || deletingCompany.id);
      setDeletingCompany(null);
      await loadCompanies();
    } catch (error) {
      setActionError(error?.message || 'Unable to delete company.');
      setDeletingCompany(null);
    } finally {
      setDeleting(false);
    }
  };

  const clearFilters = () => {
    setSearch('');
    setIndustryFilter('');
    setLocationFilter('');
    setSizeFilter('');
    setStatusFilter('');
    resetPage();
  };

  const columns = [
    {
      key: 'name',
      label: 'Company',
      sortable: true,
      render: (row) => (
        <div>
          <Link
            to={`/companies/${row._id || row.id}`}
            className="font-semibold text-[#0F172A] dark:text-[#F1F5F9] hover:text-[#5B5CE2] dark:hover:text-[#818CF8] transition-colors block"
          >
            {row.name}
          </Link>
          <a
            href={row.website}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-xs text-[#64748B] dark:text-[#94A3B8] hover:text-[#5B5CE2] dark:hover:text-[#818CF8] mt-0.5"
          >
            <span>{row.website.replace(/^https?:\/\//, '')}</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      ),
    },
    { key: 'industry', label: 'Industry', sortable: true },
    { key: 'location', label: 'Location', sortable: true },
    {
      key: 'employeeCount',
      label: 'Employees',
      sortable: true,
      render: (row) => <span className="tabular-nums">{formatNumber(row.employeeCount)}</span>,
    },
    {
      key: 'annualRevenue',
      label: 'Annual Revenue',
      sortable: true,
      render: (row) => (
        <span className="font-medium tabular-nums">{formatCurrency(row.annualRevenue)}</span>
      ),
    },
    {
      key: 'companySize',
      label: 'Size',
      render: (row) => <Badge variant="neutral">{row.companySize}</Badge>,
    },
    {
      key: 'accountStatus',
      label: 'Status',
      sortable: true,
      render: (row) => <Badge dot>{row.accountStatus}</Badge>,
    },
    {
      key: 'intentScore',
      label: 'Intent Score',
      sortable: true,
      render: (row) => <IntentScoreBadge score={row.intentScore} />,
    },
    {
      key: 'actions',
      label: 'Actions',
      align: 'right',
      render: (row) => (
        <div className="inline-flex items-center justify-end gap-1">
          <Link
            to={`/companies/${row._id || row.id}`}
            title="View company details"
            className="p-1.5 rounded-lg text-slate-500 dark:text-[#94A3B8] hover:text-brand-600 dark:hover:text-[#818CF8] hover:bg-brand-50 dark:hover:bg-[#252B55] transition-colors"
          >
            <Eye className="w-4 h-4" />
          </Link>
          <button
            type="button"
            title="Edit company"
            onClick={() => {
              setEditingCompany(row);
              setFormOpen(true);
            }}
            className="p-1.5 rounded-lg text-slate-500 dark:text-[#94A3B8] hover:text-slate-900 dark:hover:text-[#F1F5F9] hover:bg-slate-100 dark:hover:bg-[#1B2940] transition-colors"
          >
            <Edit2 className="w-4 h-4" />
          </button>
          {canDelete && (
            <button
              type="button"
              title="Delete company"
              onClick={() => setDeletingCompany(row)}
              className="p-1.5 rounded-lg text-slate-500 dark:text-[#94A3B8] hover:text-rose-600 dark:hover:text-[#FB7185] hover:bg-rose-50 dark:hover:bg-rose-500/15 transition-colors"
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
        title="Companies"
        subtitle="Manage target accounts, firmographics, and real-time buying intent scores."
        actions={
          <Button
            icon={Plus}
            onClick={() => {
              setEditingCompany(null);
              setFormOpen(true);
            }}
          >
            Add Company
          </Button>
        }
      />

      <Card noPadding>
        {/* Filter Bar */}
        <div className="p-4 border-b border-[#EDF2F7] dark:border-[#263449] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
          <div className="lg:col-span-2">
            <SearchBar
              value={search}
              onChange={(val) => {
                setSearch(val);
                resetPage();
              }}
              placeholder="Search company, website, industry..."
            />
          </div>
          <Select
            aria-label="Filter by industry"
            value={industryFilter}
            onChange={(e) => {
              setIndustryFilter(e.target.value);
              resetPage();
            }}
            placeholder="All Industries"
            options={COMPANY_INDUSTRIES}
          />
          <Select
            aria-label="Filter by location"
            value={locationFilter}
            onChange={(e) => {
              setLocationFilter(e.target.value);
              resetPage();
            }}
            placeholder="All Locations"
            options={locations}
          />
          <Select
            aria-label="Filter by company size"
            value={sizeFilter}
            onChange={(e) => {
              setSizeFilter(e.target.value);
              resetPage();
            }}
            placeholder="All Sizes"
            options={COMPANY_SIZES}
          />
          <Select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              resetPage();
            }}
            placeholder="All Statuses"
            options={COMPANY_STATUSES}
          />
        </div>

        {(fetchError || actionError) && (
          <div className="mx-4 mt-4 rounded-lg border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 px-3 py-2 text-xs text-rose-700 dark:text-[#FB7185] flex items-center justify-between gap-2">
            <span>{actionError || fetchError}</span>
            <button
              type="button"
              onClick={() => {
                setActionError('');
                if (fetchError) loadCompanies();
              }}
              className="font-medium underline hover:no-underline"
            >
              {fetchError ? 'Retry' : 'Dismiss'}
            </button>
          </div>
        )}

        {loading ? (
          <div className="py-12">
            <LoadingSpinner label="Loading companies..." />
          </div>
        ) : (
          <>
            <DataTable
              columns={columns}
              data={companies}
              sortConfig={sortConfig}
              onSort={handleSort}
              emptyTitle="No matching companies"
              emptyDescription="Try clearing or adjusting your active account filters."
              emptyAction={
                <Button variant="secondary" size="sm" onClick={clearFilters}>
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

      <CompanyFormModal
        isOpen={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingCompany(null);
        }}
        onSave={handleSaveCompany}
        initialData={editingCompany}
      />

      <ConfirmDialog
        isOpen={Boolean(deletingCompany)}
        onClose={() => setDeletingCompany(null)}
        onConfirm={handleDeleteCompany}
        title="Delete Company"
        message={`Are you sure you want to remove "${deletingCompany?.name}"? Companies with linked contacts, leads, tasks, or campaigns cannot be deleted.`}
      />
    </div>
  );
}
