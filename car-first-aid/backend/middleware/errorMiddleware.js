import Logger from '../utils/logger.js';

export class AppError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode;
  }
}

export const notFound = (req, res, next) => {
  next(new AppError(`Not Found - ${req.originalUrl}`, 404));
};

// The connection was lost while a request was using it.
const CONNECTION_ERROR = /^Mongo\w*(Network|ServerSelection|NotConnected|PoolCleared|TopologyClosed)/;

export const DB_UNAVAILABLE = 'The database is currently unavailable. Please try again shortly.';

const toResponse = (err) => {
  if (err instanceof AppError) return { statusCode: err.statusCode, message: err.message };
  if (err.name === 'ValidationError') {
    return {
      statusCode: 400,
      message: Object.values(err.errors).map((e) => e.message).join('. ')
    };
  }
  if (err.name === 'CastError') return { statusCode: 400, message: `Invalid ${err.path}` };
  if (CONNECTION_ERROR.test(err.name)) return { statusCode: 503, message: DB_UNAVAILABLE };
  // Errors raised by body-parser (malformed JSON, body too large)
  if (err.expose && err.statusCode < 500) {
    return { statusCode: err.statusCode, message: err.message };
  }
  return { statusCode: 500, message: 'Something went wrong. Please try again.' };
};

// Express identifies error handlers by their four parameters.
// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, req, res, next) => {
  const { statusCode, message } = toResponse(err);

  if (statusCode >= 500) {
    Logger.error(`${req.method} ${req.originalUrl} ${statusCode}: ${err.stack || err.message}`);
  }

  res.status(statusCode).json({ success: false, message });
};
