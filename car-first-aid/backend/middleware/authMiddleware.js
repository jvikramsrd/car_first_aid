import connectDB from '../config/db.js';
import { findSessionUser, getSessionId } from '../services/sessions.js';
import { AppError } from './errorMiddleware.js';
import Logger from '../utils/logger.js';

// Use after requireDB.
export const protect = async (req, res, next) => {
  try {
    const sessionId = getSessionId(req);
    if (!sessionId) throw new AppError('Please log in first', 401);
    const user = await findSessionUser(sessionId);
    if (!user) throw new AppError('Your session has expired. Please log in again.', 401);
    req.user = user;
    req.sessionId = sessionId;
    next();
  } catch (error) {
    next(error);
  }
};

// Attaches the user when there is a valid session, and otherwise continues as a
// guest: a stale session or a database outage must not block a diagnosis.
export const optionalAuth = async (req, res, next) => {
  const sessionId = getSessionId(req);
  if (sessionId) {
    try {
      await connectDB();
      req.user = await findSessionUser(sessionId);
    } catch (error) {
      Logger.warn(`Continuing as guest: ${error.message}`);
    }
  }
  next();
};

export const admin = (req, res, next) => {
  if (req.user?.role === 'admin') return next();
  next(new AppError('Admin access required', 403));
};
