export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// Wraps async route handlers so thrown errors reach the error handler
export const ah = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

export function notFound(req, res) {
  res.status(404).json({ message: `Not found: ${req.originalUrl}` });
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    console.error(err);
    return res.end();
  }
  // MongoDB / Mongoose errors → friendly messages
  if (err.code === 11000) return res.status(409).json({ message: 'This record already exists (duplicate value).' });
  if (err.name === 'ValidationError') {
    const first = Object.values(err.errors)[0];
    return res.status(400).json({ message: first ? `Invalid value for "${first.path}"` : 'Some values are not valid.' });
  }
  if (err.name === 'CastError') return res.status(400).json({ message: `Invalid value for "${err.path}"` });

  const status = err.status || 500;
  if (status >= 500) console.error(err);
  res.status(status).json({ message: status >= 500 ? 'Something went wrong on the server.' : err.message });
}
