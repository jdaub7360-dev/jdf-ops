// Unit checks for the Daily tab year outlook (month pace, growth so far, projected year).
const assert = require('assert');
const { eng } = require('../lib/engine');
const E = eng();
const dim = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const ly = [100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100].map((v, i) => v * 10 * (1 + (i % 3) * 0.1));
const z = () => Array(12).fill(null);
// mid year (May in progress, 10 days in), finished Jan to Apr at +10% on last year
const tot = z(), n = z();
for (let m = 0; m < 4; m++) { tot[m] = ly[m] * 1.1; n[m] = dim[m]; }
tot[4] = 500; n[4] = 10;
let o = E.salesOutlook({ tot, ly, n, dim, cur: 4 });
assert.strictEqual(o.basisN, 4);
assert.ok(Math.abs(o.g - 1.1) < 1e-9, 'growth is finished months over the same months last year');
assert.ok(Math.abs(o.cur.proj - 500 / 10 * 31) < 1e-9, 'month in progress runs at its daily pace');
assert.strictEqual(o.cur.basis, 'pace');
let want = 0; for (let m = 0; m < 4; m++) want += ly[m] * 1.1; want += 1550; for (let m = 5; m < 12; m++) want += ly[m] * 1.1;
assert.ok(Math.abs(o.year - want) < 1e-6, 'year is actual + pace + last year times growth');
assert.ok(Math.abs(o.yearPct - (want / ly.reduce((a, b) => a + b, 0) - 1) * 100) < 1e-9);
assert.deepStrictEqual(o.months.map(x => x.kind), ['actual', 'actual', 'actual', 'actual', 'prog', 'proj', 'proj', 'proj', 'proj', 'proj', 'proj', 'proj']);
// under a week of days: the month falls back to last year times growth, labeled
n[4] = 3; tot[4] = 150; o = E.salesOutlook({ tot, ly, n, dim, cur: 4 });
assert.strictEqual(o.cur.basis, 'ly'); assert.ok(Math.abs(o.cur.proj - ly[4] * 1.1) < 1e-9);
// fewer than three finished months: no growth rate, no projected year, never a guess
const t2 = z(), n2 = z(); t2[0] = 110; t2[1] = 110; n2[0] = 31; n2[1] = 28; t2[2] = 100; n2[2] = 12;
o = E.salesOutlook({ tot: t2, ly, n: n2, dim, cur: 2 });
assert.strictEqual(o.g, null); assert.strictEqual(o.year, null); assert.strictEqual(o.cur.basis, 'pace', 'the month pace itself still shows');
// a finished year is just actual against last year
const t3 = ly.map(v => v * 0.95); o = E.salesOutlook({ tot: t3, ly, n: dim, dim, cur: -1 });
assert.ok(o.yearFinal); assert.ok(Math.abs(o.yearPct + 5) < 1e-9);
// last year missing a month: no projected year
const ly2 = ly.slice(); ly2[9] = null; o = E.salesOutlook({ tot, ly: ly2, n, dim, cur: 4 });
assert.strictEqual(o.year, null);
// last three finished months trend
assert.ok(Math.abs(o.last3Pct - 10) < 1e-6);
// a finished month that is mostly blank (data lag) is projected, not counted, and stays out of the growth rate
const t4 = tot.slice(), m4 = z(); t4[3] = 400; m4[3] = 21; n[4] = 10; tot[4] = 500;
o = E.salesOutlook({ tot: t4, ly, n, dim, cur: 4, miss: m4 });
assert.deepStrictEqual(o.shortM, [3]); assert.strictEqual(o.basisN, 3); assert.ok(Math.abs(o.g - 1.1) < 1e-9);
assert.strictEqual(o.months[3].kind, 'proj'); assert.ok(Math.abs(o.months[3].v - ly[3] * 1.1) < 1e-9);
// one or two blank days (a holiday closing) still count as actual
m4[3] = 2; o = E.salesOutlook({ tot: t4, ly, n, dim, cur: 4, miss: m4 }); assert.deepStrictEqual(o.shortM, []); assert.strictEqual(o.months[3].kind, 'actual');
console.log('outlook ok');
