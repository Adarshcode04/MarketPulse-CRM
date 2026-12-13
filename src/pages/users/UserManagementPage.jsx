import React, { useCallback, useEffect, useState } from 'react';
import { Edit2, Plus, Trash2 } from 'lucide-react';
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
import UserFormModal from '../../components/forms/UserFormModal';
import { USER_ROLES, USER_STATUSES } from '../../data/usersData';
import { useDebounce } from '../../hooks/useDebounce';
import { createUser, deleteUser, getUsers, updateUser } from '../../services/userService';
import { formatDate, getInitials } from '../../utils/formatters';

const PAGE_SIZE = 6;

export default function UserManagementPage() {
  const [users, setUsers] = useState([]);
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
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [deletingUser, setDeletingUser] = useState(null);

  const debouncedSearch = useDebounce(search, 250);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getUsers({
        search: debouncedSearch,
        role: roleFilter,
        status: statusFilter,
        page: currentPage,
        limit: PAGE_SIZE,
      });
      setUsers(res.users || []);
      setPagination(
        res.pagination || {
          page: currentPage,
          limit: PAGE_SIZE,
          totalItems: (res.users || []).length,
          totalPages: 1,
        }
      );
    } catch (err) {
      setError(err?.message || 'Failed to load users. Admin access is required.');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, roleFilter, statusFilter, currentPage]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const resetPage = () => setCurrentPage(1);

  const handleSave = async (payload) => {
    setActionError('');
    if (editingUser) {
      await updateUser(editingUser._id || editingUser.id, payload);
    } else {
      await createUser(payload);
    }
    setEditingUser(null);
    await loadUsers();
  };

  const handleDelete = async () => {
    if (!deletingUser) return;
    setActionError('');
    try {
      await deleteUser(deletingUser._id || deletingUser.id);
      setDeletingUser(null);
      await loadUsers();
    } catch (err) {
      setActionError(err?.message || 'Unable to delete user.');
      setDeletingUser(null);
    }
  };

  const columns = [
    {
      key: 'name',
      label: 'User',
      render: (row) => (
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-[#0F172A] dark:bg-[#252B55] text-white dark:text-[#818CF8] text-xs font-semibold flex items-center justify-center shrink-0">
            {getInitials(row.name)}
          </div>
          <div>
            <p className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">{row.name}</p>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">{row.department}</p>
          </div>
        </div>
      ),
    },
    { key: 'email', label: 'Email' },
    {
      key: 'role',
      label: 'Role',
      render: (row) => <Badge variant="primary">{row.role}</Badge>,
    },
    {
      key: 'status',
      label: 'Account Status',
      render: (row) => <Badge dot>{row.status}</Badge>,
    },
    {
      key: 'joinedAt',
      label: 'Joined',
      render: (row) => <span className="text-xs text-[#64748B] dark:text-[#94A3B8] tabular-nums">{formatDate(row.joinedAt)}</span>,
    },
    {
      key: 'actions',
      label: 'Actions',
      align: 'right',
      render: (row) => (
        <div className="inline-flex items-center justify-end gap-1">
          <button
            type="button"
            title="Edit user"
            onClick={() => {
              setEditingUser(row);
              setFormOpen(true);
            }}
            className="p-1.5 rounded-lg text-slate-500 dark:text-[#94A3B8] hover:text-slate-900 dark:hover:text-[#F1F5F9] hover:bg-slate-100 dark:hover:bg-[#1B2940]"
          >
            <Edit2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            title="Delete user"
            onClick={() => setDeletingUser(row)}
            className="p-1.5 rounded-lg text-slate-500 dark:text-[#94A3B8] hover:text-rose-600 dark:hover:text-[#FB7185] hover:bg-rose-50 dark:hover:bg-rose-500/15"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6 min-w-0">
      <PageHeader
        title="User Management"
        subtitle="Manage workspace members and role assignments (Admin, Sales Manager, Sales Rep, Marketing Manager)."
        actions={
          <Button
            icon={Plus}
            className="whitespace-nowrap shrink-0"
            onClick={() => {
              setEditingUser(null);
              setFormOpen(true);
            }}
          >
            Add User
          </Button>
        }
      />

      <Card noPadding>
        <div className="p-4 border-b border-[#EDF2F7] dark:border-[#263449] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
          <div className="sm:col-span-2">
            <SearchBar
              value={search}
              onChange={(val) => {
                setSearch(val);
                resetPage();
              }}
              placeholder="Search user name, email, department..."
            />
          </div>
          <Select
            aria-label="Filter by role"
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value);
              resetPage();
            }}
            placeholder="All Roles"
            options={USER_ROLES}
          />
          <Select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              resetPage();
            }}
            placeholder="All Statuses"
            options={USER_STATUSES}
          />
        </div>

        {(error || actionError) && (
          <div className="mx-4 mt-4 rounded-lg border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 px-3 py-2 text-xs text-rose-700 dark:text-[#FB7185]">
            {actionError || error}
          </div>
        )}

        {loading ? (
          <div className="py-12">
            <LoadingSpinner label="Loading users..." />
          </div>
        ) : (
          <>
            <DataTable
              columns={columns}
              data={users}
              emptyTitle="No users found"
              emptyDescription="Try clearing filters or adding a new team member."
              emptyAction={
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setSearch('');
                    setRoleFilter('');
                    setStatusFilter('');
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

      <UserFormModal
        isOpen={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingUser(null);
        }}
        onSave={handleSave}
        initialData={editingUser}
      />

      <ConfirmDialog
        isOpen={Boolean(deletingUser)}
        onClose={() => setDeletingUser(null)}
        onConfirm={handleDelete}
        title="Remove User"
        message={`Are you sure you want to remove "${deletingUser?.name}" from this workspace?`}
      />
    </div>
  );
}
