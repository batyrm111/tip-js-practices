import assert from 'node:assert/strict';
import test from 'node:test';
import { createLogger, requestLogger } from '../../src/logger.js';

test('logger пишет одну JSON-запись с обязательными полями', () => {
  const lines = [];
  createLogger({ sink: (line) => lines.push(line) })('info', 'hello', { userId: 7 });
  const row = JSON.parse(lines[0]);
  assert.equal(lines.length, 1);
  assert.equal(row.level, 'info');
  assert.equal(row.message, 'hello');
  assert.equal(row.userId, 7);
  assert.ok(row.timestamp);
});
test('logger отбрасывает события ниже настроенного уровня', () => {
  const lines = [];
  const logger = createLogger({ level: 'warn', sink: (line) => lines.push(line) });
  logger('info', 'skip'); logger('error', 'keep');
  assert.equal(lines.length, 1);
});
test('logger скрывает password, authorization, cookie и connectionString', () => {
  const lines = [];
  createLogger({ sink: (line) => lines.push(line) })('info', 'test', {
    password: 'p', authorization: 'a', cookie: 'c', connectionString: 'db',
  });
  const row = JSON.parse(lines[0]);
  for (const key of ['password', 'authorization', 'cookie', 'connectionString']) assert.equal(row[key], '[REDACTED]');
});
test('requestLogger возвращает X-Request-Id и фиксирует метод, путь, статус и durationMs', () => {
  const logs = [];
  const headers = {};
  const listeners = {};
  const req = { method: 'GET', path: '/tasks', get: () => undefined };
  const res = { statusCode: 200, set: (key, value) => { headers[key] = value; }, once: (key, fn) => { listeners[key] = fn; } };
  requestLogger({ logger: (...args) => logs.push(args), idFactory: () => 'req-1' })(req, res, () => {});
  assert.equal(headers['X-Request-Id'], 'req-1');
  listeners.finish();
  assert.equal(logs[0][2].method, 'GET');
  assert.equal(logs[0][2].path, '/tasks');
  assert.equal(logs[0][2].status, 200);
  assert.ok(logs[0][2].durationMs >= 0);
});
