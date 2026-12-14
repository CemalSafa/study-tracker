import { useState } from 'react';
import ErrorMessage from './ErrorMessage.jsx';

const EMPTY_FORM = { name: '', code: '' };

// onCreate(course) sends the course and returns a promise; if it fails, the error is shown here
export default function CourseForm({ onCreate }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await onCreate(form);
      setForm(EMPTY_FORM);
    } catch (err) {
      setError(err); // e.g. the code already belongs to another course
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <div className="fields">
        <label className="wide">
          Course name
          <input name="name" value={form.name} onChange={handleChange} required />
        </label>
        <label>
          Code
          <input name="code" value={form.code} onChange={handleChange} required size="10" />
        </label>
        <button type="submit" disabled={saving}>
          {saving ? 'Adding…' : 'Add course'}
        </button>
      </div>
      {error && <ErrorMessage error={error} />}
    </form>
  );
}
