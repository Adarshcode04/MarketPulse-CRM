const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const URL_REGEX = /^(https?:\/\/)?([\w-]+\.)+[\w-]+(\/[\w-./?%&=]*)?$/i;

export function isValidEmail(email) {
  return EMAIL_REGEX.test(String(email || '').trim());
}

export function isValidUrl(url) {
  return URL_REGEX.test(String(url || '').trim());
}

export function validateRequired(value, label) {
  if (value === null || value === undefined || String(value).trim() === '') {
    return `${label} is required.`;
  }
  return '';
}

export function validateMinLength(value, min, label) {
  if (String(value || '').trim().length < min) {
    return `${label} must be at least ${min} characters.`;
  }
  return '';
}

export function validateNumberRange(value, min, max, label) {
  const num = Number(value);
  if (value === '' || Number.isNaN(num)) {
    return `${label} must be a valid number.`;
  }
  if (num < min || num > max) {
    return `${label} must be between ${min} and ${max}.`;
  }
  return '';
}
