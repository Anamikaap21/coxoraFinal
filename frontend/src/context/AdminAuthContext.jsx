import { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { adminApi, registerAdminAuthFail } from '../services/api';

const AdminAuthContext = createContext(null);

const INACTIVITY_TIMEOUT_MS = 15 * 60 * 1000; // 15 minutes
const ADMIN_GATE_KEY = 'coxora_admin_gate';
const ADMIN_SYNC_KEY = 'coxora_admin_logout_broadcast';
const EXPIRED_MSG = 'Your admin session has expired. Please log in again.';

const clearLegacyAdminStorage = () => {
  try {
    sessionStorage.removeItem(ADMIN_GATE_KEY);
    localStorage.removeItem('adminToken');
    localStorage.removeItem('adminUser');
    localStorage.removeItem('coxora_admin_token');
    sessionStorage.removeItem('adminToken');
  } catch {
    // ignore storage errors
  }
};

export const AdminAuthProvider = ({ children }) => {
  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(false);
  const [sessionMessage, setSessionMessage] = useState('');
  const timerRef = useRef(null);
  const channelRef = useRef(null);
  const location = useLocation();
  const navigate = useNavigate();

  const broadcastLogout = useCallback((reason = '') => {
    try {
      channelRef.current?.postMessage({ type: 'ADMIN_LOGOUT', reason });
      localStorage.setItem(ADMIN_SYNC_KEY, JSON.stringify({ ts: Date.now(), reason }));
    } catch {
      // ignore
    }
  }, []);

  const logoutAdmin = useCallback(
    async ({ expired = false, redirect = false, broadcast = true } = {}) => {
      try {
        await adminApi.post('/auth/admin/logout');
      } catch {
        // ignore network error on logout
      } finally {
        clearLegacyAdminStorage();
        setAdmin(null);
        if (expired) {
          setSessionMessage(EXPIRED_MSG);
        }
        if (broadcast) {
          broadcastLogout(expired ? 'expired' : 'logout');
        }
        if (redirect) {
          navigate('/admin', { replace: true });
        }
      }
    },
    [broadcastLogout, navigate]
  );

  // Only verify admin session when on a protected /admin/* page (NOT on public site or /admin login entry)
  const refreshAdmin = useCallback(async () => {
    const hasGate = (() => {
      try {
        return sessionStorage.getItem(ADMIN_GATE_KEY) === '1';
      } catch {
        return false;
      }
    })();

    if (!hasGate) {
      setAdmin(null);
      setLoading(false);
      return null;
    }

    setLoading(true);
    try {
      const { data } = await adminApi.get('/auth/admin/me');
      const verified = data.data?.admin || null;
      if (verified && verified.role === 'admin') {
        setAdmin(verified);
        return verified;
      }
      clearLegacyAdminStorage();
      setAdmin(null);
      return null;
    } catch (err) {
      clearLegacyAdminStorage();
      setAdmin(null);
      if (err?.response?.status === 401) {
        setSessionMessage(EXPIRED_MSG);
      }
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  // Register Axios auth failure callback
  useEffect(() => {
    registerAdminAuthFail(() => {
      clearLegacyAdminStorage();
      setAdmin(null);
      setSessionMessage(EXPIRED_MSG);
      if (location.pathname.startsWith('/admin/') && location.pathname !== '/admin/login') {
        navigate('/admin', { replace: true });
      }
    });
  }, [location.pathname, navigate]);

  // Multi-tab logout & revocation sync
  useEffect(() => {
    if (typeof BroadcastChannel !== 'undefined') {
      channelRef.current = new BroadcastChannel('coxora_admin_auth');
      channelRef.current.onmessage = (ev) => {
        if (ev.data?.type === 'ADMIN_LOGOUT') {
          clearLegacyAdminStorage();
          setAdmin(null);
          if (ev.data.reason === 'expired') setSessionMessage(EXPIRED_MSG);
          if (location.pathname.startsWith('/admin/') && location.pathname !== '/admin/login') {
            navigate('/admin', { replace: true });
          }
        }
      };
    }

    const onStorage = (e) => {
      if (e.key === ADMIN_SYNC_KEY && e.newValue) {
        clearLegacyAdminStorage();
        setAdmin(null);
        try {
          const parsed = JSON.parse(e.newValue);
          if (parsed.reason === 'expired') setSessionMessage(EXPIRED_MSG);
        } catch {
          // ignore
        }
        if (location.pathname.startsWith('/admin/') && location.pathname !== '/admin/login') {
          navigate('/admin', { replace: true });
        }
      }
    };
    window.addEventListener('storage', onStorage);

    // Prevent bfcache Back-button from showing stale protected admin screens
    const onPageShow = (e) => {
      if (e.persisted && location.pathname.startsWith('/admin')) {
        refreshAdmin();
      }
    };
    window.addEventListener('pageshow', onPageShow);

    return () => {
      channelRef.current?.close();
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('pageshow', onPageShow);
    };
  }, [location.pathname, navigate, refreshAdmin]);

  // Invalidate admin session automatically when navigating to public website pages
  const prevPathRef = useRef(location.pathname);
  useEffect(() => {
    const prev = prevPathRef.current;
    const curr = location.pathname;
    prevPathRef.current = curr;

    const wasInAdmin = prev.startsWith('/admin/') && prev !== '/admin/login';
    const isNowPublic = !curr.startsWith('/admin');

    if (wasInAdmin && isNowPublic && admin) {
      logoutAdmin({ expired: false, redirect: false, broadcast: true });
    }
  }, [location.pathname, admin, logoutAdmin]);

  // Check session only on initial entry into a protected /admin/* route
  useEffect(() => {
    const isProtectedAdminPath =
      location.pathname.startsWith('/admin/') && location.pathname !== '/admin/login';
    if (isProtectedAdminPath && !admin) {
      refreshAdmin();
    }
  }, [location.pathname, admin, refreshAdmin]);

  // 15-minute frontend inactivity timeout watcher (mirrors backend enforcement)
  useEffect(() => {
    if (!admin) return undefined;

    const resetTimer = () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        logoutAdmin({ expired: true, redirect: true, broadcast: true });
      }, INACTIVITY_TIMEOUT_MS);
    };

    const events = ['mousemove', 'keydown', 'click', 'scroll', 'touchstart'];
    events.forEach((ev) => window.addEventListener(ev, resetTimer, { passive: true }));
    resetTimer();

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      events.forEach((ev) => window.removeEventListener(ev, resetTimer));
    };
  }, [admin, logoutAdmin]);

  const loginAdmin = async (credentials) => {
    setSessionMessage('');
    const { data } = await adminApi.post('/auth/admin/login', credentials);
    const verifiedAdmin = data.data.admin;
    if (!verifiedAdmin || verifiedAdmin.role !== 'admin') {
      throw new Error('Administrator privileges required.');
    }
    try {
      sessionStorage.setItem(ADMIN_GATE_KEY, '1');
    } catch {
      // ignore
    }
    setAdmin(verifiedAdmin);
    return verifiedAdmin;
  };

  return (
    <AdminAuthContext.Provider
      value={{
        admin,
        loading,
        sessionMessage,
        clearSessionMessage: () => setSessionMessage(''),
        isAdminAuthenticated: Boolean(admin && admin.role === 'admin'),
        loginAdmin,
        logoutAdmin,
        refreshAdmin,
      }}
    >
      {children}
    </AdminAuthContext.Provider>
  );
};

export const useAdminAuth = () => useContext(AdminAuthContext);
