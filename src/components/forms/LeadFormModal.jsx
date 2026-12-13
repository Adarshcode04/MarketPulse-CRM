import React, { useEffect, useState } from 'react';
import Modal from '../common/Modal';
import Input from '../common/Input';
import Select from '../common/Select';
import Button from '../common/Button';
import { LEAD_PRIORITIES, LEAD_SOURCES, LEAD_STAGES } from '../../data/leadsData';
import { validateRequired } from '../../utils/validators';

const INITIAL_STATE = {
  leadName: '',
  companyId: '',
  contactId: '',
  source: LEAD_SOURCES[0],
  status: 'New',
  priority: 'High',
  estimatedValue: '45000',
};

export default function LeadFormModal({
  isOpen,
  onClose,
  onSave,
  initialData,
  companies = [],
  contacts = [],
}) {
  const [form, setForm] = useState(INITIAL_STATE);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');

  useEffect(() => {
    if (isOpen) {
      const defaultCompanyId = companies[0]?._id || companies[0]?.id || '';
      const defaultContactId = contacts[0]?._id || contacts[0]?.id || '';
      if (initialData) {
        const existingCompanyId =
          typeof initialData.company === 'object'
            ? initialData.company?._id || initialData.company?.id
            : initialData.company || initialData.companyId;
        const existingContactId =
          typeof initialData.contact === 'object'
            ? initialData.contact?._id || initialData.contact?.id
            : initialData.contact || initialData.contactId;
        setForm({
          leadName: initialData.leadName || initialData.title || '',
          companyId: existingCompanyId || defaultCompanyId,
          contactId: existingContactId || defaultContactId,
          source: initialData.source || initialData.leadSource || LEAD_SOURCES[0],
          status: initialData.status || 'New',
          priority: initialData.priority || 'Medium',
          estimatedValue: String(initialData.estimatedValue ?? 45000),
        });
      } else {
        setForm({
          ...INITIAL_STATE,
          companyId: defaultCompanyId,
          contactId: defaultContactId,
        });
      }
      setErrors({});
      setServerError('');
      setSubmitting(false);
    }
  }, [isOpen, initialData, companies, contacts]);

  const handleChange = (field) => (event) => {
    const value = event.target.value;
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: '' }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting) return;
    setServerError('');
    const nextErrors = {};
    const leadErr = validateRequired(form.leadName, 'Lead name');
    if (leadErr) nextErrors.leadName = leadErr;
    if (!form.companyId) nextErrors.companyId = 'Company is required.';
    if (!form.contactId) nextErrors.contactId = 'Contact is required.';

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const selectedContact = contacts.find((c) => (c._id || c.id) === form.contactId);
    setSubmitting(true);
    try {
      await onSave({
        leadName: form.leadName.trim(),
        company: form.companyId,
        contact: form.contactId,
        email: selectedContact?.email || initialData?.email || undefined,
        source: form.source,
        status: form.status,
        priority: form.priority,
        estimatedValue: Number(form.estimatedValue) || 0,
      });
      onClose();
    } catch (error) {
      setServerError(error?.message || 'Unable to save lead.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={initialData ? 'Edit Lead' : 'Add Lead'}
      subtitle="Track sales opportunities across the 7-stage pipeline."
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" form="lead-form" disabled={submitting}>
            {submitting
              ? initialData
                ? 'Saving...'
                : 'Creating...'
              : initialData
                ? 'Save Changes'
                : 'Create Lead'}
          </Button>
        </>
      }
    >
      <form id="lead-form" onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {serverError && (
          <div className="sm:col-span-2 rounded-lg border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/15 px-3 py-2 text-xs text-rose-700 dark:text-[#FB7185]">
            {serverError}
          </div>
        )}
        <div className="sm:col-span-2">
          <Input
            label="Lead Name"
            value={form.leadName}
            onChange={handleChange('leadName')}
            placeholder="e.g., Enterprise ABM Suite Expansion"
            error={errors.leadName}
            required
          />
        </div>
        <Select
          label="Associated Company"
          value={form.companyId}
          onChange={handleChange('companyId')}
          options={companies.map((c) => ({ value: c._id || c.id, label: c.name }))}
          error={errors.companyId}
          required
        />
        <Select
          label="Associated Contact"
          value={form.contactId}
          onChange={handleChange('contactId')}
          options={contacts.map((c) => ({ value: c._id || c.id, label: `${c.name} (${c.email})` }))}
          error={errors.contactId}
          required
        />
        <Select
          label="Lead Source"
          value={form.source}
          onChange={handleChange('source')}
          options={LEAD_SOURCES}
        />
        <Select
          label="Lead Status"
          value={form.status}
          onChange={handleChange('status')}
          options={LEAD_STAGES}
        />
        <Select
          label="Priority"
          value={form.priority}
          onChange={handleChange('priority')}
          options={LEAD_PRIORITIES}
        />
        <Input
          label="Estimated Deal Value (USD)"
          type="number"
          value={form.estimatedValue}
          onChange={handleChange('estimatedValue')}
          placeholder="50000"
        />
      </form>
    </Modal>
  );
}
