import { TASK_STATUSES } from '../api/tasks.js';

// The two filter menus. The chosen values live in the page; onChange tells it what changed.
export default function TaskFilters({ filters, courses, onChange }) {
  return (
    <div className="filters">
      <label>
        Status
        <select value={filters.status} onChange={(e) => onChange({ status: e.target.value })}>
          <option value="">All</option>
          {TASK_STATUSES.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>
      </label>
      <label>
        Course
        <select value={filters.course} onChange={(e) => onChange({ course: e.target.value })}>
          <option value="">All</option>
          {courses.map((course) => (
            <option key={course.id} value={course.id}>
              {course.code}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
