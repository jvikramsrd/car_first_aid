import asyncHandler from 'express-async-handler';
import User from '../models/user.js';
import { signToken } from '../config/auth.js';
import { AppError } from '../middleware/errorMiddleware.js';

const toPublicUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  createdAt: user.createdAt
});

// @desc    Auth user & get token
// @route   POST /api/auth/login
// @access  Public
export const authUser = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email });

  if (!user || !(await user.matchPassword(password))) {
    throw new AppError('Invalid email or password', 401);
  }

  res.json({ success: true, data: toPublicUser(user), token: signToken(user._id) });
});

// @desc    Register a new user. New accounts always get the "user" role.
// @route   POST /api/auth/register
// @access  Public
export const registerUser = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  let user;
  try {
    user = await User.create({ name, email, password });
  } catch (error) {
    if (error.code === 11000) throw new AppError('An account with this email already exists', 409);
    throw error;
  }

  res.status(201).json({ success: true, data: toPublicUser(user), token: signToken(user._id) });
});

// @desc    Get user profile
// @route   GET /api/auth/profile
// @access  Private
export const getUserProfile = (req, res) => {
  res.json({ success: true, data: toPublicUser(req.user) });
};
