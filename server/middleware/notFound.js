// Registered after all routers: a request only gets here if no route answered it.
// It does not build a response itself; it throws, and the error handler answers.

import HttpError from './HttpError.js';

export default function notFound(req) {
  // Only the path is repeated in the message, not the query string
  const path = req.originalUrl.split('?')[0];
  throw new HttpError(404, `Cannot ${req.method} ${path}`);
}
