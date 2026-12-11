// app.js builds the Express application: middleware and routers.
// It does NOT connect to the database or start listening; server.js does that.
// Keeping them apart means the app can be imported (e.g. by tests) without opening a port.

import express from 'express';

const app = express();

// Parse JSON request bodies (built into Express, no body-parser needed)
app.use(express.json());

// Routers (/api/courses, /api/tasks), the not-found middleware and the
// central error handler are added in the next steps.

export default app;
