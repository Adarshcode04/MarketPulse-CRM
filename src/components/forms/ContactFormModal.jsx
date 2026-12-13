import React, { useEffect, useState } from 'react';
import Modal from '../common/Modal';
import Input from '../common/Input';
import Select from '../common/Select';
import Button from '../common/Button';
import { isValidEmail, validateRequired } from '../../utils/validators';

const INITIAL_STATE = {
  name: '',
  email: '',
  phone: '',
  designation: '',
  department: 'Sales',
  companyId: '',
  status: 'Active',
};

export default function ContactFormModal({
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
        setForm({
          name: initialData.name || '',
          email: initialData.email || '',
          phone: initialData.phone || '',
          designation: initialData.designation || '',
          department: initialData.department || 'Sales',
          companyId: existingCompanyId || defaultCompanyId,
          status: initialData.status || 'Active',
        });
      } else {
        setForm({
          ...INITIAL_STATE,
          companyId: defaultCompanyId,
        });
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
    const nameErr = validateRequired(form.name, 'Contact name');
    if (nameErr) nextErrors.name = nameErr;
    if (!form.email.trim()) {
      nextErrors.email = 'Email is required.';
    } else if (!isValidEmail(form.email)) {
      nextErrors.email = 'Enter a valid email address.';
    }
    const phoneErr = validateRequired(form.phone, 'Phone number');
    if (phoneErr) nextErrors.phone = phoneErr;
    const desigErr = validateRequired(form.designation, 'Designation');
    if (desigErr) nextErrors.designation = desigErr;
    if (!form.companyId) {
      nextErrors.companyId = 'Associated company is required.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    try {
      await onSave({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        designation: form.designation.trim(),
        department: form.department,
        company: form.companyId,
        status: form.status,
      });
      onClose();
    } catch (error) {
      setServerError(error?.message || 'Unable to save contact. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={initialData ? 'Edit Contact' : 'Add Contact'}
      subtitle="Manage decision-maker contact details."
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" form="contact-form" disabled={submitting || companies.length === 0}>
            {submitting
              ? initialData
                ? 'Saving...'
                : 'Adding...'
              : initialData
                ? 'Save Changes'
                : 'Add Contact'}
          </Button>
        </>
      }
    >
      <form id="contact-form" onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {serverError && (
          <div className="sm:col-span-2 rounded-lg border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/15 px-3 py-2 text-xs text-rose-700 dark:text-[#FB7185]">
            {serverError}
          </div>
        )}
        <div className="sm:col-span-2">
          <Input
            label="Contact Name"
            value={form.name}
            onChange={handleChange('name')}
            placeholder="e.g., Elena Rostova"
            error={errors.name}
            required
          />
        </div>
        <Input
          label="Email"
          type="email"
          value={form.email}
          onChange={handleChange('email')}
          placeholder="elena@company.com"
          error={errors.email}
          required
        />
        <Input
          label="Phone"
          value={form.phone}
          onChange={handleChange('phone')}
          placeholder="+1 (415) 555-0142"
          error={errors.phone}
          required
        />
        <Input
          label="Designation"
          value={form.designation}
          onChange={handleChange('designation')}
          placeholder="VP of Revenue Operations"
          error={errors.designation}
          required
        />
        <Select
          label="Associated Company"
          value={form.companyId}
          onChange={handleChange('companyId')}
          options={companies.map((c) => ({ value: c._id || c.id, label: c.name }))}
          error={errors.companyId}
          required
        />
        <Select
          label="Department"
          value={form.department}
          onChange={handleChange('department')}
          options={['Executive', 'Sales', 'Marketing', 'Revenue Operations', 'IT', 'Strategy', 'Operations']}
        />
        <Select
          label="Status"
          value={form.status}
          onChange={handleChange('status')}
          options={['Active', 'Pending', 'Inactive']}
        />
      </form>
    </Modal>
  );
}
