import React, { useEffect, useState } from 'react';
import Modal from '../common/Modal';
import Input from '../common/Input';
import Select from '../common/Select';
import Button from '../common/Button';
import { CAMPAIGN_STATUSES, CAMPAIGN_TYPES } from '../../data/campaignsData';
import { COMPANY_INDUSTRIES } from '../../data/companiesData';
import { validateNumberRange, validateRequired } from '../../utils/validators';

const INITIAL_STATE = {
  name: '',
  type: CAMPAIGN_TYPES[0],
  description: '',
  targetIndustry: COMPANY_INDUSTRIES[0],
  targetLocation: 'North America',
  minIntentScore: '70',
  startDate: '2026-12-10',
  endDate: '2027-02-28',
  status: 'Active',
};

export default function CampaignFormModal({ isOpen, onClose, onSave, initialData }) {
  const [form, setForm] = useState(INITIAL_STATE);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');

  useEffect(() => {
    if (isOpen) {
      if (initialData) {
        setForm({
          name: initialData.name || '',
          type: initialData.type || CAMPAIGN_TYPES[0],
          description: initialData.description || '',
          targetIndustry: initialData.targetIndustry || COMPANY_INDUSTRIES[0],
          targetLocation: initialData.targetLocation || 'North America',
          minIntentScore: String(initialData.minIntentScore ?? 70),
          startDate: initialData.startDate ? String(initialData.startDate).slice(0, 10) : '2026-12-10',
          endDate: initialData.endDate ? String(initialData.endDate).slice(0, 10) : '2027-02-28',
          status: initialData.status || 'Active',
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
    const nameErr = validateRequired(form.name, 'Campaign name');
    if (nameErr) nextErrors.name = nameErr;
    const locErr = validateRequired(form.targetLocation, 'Target location');
    if (locErr) nextErrors.targetLocation = locErr;
    const scoreErr = validateNumberRange(form.minIntentScore, 0, 100, 'Minimum intent score');
    if (scoreErr) nextErrors.minIntentScore = scoreErr;
    if (form.endDate < form.startDate) {
      nextErrors.endDate = 'End date must be on or after start date.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    try {
      await onSave({
        name: form.name.trim(),
        type: form.type,
        description: form.description.trim(),
        targetIndustry: form.targetIndustry,
        targetLocation: form.targetLocation.trim(),
        minIntentScore: Number(form.minIntentScore),
        startDate: form.startDate,
        endDate: form.endDate,
        status: form.status,
      });
      onClose();
    } catch (error) {
      setServerError(error?.message || 'Unable to save campaign.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={initialData?._id || initialData?.id ? 'Edit Campaign' : 'Create Campaign'}
      subtitle="Configure target audience and intent threshold."
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" form="campaign-form" disabled={submitting}>
            {submitting
              ? 'Saving...'
              : initialData?._id || initialData?.id
                ? 'Save Changes'
                : 'Launch Campaign'}
          </Button>
        </>
      }
    >
      <form id="campaign-form" onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {serverError && (
          <div className="sm:col-span-2 rounded-lg border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/15 px-3 py-2 text-xs text-rose-700 dark:text-[#FB7185]">
            {serverError}
          </div>
        )}
        <Input
          label="Campaign Name"
          value={form.name}
          onChange={handleChange('name')}
          placeholder="e.g., Q1 FinTech Intent Blitz"
          error={errors.name}
          required
        />
        <Select
          label="Campaign Type"
          value={form.type}
          onChange={handleChange('type')}
          options={CAMPAIGN_TYPES}
        />
        <Select
          label="Target Industry"
          value={form.targetIndustry}
          onChange={handleChange('targetIndustry')}
          options={COMPANY_INDUSTRIES}
        />
        <Input
          label="Target Location"
          value={form.targetLocation}
          onChange={handleChange('targetLocation')}
          placeholder="North America, EMEA, Global..."
          error={errors.targetLocation}
          required
        />
        <Input
          label="Minimum Intent Score"
          type="number"
          min="0"
          max="100"
          value={form.minIntentScore}
          onChange={handleChange('minIntentScore')}
          error={errors.minIntentScore}
          required
        />
        <Select
          label="Status"
          value={form.status}
          onChange={handleChange('status')}
          options={CAMPAIGN_STATUSES}
        />
        <Input
          label="Start Date"
          type="date"
          value={form.startDate}
          onChange={handleChange('startDate')}
          required
        />
        <Input
          label="End Date"
          type="date"
          value={form.endDate}
          onChange={handleChange('endDate')}
          error={errors.endDate}
          required
        />
        <div className="sm:col-span-2 space-y-1.5">
          <label htmlFor="campaign-desc" className="block text-xs font-medium text-[#334155] dark:text-[#CBD5E1]">
            Campaign Description
          </label>
          <textarea
            id="campaign-desc"
            rows={3}
            value={form.description}
            onChange={handleChange('description')}
            placeholder="Describe the messaging angle, channels, and target persona..."
            className="w-full rounded-lg border border-[#E2E8F0] dark:border-[#263449] bg-white dark:bg-[#0F172A] px-3 py-2 text-sm text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#64748B] dark:placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#5B5CE2]/20 dark:focus:ring-[#818CF8]/25 focus:border-[#5B5CE2] dark:focus:border-[#818CF8]"
          />
        </div>
      </form>
    </Modal>
  );
}
