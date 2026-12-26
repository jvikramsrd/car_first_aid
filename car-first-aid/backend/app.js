import express from 'express';
import helmet from 'helmet';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import morgan from 'morgan';
import aiDiagnoseRoutes from './routes/aiDiagnose.js';
import authRoutes from './routes/auth.js';
import diagnosisRoutes from './routes/diagnosisRoutes.js';
import mechanicsRoutes from './routes/mechanics.js';
import partsRoutes from './routes/parts.js';
import towingRoutes from './routes/towing.js';
import { isAIConfigured } from './services/aiService.js';
import { getMailStatus } from './services/mailer.js';
import { getDBStatus, requireDB } from './config/db.js';
import { notFound, errorHandler } from './middleware/errorMiddleware.js';

const app = express();

// One proxy (nginx or Vercel) sits in front of the API; without this every
// visitor would share a single rate-limit bucket.
app.set('trust proxy', 1);

// Query strings can hold a visitor's coordinates (mechanics nearby), so the
// logs get the path only.
morgan.token('url', (req) => (req.originalUrl || req.url).split('?')[0]);

if (process.env.NODE_ENV !== 'test') {
  app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));
}
app.use(helmet());
app.use(compression());

// Responses are personal; nothing on the way may store them.
app.use('/api', (req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

app.get('/api/health', async (req, res) => {
  const [database, email] = await Promise.all([getDBStatus(), getMailStatus()]);
  res.json({
    status: 'ok',
    uptime: process.uptime(),
    services: {
      database,
      email,
      ai: isAIConfigured() ? 'configured' : 'not configured (using built-in knowledge base)'
    }
  });
});

const limiter = (limit) =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: 'Too many requests, please try again later' }
  });

app.use('/api', limiter(300));
for (const path of [
  '/api/auth/login', '/api/auth/register', '/api/auth/forgot-password', '/api/auth/reset-password', '/api/ai-diagnose'
]) {
  app.use(path, limiter(30));
}

app.use(express.json({ limit: '10kb' }));

app.use('/api/ai-diagnose', aiDiagnoseRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/diagnosis', requireDB, diagnosisRoutes);
app.use('/api/mechanics', requireDB, mechanicsRoutes);
app.use('/api/parts', requireDB, partsRoutes);
app.use('/api/towing', requireDB, towingRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
