import axios from 'axios';

// For Vercel: /api routes to serverless backend
// For local: http://localhost:5000/api
const BASE_URL = process.env.REACT_APP_API_URL || (process.env.NODE_ENV === 'production' ? '/api' : 'http://localhost:5000/api');

const api = axios.create({ baseURL: BASE_URL });

// Attach JWT token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('vvc_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Handle 401 globally
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('vvc_token');
      localStorage.removeItem('vvc_user');
      window.location.href = '/';
    }
    return Promise.reject(err);
  }
);

// ── AUTH ──────────────────────────────────────────────────────────────────────
export const authAPI = {
  login:          (data)       => api.post('/auth/login', data),
  register:       (data)       => api.post('/auth/register', data),
  me:             ()           => api.get('/auth/me'),
  changePassword: (data)       => api.put('/auth/change-password', data),
};

// ── DASHBOARD ─────────────────────────────────────────────────────────────────
export const dashboardAPI = {
  getStats:       ()           => api.get('/dashboard/stats'),
  getRevenue:     ()           => api.get('/dashboard/revenue'),
  getHolidays:    ()           => api.get('/dashboard/holidays'),
  createHoliday:  (data)       => api.post('/dashboard/holidays', data),
  getComms:       (params)     => api.get('/dashboard/communications', { params }),
  createComm:     (data)       => api.post('/dashboard/communications', data),
  getDocs:        (params)     => api.get('/dashboard/documents', { params }),
  updateDoc:      (id, data)   => api.put(`/dashboard/documents/${id}`, data),
};

// ── LEADS ─────────────────────────────────────────────────────────────────────
export const leadsAPI = {
  getAll:   (params)     => api.get('/leads', { params }),
  getById:  (id)         => api.get(`/leads/${id}`),
  getStats: ()           => api.get('/leads/stats'),
  create:   (data)       => api.post('/leads', data),
  update:   (id, data)   => api.put(`/leads/${id}`, data),
  remove:   (id)         => api.delete(`/leads/${id}`),
};

// ── CLIENTS ───────────────────────────────────────────────────────────────────
export const clientsAPI = {
  getAll:  (params)     => api.get('/clients', { params }),
  getById: (id)         => api.get(`/clients/${id}`),
  create:  (data)       => api.post('/clients', data),
  update:  (id, data)   => api.put(`/clients/${id}`, data),
  remove:  (id)         => api.delete(`/clients/${id}`),
};

// ── APPLICATIONS ──────────────────────────────────────────────────────────────
export const applicationsAPI = {
  getAll:  (params)     => api.get('/applications', { params }),
  getById: (id)         => api.get(`/applications/${id}`),
  create:  (data)       => api.post('/applications', data),
  update:  (id, data)   => api.put(`/applications/${id}`, data),
  remove:  (id)         => api.delete(`/applications/${id}`),
};

// ── TASKS ─────────────────────────────────────────────────────────────────────
export const tasksAPI = {
  getAll:  (params)     => api.get('/tasks', { params }),
  getById: (id)         => api.get(`/tasks/${id}`),
  create:  (data)       => api.post('/tasks', data),
  update:  (id, data)   => api.put(`/tasks/${id}`, data),
  remove:  (id)         => api.delete(`/tasks/${id}`),
};

// ── APPOINTMENTS ──────────────────────────────────────────────────────────────
export const appointmentsAPI = {
  getAll:  (params)     => api.get('/appointments', { params }),
  getById: (id)         => api.get(`/appointments/${id}`),
  create:  (data)       => api.post('/appointments', data),
  update:  (id, data)   => api.put(`/appointments/${id}`, data),
  remove:  (id)         => api.delete(`/appointments/${id}`),
};

// ── EMPLOYEES ─────────────────────────────────────────────────────────────────
export const employeesAPI = {
  getAll:  ()           => api.get('/employees'),
  getById: (id)         => api.get(`/employees/${id}`),
  create:  (data)       => api.post('/employees', data),
  update:  (id, data)   => api.put(`/employees/${id}`, data),
  remove:  (id)         => api.delete(`/employees/${id}`),
};

// ── PAYMENTS ──────────────────────────────────────────────────────────────────
export const paymentsAPI = {
  getAll:  (params)     => api.get('/payments', { params }),
  create:  (data)       => api.post('/payments', data),
  update:  (id, data)   => api.put(`/payments/${id}`, data),
  remove:  (id)         => api.delete(`/payments/${id}`),
};

// ── CAMPAIGNS ─────────────────────────────────────────────────────────────────
export const campaignsAPI = {
  getAll:          ()           => api.get('/campaigns'),
  create:          (data)       => api.post('/campaigns', data),
  update:          (id, data)   => api.put(`/campaigns/${id}`, data),
  getTemplates:    ()           => api.get('/campaigns/templates'),
  createTemplate:  (data)       => api.post('/campaigns/templates', data),
  updateTemplate:  (id, data)   => api.put(`/campaigns/templates/${id}`, data),
  deleteTemplate:  (id)         => api.delete(`/campaigns/templates/${id}`),
  getBirthdays:    (scope)      => api.get('/campaigns/birthdays', { params: { scope } }),
};

// ── USERS ─────────────────────────────────────────────────────────────────────
export const usersAPI = {
  getAll:  ()           => api.get('/users'),
  getById: (id)         => api.get(`/users/${id}`),
  update:  (id, data)   => api.put(`/users/${id}`, data),
  remove:  (id)         => api.delete(`/users/${id}`),
};

export default api;
