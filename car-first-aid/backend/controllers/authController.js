import asyncHandler from 'express-async-handler';
import Diagnosis from '../models/diagnosis.js';
import User from '../models/user.js';
import { AppError } from '../middleware/errorMiddleware.js';
import { getAppUrl } from '../config/appUrl.js';
import { isMailConfigured, sendPasswordChangedEmail } from '../services/mailer.js';
import { cancelResets, redeemReset, requestReset } from '../services/passwordResets.js';
import { checkPassword, clearAttempts } from '../services/passwords.js';
import {
  clearSessionCookie, endAllSessions, endOtherSessions, endSession, findSessionUser, getSessionId, startSession
} from '../services/sessions.js';
import { runInBackground } from '../utils/background.js';
import Logger from '../utils/logger.js';

const toPublicUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  createdAt: user.createdAt
});

// @desc    Log in
// @route   POST /api/auth/login
// @access  Public
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+password');

  if (!(await checkPassword({ email, ip: req.ip, user, password }))) {
    throw new AppError('Invalid email or password', 401);
  }

  await startSession(req, res, user);
  res.json({ success: true, data: toPublicUser(user) });
});

// @desc    Register a new user. New accounts always get the "user" role.
// @route   POST /api/auth/register
// @access  Public
export const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  // Two sign-ups at once must not both succeed, so the unique index has to exist.
  await User.init();

  let user;
  try {
    user = await User.create({ name, email, password });
  } catch (error) {
    if (error.code === 11000) throw new AppError('An account with this email already exists', 409);
    throw error;
  }

  await startSession(req, res, user);
  res.status(201).json({ success: true, data: toPublicUser(user) });
});

// @desc    The logged-in user, or null for guests
// @route   GET /api/auth/session
// @access  Public
export const getSession = asyncHandler(async (req, res) => {
  const user = await findSessionUser(getSessionId(req));
  if (!user) clearSessionCookie(req, res);
  res.json({ success: true, data: user && toPublicUser(user) });
});

// @desc    Log out this browser
// @route   POST /api/auth/logout
// @access  Public
export const logout = asyncHandler(async (req, res) => {
  const sessionId = getSessionId(req);
  if (sessionId) await endSession(sessionId);
  res.json({ success: true });
});

// @desc    Log out every other browser
// @route   POST /api/auth/logout-others
// @access  Private
export const logoutOthers = asyncHandler(async (req, res) => {
  const { deletedCount } = await endOtherSessions(req.user._id, req.sessionId);
  res.json({ success: true, data: { count: deletedCount } });
});

const confirmPassword = async (req, password) => {
  const user = await User.findById(req.user._id).select('+password');
  // Not a 401: the session itself is still fine.
  if (!(await checkPassword({ email: user?.email, ip: req.ip, user, password }))) {
    throw new AppError('Your current password is incorrect', 400);
  }
  return user;
};

const setPassword = async (user, password) => {
  user.password = password;
  await user.save();
  await cancelResets(user._id);
  const appUrl = getAppUrl();
  if (isMailConfigured() && appUrl) {
    runInBackground('Password change email', () =>
      sendPasswordChangedEmail(user.email, `${appUrl}/forgot-password`));
  }
};

// @desc    Email a link for choosing a new password
// @route   POST /api/auth/forgot-password
// @access  Public
export const forgotPassword = (req, res) => {
  const appUrl = getAppUrl();
  if (!isMailConfigured() || !appUrl) {
    Logger.error('Password reset needs SMTP_USER, SMTP_PASS and, outside Vercel, APP_URL');
    throw new AppError('Resetting your password by email is not available yet.', 503);
  }
  // Answered before looking the account up: neither the reply nor its timing
  // reveals whether it exists.
  runInBackground('Password reset email', () => requestReset(req.body.email, appUrl));
  res.json({ success: true });
};

// @desc    Choose a new password with an emailed link, and log out everywhere
// @route   POST /api/auth/reset-password
// @access  Public
export const resetPassword = asyncHandler(async (req, res) => {
  const user = await redeemReset(req.body.token);
  if (!user) {
    throw new AppError('This link has expired or was already used. Please request a new one.', 400);
  }
  await setPassword(user, req.body.password);
  await endAllSessions(user._id);
  // Whoever forgot the password has probably used up their attempts.
  await clearAttempts(user.email, req.ip);
  res.json({ success: true });
});

// @desc    Change the password and log out every other browser
// @route   PUT /api/auth/password
// @access  Private
export const changePassword = asyncHandler(async (req, res) => {
  const user = await confirmPassword(req, req.body.currentPassword);
  await setPassword(user, req.body.newPassword);
  await endOtherSessions(user._id, req.sessionId);
  res.json({ success: true });
});

// @desc    Delete the account and everything stored with it
// @route   DELETE /api/auth/account
// @access  Private
export const deleteAccount = asyncHandler(async (req, res) => {
  const user = await confirmPassword(req, req.body.password);
  // The user goes last, so that a failure halfway can be retried.
  await Diagnosis.deleteMany({ user: user._id });
  await cancelResets(user._id);
  await endAllSessions(user._id);
  await user.deleteOne();
  clearSessionCookie(req, res);
  res.json({ success: true });
});
