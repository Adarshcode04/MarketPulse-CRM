import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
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
import TaskFormModal from '../../components/forms/TaskFormModal';
import { TASK_PRIORITIES, TASK_STATUSES } from '../../data/tasksData';
import { useDebounce } from '../../hooks/useDebounce';
import { useAuth } from '../../hooks/useAuth';
import { getCompanies } from '../../services/companyService';
import {
  createTask,
  deleteTask,
  getTasks,
  updateTask,
  updateTaskStatus,
} from '../../services/taskService';
import { formatDate } from '../../utils/formatters';

const PAGE_SIZE = 6;

export default function TasksPage() {
  const { user } = useAuth();
  const canDelete = ['Admin', 'Sales Manager'].includes(user?.role);
  const [tasks, setTasks] = useState([]);
  const [companies, setCompanies] = useState([]);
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
  const [currentPage, setCurrentPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [deletingTask, setDeletingTask] = useState(null);

  const debouncedSearch = useDebounce(search, 250);

  const loadCompanies = useCallback(async () => {
    try {
      const res = await getCompanies({ limit: 100, sortBy: 'name', sortOrder: 'asc' });
      setCompanies(res.companies || []);
    } catch {
      // Non-blocking
    }
  }, []);

  const loadTasks = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getTasks({
        search: debouncedSearch,
        status: statusFilter,
        priority: priorityFilter,
        page: currentPage,
        limit: PAGE_SIZE,
      });
      setTasks(res.tasks || []);
      setPagination(
        res.pagination || {
          page: currentPage,
          limit: PAGE_SIZE,
          totalItems: (res.tasks || []).length,
          totalPages: 1,
        }
      );
    } catch (err) {
      setError(err?.message || 'Failed to load tasks.');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, statusFilter, priorityFilter, currentPage]);

  useEffect(() => {
    loadCompanies();
  }, [loadCompanies]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  const resetPage = () => setCurrentPage(1);

  const handleSave = async (payload) => {
    setActionError('');
    if (editingTask) {
      await updateTask(editingTask._id || editingTask.id, payload);
    } else {
      await createTask(payload);
    }
    setEditingTask(null);
    await loadTasks();
  };

  const handleStatusChange = async (taskId, newStatus) => {
    setActionError('');
    try {
      await updateTaskStatus(taskId, newStatus);
      setTasks((prev) =>
        prev.map((item) =>
          (item._id || item.id) === taskId ? { ...item, status: newStatus } : item
        )
      );
    } catch (err) {
      setActionError(err?.message || 'Unable to update task status.');
    }
  };

  const handleDelete = async () => {
    if (!deletingTask) return;
    setActionError('');
    try {
      await deleteTask(deletingTask._id || deletingTask.id);
      setDeletingTask(null);
      await loadTasks();
    } catch (err) {
      setActionError(err?.message || 'Unable to delete task.');
      setDeletingTask(null);
    }
  };

  const columns = [
    {
      key: 'title',
      label: 'Task Title',
      render: (row) => (
        <div className="max-w-xs">
          <p
            className={`font-medium truncate ${
              row.status === 'Completed' ? 'line-through text-[#94A3B8] dark:text-[#64748B]' : 'text-[#0F172A] dark:text-[#F1F5F9]'
            }`}
          >
            {row.title}
          </p>
          {row.notes && <p className="text-xs text-[#64748B] dark:text-[#94A3B8] truncate mt-0.5">{row.notes}</p>}
        </div>
      ),
    },
    {
      key: 'assignedUser',
      label: 'Assigned User',
      render: (row) => (
        <span className="text-[#334155] dark:text-[#CBD5E1]">
          {typeof row.assignedUser === 'object'
            ? row.assignedUser?.name || 'Unassigned'
            : row.assignedUser || 'Unassigned'}
        </span>
      ),
    },
    {
      key: 'companyName',
      label: 'Company / Lead',
      render: (row) => {
        const companyId = typeof row.company === 'object' ? row.company?._id : row.company || row.companyId;
        const companyName =
          typeof row.company === 'object' ? row.company?.name : row.companyName || 'General Account';
        const leadTitle =
          typeof row.lead === 'object' ? row.lead?.leadName : row.leadName || 'Direct Follow-up';
        return (
          <div>
            {companyId ? (
              <Link
                to={`/companies/${companyId}`}
                className="font-medium text-[#5B5CE2] dark:text-[#818CF8] hover:text-[#4F46E5] dark:hover:text-[#A5B4FC] block"
              >
                {companyName}
              </Link>
            ) : (
              <span className="font-medium text-[#0F172A] dark:text-[#F1F5F9] block">{companyName}</span>
            )}
            <span className="text-xs text-[#64748B] dark:text-[#94A3B8]">{leadTitle}</span>
          </div>
        );
      },
    },
    {
      key: 'dueDate',
      label: 'Due Date',
      render: (row) => <span className="tabular-nums text-xs">{formatDate(row.dueDate)}</span>,
    },
    {
      key: 'priority',
      label: 'Priority',
      render: (row) => <Badge>{row.priority}</Badge>,
    },
    {
      key: 'status',
      label: 'Status',
      render: (row) => (
        <select
          aria-label={`Update status for ${row.title}`}
          value={row.status}
          onChange={(e) => handleStatusChange(row._id || row.id, e.target.value)}
          className="text-xs font-medium rounded-lg border border-[#E2E8F0] dark:border-[#263449] bg-white dark:bg-[#0F172A] px-2.5 py-1.5 text-[#0F172A] dark:text-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-[#5B5CE2]/20 dark:focus:ring-[#818CF8]/25 focus:border-[#5B5CE2] dark:focus:border-[#818CF8]"
        >
          {TASK_STATUSES.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      align: 'right',
      render: (row) => (
        <div className="inline-flex items-center justify-end gap-1">
          <button
            type="button"
            title="Edit task"
            onClick={() => {
              setEditingTask(row);
              setFormOpen(true);
            }}
            className="p-1.5 rounded-lg text-slate-500 dark:text-[#94A3B8] hover:text-slate-900 dark:hover:text-[#F1F5F9] hover:bg-slate-100 dark:hover:bg-[#1B2940]"
          >
            <Edit2 className="w-4 h-4" />
          </button>
          {canDelete && (
            <button
              type="button"
              title="Delete task"
              onClick={() => setDeletingTask(row)}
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
        title="Follow-up Tasks"
        subtitle="Track pending, in-progress, completed, and overdue account actions."
        actions={
          <Button
            icon={Plus}
            onClick={() => {
              setEditingTask(null);
              setFormOpen(true);
            }}
          >
            Add Task
          </Button>
        }
      />

      {/* Status Summary Pills */}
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
          All Tasks ({tasks.length})
        </button>
        {TASK_STATUSES.map((status) => {
          const count = tasks.filter((t) => t.status === status).length;
          return (
            <button
              key={status}
              type="button"
              onClick={() => {
                setStatusFilter(status);
                resetPage();
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                statusFilter === status
                  ? 'bg-[#5B5CE2] dark:bg-[#818CF8] text-white dark:text-[#0B1120] border-[#5B5CE2] dark:border-[#818CF8]'
                  : 'bg-white dark:bg-[#151F32] text-[#475569] dark:text-[#CBD5E1] border-[#E2E8F0] dark:border-[#263449] hover:bg-[#F8FAFC] dark:hover:bg-[#1B2940]'
              }`}
            >
              {status} ({count})
            </button>
          );
        })}
      </div>

      <Card noPadding>
        <div className="p-4 border-b border-[#EDF2F7] dark:border-[#263449] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="sm:col-span-2 lg:col-span-2">
            <SearchBar
              value={search}
              onChange={(val) => {
                setSearch(val);
                resetPage();
              }}
              placeholder="Search task title, company, lead..."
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
            options={TASK_PRIORITIES}
          />
          <Select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              resetPage();
            }}
            placeholder="All Statuses"
            options={TASK_STATUSES}
          />
        </div>

        {(error || actionError) && (
          <div className="mx-4 mt-4 rounded-lg border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 px-3 py-2 text-xs text-rose-700 dark:text-[#FB7185]">
            {actionError || error}
          </div>
        )}

        {loading ? (
          <div className="py-12">
            <LoadingSpinner label="Loading tasks..." />
          </div>
        ) : (
          <>
            <DataTable
              columns={columns}
              data={tasks}
              emptyTitle="No tasks found"
              emptyDescription="No follow-up tasks match your selected filters."
              emptyAction={
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setSearch('');
                    setStatusFilter('');
                    setPriorityFilter('');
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

      <TaskFormModal
        isOpen={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingTask(null);
        }}
        onSave={handleSave}
        initialData={editingTask}
        companies={companies}
      />

      <ConfirmDialog
        isOpen={Boolean(deletingTask)}
        onClose={() => setDeletingTask(null)}
        onConfirm={handleDelete}
        title="Delete Task"
        message={`Delete task "${deletingTask?.title}"?`}
      />
    </div>
  );
}
