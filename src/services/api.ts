import { API_BASE } from '@/lib/config/app';
import { MESSAGES } from '@/lib/config/labels';

function getHeaders(token: string | null): HeadersInit {
  const headers: HeadersInit = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  return headers;
}

async function apiCall(url: string, token: string | null, options: RequestInit = {}) {
  const res = await fetch(`${API_BASE}${url}`, {
    ...options,
    headers: getHeaders(token),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || MESSAGES.apiCallFailed);
  return data;
}

// Auth API — registration is admin-only via usersAPI, not public
export const authAPI = {
  login: (email: string, password: string) =>
    apiCall('/auth/login', null, { method: 'POST', body: JSON.stringify({ email, password }) }),
  me: (token: string) => apiCall('/auth/me', token),
};

// Users API
export const usersAPI = {
  list: (token: string) => apiCall('/users', token),
  create: (token: string, data: Record<string, unknown>) =>
    apiCall('/users', token, { method: 'POST', body: JSON.stringify(data) }),
  update: (token: string, id: string, data: Record<string, unknown>) =>
    apiCall(`/users/${id}`, token, { method: 'PUT', body: JSON.stringify(data) }),
  delete: (token: string, id: string) =>
    apiCall(`/users/${id}`, token, { method: 'DELETE' }),
};

// Leads API
export const leadsAPI = {
  list: (token: string, params?: string) =>
    apiCall(`/leads${params ? `?${params}` : ''}`, token),
  create: (token: string, data: Record<string, unknown>) =>
    apiCall('/leads', token, { method: 'POST', body: JSON.stringify(data) }),
  update: (token: string, id: string, data: Record<string, unknown>) =>
    apiCall(`/leads/${id}`, token, { method: 'PUT', body: JSON.stringify(data) }),
  delete: (token: string, id: string) =>
    apiCall(`/leads/${id}`, token, { method: 'DELETE' }),
  addNote: (token: string, id: string, note: string) =>
    apiCall(`/leads/${id}/notes`, token, { method: 'PUT', body: JSON.stringify({ note }) }),
};

// Clients API
export const clientsAPI = {
  list: (token: string, params?: string) =>
    apiCall(`/clients${params ? `?${params}` : ''}`, token),
  create: (token: string, data: Record<string, unknown>) =>
    apiCall('/clients', token, { method: 'POST', body: JSON.stringify(data) }),
  update: (token: string, id: string, data: Record<string, unknown>) =>
    apiCall(`/clients/${id}`, token, { method: 'PUT', body: JSON.stringify(data) }),
  delete: (token: string, id: string) =>
    apiCall(`/clients/${id}`, token, { method: 'DELETE' }),
  addInteraction: (token: string, id: string, type: string, note: string) =>
    apiCall(`/clients/${id}/interactions`, token, { method: 'POST', body: JSON.stringify({ type, note }) }),
};

// Tasks API
export const tasksAPI = {
  list: (token: string, params?: string) =>
    apiCall(`/tasks${params ? `?${params}` : ''}`, token),
  create: (token: string, data: Record<string, unknown>) =>
    apiCall('/tasks', token, { method: 'POST', body: JSON.stringify(data) }),
  update: (token: string, id: string, data: Record<string, unknown>) =>
    apiCall(`/tasks/${id}`, token, { method: 'PUT', body: JSON.stringify(data) }),
  delete: (token: string, id: string) =>
    apiCall(`/tasks/${id}`, token, { method: 'DELETE' }),
};

// Dashboard API
export const dashboardAPI = {
  get: (token: string) => apiCall('/dashboard', token),
};

// Activities API
export const activitiesAPI = {
  list: (token: string, params?: string) =>
    apiCall(`/activities${params ? `?${params}` : ''}`, token),
};

// Counts API (for sidebar badges)
export const countsAPI = {
  get: (token: string) => apiCall('/counts', token),
};
