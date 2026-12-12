// app.js builds the Express application: middleware and routers.
// It does NOT connect to the database or start listening; server.js does that.
// Keeping them apart means the app can be imported (e.g. by tests) without opening a port.

import express from 'express';
import errorHandler from './middleware/errorHandler.js';
import notFound from './middleware/notFound.js';

const app = express();

// Parse JSON request bodies (built into Express, no body-parser needed)
app.use(express.json());

// Routers (/api/courses, /api/tasks) are added here in the next steps.

// Order matters: first every router, then notFound, and the error handler last.
app.use(notFound);
app.use(errorHandler);

export default app;
