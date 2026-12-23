import express from 'express';
import { generateAIDiagnosis } from '../controllers/aiDiagnoseController.js';
import { optionalAuth } from '../middleware/authMiddleware.js';
import { schemas, validateBody } from '../middleware/validate.js';

const router = express.Router();

router.post('/', validateBody(schemas.diagnose), optionalAuth, generateAIDiagnosis);

export default router;
