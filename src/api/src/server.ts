import { buildApp } from './app.js';
import { closeDatabase } from './db/index.js';

const app = buildApp();
let shuttingDown = false;

async function shutdown(signal: NodeJS.Signals) {
  if (shuttingDown) return;
  shuttingDown = true;

  app.log.info({ signal }, 'Shutting down');

  try {
    await app.close();
    closeDatabase();
    process.exitCode = 0;
  } catch (error) {
    app.log.error(error, 'Graceful shutdown failed');
    process.exitCode = 1;
  }
}

process.once('SIGINT', () => void shutdown('SIGINT'));
process.once('SIGTERM', () => void shutdown('SIGTERM'));

try {
  await app.listen({
    port: Number(process.env.PORT ?? 3000),
    host: process.env.HOST ?? '0.0.0.0',
  });
} catch (error) {
  app.log.error(error);
  closeDatabase();
  process.exit(1);
}
