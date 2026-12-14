/**
 * Format a numeric value as compact or standard USD currency.
 */
export function formatCurrency(amount) {
  if (amount === null || amount === undefined || Number.isNaN(Number(amount))) {
    return '$0';
  }
  const value = Number(amount);
  if (value >= 1_000_000_000) {
    return `$${(value / 1_000_000_000).toFixed(1)}B`;
  }
  if (value >= 1_000_000) {
    return `$${(value / 1_000_000).toFixed(1)}M`;
  }
  if (value >= 1_000) {
    return `$${(value / 1_000).toFixed(0)}K`;
  }
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(value);
}

/**
 * Format large integer counts with comma separators.
 */
export function formatNumber(num) {
  if (num === null || num === undefined || Number.isNaN(Number(num))) {
    return '0';
  }
  return new Intl.NumberFormat('en-US').format(Number(num));
}

/**
 * Format an ISO date string into a readable short date (e.g., Dec 08, 2026).
 */
export function formatDate(dateString) {
  if (!dateString) return '—';
  const parsed = new Date(dateString);
  if (Number.isNaN(parsed.getTime())) return dateString;
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  });
}

/**
 * Format an ISO timestamp into date + time.
 */
export function formatDateTime(dateString) {
  if (!dateString) return '—';
  const parsed = new Date(dateString);
  if (Number.isNaN(parsed.getTime())) return dateString;
  return parsed.toLocaleString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Extract up to 2 uppercase initials from a name.
 */
export function getInitials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'MP';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

/**
 * Map a buying intent score (0-100) to a tier label and badge variant.
 */
export function getIntentMeta(score) {
  const numeric = Number(score) || 0;
  if (numeric >= 80) {
    return {
      label: 'High Intent',
      variant: 'success',
      textClass: 'text-emerald-700 dark:text-[#34D399]',
      barClass: 'bg-[#10B981] dark:bg-[#34D399]',
    };
  }
  if (numeric >= 55) {
    return {
      label: 'Warm Intent',
      variant: 'warning',
      textClass: 'text-amber-700 dark:text-[#FBBF24]',
      barClass: 'bg-[#F59E0B] dark:bg-[#FBBF24]',
    };
  }
  return {
    label: 'Low Intent',
    variant: 'neutral',
    textClass: 'text-[#64748B] dark:text-[#94A3B8]',
    barClass: 'bg-slate-400 dark:bg-slate-500',
  };
}

/**
 * Map a status or priority string to a semantic Badge variant.
 */
export function getStatusVariant(status) {
  const normalized = String(status || '').toLowerCase();
  if (['active', 'converted', 'completed', 'high intent', 'high'].includes(normalized)) {
    return 'success';
  }
  if (['target account', 'qualified', 'in progress', 'proposal', 'scheduled'].includes(normalized)) {
    return 'primary';
  }
  if (['negotiation', 'warm intent', 'medium', 'pending', 'prospect', 'contacted'].includes(normalized)) {
    return 'warning';
  }
  if (['overdue', 'lost', 'inactive', 'urgent'].includes(normalized)) {
    return 'danger';
  }
  if (['new', 'low'].includes(normalized)) {
    return 'info';
  }
  return 'neutral';
}
