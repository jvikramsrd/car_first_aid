import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import LoginAttempt from '../models/loginAttempt.js';
import { AppError } from '../middleware/errorMiddleware.js';

const MAX_ATTEMPTS = 10;
const WINDOW = 15 * 60 * 1000;
const COST = 12;

export const hashPassword = (password) => bcrypt.hash(password, COST);

// Compared against when the account does not exist, so that the response time
// does not reveal which emails are registered.
let dummyHash;

// Counts the guess before checking it, so parallel guesses cannot slip through.
const countAttempt = async (key) => {
  const now = new Date();
  const active = { $gt: ['$expiresAt', now] };
  const attempt = await LoginAttempt.findOneAndUpdate(
    { _id: key },
    [{
      $set: {
        count: { $cond: [active, { $add: ['$count', 1] }, 1] },
        expiresAt: { $cond: [active, '$expiresAt', new Date(now.getTime() + WINDOW)] }
      }
    }],
    { upsert: true, returnDocument: 'after', updatePipeline: true }
  );
  if (attempt.count > MAX_ATTEMPTS) {
    const minutes = Math.ceil((attempt.expiresAt - now) / 60000);
    throw new AppError(`Too many failed attempts. Try again in ${minutes} minute${minutes === 1 ? '' : 's'}.`, 429);
  }
};

// `user` may be null (unknown email); it must include the password hash.
export const checkPassword = async ({ email, ip, user, password }) => {
  const key = crypto.createHash('sha256').update(`${email}|${ip}`).digest('hex');
  await countAttempt(key);
  dummyHash ??= await hashPassword(crypto.randomUUID());
  const matches = await bcrypt.compare(password, user?.password ?? dummyHash);
  if (!user || !matches) return false;
  await LoginAttempt.deleteOne({ _id: key });
  return true;
};
