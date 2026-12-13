// Decides which page belongs to which URL. The header stays the same on every page.

import { Link, Route, Routes } from 'react-router';
import CoursePage from './pages/CoursePage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';
import TasksPage from './pages/TasksPage.jsx';

export default function App() {
  return (
    <>
      <header className="site-header">
        <Link to="/">Study Tracker</Link>
      </header>
      <main>
        <Routes>
          <Route path="/" element={<TasksPage />} />
          <Route path="/courses/:id" element={<CoursePage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
    </>
  );
}
