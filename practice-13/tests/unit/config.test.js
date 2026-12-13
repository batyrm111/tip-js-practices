import assert from 'node:assert/strict';
import test from 'node:test';
import { readConfig } from '../../src/config.js';

test('readConfig читает полную корректную конфигурацию', () => {
  assert.deepEqual(readConfig({ API_PORT:'5513', DATABASE_URL:'postgresql://user:password@127.0.0.1:5432/test', ENABLE_DEBUG_RESET:'true' }), {
    port:5513, connectionString:'postgresql://user:password@127.0.0.1:5432/test', enableDebugReset:true,
  });
});
test('readConfig использует безопасные значения по умолчанию', () => {
  const config=readConfig({DATABASE_URL:'postgresql://example'});
  assert.equal(config.port,5505); assert.equal(config.enableDebugReset,false);
});
test('readConfig отклоняет отсутствие DATABASE_URL и строку из пробелов', () => {
  assert.throws(()=>readConfig({}),/DATABASE_URL/);
  assert.throws(()=>readConfig({DATABASE_URL:'   '}),/DATABASE_URL/);
});
test('readConfig отклоняет порт вне диапазона и нечисловой порт', () => {
  for (const port of ['abc','1023','65536','1.5','']) assert.throws(()=>readConfig({DATABASE_URL:'postgres://x',API_PORT:port}),/API_PORT/);
});
test('readConfig принимает только true или false для ENABLE_DEBUG_RESET', () => {
  for (const value of ['yes','1','TRUE','']) assert.throws(()=>readConfig({DATABASE_URL:'postgres://x',ENABLE_DEBUG_RESET:value}),/ENABLE_DEBUG_RESET/);
  assert.equal(readConfig({DATABASE_URL:'postgres://x',ENABLE_DEBUG_RESET:'false'}).enableDebugReset,false);
});
