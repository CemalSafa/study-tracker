import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { createCourse, getCourses } from '../api/courses.js';
import CourseForm from '../components/CourseForm.jsx';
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

  async function handleCreateCourse(course) {
    const created = await createCourse(course); // a failure goes back to the form, which shows it
    // A new array in the server's order (by code); the old one is not changed
    setCourses((current) => [...current, created].sort((a, b) => (a.code < b.code ? -1 : 1)));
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
      <section className="card courses">
        <h2>Courses</h2>
        <ul>
          {courses.map((course) => (
            <li key={course.id}>
              <Link to={`/courses/${course.id}`}>{course.name}</Link> {course.code}
            </li>
          ))}
        </ul>
        <CourseForm onCreate={handleCreateCourse} />
      </section>
    </>
  );
}
