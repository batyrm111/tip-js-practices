import { Router } from 'express';

export function createHealthRouter({ store, version = '1.0.0' } = {}) {
  if (!store) throw new TypeError('Для health router требуется store.');
  const router = Router();
  router.get('/live', (req, res) => res.json({ data: { status: 'ok' } }));
  router.get('/ready', async (req, res) => {
    try {
      if (!(await store.ping())) throw new Error('database unavailable');
      res.json({ data: { status: 'ready', database: 'connected', version } });
    } catch {
      res.status(503).json({ error: { code: 'NOT_READY', message: 'Сервис временно не готов.' } });
    }
  });
  return router;
}
