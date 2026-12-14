import { apiRequest } from './apiClient';

function buildQuery(params = {}) {
  const searchParams = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      searchParams.set(key, String(value).trim());
    }
  });
  const queryString = searchParams.toString();
  return queryString ? `?${queryString}` : '';
}

export async function getContacts(params = {}) {
  return apiRequest(`/contacts${buildQuery(params)}`);
}

export async function getContactById(id) {
  return apiRequest(`/contacts/${id}`);
}

export async function createContact(payload) {
  return apiRequest('/contacts', {
    method: 'POST',
    body: payload,
  });
}

export async function updateContact(id, payload) {
  return apiRequest(`/contacts/${id}`, {
    method: 'PUT',
    body: payload,
  });
}

export async function deleteContact(id) {
  return apiRequest(`/contacts/${id}`, {
    method: 'DELETE',
  });
}
