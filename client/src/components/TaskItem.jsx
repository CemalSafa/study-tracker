import { Link } from 'react-router';
import { TASK_STATUSES } from '../api/tasks.js';

// One row of the list. It only reports what the user did; TaskSection talks to the API.
export default function TaskItem({ task, onChangeStatus, onDelete }) {
  return (
    <li>
      <span>
        {task.title}
        {/* Only the date part: converting to local time could show the day before */}
        {task.dueDate && <small> due {task.dueDate.slice(0, 10)}</small>}
      </span>
      <Link to={`/courses/${task.course.id}`}>{task.course.code}</Link>
      <select
        className={`status status-${task.status}`}
        aria-label={`Status of ${task.title}`}
        value={task.status}
        onChange={(e) => onChangeStatus(task, e.target.value)}
      >
        {TASK_STATUSES.map((status) => (
          <option key={status} value={status}>
            {status}
          </option>
        ))}
      </select>
      <button type="button" aria-label={`Delete ${task.title}`} onClick={() => onDelete(task)}>
        Delete
      </button>
    </li>
  );
}
