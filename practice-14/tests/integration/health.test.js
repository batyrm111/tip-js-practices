import assert from 'node:assert/strict';
import test from 'node:test';
import { createApp } from '../../src/app.js';
import { createFakeStore } from '../support/fake-store.js';
import { request, startServer } from '../support/http.js';

async function run(store, callback) {
  const api = await startServer(createApp({ store, version: '2.3.4' }));
  try { await callback(api.origin); } finally { await api.close(); }
}

test('GET /health/live отвечает 200 без обращения к PostgreSQL', async () => {
  const store = createFakeStore();
  store.ping = async () => { throw new Error('must not ping'); };
  await run(store, async (origin) => {
    const { response, body } = await request(origin, '/health/live');
    assert.equal(response.status, 200);
    assert.deepEqual(body, { data: { status: 'ok' } });
  });
});

test('GET /health/ready отвечает 200 и сообщает версию при доступной базе', async () => {
  await run(createFakeStore(), async (origin) => {
    const { response, body } = await request(origin, '/health/ready');
    assert.equal(response.status, 200);
    assert.deepEqual(body, { data: { status: 'ready', database: 'connected', version: '2.3.4' } });
  });
});

test('GET /health/ready отвечает 503 без внутренних деталей при отказе базы', async () => {
  const store = createFakeStore();
  store.ping = async () => { throw new Error('secret database error'); };
  await run(store, async (origin) => {
    const { response, body } = await request(origin, '/health/ready');
    assert.equal(response.status, 503);
    assert.equal(JSON.stringify(body).includes('secret'), false);
  });
});
