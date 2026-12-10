import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('railconnect_token');
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      // Don't auto-clear if already on login
      if (!window.location.pathname.includes('/login')) {
        localStorage.removeItem('railconnect_token');
        localStorage.removeItem('railconnect_user');
      }
    }
    return Promise.reject(error);
  }
);

export default api;
