import LoginAttempt from '../models/loginAttempt.js';

// Counts one use of `key` and returns the total in the current window.
export const countUse = async (key, windowMs) => {
  const now = new Date();
  const active = { $gt: ['$expiresAt', now] };
  return LoginAttempt.findOneAndUpdate(
    { _id: key },
    [{
      $set: {
        count: { $cond: [active, { $add: ['$count', 1] }, 1] },
        expiresAt: { $cond: [active, '$expiresAt', new Date(now.getTime() + windowMs)] }
      }
    }],
    { upsert: true, returnDocument: 'after', updatePipeline: true }
  );
};

export const resetUses = (key) => LoginAttempt.deleteOne({ _id: key });
