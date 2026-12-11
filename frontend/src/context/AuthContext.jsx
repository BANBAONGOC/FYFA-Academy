import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import authApi from '../api/authApi';
import { storage } from '../utils/storage';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => (storage.getToken() ? storage.getUser() : null));
  const [checking, setChecking] = useState(() => !!storage.getToken());

  // Khi mở app: hỏi backend xem token còn hợp lệ và lấy vai trò mới nhất
  useEffect(() => {
    if (!storage.getToken()) {
      setChecking(false);
      return;
    }
    authApi
      .me()
      .then((u) => {
        setUser(u);
        storage.setUser(u);
      })
      .catch((err) => {
        if (err.response?.status === 401) {
          storage.clear();
          setUser(null);
        }
      })
      .finally(() => setChecking(false));
  }, []);

  const login = useCallback(async (username, password, remember = true) => {
    const { token, user: u } = await authApi.login(username, password);
    storage.setToken(token, remember);
    storage.setUser(u);
    setUser(u);
    return u;
  }, []);

  const logout = useCallback(() => {
    storage.clear();
    setUser(null);
  }, []);

  /** Cập nhật thông tin người dùng sau khi tự sửa trong Tài khoản */
  const updateUser = useCallback((u) => {
    storage.setUser(u);
    setUser(u);
  }, []);

  const hasRole = useCallback((...roles) => !!user && roles.flat().includes(user.role), [user]);

  const value = useMemo(() => ({ user, checking, login, logout, hasRole, updateUser }), [user, checking, login, logout, hasRole, updateUser]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
