import axios from 'axios';

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

const readCookie = (name) => {
  const match = document.cookie.match(new RegExp(`(^|;\\s*)${name}=([^;]*)`));
  return match ? decodeURIComponent(match[2]) : null;
};

const attachCsrf = (config) => {
  const method = (config.method || 'get').toLowerCase();
  if (!['get', 'head', 'options'].includes(method)) {
    const csrf = readCookie('coxora_csrf_token');
    if (csrf) {
      config.headers['X-CSRF-Token'] = csrf;
    }
  }
  return config;
};

// Public / Customer / Owner API client
export const publicApi = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
});

// Dedicated Admin API client (uses separate session cookies & refresh flow)
export const adminApi = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
});

publicApi.interceptors.request.use(attachCsrf);
adminApi.interceptors.request.use(attachCsrf);

const setupRefreshInterceptor = (instance, refreshPath, onAuthFail) => {
  let isRefreshing = false;
  let queue = [];

  const processQueue = (error) => {
    queue.forEach(({ resolve, reject }) => (error ? reject(error) : resolve()));
    queue = [];
  };

  instance.interceptors.response.use(
    (response) => response,
    async (error) => {
      const original = error.config;
      const status = error.response?.status;
      const url = original?.url || '';

      const isAuthEndpoint =
        url.includes('/auth/login') ||
        url.includes('/auth/admin/login') ||
        url.includes('/auth/refresh') ||
        url.includes('/auth/admin/refresh') ||
        url.includes('/auth/register');

      if (status === 401 && !original._retry && !isAuthEndpoint) {
        original._retry = true;
        if (isRefreshing) {
          return new Promise((resolve, reject) => {
            queue.push({ resolve, reject });
          })
            .then(() => instance(original))
            .catch((err) => Promise.reject(err));
        }

        isRefreshing = true;
        try {
          await instance.post(refreshPath);
          processQueue(null);
          return instance(original);
        } catch (refreshError) {
          processQueue(refreshError);
          if (onAuthFail) onAuthFail();
          return Promise.reject(refreshError);
        } finally {
          isRefreshing = false;
        }
      }

      return Promise.reject(error);
    }
  );
};

let publicFailHandler = null;
let adminFailHandler = null;

export const registerPublicAuthFail = (fn) => {
  publicFailHandler = fn;
};
export const registerAdminAuthFail = (fn) => {
  adminFailHandler = fn;
};

setupRefreshInterceptor(publicApi, '/auth/refresh', () => publicFailHandler?.());
setupRefreshInterceptor(adminApi, '/auth/admin/refresh', () => adminFailHandler?.());
