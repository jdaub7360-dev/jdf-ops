// Checks that a Google rate limit is retried, a burst of identical reads is one call, and a failure is not cached.
const assert = require('assert');
const g = require('../lib/google');
const ID = [...g.ALLOWED][0];
(async () => {
  let calls = 0, fail = 2;
  g._useClients({ sheets: { spreadsheets: { values: { get: async () => { calls++; await new Promise((r) => setTimeout(r, 20)); if (fail-- > 0) throw Object.assign(new Error('quota'), { code: 429 }); return { data: { range: 'A1', values: [['ok']] } }; } } } } });
  const r = await Promise.all([g.getValues(ID, 'Tab!A1:B2'), g.getValues(ID, 'Tab!A1:B2'), g.getValues(ID, 'Tab!A1:B2')]);
  assert.strictEqual(r[0].values[0][0], 'ok', 'two rate limits then success');
  assert.strictEqual(calls, 3, 'three viewers asking at once share one retried call');
  // a permanent refusal is not retried and not kept
  let c2 = 0;
  g._useClients({ sheets: { spreadsheets: { values: { get: async () => { c2++; throw Object.assign(new Error('nope'), { code: 404 }); } } } } });
  await assert.rejects(() => g.getValues(ID, 'Missing!A1:B2'), /refused/);
  assert.strictEqual(c2, 1, 'a 404 is not retried');
  await assert.rejects(() => g.getValues(ID, 'Missing!A1:B2'));
  assert.strictEqual(c2, 2, 'a failure is not cached');
  console.log('google retry ok');
})();
