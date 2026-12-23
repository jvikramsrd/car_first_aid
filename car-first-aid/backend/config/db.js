import mongoose from 'mongoose';
import { AppError } from '../middleware/errorMiddleware.js';
import Logger from '../utils/logger.js';

// Shared between requests so that a serverless instance opens one connection,
// not one per request.
let connecting = null;

const connectDB = async () => {
  if (mongoose.connection.readyState === 1) return mongoose.connection;

  const uri = process.env.MONGODB_URI;
  if (!uri) {
    Logger.error('MONGODB_URI is not set');
    throw new AppError('This feature is not available yet. You can still diagnose a problem.', 503);
  }

  connecting ??= mongoose
    .connect(uri, { serverSelectionTimeoutMS: 5000, maxPoolSize: 10 })
    .finally(() => {
      connecting = null;
    });

  await connecting;
  return mongoose.connection;
};

// Middleware for routes that need the database.
export const requireDB = async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (error) {
    if (error instanceof AppError) return next(error);
    Logger.error(`MongoDB connection failed: ${error.message}`);
    next(new AppError('The database is currently unavailable. Please try again shortly.', 503));
  }
};

export default connectDB;
