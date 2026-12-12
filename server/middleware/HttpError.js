// An error that knows which HTTP status it should become.
// Routes throw it, e.g. throw new HttpError(404, 'Course not found');
// and the central error handler turns it into the JSON response.

export default class HttpError extends Error {
  constructor(status, message, details = []) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.details = details; // optional list of { field, message }
  }
}
