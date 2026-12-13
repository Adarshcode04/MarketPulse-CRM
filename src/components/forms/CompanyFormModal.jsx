import React, { useEffect, useState } from 'react';
import Modal from '../common/Modal';
import Input from '../common/Input';
import Select from '../common/Select';
import Button from '../common/Button';
import { COMPANY_INDUSTRIES, COMPANY_SIZES, COMPANY_STATUSES } from '../../data/companiesData';
import { isValidUrl, validateNumberRange, validateRequired } from '../../utils/validators';

const INITIAL_STATE = {
  name: '',
  website: '',
  industry: COMPANY_INDUSTRIES[0],
  location: '',
  employeeCount: '',
  annualRevenue: '',
  companySize: 'Mid-Market',
  accountStatus: 'Prospect',
  intentScore: '70',
  description: '',
};

export default function CompanyFormModal({ isOpen, onClose, onSave, initialData }) {
  const [form, setForm] = useState(INITIAL_STATE);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');

  useEffect(() => {
    if (isOpen) {
      if (initialData) {
        setForm({
          name: initialData.name || '',
          website: initialData.website || '',
          industry: initialData.industry || COMPANY_INDUSTRIES[0],
          location: initialData.location || '',
          employeeCount: String(initialData.employeeCount ?? ''),
          annualRevenue: String(initialData.annualRevenue ?? ''),
          companySize: initialData.companySize || 'Mid-Market',
          accountStatus: initialData.accountStatus || 'Prospect',
          intentScore: String(initialData.intentScore ?? 70),
          description: initialData.description || '',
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
    const nameErr = validateRequired(form.name, 'Company name');
    if (nameErr) nextErrors.name = nameErr;
    if (!form.website.trim()) {
      nextErrors.website = 'Website is required.';
    } else if (!isValidUrl(form.website)) {
      nextErrors.website = 'Enter a valid website URL (e.g., https://company.com).';
    }
    const locErr = validateRequired(form.location, 'Location');
    if (locErr) nextErrors.location = locErr;
    const empErr = validateNumberRange(form.employeeCount, 1, 500000, 'Employee count');
    if (empErr) nextErrors.employeeCount = empErr;
    const revErr = validateNumberRange(form.annualRevenue, 0, 100000000000, 'Annual revenue');
    if (revErr) nextErrors.annualRevenue = revErr;
    const intentErr = validateNumberRange(form.intentScore, 0, 100, 'Intent score');
    if (intentErr) nextErrors.intentScore = intentErr;

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    try {
      await onSave({
        name: form.name.trim(),
        website: form.website.trim().startsWith('http')
          ? form.website.trim()
          : `https://${form.website.trim()}`,
        industry: form.industry,
        location: form.location.trim(),
        employeeCount: Number(form.employeeCount),
        annualRevenue: Number(form.annualRevenue),
        companySize: form.companySize,
        accountStatus: form.accountStatus,
        intentScore: Number(form.intentScore),
        description: form.description.trim(),
      });
      onClose();
    } catch (error) {
      setServerError(error?.message || 'Unable to save company. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={initialData ? 'Edit Company' : 'Add Company'}
      subtitle="Manage company firmographics, account status, and buying intent."
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" form="company-form" disabled={submitting}>
            {submitting
              ? initialData
                ? 'Saving...'
                : 'Adding...'
              : initialData
                ? 'Save Changes'
                : 'Add Company'}
          </Button>
        </>
      }
    >
      <form id="company-form" onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {serverError && (
          <div className="sm:col-span-2 rounded-lg border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/15 px-3 py-2 text-xs text-rose-700 dark:text-[#FB7185]">
            {serverError}
          </div>
        )}
        <Input
          label="Company Name"
          value={form.name}
          onChange={handleChange('name')}
          placeholder="e.g., Apex Cloud Systems"
          error={errors.name}
          required
        />
        <Input
          label="Website"
          value={form.website}
          onChange={handleChange('website')}
          placeholder="https://example.com"
          error={errors.website}
          required
        />
        <Select
          label="Industry"
          value={form.industry}
          onChange={handleChange('industry')}
          options={COMPANY_INDUSTRIES}
        />
        <Input
          label="Location"
          value={form.location}
          onChange={handleChange('location')}
          placeholder="e.g., San Francisco, USA"
          error={errors.location}
          required
        />
        <Input
          label="Employee Count"
          type="number"
          value={form.employeeCount}
          onChange={handleChange('employeeCount')}
          placeholder="e.g., 450"
          error={errors.employeeCount}
          required
        />
        <Input
          label="Annual Revenue (USD)"
          type="number"
          value={form.annualRevenue}
          onChange={handleChange('annualRevenue')}
          placeholder="e.g., 45000000"
          error={errors.annualRevenue}
          required
        />
        <Select
          label="Company Size"
          value={form.companySize}
          onChange={handleChange('companySize')}
          options={COMPANY_SIZES}
        />
        <Select
          label="Account Status"
          value={form.accountStatus}
          onChange={handleChange('accountStatus')}
          options={COMPANY_STATUSES}
        />
        <Input
          label="Intent Score (0-100)"
          type="number"
          min="0"
          max="100"
          value={form.intentScore}
          onChange={handleChange('intentScore')}
          error={errors.intentScore}
          required
        />
        <div className="sm:col-span-2 space-y-1.5">
          <label htmlFor="company-desc" className="block text-xs font-medium text-[#334155] dark:text-[#CBD5E1]">
            Account Overview
          </label>
          <textarea
            id="company-desc"
            rows={3}
            value={form.description}
            onChange={handleChange('description')}
            placeholder="Brief description of company profile and buying context..."
            className="w-full rounded-lg border border-[#E2E8F0] dark:border-[#263449] bg-white dark:bg-[#0F172A] px-3 py-2 text-sm text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#64748B] dark:placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#5B5CE2]/20 dark:focus:ring-[#818CF8]/25 focus:border-[#5B5CE2] dark:focus:border-[#818CF8]"
          />
        </div>
      </form>
    </Modal>
  );
}
