import request from './request.js';

// The same three values as in the server's Task model
export const TASK_STATUSES = ['todo', 'doing', 'done'];

// filters: { status, course, page, limit }; empty ones are left out of the URL
export function getTasks(filters, signal) {
  const query = new URLSearchParams();
  for (const [name, value] of Object.entries(filters)) {
    if (value) query.set(name, value);
  }
  return request(`/tasks?${query}`, { signal });
}

export function createTask(task) {
  return request('/tasks', { method: 'POST', body: task });
}

export function updateTask(id, changes) {
  return request(`/tasks/${encodeURIComponent(id)}`, { method: 'PATCH', body: changes });
}

export function deleteTask(id) {
  return request(`/tasks/${encodeURIComponent(id)}`, { method: 'DELETE' });
}
