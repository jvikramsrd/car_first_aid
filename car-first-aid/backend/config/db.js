import mongoose from 'mongoose';
import { AppError, DB_UNAVAILABLE } from '../middleware/errorMiddleware.js';
import Logger from '../utils/logger.js';

const DEFAULT_DB = 'car-first-aid';

// Shared between requests so that a serverless instance opens one connection,
// not one per request.
let connecting = null;

const connect = async (uri) => {
  // Connection strings copied from Atlas name no database; MongoDB would then
  // use one called "test".
  const hasDbName = /^mongodb(\+srv)?:\/\/[^/]+\/[^?]/.test(uri);
  await mongoose.connect(uri, {
    ...(!hasDbName && { dbName: DEFAULT_DB }),
    serverSelectionTimeoutMS: 5000,
    maxPoolSize: 10,
    // On Vercel an idle instance is suspended, and its connections go stale.
    ...(process.env.VERCEL && { maxIdleTimeMS: 5000 })
  });
  if (process.env.VERCEL) {
    const { attachDatabasePool } = await import('@vercel/functions');
    attachDatabasePool(mongoose.connection.getClient());
  }
};

const connectDB = async () => {
  if (mongoose.connection.readyState === 1) return mongoose.connection;

  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) {
    Logger.error('MONGODB_URI is not set');
    throw new AppError('This feature is not available yet. You can still diagnose a problem.', 503);
  }

  connecting ??= connect(uri).finally(() => {
    connecting = null;
  });

  await connecting;
  return mongoose.connection;
};

// For /api/health: says what to fix, without details of the connection.
export const getDBStatus = async () => {
  if (!process.env.MONGODB_URI?.trim()) return 'not configured';
  try {
    await connectDB();
    await mongoose.connection.db.admin().ping();
    return 'connected';
  } catch (error) {
    Logger.error(`MongoDB connection failed: ${error.message}`);
    if (error.name === 'MongoParseError') return 'MONGODB_URI is not a valid connection string';
    if (/auth/i.test(error.message)) return 'wrong username or password in MONGODB_URI';
    return 'unreachable (check the cluster and its Network Access list)';
  }
};

// Middleware for routes that need the database.
export const requireDB = async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (error) {
    if (error instanceof AppError) return next(error);
    Logger.error(`MongoDB connection failed: ${error.message}`);
    next(new AppError(DB_UNAVAILABLE, 503));
  }
};

export default connectDB;
