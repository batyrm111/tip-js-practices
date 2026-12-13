export function createShutdown({ server, pool, logger = () => {}, timeoutMs = 5000 } = {}) {
  let shutdownPromise;
  return (signal = 'SIGTERM') => {
    if (shutdownPromise) return shutdownPromise;
    shutdownPromise = (async () => {
      logger('info', 'shutdown_started', { signal });
      const closeServer = server ? new Promise((resolve, reject) => {
        server.close((error) => error ? reject(error) : resolve());
      }) : Promise.resolve();
      let timeout;
      try {
        await Promise.race([closeServer, new Promise((_, reject) => {
          timeout = setTimeout(() => reject(new Error('Таймаут завершения HTTP-сервера.')), timeoutMs);
        })]);
      } finally { clearTimeout(timeout); }
      if (pool) await pool.end();
      logger('info', 'shutdown_completed', { signal });
    })();
    return shutdownPromise;
  };
}
