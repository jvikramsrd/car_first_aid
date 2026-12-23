import express from 'express';
import { getDiagnosis, getDiagnosisHistory } from '../controllers/diagnosisController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/history', protect, getDiagnosisHistory);
router.get('/:id', protect, getDiagnosis);

export default router;
