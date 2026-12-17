import axios from 'axios';

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const apiClient = axios.create({
  baseURL: BASE_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

let refreshPromise = null;

apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('erp_access_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

apiClient.interceptors.response.use(
  (response) => response.data,
  async (error) => {
    const originalRequest = error.config;
    const isAuthPath = originalRequest?.url?.includes('/auth/login') || originalRequest?.url?.includes('/auth/refresh');

    if (error.response?.status === 401 && !originalRequest?._retry && !isAuthPath) {
      const storedRefresh = localStorage.getItem('erp_refresh_token');
      if (storedRefresh) {
        originalRequest._retry = true;
        try {
          if (!refreshPromise) {
            refreshPromise = axios
              .post(`${BASE_URL}/auth/refresh`, { refreshToken: storedRefresh })
              .then((res) => res.data?.data)
              .finally(() => {
                refreshPromise = null;
              });
          }
          const tokens = await refreshPromise;
          if (tokens?.accessToken) {
            localStorage.setItem('erp_access_token', tokens.accessToken);
            if (tokens.refreshToken) {
              localStorage.setItem('erp_refresh_token', tokens.refreshToken);
            }
            originalRequest.headers.Authorization = `Bearer ${tokens.accessToken}`;
            return apiClient(originalRequest);
          }
        } catch {
          // fall through to logout
        }
      }

      localStorage.removeItem('erp_access_token');
      localStorage.removeItem('erp_refresh_token');
      localStorage.removeItem('erp_user');
      window.dispatchEvent(new Event('auth:unauthorized'));
    }

    return Promise.reject(error.response?.data || error.message);
  }
);

export default apiClient;
