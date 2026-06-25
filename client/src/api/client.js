import axios from 'axios';

// In dev this hits the Vite proxy (see vite.config.js); in a production build,
// point VITE_API_BASE_URL at wherever the Express API is actually deployed.
const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
});

let currentAccessToken = null;
let sessionExpiredHandler = null;

export function setAuthToken(token) {
  currentAccessToken = token;
}

// AuthContext registers itself here so a 401 anywhere in the app can clear
// auth state — without this module needing to know React or react-router exist.
export function setSessionExpiredHandler(handler) {
  sessionExpiredHandler = handler;
}

apiClient.interceptors.request.use((config) => {
  if (currentAccessToken) {
    config.headers.Authorization = `Bearer ${currentAccessToken}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const isExpiredOrInvalidToken = error.response?.status === 401;
    // Don't fire the global handler for a failed login/register attempt itself —
    // that 401 just means "wrong password", not "your session expired".
    const isAuthEndpoint = error.config?.url?.startsWith('/auth/login') || error.config?.url?.startsWith('/auth/register');

    if (isExpiredOrInvalidToken && !isAuthEndpoint && sessionExpiredHandler) {
      sessionExpiredHandler();
    }
    return Promise.reject(error);
  }
);

export default apiClient;
