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

export async function getCompanies(params = {}) {
  return apiRequest(`/companies${buildQuery(params)}`);
}

export async function getCompanyById(id) {
  return apiRequest(`/companies/${id}`);
}

export async function createCompany(payload) {
  return apiRequest('/companies', {
    method: 'POST',
    body: payload,
  });
}

export async function updateCompany(id, payload) {
  return apiRequest(`/companies/${id}`, {
    method: 'PUT',
    body: payload,
  });
}

export async function deleteCompany(id) {
  return apiRequest(`/companies/${id}`, {
    method: 'DELETE',
  });
}
