import axios from 'axios';

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export const api = axios.create({ baseURL: BASE_URL });

function getStoredToken() {
  return localStorage.getItem('skai_token') || sessionStorage.getItem('skai_token');
}

api.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

let onUnauthorized = null;
export const setUnauthorizedHandler = (fn) => { onUnauthorized = fn; };

api.interceptors.response.use(
  (res) => res,
  (error) => {
    const status = error.response?.status;
    const code = error.response?.data?.code;
    if (status === 401 && onUnauthorized) onUnauthorized();
    const message =
      error.response?.data?.message ||
      (error.code === 'ERR_NETWORK' ? 'Cannot reach the server. Please check your connection and try again.' : 'Something went wrong. Please try again.');
    return Promise.reject({ status, code, message, errors: error.response?.data?.errors, raw: error });
  }
);

export { getStoredToken };
