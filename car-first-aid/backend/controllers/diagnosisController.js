import asyncHandler from 'express-async-handler';
import Diagnosis from '../models/diagnosis.js';
import { AppError } from '../middleware/errorMiddleware.js';

// @desc    Get diagnosis history for the authenticated user
// @route   GET /api/diagnosis/history
// @access  Private
export const getDiagnosisHistory = asyncHandler(async (req, res) => {
  const diagnoses = await Diagnosis.find({ user: req.user._id }).sort({ createdAt: -1 }).select('-__v');
  res.json({ success: true, data: diagnoses });
});

// @desc    Get a single diagnosis
// @route   GET /api/diagnosis/:id
// @access  Private
export const getDiagnosis = asyncHandler(async (req, res) => {
  const diagnosis = await Diagnosis.findOne({ _id: req.params.id, user: req.user._id }).select('-__v');
  if (!diagnosis) throw new AppError('Diagnosis not found', 404);
  res.json({ success: true, data: diagnosis });
});
