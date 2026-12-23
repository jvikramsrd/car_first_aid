import express from 'express';
import { createMechanic, getMechanics, getNearbyMechanics } from '../controllers/mechanicsController.js';
import { admin, protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.route('/').get(getMechanics).post(protect, admin, createMechanic);
router.get('/nearby', getNearbyMechanics);

export default router;
