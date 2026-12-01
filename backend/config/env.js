import dotenv from 'dotenv';
dotenv.config();

const isTest = process.env.NODE_ENV === 'test';
const isProd = process.env.NODE_ENV === 'production';

if (isTest && !process.env.JWT_SECRET) {
  process.env.JWT_SECRET = 'test-only-secret-not-for-production-use';
}

const required = ['MONGO_URI', 'JWT_SECRET'];
const missing = required.filter((k) => !process.env[k] && !(isTest && k === 'MONGO_URI'));
if (missing.length) {
  // Fail fast with a clear message instead of a confusing runtime error later.
  console.error(`\n[config] Missing required environment variables: ${missing.join(', ')}`);
  console.error('[config] Copy server/.env.example to server/.env and fill in the values.\n');
  process.exit(1);
}
if (process.env.JWT_SECRET.length < 16) {
  console.error('[config] JWT_SECRET must be at least 16 characters long.');
  process.exit(1);
}
if (isProd && /change-me|placeholder/i.test(process.env.JWT_SECRET)) {
  console.error('[config] Refusing to start in production with a placeholder JWT_SECRET.');
  process.exit(1);
}

const list = (v) => (v || '').split(',').map((s) => s.trim()).filter(Boolean);

export const config = {
  env: process.env.NODE_ENV || 'development',
  isProd,
  isTest,
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGO_URI,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1d',
  jwtRememberExpiresIn: process.env.JWT_REMEMBER_EXPIRES_IN || '30d',
  clientUrls: list(process.env.CLIENT_URL || 'http://localhost:5173'),
  ai: {
    apiKey: process.env.AI_API_KEY || '',
    model: process.env.AI_MODEL || '',
    provider: (process.env.AI_PROVIDER || 'anthropic').toLowerCase(), // anthropic | openai
    baseUrl: process.env.AI_BASE_URL || '',
    timeoutMs: Number(process.env.AI_TIMEOUT_MS) || 20000,
  },
  timezone: 'Asia/Kolkata',
  bcryptRounds: isTest ? 4 : 12,
  uploadDir: process.env.UPLOAD_DIR || 'uploads',
  rateLimit: {
    // Auth endpoints are limited much more aggressively than the general API.
    authMax: Number(process.env.AUTH_RATE_LIMIT_MAX) || 20,
    apiMax: Number(process.env.API_RATE_LIMIT_MAX) || 600,
  },
};
