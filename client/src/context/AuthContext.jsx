import { useEffect, useMemo, useState, useCallback } from 'react';
import { loginAccount, registerAccount, fetchCurrentUser } from '../api/auth';
import { setAuthToken, setSessionExpiredHandler } from '../api/client';
import AuthContext from './AuthContextObject';

const TOKEN_STORAGE_KEY = 'quizsprint.accessToken';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // Derived from localStorage at init time (not in an effect) so there's no
  // synchronous setState-in-effect step for the "no stored token" case —
  // it's correct from the very first render.
  const [authStatus, setAuthStatus] = useState(() =>
    localStorage.getItem(TOKEN_STORAGE_KEY) ? 'checking' : 'guest'
  );
  const [sessionExpiredNotice, setSessionExpiredNotice] = useState(false);

  const clearSession = useCallback(() => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    setAuthToken(null);
    setUser(null);
    setAuthStatus('guest');
  }, []);

  // Anything in the app can trigger this via a 401 response — see api/client.js.
  useEffect(() => {
    setSessionExpiredHandler(() => {
      clearSession();
      setSessionExpiredNotice(true);
    });
  }, [clearSession]);

  // If we started in 'checking' state, there's a stored token to verify —
  // resume the session if it's still valid.
  useEffect(() => {
    const storedToken = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!storedToken) return;

    setAuthToken(storedToken);
    fetchCurrentUser()
      .then(({ user: restoredUser }) => {
        setUser(restoredUser);
        setAuthStatus('authenticated');
      })
      .catch(() => {
        clearSession();
      });
  }, [clearSession]);

  const applySession = useCallback((accessToken, accountUser) => {
    localStorage.setItem(TOKEN_STORAGE_KEY, accessToken);
    setAuthToken(accessToken);
    setUser(accountUser);
    setAuthStatus('authenticated');
    setSessionExpiredNotice(false);
  }, []);

  const login = useCallback(
    async (email, password) => {
      const { accessToken, user: accountUser } = await loginAccount({ email, password });
      applySession(accessToken, accountUser);
      return accountUser;
    },
    [applySession]
  );

  const register = useCallback(
    async (displayName, email, password) => {
      const { accessToken, user: accountUser } = await registerAccount({ displayName, email, password });
      applySession(accessToken, accountUser);
      return accountUser;
    },
    [applySession]
  );

  const logout = useCallback(() => {
    clearSession();
  }, [clearSession]);

  const dismissSessionExpiredNotice = useCallback(() => setSessionExpiredNotice(false), []);

  const value = useMemo(
    () => ({
      user,
      authStatus,
      isAdmin: user?.role === 'admin',
      sessionExpiredNotice,
      dismissSessionExpiredNotice,
      login,
      register,
      logout,
    }),
    [user, authStatus, sessionExpiredNotice, dismissSessionExpiredNotice, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
