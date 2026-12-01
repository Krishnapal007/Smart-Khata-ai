import rateLimit from 'express-rate-limit';
import { config } from '../config/env.js';

const handler = (message) => (_req, res) =>
  res.status(429).json({ success: false, code: 'RATE_LIMITED', message });

export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: config.rateLimit.apiMax,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: () => config.isTest,
  handler: handler('Too many requests. Please slow down and try again shortly.'),
});

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: config.rateLimit.authMax,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: () => config.isTest,
  handler: handler('Too many attempts. Please wait a few minutes before trying again.'),
});

export const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: () => config.isTest,
  handler: handler('AI requests are limited. Please wait a minute and try again.'),
});
