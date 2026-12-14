import { useEffect, useState } from 'react';
import { getCourses } from '../api/courses.js';
import ErrorMessage from '../components/ErrorMessage.jsx';
import TaskFilters from '../components/TaskFilters.jsx';
import TaskSection from '../components/TaskSection.jsx';

export default function TasksPage() {
  const [filters, setFilters] = useState({ status: '', course: '', page: 1 }); // '' means all
  const [courses, setCourses] = useState([]);
  const [coursesError, setCoursesError] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    getCourses(controller.signal)
      .then(setCourses)
      .catch((err) => {
        if (!controller.signal.aborted) setCoursesError(err);
      });
    // Leaving the page cancels a request that is still running
    return () => controller.abort();
  }, []);

  function handleFilterChange(change) {
    // Back to page 1: the filtered list may have fewer pages
    setFilters((current) => ({ ...current, ...change, page: 1 }));
  }

  function handlePageChange(page) {
    setFilters((current) => ({ ...current, page }));
  }

  return (
    <>
      <h1>Tasks</h1>
      {coursesError && <ErrorMessage error={coursesError} />}
      <TaskSection
        courses={courses}
        status={filters.status}
        course={filters.course}
        page={filters.page}
        onPageChange={handlePageChange}
      >
        <TaskFilters filters={filters} courses={courses} onChange={handleFilterChange} />
      </TaskSection>
    </>
  );
}
