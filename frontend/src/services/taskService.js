import { apiRequest, buildQuery } from './apiClient';

export async function getTasks(params = {}) {
  return apiRequest(`/tasks${buildQuery(params)}`);
}

export async function getTaskById(id) {
  return apiRequest(`/tasks/${id}`);
}

export async function createTask(payload) {
  return apiRequest('/tasks', { method: 'POST', body: payload });
}

export async function updateTask(id, payload) {
  return apiRequest(`/tasks/${id}`, { method: 'PUT', body: payload });
}

export async function updateTaskStatus(id, status) {
  return apiRequest(`/tasks/${id}/status`, { method: 'PATCH', body: { status } });
}

export async function deleteTask(id) {
  return apiRequest(`/tasks/${id}`, { method: 'DELETE' });
}
