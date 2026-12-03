import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { getProfile } from '../api/auth';
import api from '../api/axios';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const clearStoredTokens = useCallback(() => {
    sessionStorage.removeItem('access_token');
    sessionStorage.removeItem('refresh_token');
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
  }, []);

  const fetchProfile = useCallback(async () => {
    try {
      const { data } = await getProfile();
      setUser(data);
    } catch {
      setUser(null);
      clearStoredTokens();
    } finally {
      setLoading(false);
    }
  }, [clearStoredTokens]);

  useEffect(() => {
    // Always start fresh visits logged out; only restore session within active tab
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    const token = sessionStorage.getItem('access_token');
    if (token) {
      fetchProfile();
    } else {
      setLoading(false);
    }
  }, [fetchProfile]);

  const login = async (credentials) => {
    const { data } = await api.post('/auth/login/', credentials);
    sessionStorage.setItem('access_token', data.access);
    sessionStorage.setItem('refresh_token', data.refresh);
    const profileRes = await getProfile();
    setUser(profileRes.data);
    return profileRes.data;
  };

  const logout = () => {
    clearStoredTokens();
    setUser(null);
  };

  const isAdmin = user?.role === 'admin';
  const isStaff = user?.role === 'staff';
  const isKitchen = user?.role === 'kitchen';
  const isCustomer = user?.role === 'customer';
  const isAuthenticated = !!user;

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, isAdmin, isStaff, isKitchen, isCustomer, isAuthenticated }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
