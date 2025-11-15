import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api/v1';

// Create axios instance
const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor
api.interceptors.request.use(
  (config) => {
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor
api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    if (error.response?.status === 401) {
      // Don't redirect automatically - let components handle it
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  login: (credentials) => api.post('/auth/login', credentials),
  register: (userData) => api.post('/auth/register', userData),
  logout: () => api.get('/auth/logout'),
  getProfile: () => api.get('/auth/me'),
  forgotPassword: (email) => api.post('/auth/password/forgot', { email }),
  resetPassword: (token, passwords) => api.put(`/auth/password/reset/${token}`, passwords),
};

// Projects API
export const projectsAPI = {
  getAll: (params) => api.get('/projects', { params }),
  getById: (id) => api.get(`/projects/${id}`),
  getMyProjects: () => api.get('/projects/my-projects'),
  test: () => api.get('/projects/test'),
  create: (projectData) => api.post('/projects', projectData),
  update: (id, projectData) => api.put(`/projects/${id}`, projectData),
  updateStatus: (id, statusData) => api.put(`/projects/${id}/status`, statusData),
  assignSupervisor: (id, supervisorData) => api.put(`/projects/${id}/assign-supervisor`, supervisorData),
  addMilestone: (id, milestoneData) => api.post(`/projects/${id}/milestones`, milestoneData),
  updateMilestone: (id, milestoneId, statusData) => api.put(`/projects/${id}/milestones/${milestoneId}`, statusData),
  delete: (id) => api.delete(`/projects/${id}`),
  getAnalytics: () => api.get('/projects/analytics'),
};

// Requests API
export const requestsAPI = {
  getAll: (params) => api.get('/requests', { params }),
  getById: (id) => api.get(`/requests/${id}`),
  send: (requestData) => api.post('/requests', requestData),
  respond: (id, responseData) => api.put(`/requests/${id}/respond`, responseData),
  cancel: (id) => api.delete(`/requests/${id}`),
  getAvailableTeachers: (params) => api.get('/requests/available-teachers', { params }),
  getStats: () => api.get('/requests/stats'),
};

// Files API
export const filesAPI = {
  getAll: (params) => api.get('/files', { params }),
  getById: (id) => api.get(`/files/${id}`),
  upload: (formData) => api.post('/files/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  download: (id) => api.get(`/files/${id}/download`, { responseType: 'blob' }),
  delete: (id) => api.delete(`/files/${id}`),
  getStats: () => api.get('/files/stats'),
};

// AI API
export const aiAPI = {
  reviewProposal: (projectId) => api.post(`/ai/review-proposal/${projectId}`),
  checkPlagiarism: (projectId) => api.post(`/ai/plagiarism-check/${projectId}`),
  generateFeedback: (fileId) => api.post(`/ai/generate-feedback/${fileId}`),
  predictProgress: (projectId) => api.post(`/ai/predict-progress/${projectId}`),
  getSupervisorRecommendations: (projectId) => api.get(`/ai/recommend-supervisor/${projectId}`),
  getAnalytics: () => api.get('/ai/analytics'),
  bulkAnalyze: (projectIds) => api.post('/ai/bulk-analyze', { projectIds }),
};

// Users API
export const usersAPI = {
  getAll: (params) => api.get('/users', { params }),
  getById: (id) => api.get(`/users/${id}`),
  updateProfile: (userData) => api.put('/users/profile', userData),
  update: (id, userData) => api.put(`/users/${id}`, userData),
  delete: (id) => api.delete(`/users/${id}`),
  changePassword: (passwordData) => api.put('/users/change-password', passwordData),
  getStats: () => api.get('/users/stats'),
  getAvailableTeachers: (params) => api.get('/users/available-teachers', { params }),
  bulkCreate: (usersData) => api.post('/users/bulk-create', usersData),
  assignSupervisor: (assignmentData) => api.post('/users/assign-supervisor', assignmentData),
};

export default api;