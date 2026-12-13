import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { getCourse } from '../api/courses.js';
import ErrorMessage from '../components/ErrorMessage.jsx';

export default function CoursePage() {
  const { id } = useParams(); // the :id part of /courses/:id
  const [course, setCourse] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    getCourse(id, controller.signal)
      .then(setCourse)
      .catch((err) => {
        if (!controller.signal.aborted) setError(err);
      });
    return () => controller.abort();
  }, [id]);

  return (
    <>
      <p>
        <Link to="/">← All tasks</Link>
      </p>
      {error && <ErrorMessage error={error} />}
      {!error && !course && <p>Loading course…</p>}
      {course && (
        <h1>
          {course.name} <small>{course.code}</small>
        </h1>
      )}
    </>
  );
}
