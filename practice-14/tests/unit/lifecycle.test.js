import assert from 'node:assert/strict';
import test from 'node:test';
import { createShutdown } from '../../src/lifecycle.js';

test('shutdown прекращает приём запросов, закрывает pool и пишет итоговый лог', async () => {
  const calls = [];
  const shutdown = createShutdown({
    server: { close: (cb) => { calls.push('server'); cb(); } },
    pool: { end: async () => calls.push('pool') },
    logger: (_level, message) => calls.push(message),
  });
  await shutdown('SIGINT');
  assert.deepEqual(calls, ['shutdown_started', 'server', 'pool', 'shutdown_completed']);
});
test('повторный shutdown возвращает тот же promise и не закрывает ресурсы дважды', async () => {
  let count = 0;
  const shutdown = createShutdown({ pool: { end: async () => count++ } });
  const first = shutdown(); const second = shutdown();
  assert.equal(first, second);
  await first;
  assert.equal(count, 1);
});
test('shutdown завершается ошибкой после ограниченного таймаута', async () => {
  const shutdown = createShutdown({ server: { close: () => {} }, timeoutMs: 10 });
  await assert.rejects(shutdown(), /Таймаут/);
});
