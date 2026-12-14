import { useState } from 'react';
import ErrorMessage from './ErrorMessage.jsx';

const EMPTY_FORM = { title: '', course: '', dueDate: '' };

// onCreate(task) sends the task and returns a promise; if it fails, the error is shown here.
// fixedCourse: the id of the only possible course (course page); the course menu is then hidden.
export default function TaskForm({ courses, fixedCourse, onCreate }) {
  const [form, setForm] = useState({ ...EMPTY_FORM, course: fixedCourse ?? '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [addedTitle, setAddedTitle] = useState('');

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((current) => ({ ...current, [name]: value })); // a new object, not a changed one
  }

  async function handleSubmit(e) {
    e.preventDefault(); // without this the browser would reload the page
    setSaving(true);
    setError(null);
    setAddedTitle('');
    try {
      const { title, course, dueDate } = form;
      // The due date is optional: an undefined field is left out of the JSON
      const task = await onCreate({ title, course, dueDate: dueDate || undefined });
      setForm((current) => ({ ...current, title: '', dueDate: '' })); // keep the course
      setAddedTitle(task.title);
    } catch (err) {
      setError(err); // the form keeps its values, so the user can correct them
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="card" onSubmit={handleSubmit}>
      <h2>New task</h2>
      <div className="fields">
        <label className="wide">
          Title
          <input name="title" value={form.title} onChange={handleChange} required />
        </label>
        {!fixedCourse && (
          <label>
            Course
            <select name="course" value={form.course} onChange={handleChange} required>
              <option value="">Choose…</option>
              {courses.map((course) => (
                <option key={course.id} value={course.id}>
                  {course.code}
                </option>
              ))}
            </select>
          </label>
        )}
        <label>
          Due date (optional)
          <input type="date" name="dueDate" value={form.dueDate} onChange={handleChange} />
        </label>
        <button type="submit" disabled={saving}>
          {saving ? 'Adding…' : 'Add task'}
        </button>
      </div>
      {error && <ErrorMessage error={error} />}
      {addedTitle && <p role="status">Added “{addedTitle}”</p>}
    </form>
  );
}
