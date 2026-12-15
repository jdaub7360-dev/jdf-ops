// Reads the JDF sheets with a Google service account. Only the sheets listed here can be read,
// so the service account can never be used as a general purpose proxy.
const ALLOWED = new Set([
  '1WTbr7-glp5qvUaic9Rmlg8BsB1XbP1FbqHffaIDMf6g', // Monthly Sales Report
  '1j9Aep9pRCy-Os80DMD3zWnKCOpV3YVeakJuol9EqOE4', // Monthly LvsS Report
  '18lcS1wZobeEVDsP4sumjXqhn298XzpsGuhXShoAKcxM', // Sysco / Daily Numbers Log
  '1yXfOsp9E6Qaiwq02LfobMQRZqEGBzktxJM_zHQmzFjc', // Daily Tip Count
  '1PBd6rouiKWmcOYpfXfsGhzpYqXcL_d5120e2UN19dAA', // Enhancer Order / Inventory
  '1xqF-jZuhJUeitAZFKvudqB_2SqIFDO7vBU4KgBHRfg8', // Cookie Order / Inventory
  '1K2aGrtoBq_x2dTrzw3isz9fZ2ygDU16zGLZ2Y2jrDts', // PAR Ashland
  '10j2P0GsB3f-gUgjSYHzkjo4op2Ui9LZHHJhT8hULOh4', // PAR Wadsworth
  '1SGH3hq1KgAItnEksO7AiH0GrkYKVFUbtcH-9zrvYqPg', // PAR Massillon
  '1xjQEsUhP2Y-R_Xl0S5S3NCg_jF6KN5-d6yoqA4HJsek', // Pulp Employee Roster & Pay (added by the owner 2026-11-13, shown in All data only)
]);
const RANGE_OK = /^[\w '&\-!:$.,()]{1,120}$/;

let clients = null;
function parseKey(raw) {
  let t = String(raw || '').trim();
  const fail = () => Object.assign(new Error(`The Google key saved in Vercel is not valid JSON (${t.length} characters, starts with "${t.slice(0, 1)}"). Open the downloaded key file in a plain text editor, copy everything from the first { to the last }, and paste it again as the value of GOOGLE_SERVICE_ACCOUNT_JSON, then redeploy.`), { code: 'tool_error', config: true });
  if (!t) throw Object.assign(new Error('GOOGLE_SERVICE_ACCOUNT_JSON is not set in Vercel. Add it and redeploy.'), { code: 'tool_error', config: true });
  // tolerate a value wrapped in quotes, or base64 encoded
  if ((t[0] === '"' && t.endsWith('"')) || (t[0] === "'" && t.endsWith("'"))) t = t.slice(1, -1).trim();
  if (t[0] !== '{') { try { const d = Buffer.from(t, 'base64').toString('utf8').trim(); if (d[0] === '{') t = d; } catch (e) { /* not base64 */ } }
  let creds;
  try { creds = JSON.parse(t); } catch (e) { try { creds = JSON.parse(t.replace(/\\"/g, '"')); } catch (e2) { throw fail(); } }
  if (typeof creds === 'string') { try { creds = JSON.parse(creds); } catch (e) { throw fail(); } }
  if (!creds || !creds.client_email || !creds.private_key) throw Object.assign(new Error('The Google key in Vercel is missing client_email or private_key. Paste the whole key file again.'), { code: 'tool_error', config: true });
  if (typeof creds.private_key === 'string') creds.private_key = creds.private_key.replace(/\\n/g, '\n');
  return creds;
}
function getClients() {
  if (clients) return clients;
  const { google } = require('googleapis');
  const auth = new google.auth.GoogleAuth({
    credentials: parseKey(process.env.GOOGLE_SERVICE_ACCOUNT_JSON),
    scopes: ['https://www.googleapis.com/auth/spreadsheets.readonly', 'https://www.googleapis.com/auth/drive.metadata.readonly'],
  });
  clients = { sheets: google.sheets({ version: 'v4', auth }), drive: google.drive({ version: 'v3', auth }) };
  return clients;
}

const TTL = 20000;
const cache = new Map(); // short in memory cache so two viewers polling do not double the Google calls
// The cache holds the pending call too, so a burst of identical reads (a page load, a refresh) becomes one Google call.
function cached(key, ttl, fn) {
  const hit = cache.get(key);
  if (hit && hit.t > Date.now() - ttl) return hit.p;
  const p = fn();
  const entry = { t: Date.now(), p };
  cache.set(key, entry);
  p.catch(() => { if (cache.get(key) === entry) cache.delete(key); }); // a failure is never kept
  if (cache.size > 400) cache.delete(cache.keys().next().value);
  return p;
}
// Google limits Sheets reads per minute, and a page load asks for about thirty ranges at once. A rate limit or a Google hiccup is retried twice with a short wait before it is reported.
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const retryable = (e) => [429, 500, 502, 503, 504].includes(Number(e && (e.code || (e.response && e.response.status))));
async function withRetry(fn) {
  let wait = 900;
  for (let i = 0; ; i++) {
    try { return await fn(); } catch (e) {
      if (i >= 2 || !retryable(e)) throw e;
      await sleep(wait + Math.random() * 500); wait *= 2;
    }
  }
}
function mapError(e) {
  if (e && e.config) return e;
  const status = e && (e.code || (e.response && e.response.status));
  if (status === 403 || status === 404) return Object.assign(new Error('Google refused this range. The sheet may not be shared with the dashboard service account.'), { code: 'tool_error' });
  if (status === 429) return Object.assign(new Error('Google is rate limiting reads. It will retry.'), { code: 'tool_error' });
  return Object.assign(new Error(e && e.message ? e.message : 'Google read failed'), { code: 'tool_error' });
}
async function getValues(id, range) {
  if (!ALLOWED.has(id)) throw Object.assign(new Error('Sheet not allowed'), { code: 'blocked_by_policy' });
  if (!RANGE_OK.test(range || '')) throw Object.assign(new Error('Bad range'), { code: 'tool_error' });
  return cached('v|' + id + '|' + range, TTL, async () => {
    try {
      const r = await withRetry(() => getClients().sheets.spreadsheets.values.get({ spreadsheetId: id, range, majorDimension: 'ROWS' }));
      return { range: r.data.range, values: r.data.values || [] };
    } catch (e) { throw mapError(e); }
  });
}
// One Google call for many ranges of one workbook. A page load asks for about thirty ranges across seven workbooks, so grouping them turns thirty calls into seven.
async function batchGet(id, ranges) {
  const r = await withRetry(() => getClients().sheets.spreadsheets.values.batchGet({ spreadsheetId: id, ranges, majorDimension: 'ROWS' }));
  const vr = r.data.valueRanges || [];
  if (vr.length !== ranges.length) throw Object.assign(new Error('Google returned a different number of ranges'), { code: 'tool_error' });
  return vr.map((v) => ({ range: v.range, values: v.values || [] }));
}
const okItem = (v) => ({ ok: true, range: v.range, values: v.values });
const errItem = (e) => ({ ok: false, code: (e && e.code) || 'tool_error', message: (e && e.message) || 'Google read failed' });
// Reads many ranges at once, each one checked against the allowlist. One bad range never fails the others: if a grouped read is refused (a tab that does not exist yet, say) its ranges are read one by one so only the missing one reports an error.
function getMany(items) {
  const groups = new Map(), out = items.map(() => null);
  items.forEach((it, i) => {
    const id = String((it && it.id) || ''), range = String((it && it.range) || '');
    if (!ALLOWED.has(id)) { out[i] = Promise.resolve({ ok: false, code: 'blocked_by_policy', message: 'Sheet not allowed' }); return; }
    if (!RANGE_OK.test(range)) { out[i] = Promise.resolve({ ok: false, code: 'tool_error', message: 'Bad range' }); return; }
    const hit = cache.get('v|' + id + '|' + range);
    if (hit && hit.t > Date.now() - TTL) { out[i] = hit.p.then(okItem, errItem); return; }
    if (!groups.has(id)) groups.set(id, new Map());
    const g = groups.get(id);
    if (!g.has(range)) g.set(range, []);
    g.get(range).push(i);
  });
  groups.forEach((byRange, id) => {
    const ranges = [...byRange.keys()];
    const bp = module.exports.batchGet(id, ranges).catch(() => null);
    ranges.forEach((range, k) => {
      const one = bp.then(async (arr) => {
        if (arr) { const v = arr[k]; cache.set('v|' + id + '|' + range, { t: Date.now(), p: Promise.resolve(v) }); return okItem(v); }
        try { return okItem(await module.exports.getValues(id, range)); } catch (e) { return errItem(e); }
      });
      byRange.get(range).forEach((i) => { out[i] = one; });
    });
  });
  return Promise.all(out);
}
async function getMeta(id) {
  if (!ALLOWED.has(id)) throw Object.assign(new Error('Sheet not allowed'), { code: 'blocked_by_policy' });
  return cached('m|' + id, 30000, async () => {
    try {
      const r = await withRetry(() => getClients().drive.files.get({ fileId: id, fields: 'id,name,modifiedTime', supportsAllDrives: true }));
      return { id: r.data.id, name: r.data.name, modifiedTime: r.data.modifiedTime };
    } catch (e) { throw mapError(e); }
  });
}
module.exports = { getValues, getMany, batchGet, getMeta, ALLOWED, parseKey, _useClients: (c) => { clients = c; cache.clear(); } }; // _useClients is for test/googleretry.js only
