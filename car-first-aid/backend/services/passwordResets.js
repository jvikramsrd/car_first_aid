import PasswordReset from '../models/passwordReset.js';
import User from '../models/user.js';
import { createToken, sha256 } from '../utils/tokens.js';
import { sendResetEmail } from './mailer.js';
import { countUse } from './throttle.js';

const HOUR = 60 * 60 * 1000;
const MAX_EMAILS_PER_HOUR = 3;

// Emails a link if the account exists. Silent otherwise, and once the limit is
// reached, so that nobody's inbox can be flooded.
export const requestReset = async (email, appUrl) => {
  const user = await User.findOne({ email });
  if (!user) return;
  const { count } = await countUse(sha256(`reset|${email}`), HOUR);
  if (count > MAX_EMAILS_PER_HOUR) return;

  const token = createToken();
  await PasswordReset.create({ _id: sha256(token), user: user._id, expiresAt: new Date(Date.now() + HOUR) });
  // After the #, so the token stays out of server logs and Referer headers.
  await sendResetEmail(user.email, `${appUrl}/reset-password#${token}`);
};

// Uses the token up. Resolves to the user, or null if the link is no longer valid.
export const redeemReset = async (token) => {
  const reset = await PasswordReset.findOneAndDelete({ _id: sha256(token), expiresAt: { $gt: new Date() } });
  return reset && User.findById(reset.user);
};

export const cancelResets = (userId) => PasswordReset.deleteMany({ user: userId });
