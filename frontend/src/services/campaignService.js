import { apiRequest, buildQuery } from './apiClient';

export async function getCampaigns(params = {}) {
  return apiRequest(`/campaigns${buildQuery(params)}`);
}

export async function getCampaignById(id) {
  return apiRequest(`/campaigns/${id}`);
}

export async function createCampaign(payload) {
  return apiRequest('/campaigns', { method: 'POST', body: payload });
}

export async function updateCampaign(id, payload) {
  return apiRequest(`/campaigns/${id}`, { method: 'PUT', body: payload });
}

export async function deleteCampaign(id) {
  return apiRequest(`/campaigns/${id}`, { method: 'DELETE' });
}

export async function enrollCampaignAccounts(campaignId, companyId) {
  return apiRequest(`/campaigns/${campaignId}/accounts`, {
    method: 'POST',
    body: { company: companyId },
  });
}

export async function removeCampaignAccount(campaignId, companyId) {
  return apiRequest(`/campaigns/${campaignId}/accounts`, {
    method: 'DELETE',
    body: { company: companyId },
  });
}
