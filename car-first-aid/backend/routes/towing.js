import express from 'express';
import { createTowingService, getTowingServices } from '../controllers/towingController.js';
import { admin, protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.route('/').get(getTowingServices).post(protect, admin, createTowingService);

export default router;
