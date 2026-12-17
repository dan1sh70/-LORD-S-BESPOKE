import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import apiClient from '../../shared/apiClient';

const AuthContext = createContext();

const readInitialUser = () => {
  const storedUser = localStorage.getItem('erp_user');
  const token = localStorage.getItem('erp_access_token');
  if (storedUser && token) {
    try {
      return JSON.parse(storedUser);
    } catch {
      localStorage.removeItem('erp_user');
    }
  }
  return null;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(readInitialUser);
  const loading = false;

  useEffect(() => {
    const handleUnauthorized = () => setUser(null);
    window.addEventListener('auth:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('auth:unauthorized', handleUnauthorized);
  }, []);

  const persistSession = (accessToken, refreshToken, userData) => {
    localStorage.setItem('erp_access_token', accessToken);
    if (refreshToken) localStorage.setItem('erp_refresh_token', refreshToken);
    localStorage.setItem('erp_user', JSON.stringify(userData));
    setUser(userData);
  };

  const login = async (mobile, password) => {
    try {
      const response = await apiClient.post('/auth/login', { mobile, password });
      const { accessToken, refreshToken, user: userData } = response.data;
      persistSession(accessToken, refreshToken, userData);
      return { success: true, user: userData };
    } catch (error) {
      return { success: false, message: error?.message || 'Login failed' };
    }
  };

  const quickLogin = async (userCode) => {
    try {
      const response = await apiClient.post('/auth/quick-login', { userCode });
      const { accessToken, refreshToken, user: userData } = response.data;
      persistSession(accessToken, refreshToken, userData);
      return { success: true, user: userData };
    } catch (error) {
      return { success: false, message: error?.message || 'Quick login failed' };
    }
  };

  const signup = async (payload) => {
    try {
      const response = await apiClient.post('/auth/signup', payload);
      const { accessToken, refreshToken, user: userData } = response.data;
      persistSession(accessToken, refreshToken, userData);
      return { success: true, user: userData };
    } catch (error) {
      return { success: false, message: error?.message || 'Signup failed' };
    }
  };

  const refreshUser = useCallback(async () => {
    try {
      const response = await apiClient.get('/users/me');
      if (response.data) {
        localStorage.setItem('erp_user', JSON.stringify(response.data));
        setUser(response.data);
      }
    } catch {
      // ignore
    }
  }, []);

  const logout = () => {
    localStorage.removeItem('erp_access_token');
    localStorage.removeItem('erp_refresh_token');
    localStorage.removeItem('erp_user');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, quickLogin, signup, logout, refreshUser, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
