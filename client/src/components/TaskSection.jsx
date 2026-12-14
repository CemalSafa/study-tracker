// The form, the task list and the page buttons, together with the requests behind them.
// The page that uses it decides which tasks are shown: status, course and page number.

import { useEffect, useState } from 'react';
import { createTask, deleteTask, getTasks, updateTask } from '../api/tasks.js';
import ErrorMessage from './ErrorMessage.jsx';
import Pagination from './Pagination.jsx';
import TaskForm from './TaskForm.jsx';
import TaskItem from './TaskItem.jsx';

const PAGE_SIZE = 5;

// courses: the choices in the form; left out on the course page, where every task belongs to `course`
// children: what the page wants to show between the form and the list (its filters)
export default function TaskSection({ courses, status, course, page, onPageChange, children }) {
  const [result, setResult] = useState(null); // { items, page, limit, total }
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [actionError, setActionError] = useState(null); // a failed status change or delete
  const [reloadCount, setReloadCount] = useState(0); // raising it loads the list again

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      setLoading(true);
      setLoadError(null);
      try {
        const data = await getTasks({ status, course, page, limit: PAGE_SIZE }, controller.signal);
        const lastPage = Math.max(1, Math.ceil(data.total / data.limit));
        if (page > lastPage) {
          onPageChange(lastPage); // e.g. the only task of the last page was deleted
          return;
        }
        setResult(data);
        setLoading(false);
      } catch (err) {
        // Cancelled because a newer request replaced it or the user left: not an error
        if (controller.signal.aborted) return;
        setLoadError(err);
        setLoading(false);
      }
    }

    load();
    return () => controller.abort();
    // onPageChange is left out: it is a new function on every render, but always does the same
  }, [status, course, page, reloadCount]);

  function reload() {
    setReloadCount((count) => count + 1);
  }

  async function handleCreate(task) {
    const created = await createTask(task); // a failure goes back to the form, which shows it
    onPageChange(1); // the newest task is first
    reload();
    return created;
  }

  // The list is loaded again after a change, because a task may now belong to another
  // page or no longer match the filter
  async function runAction(action) {
    setActionError(null);
    try {
      await action();
      reload();
    } catch (err) {
      setActionError(err);
      if (err.status === 404) reload(); // already deleted somewhere else
    }
  }

  function handleChangeStatus(task, newStatus) {
    runAction(() => updateTask(task.id, { status: newStatus }));
  }

  function handleDelete(task) {
    if (window.confirm(`Delete "${task.title}"?`)) runAction(() => deleteTask(task.id));
  }

  return (
    <>
      <TaskForm courses={courses} fixedCourse={courses ? undefined : course} onCreate={handleCreate} />
      {children}
      {actionError && <ErrorMessage error={actionError} />}
      {loadError && <ErrorMessage error={loadError} />}
      {loading && !result && <p>Loading tasks…</p>}
      {result && !loadError && (
        <div className={loading ? 'loading' : undefined} aria-busy={loading}>
          <p>{result.total === 1 ? '1 task' : `${result.total} tasks`}</p>
          <ul className="task-list">
            {result.items.map((task) => (
              <TaskItem
                key={task.id}
                task={task}
                onChangeStatus={handleChangeStatus}
                onDelete={handleDelete}
              />
            ))}
          </ul>
          {result.total > result.limit && (
            <Pagination
              page={result.page}
              pageCount={Math.ceil(result.total / result.limit)}
              onPageChange={onPageChange}
            />
          )}
        </div>
      )}
    </>
  );
}
