import express from 'express';
import { authUser, getUserProfile, registerUser } from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';
import { schemas, validateBody } from '../middleware/validate.js';

const router = express.Router();

router.post('/register', validateBody(schemas.register), registerUser);
router.post('/login', validateBody(schemas.login), authUser);
router.get('/profile', protect, getUserProfile);

export default router;
