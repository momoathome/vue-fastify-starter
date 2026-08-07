import { buildApp } from './app.js';
import { loadEnv } from './config.js';
import { createDatabase, runMigrations } from './db/index.js';

const env = loadEnv();
const { db, close } = createDatabase(env.DATABASE_URL);

runMigrations(db);

const app = await buildApp({ env, db });
let shuttingDown = false;

async function shutdown(signal: NodeJS.Signals) {
  if (shuttingDown) return;
  shuttingDown = true;

  app.log.info({ signal }, 'Shutting down');

  try {
    await app.close();
    close();
    process.exitCode = 0;
  } catch (error) {
    app.log.error(error, 'Graceful shutdown failed');
    process.exitCode = 1;
  }
}

process.once('SIGINT', () => void shutdown('SIGINT'));
process.once('SIGTERM', () => void shutdown('SIGTERM'));

try {
  await app.listen({ port: env.PORT, host: env.HOST });
} catch (error) {
  app.log.error(error);
  close();
  process.exit(1);
}
