import asyncHandler from 'express-async-handler';
import Part from '../models/part.js';
import { AppError } from '../middleware/errorMiddleware.js';

// @desc    Get all parts
// @route   GET /api/parts
// @access  Public
export const getParts = asyncHandler(async (req, res) => {
  const parts = await Part.find().sort({ featured: -1, name: 1 });
  res.json({ success: true, count: parts.length, data: parts });
});

// @desc    Create a part
// @route   POST /api/parts
// @access  Private/Admin
export const createPart = asyncHandler(async (req, res) => {
  const { name, description, category, price, image, brand, compatibleCars, stock, featured } = req.body;
  const part = await Part.create({
    name, description, category, price, image, brand, compatibleCars, stock, featured
  });
  res.status(201).json({ success: true, data: part });
});

// @desc    Get single part by ID
// @route   GET /api/parts/:id
// @access  Public
export const getPartById = asyncHandler(async (req, res) => {
  const part = await Part.findById(req.params.id);
  if (!part) throw new AppError('Part not found', 404);
  res.json({ success: true, data: part });
});
