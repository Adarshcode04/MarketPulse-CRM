import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Edit2, Eye, Mail, Phone, Plus, Trash2 } from 'lucide-react';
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
import ContactFormModal from '../../components/forms/ContactFormModal';
import { useDebounce } from '../../hooks/useDebounce';
import { useAuth } from '../../hooks/useAuth';
import { getCompanies } from '../../services/companyService';
import {
  createContact,
  deleteContact,
  getContacts,
  updateContact,
} from '../../services/contactService';
import { formatDate, getInitials } from '../../utils/formatters';

const PAGE_SIZE = 6;
const DEPARTMENTS = [
  'Executive',
  'Sales',
  'Marketing',
  'Revenue Operations',
  'IT',
  'Strategy',
  'Operations',
];

export default function ContactsPage() {
  const { user } = useAuth();
  const canDelete = ['Admin', 'Sales Manager'].includes(user?.role);
  const [contacts, setContacts] = useState([]);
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
  const [companyFilter, setCompanyFilter] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [editingContact, setEditingContact] = useState(null);
  const [viewingContact, setViewingContact] = useState(null);
  const [deletingContact, setDeletingContact] = useState(null);

  const debouncedSearch = useDebounce(search, 250);

  const loadCompaniesList = useCallback(async () => {
    try {
      const response = await getCompanies({ limit: 100, sortBy: 'name', sortOrder: 'asc' });
      setCompanies(response.companies || []);
    } catch {
      // Non-blocking: contacts table can still render even if company dropdown fails
    }
  }, []);

  const loadContacts = useCallback(async () => {
    setLoading(true);
    setFetchError('');
    try {
      const response = await getContacts({
        search: debouncedSearch,
        company: companyFilter,
        department: departmentFilter,
        page: currentPage,
        limit: PAGE_SIZE,
      });
      setContacts(response.contacts || []);
      setPagination(
        response.pagination || {
          page: currentPage,
          limit: PAGE_SIZE,
          totalItems: (response.contacts || []).length,
          totalPages: 1,
        }
      );
    } catch (error) {
      setFetchError(error?.message || 'Failed to load contacts.');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, companyFilter, departmentFilter, currentPage]);

  useEffect(() => {
    loadCompaniesList();
  }, [loadCompaniesList]);

  useEffect(() => {
    loadContacts();
  }, [loadContacts]);

  const departments = useMemo(() => {
    const fromData = contacts.map((c) => c.department).filter(Boolean);
    return [...new Set([...DEPARTMENTS, ...fromData])].sort();
  }, [contacts]);

  const resetPage = () => setCurrentPage(1);

  const handleSave = async (payload) => {
    setActionError('');
    if (editingContact) {
      await updateContact(editingContact._id || editingContact.id, payload);
    } else {
      await createContact(payload);
    }
    setEditingContact(null);
    await loadContacts();
  };

  const handleDelete = async () => {
    if (!deletingContact || deleting) return;
    setDeleting(true);
    setActionError('');
    try {
      await deleteContact(deletingContact._id || deletingContact.id);
      setDeletingContact(null);
      await loadContacts();
    } catch (error) {
      setActionError(error?.message || 'Unable to delete contact.');
      setDeletingContact(null);
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    {
      key: 'name',
      label: 'Contact Name',
      render: (row) => (
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-[#EEF2FF] dark:bg-[#252B55] text-[#5B5CE2] dark:text-[#818CF8] text-xs font-semibold flex items-center justify-center shrink-0">
            {getInitials(row.name)}
          </div>
          <div>
            <p className="font-medium text-[#0F172A] dark:text-[#F1F5F9]">{row.name}</p>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">{row.department}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'email',
      label: 'Email',
      render: (row) => (
        <a href={`mailto:${row.email}`} className="text-[#334155] dark:text-[#CBD5E1] hover:text-[#5B5CE2] dark:hover:text-[#818CF8]">
          {row.email}
        </a>
      ),
    },
    { key: 'phone', label: 'Phone' },
    { key: 'designation', label: 'Designation' },
    {
      key: 'companyName',
      label: 'Associated Company',
      render: (row) => {
        const companyId = typeof row.company === 'object' ? row.company?._id : row.company;
        const companyName =
          typeof row.company === 'object' ? row.company?.name : row.companyName || 'Unassigned';
        return companyId ? (
          <Link
            to={`/companies/${companyId}`}
            className="font-medium text-[#5B5CE2] dark:text-[#818CF8] hover:text-[#4F46E5] dark:hover:text-[#A5B4FC]"
          >
            {companyName}
          </Link>
        ) : (
          <span className="text-[#64748B] dark:text-[#94A3B8]">{companyName}</span>
        );
      },
    },
    {
      key: 'actions',
      label: 'Actions',
      align: 'right',
      render: (row) => (
        <div className="inline-flex items-center justify-end gap-1">
          <button
            type="button"
            title="View contact"
            onClick={() => setViewingContact(row)}
            className="p-1.5 rounded-lg text-slate-500 dark:text-[#94A3B8] hover:text-brand-600 dark:hover:text-[#818CF8] hover:bg-brand-50 dark:hover:bg-[#252B55]"
          >
            <Eye className="w-4 h-4" />
          </button>
          <button
            type="button"
            title="Edit contact"
            onClick={() => {
              setEditingContact(row);
              setFormOpen(true);
            }}
            className="p-1.5 rounded-lg text-slate-500 dark:text-[#94A3B8] hover:text-slate-900 dark:hover:text-[#F1F5F9] hover:bg-slate-100 dark:hover:bg-[#1B2940]"
          >
            <Edit2 className="w-4 h-4" />
          </button>
          {canDelete && (
            <button
              type="button"
              title="Delete contact"
              onClick={() => setDeletingContact(row)}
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
        title="Contacts"
        subtitle="Directory of key stakeholders, buyers, and champions across target accounts."
        actions={
          <Button
            icon={Plus}
            onClick={() => {
              setEditingContact(null);
              setFormOpen(true);
            }}
          >
            Add Contact
          </Button>
        }
      />

      <Card noPadding>
        <div className="p-4 border-b border-[#EDF2F7] dark:border-[#263449] grid grid-cols-1 sm:grid-cols-3 gap-3">
          <SearchBar
            value={search}
            onChange={(val) => {
              setSearch(val);
              resetPage();
            }}
            placeholder="Search name, email, designation..."
          />
          <Select
            aria-label="Filter by company"
            value={companyFilter}
            onChange={(e) => {
              setCompanyFilter(e.target.value);
              resetPage();
            }}
            placeholder="All Companies"
            options={companies.map((c) => ({ value: c._id || c.id, label: c.name }))}
          />
          <Select
            aria-label="Filter by department"
            value={departmentFilter}
            onChange={(e) => {
              setDepartmentFilter(e.target.value);
              resetPage();
            }}
            placeholder="All Departments"
            options={departments}
          />
        </div>

        {(fetchError || actionError) && (
          <div className="mx-4 mt-4 rounded-lg border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 px-3 py-2 text-xs text-rose-700 dark:text-[#FB7185] flex items-center justify-between gap-2">
            <span>{actionError || fetchError}</span>
            <button
              type="button"
              onClick={() => {
                setActionError('');
                if (fetchError) loadContacts();
              }}
              className="font-medium underline hover:no-underline"
            >
              {fetchError ? 'Retry' : 'Dismiss'}
            </button>
          </div>
        )}

        {loading ? (
          <div className="py-12">
            <LoadingSpinner label="Loading contacts..." />
          </div>
        ) : (
          <>
            <DataTable
              columns={columns}
              data={contacts}
              emptyTitle="No matching contacts"
              emptyDescription="Adjust your search or company filters to find contacts."
              emptyAction={
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setSearch('');
                    setCompanyFilter('');
                    setDepartmentFilter('');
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

      <ContactFormModal
        isOpen={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingContact(null);
        }}
        onSave={handleSave}
        initialData={editingContact}
        companies={companies}
      />

      {/* View Contact Details Modal */}
      <Modal
        isOpen={Boolean(viewingContact)}
        onClose={() => setViewingContact(null)}
        title="Contact Details"
        size="sm"
        footer={
          <Button variant="secondary" onClick={() => setViewingContact(null)}>
            Close
          </Button>
        }
      >
        {viewingContact && (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-[#5B5CE2] dark:bg-[#818CF8] text-white dark:text-[#0B1120] font-semibold flex items-center justify-center">
                {getInitials(viewingContact.name)}
              </div>
              <div>
                <h4 className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">{viewingContact.name}</h4>
                <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">{viewingContact.designation}</p>
              </div>
            </div>
            <div className="space-y-2.5 text-sm pt-2 border-t border-[#EDF2F7] dark:border-[#263449]">
              <p className="flex items-center gap-2 text-[#334155] dark:text-[#CBD5E1]">
                <Mail className="w-4 h-4 text-[#94A3B8] dark:text-[#64748B]" />
                {viewingContact.email}
              </p>
              <p className="flex items-center gap-2 text-[#334155] dark:text-[#CBD5E1]">
                <Phone className="w-4 h-4 text-[#94A3B8] dark:text-[#64748B]" />
                {viewingContact.phone}
              </p>
              <div className="flex items-center justify-between pt-1">
                <span className="text-[#64748B] dark:text-[#94A3B8]">Company</span>
                <span className="font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                  {typeof viewingContact.company === 'object'
                    ? viewingContact.company?.name
                    : viewingContact.companyName || 'Unassigned'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#64748B] dark:text-[#94A3B8]">Last Contacted</span>
                <span className="text-[#334155] dark:text-[#CBD5E1]">{formatDate(viewingContact.lastContacted)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#64748B] dark:text-[#94A3B8]">Status</span>
                <Badge>{viewingContact.status}</Badge>
              </div>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deletingContact)}
        onClose={() => setDeletingContact(null)}
        onConfirm={handleDelete}
        title="Delete Contact"
        message={`Remove "${deletingContact?.name}" from your contacts directory?`}
      />
    </div>
  );
}
