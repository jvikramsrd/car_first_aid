import User from '../models/user.js';
import connectDB from '../config/db.js';
import { verifyToken } from '../config/auth.js';
import { AppError } from './errorMiddleware.js';
import Logger from '../utils/logger.js';

const getToken = (req) => {
  const header = req.headers.authorization;
  return header?.startsWith('Bearer ') ? header.slice(7) : null;
};

const findUser = async (token) => {
  let decoded;
  try {
    decoded = verifyToken(token);
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(
      error.name === 'TokenExpiredError' ? 'Your session has expired. Please log in again.' : 'Invalid token',
      401
    );
  }

  const user = await User.findById(decoded.id).select('-password');
  if (!user) throw new AppError('User not found', 401);
  return user;
};

// Use after requireDB.
export const protect = async (req, res, next) => {
  try {
    const token = getToken(req);
    if (!token) throw new AppError('Please log in first', 401);
    req.user = await findUser(token);
    next();
  } catch (error) {
    next(error);
  }
};

// Attaches the user when there is a valid token, and otherwise continues as a
// guest: a stale session or a database outage must not block a diagnosis.
export const optionalAuth = async (req, res, next) => {
  const token = getToken(req);
  if (token) {
    try {
      await connectDB();
      req.user = await findUser(token);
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
