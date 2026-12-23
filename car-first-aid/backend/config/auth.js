import jwt from 'jsonwebtoken';
import { AppError } from '../middleware/errorMiddleware.js';
import Logger from '../utils/logger.js';

const getSecret = () => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    Logger.error('JWT_SECRET is not set');
    throw new AppError('Accounts are not available yet', 503);
  }
  return secret;
};

export const signToken = (userId) =>
  jwt.sign({ id: userId }, getSecret(), { expiresIn: process.env.JWT_EXPIRE || '30d' });

export const verifyToken = (token) => jwt.verify(token, getSecret());
