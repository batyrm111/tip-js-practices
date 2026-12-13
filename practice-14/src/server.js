import { createApp } from './app.js';
import { readConfig } from './config.js';
import { createPool } from './db.js';
import { createPostgresStore } from './store.js';
import { createLogger } from './logger.js';
import { createShutdown } from './lifecycle.js';

let pool;
let server;
let shutdown;

try {
  const config = readConfig();
  const logger = createLogger({ level: config.logLevel, version: config.releaseVersion });
  pool = createPool(config.connectionString);
  const store = createPostgresStore(pool);
  await store.ping();
  server = createApp({ store, enableDebugReset: config.enableDebugReset, version: config.releaseVersion, logger }).listen(
    config.port, config.host, () => logger('info', 'server_started', { host: config.host, port: config.port }),
  );
  shutdown = createShutdown({ server, pool, logger });
  server.on('error', (error) => {
    logger('error', 'server_error', { code: error.code, message: error.message });
    process.exitCode = 1;
  });
  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.once(signal, () => shutdown(signal).then(() => process.exit(0)).catch((error) => {
      logger('error', 'shutdown_failed', { message: error.message });
      process.exit(1);
    }));
  }
} catch (error) {
  console.error(`API не запущен: ${error.message}`);
  if (pool) await pool.end().catch(() => {});
  process.exitCode = 1;
}
