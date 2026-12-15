const { isAuthed } = require('../lib/auth');
const { getMany } = require('../lib/google');
// Reads several sheet ranges in one request. Same allowlist and range checks as api/sheets, applied to every item.
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'private, no-store');
  if (!isAuthed(req)) { res.status(401).json({ code: 'unauthorized', message: 'Signed out' }); return; }
  const items = req.body && req.body.items;
  if (!Array.isArray(items) || !items.length || items.length > 60) { res.status(400).json({ code: 'tool_error', message: 'Send between 1 and 60 ranges' }); return; }
  try { res.status(200).json({ results: await getMany(items) }); }
  catch (e) { res.status(502).json({ code: e.code || 'tool_error', message: e.message }); }
};
