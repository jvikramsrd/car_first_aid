import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import morgan from 'morgan';
import mongoose from 'mongoose';
import aiDiagnoseRoutes from './routes/aiDiagnose.js';
import authRoutes from './routes/auth.js';
import diagnosisRoutes from './routes/diagnosisRoutes.js';
import mechanicsRoutes from './routes/mechanics.js';
import partsRoutes from './routes/parts.js';
import towingRoutes from './routes/towing.js';
import { isAIConfigured } from './services/aiService.js';
import { requireDB } from './config/db.js';
import { notFound, errorHandler } from './middleware/errorMiddleware.js';

const app = express();

// One proxy (nginx or Vercel) sits in front of the API; without this every
// visitor would share a single rate-limit bucket.
app.set('trust proxy', 1);

if (process.env.NODE_ENV !== 'test') {
  app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));
}
app.use(helmet());
app.use(compression());

// The frontend is served from the same origin. Set CORS_ORIGIN (comma
// separated) only if it is hosted elsewhere.
const origins = (process.env.CORS_ORIGIN || '').split(',').map((o) => o.trim()).filter(Boolean);
app.use(cors({ origin: origins.length > 0 ? origins : false }));

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    uptime: process.uptime(),
    services: {
      database: !process.env.MONGODB_URI
        ? 'not configured'
        : mongoose.connection.readyState === 1 ? 'connected' : 'not connected',
      accounts: process.env.JWT_SECRET ? 'configured' : 'not configured',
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
app.use(['/api/auth/login', '/api/auth/register', '/api/ai-diagnose'], limiter(30));

app.use(express.json({ limit: '10kb' }));

app.use('/api/ai-diagnose', aiDiagnoseRoutes);
app.use('/api/auth', requireDB, authRoutes);
app.use('/api/diagnosis', requireDB, diagnosisRoutes);
app.use('/api/mechanics', requireDB, mechanicsRoutes);
app.use('/api/parts', requireDB, partsRoutes);
app.use('/api/towing', requireDB, towingRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
