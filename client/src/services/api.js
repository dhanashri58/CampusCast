import axios from 'axios';

const API = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json'
  }
});

API.interceptors.request.use((config) => {
  const token = sessionStorage.getItem('campuscast_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
}, (error) => Promise.reject(error));

export const authAPI = {
  login: (credentials) => API.post('/auth/login', credentials)
};

export const userAPI = {
  getUsers: (params) => API.get('/users', { params }),
  getOnlineUsers: () => API.get('/users/online')
};

export const alertAPI = {
  createAlert: (alertData) => API.post('/alerts', alertData),
  getAlerts: () => API.get('/alerts'),
  getAlertById: (id) => API.get(`/alerts/${id}`),
  acknowledgeAlert: (id) => API.post(`/alerts/${id}/ack`),
  getAlertStatus: (id) => API.get(`/alerts/${id}/status`)
};

export const connectionAPI = {
  getConnections: (status) => API.get('/connections', { params: { status } })
};

export default API;
