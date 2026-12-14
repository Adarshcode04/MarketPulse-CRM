import React, { useEffect, useState } from 'react';
import Modal from '../common/Modal';
import Input from '../common/Input';
import Select from '../common/Select';
import Button from '../common/Button';
import { USER_ROLES, USER_STATUSES } from '../../data/usersData';
import { isValidEmail, validateRequired } from '../../utils/validators';

const INITIAL_STATE = {
  name: '',
  email: '',
  password: '',
  role: 'Sales Representative',
  status: 'Active',
  department: 'Enterprise Sales',
};

export default function UserFormModal({ isOpen, onClose, onSave, initialData }) {
  const [form, setForm] = useState(INITIAL_STATE);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');

  useEffect(() => {
    if (isOpen) {
      if (initialData) {
        setForm({
          name: initialData.name || '',
          email: initialData.email || '',
          password: '',
          role: initialData.role || 'Sales Representative',
          status: initialData.status || 'Active',
          department: initialData.department || 'Enterprise Sales',
        });
      } else {
        setForm(INITIAL_STATE);
      }
      setErrors({});
      setServerError('');
      setSubmitting(false);
    }
  }, [isOpen, initialData]);

  const handleChange = (field) => (event) => {
    setForm((prev) => ({ ...prev, [field]: event.target.value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: '' }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting) return;
    setServerError('');
    const nextErrors = {};
    const nameErr = validateRequired(form.name, 'User name');
    if (nameErr) nextErrors.name = nameErr;
    if (!form.email.trim()) {
      nextErrors.email = 'Email is required.';
    } else if (!isValidEmail(form.email)) {
      nextErrors.email = 'Enter a valid email address.';
    }
    if (!initialData && (!form.password || form.password.length < 6)) {
      nextErrors.password = 'Password must be at least 6 characters.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        name: form.name.trim(),
        email: form.email.trim(),
        role: form.role,
        status: form.status,
        department: form.department.trim() || 'General',
      };
      if (!initialData && form.password) {
        payload.password = form.password;
      }
      await onSave(payload);
      onClose();
    } catch (error) {
      setServerError(error?.message || 'Unable to save user.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={initialData ? 'Edit Team Member' : 'Add User'}
      subtitle="Manage team member roles and account status."
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" form="user-form" disabled={submitting}>
            {submitting
              ? initialData
                ? 'Saving...'
                : 'Adding...'
              : initialData
                ? 'Save Changes'
                : 'Add User'}
          </Button>
        </>
      }
    >
      <form id="user-form" onSubmit={handleSubmit} className="space-y-4">
        {serverError && (
          <div className="rounded-lg border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/15 px-3 py-2 text-xs text-rose-700 dark:text-[#FB7185]">
            {serverError}
          </div>
        )}
        <Input
          label="Full Name"
          value={form.name}
          onChange={handleChange('name')}
          placeholder="e.g., Aarav Mehta"
          error={errors.name}
          required
        />
        <Input
          label="Email Address"
          type="email"
          value={form.email}
          onChange={handleChange('email')}
          placeholder="aarav.mehta@marketpulse.ai"
          error={errors.email}
          required
        />
        {!initialData && (
          <Input
            label="Initial Password"
            type="password"
            value={form.password}
            onChange={handleChange('password')}
            placeholder="Minimum 6 characters"
            error={errors.password}
            required
          />
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Select
            label="Role"
            value={form.role}
            onChange={handleChange('role')}
            options={USER_ROLES}
          />
          <Select
            label="Account Status"
            value={form.status}
            onChange={handleChange('status')}
            options={USER_STATUSES}
          />
        </div>
        <Input
          label="Department"
          value={form.department}
          onChange={handleChange('department')}
          placeholder="e.g., Enterprise Sales"
        />
      </form>
    </Modal>
  );
}
