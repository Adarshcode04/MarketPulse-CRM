import { apiRequest, buildQuery } from './apiClient';

export async function getNotifications(params = {}) {
  return apiRequest(`/notifications${buildQuery(params)}`);
}

export async function markNotificationRead(id) {
  return apiRequest(`/notifications/${id}/read`, { method: 'PATCH' });
}

export async function markAllNotificationsRead() {
  return apiRequest('/notifications/read-all', { method: 'PATCH' });
}

export async function deleteNotification(id) {
  return apiRequest(`/notifications/${id}`, { method: 'DELETE' });
}
