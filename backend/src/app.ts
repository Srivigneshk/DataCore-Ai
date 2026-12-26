import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env.js';
import authRoutes from './routes/auth.js';
import hardwareRoutes from './routes/hardware.js';
import requirementsRoutes from './routes/requirements.js';
import recommendationsRoutes from './routes/recommendations.js';
import calculatorRoutes from './routes/calculator.js';
import consultantRoutes from './routes/consultant.js';
import adminRoutes from './routes/admin.js';

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: env.CORS_ORIGIN === '*' ? true : env.CORS_ORIGIN.split(',').map((o) => o.trim()),
      credentials: true,
    })
  );
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'DATACORE AI Backend',
      version: '1.0.0',
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/hardware', hardwareRoutes);
  app.use('/api/requirements', requirementsRoutes);
  app.use('/api/recommendations', recommendationsRoutes);
  app.use('/api/calculator', calculatorRoutes);
  app.use('/api/consultant', consultantRoutes);
  app.use('/api/admin', adminRoutes);

  app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error('[DATACORE ERROR]', err);
    const status = err.statusCode || 500;
    res.status(status).json({
      error: err.message || 'Internal server error',
    });
  });

  return app;
}
