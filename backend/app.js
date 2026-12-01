import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';
import path from 'node:path';
import { config } from './config/env.js';
import { sanitizeInput } from './middleware/sanitize.js';
import { apiLimiter } from './middleware/rateLimiters.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';
import { uploadRoot } from './middleware/upload.js';
import routes from './routes/index.js';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(
    cors({
      origin(origin, cb) {
        // Requests such as curl/Postman have no Origin header.
        if (!origin) return cb(null, true);

        // Vite may run on localhost or 127.0.0.1 (5173 by default).
        // In local development, also allow a `null` origin, which is what
        // browsers commonly send when the React app is opened directly via
        // a file:// URL. Production remains restricted to CLIENT_URL.
        const isLocalDevOrigin =
          !config.isProd &&
          (origin === 'null' ||
            /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin));

        if (config.clientUrls.includes(origin) || isLocalDevOrigin) {
          return cb(null, true);
        }

        cb(new Error('Not allowed by CORS'));
      },
      credentials: true,
    })
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));
  if (!config.isTest) app.use(morgan(config.isProd ? 'combined' : 'dev'));
  app.use(sanitizeInput);
  app.use('/api', apiLimiter);

  app.use('/uploads', express.static(uploadRoot, { maxAge: '7d' }));

  app.get('/api/health', (_req, res) => res.json({ success: true, message: 'Smart Khata AI API is running', env: config.env }));
  app.use('/api', routes);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
