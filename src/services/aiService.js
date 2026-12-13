import { apiRequest } from './apiClient';

export async function getAiAccountSummary(companyId) {
  return apiRequest(`/ai/account-summary/${companyId}`, { method: 'POST' });
}

export async function askSalesAssistant(payload) {
  return apiRequest('/ai/sales-assistant', { method: 'POST', body: payload });
}

export async function naturalLanguageSearch(query) {
  return apiRequest('/ai/search', { method: 'POST', body: { query } });
}

export async function generateAiCampaign(payload) {
  return apiRequest('/ai/generate-campaign', { method: 'POST', body: payload });
}

export async function recalculateCompanyIntent(companyId, includeExplanation = true) {
  return apiRequest(`/companies/${companyId}/recalculate-intent`, {
    method: 'POST',
    body: { includeExplanation },
  });
}
