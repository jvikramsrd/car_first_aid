import asyncHandler from 'express-async-handler';
import Mechanic from '../models/mechanic.js';
import { AppError } from '../middleware/errorMiddleware.js';

const MAX_DISTANCE_M = 100_000;

// @desc    Get all mechanics
// @route   GET /api/mechanics
// @access  Public
export const getMechanics = asyncHandler(async (req, res) => {
  const mechanics = await Mechanic.find().sort({ rating: -1 });
  res.json({ success: true, count: mechanics.length, data: mechanics });
});

// @desc    Create new mechanic
// @route   POST /api/mechanics
// @access  Private/Admin
export const createMechanic = asyncHandler(async (req, res) => {
  const { name, location, specialization, contact, availability, rating, bio, services } = req.body;
  const mechanic = await Mechanic.create({
    name, location, specialization, contact, availability, rating, bio, services
  });
  res.status(201).json({ success: true, data: mechanic });
});

// @desc    Get nearby mechanics, nearest first
// @route   GET /api/mechanics/nearby?latitude=&longitude=&maxDistance=<metres>
// @access  Public
export const getNearbyMechanics = asyncHandler(async (req, res) => {
  const latitude = parseFloat(req.query.latitude);
  const longitude = parseFloat(req.query.longitude);
  const maxDistance = Math.min(parseInt(req.query.maxDistance, 10) || 10_000, MAX_DISTANCE_M);

  if (!(Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180)) {
    throw new AppError('Please provide a valid latitude and longitude', 400);
  }

  const mechanics = await Mechanic.find({
    location: {
      $near: {
        $geometry: { type: 'Point', coordinates: [longitude, latitude] },
        $maxDistance: maxDistance
      }
    }
  });

  res.json({ success: true, count: mechanics.length, data: mechanics });
});
