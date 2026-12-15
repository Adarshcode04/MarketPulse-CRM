import { useCallback, useEffect, useMemo, useState } from 'react';
import { AuthContext } from './authContextObject';
import { authService } from '../services/authService';
import {
  apiClient,
  clearStoredToken,
  getStoredToken,
  setStoredToken,
  setUnauthorizedHandler,
} from '../services/apiClient';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(getStoredToken()));
  const [authError, setAuthError] = useState('');
  const [explicitLogout, setExplicitLogout] = useState(false);

  const logout = useCallback(() => {
    clearStoredToken();
    setExplicitLogout(true);
    setUser(null);
    setAuthError('');
  }, []);

  // Register global 401 handler so expired/invalid tokens clear session cleanly
  useEffect(() => {
    setUnauthorizedHandler(() => {
      clearStoredToken();
      setUser(null);
    });
    return () => setUnauthorizedHandler(null);
  }, []);

  // Restore session on page refresh if a JWT exists in storage
  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setLoading(false);
      return;
    }

    let active = true;
    apiClient
      .get('/auth/me')
      .then((res) => {
        if (active && res?.user) {
          setUser(res.user);
        }
      })
      .catch(() => {
        if (active) {
          clearStoredToken();
          setUser(null);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async ({ email, password, rememberMe = true }) => {
    setAuthError('');
    setExplicitLogout(false);
    const res = await apiClient.post(
      '/auth/login',
      { email, password },
      { auth: false, skipUnauthorizedHandler: true }
    );
    setStoredToken(res.token, rememberMe);
    setUser(res.user);
    return res.user;
  }, []);

  const register = useCallback(async ({ fullName, email, password, role }) => {
    setAuthError('');
    setExplicitLogout(false);
    const res = await apiClient.post(
      '/auth/register',
      { name: fullName, email, password, role },
      { auth: false, skipUnauthorizedHandler: true }
    );
    setStoredToken(res.token, true);
    setUser(res.user);
    return res.user;
  }, []);

  const refreshProfile = useCallback(async () => {
    const res = await apiClient.get('/auth/me');
    if (res?.user) {
      setUser(res.user);
    }
    return res?.user || null;
  }, []);

  const updateProfile = useCallback(async (updates) => {
    const res = await apiClient.put('/auth/me', updates);
    if (res?.user) {
      setUser(res.user);
    }
    return res?.user || null;
  }, []);

  const uploadAvatar = useCallback(async (file) => {
    const res = await authService.uploadAvatar(file);
    if (res?.user) {
      setUser(res.user);
    }
    return res?.user || null;
  }, []);

  const removeAvatar = useCallback(async () => {
    const res = await authService.removeAvatar();
    if (res?.user) {
      setUser(res.user);
    }
    return res?.user || null;
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      authError,
      explicitLogout,
      isAuthenticated: Boolean(user),
      login,
      register,
      logout,
      refreshProfile,
      updateProfile,
      uploadAvatar,
      removeAvatar,
      setAuthError,
    }),
    [
      user,
      loading,
      authError,
      explicitLogout,
      login,
      register,
      logout,
      refreshProfile,
      updateProfile,
      uploadAvatar,
      removeAvatar,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
