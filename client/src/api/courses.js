import request from './request.js';

export function getCourses(signal) {
  return request('/courses', { signal });
}

export function getCourse(id, signal) {
  return request(`/courses/${encodeURIComponent(id)}`, { signal });
}

export function createCourse(course) {
  return request('/courses', { method: 'POST', body: course });
}

export function deleteCourse(id) {
  return request(`/courses/${encodeURIComponent(id)}`, { method: 'DELETE' });
}
