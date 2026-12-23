import crypto from 'node:crypto';
import Session from '../models/session.js';

const COOKIE = 'cfa_session';
const MAX_AGE = 30 * 24 * 60 * 60 * 1000;

const hash = (token) => crypto.createHash('sha256').update(token).digest('hex');

// Not readable by scripts, and not sent with requests made by other sites.
const cookieOptions = (req) => ({ httpOnly: true, sameSite: 'lax', secure: req.secure, path: '/api' });

export const getSessionId = (req) => {
  const token = req.headers.cookie?.match(new RegExp(`(?:^|;\\s*)${COOKIE}=([\\w-]+)`))?.[1];
  return token ? hash(token) : null;
};

export const startSession = async (req, res, user) => {
  const token = crypto.randomBytes(32).toString('base64url');
  await Session.create({ _id: hash(token), user: user._id, expiresAt: new Date(Date.now() + MAX_AGE) });
  // Logging in again replaces the browser's previous session.
  const previous = getSessionId(req);
  if (previous) await Session.deleteOne({ _id: previous });
  res.cookie(COOKIE, token, { ...cookieOptions(req), maxAge: MAX_AGE });
};

export const clearSessionCookie = (req, res) => res.clearCookie(COOKIE, cookieOptions(req));

// Resolves to null when there is no valid session.
export const findSessionUser = async (sessionId) => {
  const session = await Session.findOne({ _id: sessionId, expiresAt: { $gt: new Date() } }).populate('user');
  return session?.user ?? null;
};

export const endSession = (sessionId) => Session.deleteOne({ _id: sessionId });

export const endOtherSessions = (userId, sessionId) =>
  Session.deleteMany({ user: userId, _id: { $ne: sessionId } });

export const endAllSessions = (userId) => Session.deleteMany({ user: userId });
