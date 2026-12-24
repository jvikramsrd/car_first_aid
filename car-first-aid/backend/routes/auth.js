import express from 'express';
import {
  changePassword, deleteAccount, forgotPassword, getSession, login, logout, logoutOthers, register, resetPassword
} from '../controllers/authController.js';
import { requireDB } from '../config/db.js';
import { protect } from '../middleware/authMiddleware.js';
import { schemas, validateBody } from '../middleware/validate.js';
import { clearSessionCookie, getSessionId } from '../services/sessions.js';

const router = express.Router();

// Every page load asks this; guests are answered without the database.
router.get('/session', (req, res, next) => {
  if (getSessionId(req)) return next();
  res.json({ success: true, data: null });
}, requireDB, getSession);

// The cookie is dropped even if the database is down.
router.post('/logout', (req, res, next) => {
  clearSessionCookie(req, res);
  next();
}, requireDB, logout);

router.use(requireDB);
router.post('/register', validateBody(schemas.register), register);
router.post('/login', validateBody(schemas.login), login);
router.post('/forgot-password', validateBody(schemas.forgotPassword), forgotPassword);
router.post('/reset-password', validateBody(schemas.resetPassword), resetPassword);
router.post('/logout-others', protect, logoutOthers);
router.put('/password', protect, validateBody(schemas.changePassword), changePassword);
router.delete('/account', protect, validateBody(schemas.deleteAccount), deleteAccount);

export default router;
