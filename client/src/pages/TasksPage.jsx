import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { getTasks } from '../api/tasks.js';
import ErrorMessage from '../components/ErrorMessage.jsx';

export default function TasksPage() {
  const [result, setResult] = useState(null); // { items, page, limit, total }
  const [error, setError] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    getTasks({}, controller.signal)
      .then(setResult)
      .catch((err) => {
        if (!controller.signal.aborted) setError(err);
      });
    // Leaving the page cancels a request that is still running
    return () => controller.abort();
  }, []);

  return (
    <>
      <h1>Tasks</h1>
      {error && <ErrorMessage error={error} />}
      {!error && !result && <p>Loading tasks…</p>}
      {result && (
        <>
          <p>{result.total} tasks in total</p>
          <ul className="task-list">
            {result.items.map((task) => (
              <li key={task.id}>
                <span>{task.title}</span>
                <Link to={`/courses/${task.course.id}`}>{task.course.code}</Link>
                <span className={`status status-${task.status}`}>{task.status}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
