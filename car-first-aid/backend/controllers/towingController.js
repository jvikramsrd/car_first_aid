import asyncHandler from 'express-async-handler';
import TowingService from '../models/towingService.js';

// @desc    Get available towing services
// @route   GET /api/towing
// @access  Public
export const getTowingServices = asyncHandler(async (req, res) => {
  const services = await TowingService.find({ availability: true }).sort({ name: 1 });
  res.json({ success: true, count: services.length, data: services });
});

// @desc    Create a towing service
// @route   POST /api/towing
// @access  Private/Admin
export const createTowingService = asyncHandler(async (req, res) => {
  const { name, location, contact, availability, serviceAreas, rates } = req.body;
  const service = await TowingService.create({ name, location, contact, availability, serviceAreas, rates });
  res.status(201).json({ success: true, data: service });
});
