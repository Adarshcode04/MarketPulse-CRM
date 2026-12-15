import { apiClient } from './apiClient';

export const authService = {
  forgotPassword(email) {
    return apiClient.post(
      '/auth/forgot-password',
      { email },
      { auth: false, skipUnauthorizedHandler: true }
    );
  },

  resetPassword({ token, newPassword, confirmPassword }) {
    return apiClient.post(
      '/auth/reset-password',
      { token, newPassword, confirmPassword },
      { auth: false, skipUnauthorizedHandler: true }
    );
  },

  uploadAvatar(file) {
    return apiClient.put('/auth/me/avatar', file, {
      rawBody: true,
      headers: {
        'Content-Type': file.type || 'application/octet-stream',
      },
    });
  },

  removeAvatar() {
    return apiClient.delete('/auth/me/avatar');
  },
};
