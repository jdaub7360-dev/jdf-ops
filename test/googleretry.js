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
  // grouped reads: three ranges of one workbook are one Google call, a blocked sheet reports its own error
  let b = 0;
  g._useClients({ sheets: { spreadsheets: { values: { batchGet: async ({ ranges }) => { b++; return { data: { valueRanges: ranges.map((r) => ({ range: r, values: [[r]] })) } }; } } } } });
  const m = await g.getMany([{ id: ID, range: 'A!A1:B2' }, { id: ID, range: 'B!A1:B2' }, { id: ID, range: 'A!A1:B2' }, { id: 'not-allowed', range: 'A!A1' }, { id: ID, range: 'bad;range' }]);
  assert.strictEqual(b, 1, 'one Google call for the workbook');
  assert.deepStrictEqual(m.slice(0, 3).map((x) => x.values[0][0]), ['A!A1:B2', 'B!A1:B2', 'A!A1:B2']);
  assert.strictEqual(m[3].code, 'blocked_by_policy');
  assert.strictEqual(m[4].ok, false);
  await g.getMany([{ id: ID, range: 'A!A1:B2' }]);
  assert.strictEqual(b, 1, 'a second ask within 20 seconds is served from the cache');
  // one missing tab does not take the others down
  let singles = 0;
  g._useClients({ sheets: { spreadsheets: { values: {
    batchGet: async () => { throw Object.assign(new Error('Unable to parse range'), { code: 400 }); },
    get: async ({ range }) => { singles++; if (range.startsWith('Gone')) throw Object.assign(new Error('Unable to parse range'), { code: 400 }); return { data: { range, values: [['ok']] } }; } } } } });
  const f = await g.getMany([{ id: ID, range: 'Here!A1:B2' }, { id: ID, range: 'Gone!A1:B2' }]);
  assert.strictEqual(f[0].ok, true);
  assert.strictEqual(f[1].ok, false);
  assert.strictEqual(singles, 2, 'falls back to one read per range');
  console.log('google retry ok');
})();
