import { apiRequest, buildQuery } from './apiClient';

export async function getUsers(params = {}) {
  return apiRequest(`/users${buildQuery(params)}`);
}

export async function createUser(payload) {
  return apiRequest('/users', { method: 'POST', body: payload });
}

export async function updateUser(id, payload) {
  return apiRequest(`/users/${id}`, { method: 'PUT', body: payload });
}

export async function deleteUser(id) {
  return apiRequest(`/users/${id}`, { method: 'DELETE' });
}

export async function changePassword(payload) {
  return apiRequest('/users/change-password', {
    method: 'PUT',
    body: payload,
    skipUnauthorizedHandler: true,
  });
}
