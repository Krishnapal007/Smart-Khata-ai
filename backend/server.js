import { createApp } from './app.js';
import { config } from './config/env.js';
import { connectDB } from './config/db.js';

async function start() {
  try {
    await connectDB();
    console.log('[db] MongoDB connected');
    const app = createApp();
    app.listen(config.port, () => {
      console.log(`[server] Smart Khata AI API listening on port ${config.port} (${config.env})`);
    });
  } catch (err) {
    console.error('[server] Failed to start:', err.message);
    process.exit(1);
  }
}

start();

process.on('unhandledRejection', (err) => {
  console.error('[unhandledRejection]', err);
});
