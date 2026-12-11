import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authApi, userApi } from '../api/jobmoraApi';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('jobmora_token') || null);
  const [user, setUser] = useState(() => {
    try {
      const raw = localStorage.getItem('jobmora_user');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(Boolean(token));

  const saveSession = useCallback((jwt, userObj) => {
    localStorage.setItem('jobmora_token', jwt);
    localStorage.setItem('jobmora_user', JSON.stringify(userObj));
    setToken(jwt);
    setUser(userObj);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('jobmora_token');
    localStorage.removeItem('jobmora_user');
    setToken(null);
    setUser(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!localStorage.getItem('jobmora_token')) {
      setLoading(false);
      return null;
    }
    try {
      const freshUser = await userApi.getMe();
      localStorage.setItem('jobmora_user', JSON.stringify(freshUser));
      setUser(freshUser);
      return freshUser;
    } catch {
      logout();
      return null;
    } finally {
      setLoading(false);
    }
  }, [logout]);

  useEffect(() => {
    if (token) {
      refreshProfile();
    } else {
      setLoading(false);
    }
  }, [token, refreshProfile]);

  useEffect(() => {
    const handleUnauthorized = () => logout();
    window.addEventListener('jobmora:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('jobmora:unauthorized', handleUnauthorized);
  }, [logout]);

  const login = async (credentials) => {
    const data = await authApi.login(credentials);
    saveSession(data.token, data.user);
    return data.user;
  };

  const register = async (payload) => {
    const data = await authApi.register(payload);
    saveSession(data.token, data.user);
    return data.user;
  };

  const updateUserState = (updatedUser) => {
    localStorage.setItem('jobmora_user', JSON.stringify(updatedUser));
    setUser(updatedUser);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        role: user?.role || null,
        isAuthenticated: Boolean(token && user),
        loading,
        login,
        register,
        logout,
        refreshProfile,
        updateUserState,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
