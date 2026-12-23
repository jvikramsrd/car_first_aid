import asyncHandler from 'express-async-handler';
import Diagnosis from '../models/diagnosis.js';
import { generateDiagnosis, isAIConfigured } from '../services/aiService.js';
import { generateLocalDiagnosis } from '../services/localDiagnosis.js';
import Logger from '../utils/logger.js';

// @desc    Diagnose a car problem, and save it for logged-in users
// @route   POST /api/ai-diagnose
// @access  Public
export const generateAIDiagnosis = asyncHandler(async (req, res) => {
  const { symptom, details, carDetails } = req.body;

  let result = null;
  if (isAIConfigured()) {
    try {
      result = { ...(await generateDiagnosis(req.body)), isAiGenerated: true };
    } catch (error) {
      Logger.error(`AI diagnosis failed, using the built-in knowledge base: ${error.message}`);
    }
  }
  result ??= { ...generateLocalDiagnosis(symptom, details, carDetails), isAiGenerated: false };

  const diagnosis = { symptom, details, carDetails, ...result };

  let saved = false;
  if (req.user) {
    try {
      const doc = await Diagnosis.create({ ...diagnosis, user: req.user._id });
      diagnosis._id = doc._id;
      saved = true;
    } catch (error) {
      Logger.error(`Could not save the diagnosis: ${error.message}`);
    }
  }

  res.json({ success: true, data: { ...diagnosis, saved } });
});
