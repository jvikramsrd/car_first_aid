import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { AppError } from '../middleware/errorMiddleware.js';
import { sha256 } from '../utils/tokens.js';
import { countUse, resetUses } from './throttle.js';

const MAX_ATTEMPTS = 10;
const WINDOW = 15 * 60 * 1000;
const COST = 12;

export const hashPassword = (password) => bcrypt.hash(password, COST);

// Compared against when the account does not exist, so that the response time
// does not reveal which emails are registered.
let dummyHash;

const attemptsKey = (email, ip) => sha256(`${email}|${ip}`);

export const clearAttempts = (email, ip) => resetUses(attemptsKey(email, ip));

// `user` may be null (unknown email); it must include the password hash.
export const checkPassword = async ({ email, ip, user, password }) => {
  // Counted before checking, so parallel guesses cannot slip through.
  const { count, expiresAt } = await countUse(attemptsKey(email, ip), WINDOW);
  if (count > MAX_ATTEMPTS) {
    const minutes = Math.max(1, Math.ceil((expiresAt - Date.now()) / 60000));
    throw new AppError(`Too many failed attempts. Try again in ${minutes} minute${minutes === 1 ? '' : 's'}.`, 429);
  }

  dummyHash ??= await hashPassword(crypto.randomUUID());
  const matches = await bcrypt.compare(password, user?.password ?? dummyHash);
  if (!user || !matches) return false;
  await clearAttempts(email, ip);
  return true;
};
