import { apiRequest, buildQuery } from './apiClient';

export async function getLeads(params = {}) {
  return apiRequest(`/leads${buildQuery(params)}`);
}

export async function getLeadById(id) {
  return apiRequest(`/leads/${id}`);
}

export async function createLead(payload) {
  return apiRequest('/leads', { method: 'POST', body: payload });
}

export async function updateLead(id, payload) {
  return apiRequest(`/leads/${id}`, { method: 'PUT', body: payload });
}

export async function deleteLead(id) {
  return apiRequest(`/leads/${id}`, { method: 'DELETE' });
}
