import React, { useEffect, useState } from 'react';
import Modal from '../common/Modal';
import Input from '../common/Input';
import Select from '../common/Select';
import Button from '../common/Button';
import { TASK_PRIORITIES, TASK_STATUSES } from '../../data/tasksData';
import { validateRequired } from '../../utils/validators';

const INITIAL_STATE = {
  title: '',
  companyId: '',
  dueDate: '2026-12-15',
  priority: 'Medium',
  status: 'Pending',
  notes: '',
};

export default function TaskFormModal({
  isOpen,
  onClose,
  onSave,
  initialData,
  companies = [],
}) {
  const [form, setForm] = useState(INITIAL_STATE);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');

  useEffect(() => {
    if (isOpen) {
      const defaultCompanyId = companies[0]?._id || companies[0]?.id || '';
      if (initialData) {
        const existingCompanyId =
          typeof initialData.company === 'object'
            ? initialData.company?._id || initialData.company?.id
            : initialData.company || initialData.companyId;
        const formattedDate = initialData.dueDate
          ? String(initialData.dueDate).slice(0, 10)
          : '2026-12-15';
        setForm({
          title: initialData.title || '',
          companyId: existingCompanyId || defaultCompanyId,
          dueDate: formattedDate,
          priority: initialData.priority || 'Medium',
          status: initialData.status || 'Pending',
          notes: initialData.notes || '',
        });
      } else {
        setForm({ ...INITIAL_STATE, companyId: defaultCompanyId });
      }
      setErrors({});
      setServerError('');
      setSubmitting(false);
    }
  }, [isOpen, initialData, companies]);

  const handleChange = (field) => (event) => {
    setForm((prev) => ({ ...prev, [field]: event.target.value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: '' }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting) return;
    setServerError('');
    const nextErrors = {};
    const titleErr = validateRequired(form.title, 'Task title');
    if (titleErr) nextErrors.title = titleErr;
    const dueErr = validateRequired(form.dueDate, 'Due date');
    if (dueErr) nextErrors.dueDate = dueErr;

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    try {
      await onSave({
        title: form.title.trim(),
        company: form.companyId || undefined,
        dueDate: form.dueDate,
        priority: form.priority,
        status: form.status,
        notes: form.notes.trim(),
      });
      onClose();
    } catch (error) {
      setServerError(error?.message || 'Unable to save task.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={initialData ? 'Edit Task' : 'Add Follow-up Task'}
      subtitle="Assign and track account follow-up actions."
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="task-form">
            {initialData ? 'Save Changes' : 'Add Task'}
          </Button>
        </>
      }
    >
      <form id="task-form" onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {serverError && (
          <div className="sm:col-span-2 rounded-lg border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/15 px-3 py-2 text-xs text-rose-700 dark:text-[#FB7185]">
            {serverError}
          </div>
        )}
        <div className="sm:col-span-2">
          <Input
            label="Task Title"
            value={form.title}
            onChange={handleChange('title')}
            placeholder="e.g., Send enterprise proposal deck"
            error={errors.title}
            required
          />
        </div>
        <Select
          label="Associated Company"
          value={form.companyId}
          onChange={handleChange('companyId')}
          options={companies.map((c) => ({ value: c._id || c.id, label: c.name }))}
        />
        <Input
          label="Associated Lead (Optional)"
          value={form.leadName}
          onChange={handleChange('leadName')}
          placeholder="e.g., Enterprise ABM Suite"
        />
        <Input
          label="Due Date"
          type="date"
          value={form.dueDate}
          onChange={handleChange('dueDate')}
          error={errors.dueDate}
          required
        />
        <Select
          label="Priority"
          value={form.priority}
          onChange={handleChange('priority')}
          options={TASK_PRIORITIES}
        />
        <Select
          label="Status"
          value={form.status}
          onChange={handleChange('status')}
          options={TASK_STATUSES}
        />
        <div className="sm:col-span-2 space-y-1.5">
          <label htmlFor="task-notes" className="block text-xs font-medium text-[#334155] dark:text-[#CBD5E1]">
            Notes
          </label>
          <textarea
            id="task-notes"
            rows={2}
            value={form.notes}
            onChange={handleChange('notes')}
            placeholder="Context for this follow-up..."
            className="w-full rounded-lg border border-[#E2E8F0] dark:border-[#263449] bg-white dark:bg-[#0F172A] px-3 py-2 text-sm text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#64748B] dark:placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#5B5CE2]/20 dark:focus:ring-[#818CF8]/25 focus:border-[#5B5CE2] dark:focus:border-[#818CF8]"
          />
        </div>
      </form>
    </Modal>
  );
}
