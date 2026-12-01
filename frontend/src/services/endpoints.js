import { api } from './api.js';

export const authApi = {
  login: (data) => api.post('/auth/login', data).then((r) => r.data),
  adminLogin: (data) => api.post('/auth/admin/login', data).then((r) => r.data),
  customerLogin: (data) => api.post('/auth/customer/login', data).then((r) => r.data),
  register: (data) => api.post('/auth/register', data).then((r) => r.data),
  logout: () => api.post('/auth/logout').then((r) => r.data),
  me: () => api.get('/auth/me').then((r) => r.data),
  forgotPassword: (data) => api.post('/auth/forgot-password', data).then((r) => r.data),
};

export const dashboardApi = {
  admin: () => api.get('/dashboard/admin').then((r) => r.data),
  customer: () => api.get('/dashboard/customer').then((r) => r.data),
};

export const customersApi = {
  list: (params) => api.get('/customers', { params }).then((r) => r.data),
  get: (id) => api.get(`/customers/${id}`).then((r) => r.data),
  create: (data) => api.post('/customers', data).then((r) => r.data),
  update: (id, data) => api.put(`/customers/${id}`, data).then((r) => r.data),
  setStatus: (id, status) => api.patch(`/customers/${id}/status`, { status }).then((r) => r.data),
  archive: (id) => api.delete(`/customers/${id}`).then((r) => r.data),
  resetPassword: (id) => api.post(`/customers/${id}/reset-password`).then((r) => r.data),
  summary: (id) => api.get(`/customers/${id}/summary`).then((r) => r.data),
  uploadPhoto: (id, file) => {
    const fd = new FormData(); fd.append('photo', file);
    return api.post(`/customers/${id}/photo`, fd).then((r) => r.data);
  },
};

export const transactionsApi = {
  list: (params) => api.get('/transactions', { params }).then((r) => r.data),
  get: (id) => api.get(`/transactions/${id}`).then((r) => r.data),
  createUdhaar: (data) => api.post('/transactions', data).then((r) => r.data),
  update: (id, data) => api.put(`/transactions/${id}`, data).then((r) => r.data),
  void: (id, reason) => api.post(`/transactions/${id}/void`, { reason }).then((r) => r.data),
  exportUrl: (params) => `${api.defaults.baseURL}/transactions?${new URLSearchParams(params).toString()}`,
};

export const paymentsApi = {
  list: (params) => api.get('/payments', { params }).then((r) => r.data),
  get: (id) => api.get(`/payments/${id}`).then((r) => r.data),
  create: (data) => api.post('/payments', data).then((r) => r.data),
  void: (id) => api.post(`/payments/${id}/void`).then((r) => r.data),
};

export const remindersApi = {
  overview: (params) => api.get('/reminders/overview', { params }).then((r) => r.data),
  list: (params) => api.get('/reminders', { params }).then((r) => r.data),
  send: (data) => api.post('/reminders', data).then((r) => r.data),
  markRead: (id) => api.patch(`/reminders/${id}/read`).then((r) => r.data),
};

export const notificationsApi = {
  list: (params) => api.get('/notifications', { params }).then((r) => r.data),
  markRead: (id) => api.patch(`/notifications/${id}/read`).then((r) => r.data),
  markAllRead: () => api.patch('/notifications/read-all').then((r) => r.data),
};

export const reportsApi = {
  summary: (params) => api.get('/reports/summary', { params }).then((r) => r.data),
  monthly: () => api.get('/reports/monthly').then((r) => r.data),
  exportUrl: (params) => `${api.defaults.baseURL}/reports/export?${new URLSearchParams(params).toString()}`,
};

export const aiApi = {
  insights: (data) => api.post('/ai/insights', data).then((r) => r.data),
  query: (data) => api.post('/ai/query', data).then((r) => r.data),
};

export const statementsApi = {
  get: (id) => api.get(`/statements/customer/${id}`).then((r) => r.data),
  pdfUrl: (id) => `${api.defaults.baseURL}/statements/customer/${id}/pdf`,
};

export const searchApi = {
  global: (q) => api.get('/search', { params: { q } }).then((r) => r.data),
};

export const shopApi = {
  get: () => api.get('/shop').then((r) => r.data),
  update: (data) => api.put('/shop', data).then((r) => r.data),
  uploadLogo: (file) => {
    const fd = new FormData(); fd.append('logo', file);
    return api.post('/shop/logo', fd).then((r) => r.data);
  },
};

export const usersApi = {
  updateProfile: (data) => api.put('/users/profile', data).then((r) => r.data),
  updatePreferences: (data) => api.put('/users/notification-preferences', data).then((r) => r.data),
  changePassword: (data) => api.put('/users/password', data).then((r) => r.data),
  uploadAvatar: (file) => {
    const fd = new FormData(); fd.append('photo', file);
    return api.post('/users/avatar', fd).then((r) => r.data);
  },
};

export const auditApi = {
  list: (params) => api.get('/audit-logs', { params }).then((r) => r.data),
};
