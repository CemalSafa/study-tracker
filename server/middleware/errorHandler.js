// The single place where errors become responses. Registered LAST in app.js.
// Every failure leaves the API in the same shape:
// { "error": { "status": 400, "message": "...", "details": [ { "field", "message" } ] } }

import mongoose from 'mongoose';
import HttpError from './HttpError.js';

// Decide which status, message and details an error becomes
function toHttpError(err) {
  // Thrown on purpose by our own code
  if (err instanceof HttpError) return err;

  // A Mongoose schema rule failed (required, minlength, enum, ...)
  if (err instanceof mongoose.Error.ValidationError) {
    const details = Object.entries(err.errors).map(([field, fieldError]) => ({
      field,
      // A wrong type (e.g. text in a date field) gets our own short message
      message:
        fieldError.name === 'CastError'
          ? `Must be a valid ${fieldError.kind === 'ObjectId' ? 'id' : fieldError.kind.toLowerCase()}`
          : fieldError.message,
    }));
    return new HttpError(400, 'Validation failed', details);
  }

  // A malformed id, e.g. GET /api/courses/abc
  if (err instanceof mongoose.Error.CastError) {
    return new HttpError(400, 'Invalid id', [
      { field: err.path, message: 'Must be a valid id' },
    ]);
  }

  // The unique index in MongoDB refused a duplicate
  if (err.code === 11000) {
    const details = Object.keys(err.keyValue ?? {}).map((field) => ({
      field,
      message: 'Already in use',
    }));
    return new HttpError(409, 'Duplicate value', details);
  }

  // express.json() could not parse the request body
  if (err.type === 'entity.parse.failed') {
    return new HttpError(400, 'Invalid JSON');
  }

  // Anything unexpected: the client learns nothing about the cause
  return new HttpError(500, 'Internal server error');
}

// Express recognises an error handler by its FOUR parameters
export default function errorHandler(err, req, res, next) {
  // The response has already started, so it cannot be replaced by JSON any more
  if (res.headersSent) return next(err);

  const { status, message, details } = toHttpError(err);

  // The full error (with stack) is only for the server log
  if (status === 500) console.error(err);

  res.status(status).json({ error: { status, message, details } });
}
