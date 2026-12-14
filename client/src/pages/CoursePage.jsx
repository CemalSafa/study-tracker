import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { deleteCourse, getCourse } from '../api/courses.js';
import ErrorMessage from '../components/ErrorMessage.jsx';
import TaskSection from '../components/TaskSection.jsx';

export default function CoursePage() {
  const { id } = useParams(); // the :id part of /courses/:id
  const navigate = useNavigate();
  const [course, setCourse] = useState(null);
  const [page, setPage] = useState(1);
  const [loadError, setLoadError] = useState(null);
  const [deleteError, setDeleteError] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    // Start clean: the id can change while this page stays open (browser back / forward)
    setCourse(null);
    setPage(1);
    setLoadError(null);
    setDeleteError(null);
    getCourse(id, controller.signal)
      .then(setCourse)
      .catch((err) => {
        if (!controller.signal.aborted) setLoadError(err);
      });
    return () => controller.abort();
  }, [id]);

  async function handleDelete() {
    if (!window.confirm(`Delete the course "${course.name}"?`)) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await deleteCourse(id);
      navigate('/', { replace: true }); // replace: "back" must not return to a deleted course
    } catch (err) {
      setDeleteError(err); // e.g. 409: the course still has tasks
      setDeleting(false);
    }
  }

  return (
    <>
      <p>
        <Link to="/">← All tasks</Link>
      </p>
      {loadError && <ErrorMessage error={loadError} />}
      {!loadError && !course && <p>Loading course…</p>}
      {course && (
        <>
          <div className="page-title">
            <h1>
              {course.name} <small>{course.code}</small>
            </h1>
            <button type="button" disabled={deleting} onClick={handleDelete}>
              Delete course
            </button>
          </div>
          {deleteError && <ErrorMessage error={deleteError} />}
          <TaskSection course={course.id} page={page} onPageChange={setPage} />
        </>
      )}
    </>
  );
}
