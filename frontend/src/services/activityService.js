import { apiRequest, buildQuery } from './apiClient';

export async function getActivities(params = {}) {
  return apiRequest(`/activities${buildQuery(params)}`);
}

export async function createActivity(payload) {
  return apiRequest('/activities', { method: 'POST', body: payload });
}
