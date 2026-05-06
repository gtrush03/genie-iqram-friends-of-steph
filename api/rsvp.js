// POST /api/rsvp { name, plus_one, dietary }
const GIST_ID = process.env.GIST_ID;
const GIST_TOKEN = process.env.GIST_TOKEN;
const FILENAME = '_initial_rsvp.json';

async function loadGist() {
  const r = await fetch(`https://api.github.com/gists/${GIST_ID}`, {
    headers: { 'Authorization': `Bearer ${GIST_TOKEN}`, 'Accept': 'application/vnd.github+json', 'User-Agent': 'friends-of-steph' }
  });
  if (!r.ok) throw new Error('gist fetch failed: ' + r.status);
  const data = await r.json();
  const file = data.files[FILENAME];
  if (!file) return { venue: null, rsvps: [] };
  try { return JSON.parse(file.content); }
  catch { return { venue: null, rsvps: [] }; }
}

async function saveGist(state) {
  const body = JSON.stringify({
    files: { [FILENAME]: { content: JSON.stringify(state, null, 2) } }
  });
  const r = await fetch(`https://api.github.com/gists/${GIST_ID}`, {
    method: 'PATCH',
    headers: { 'Authorization': `Bearer ${GIST_TOKEN}`, 'Accept': 'application/vnd.github+json', 'Content-Type': 'application/json', 'User-Agent': 'friends-of-steph' },
    body
  });
  if (!r.ok) {
    const txt = await r.text();
    throw new Error('gist save failed: ' + r.status + ' ' + txt.slice(0, 200));
  }
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch { body = {}; }
  }
  const name = (body?.name || '').toString().trim().slice(0, 80);
  const plus_one = !!body?.plus_one;
  const dietary = (body?.dietary || '').toString().trim().slice(0, 200);
  if (!name) return res.status(400).json({ error: 'name is required' });

  try {
    const state = await loadGist();
    state.rsvps = state.rsvps || [];
    // Update existing or append
    const existing = state.rsvps.findIndex(r => (r.name || '').toLowerCase() === name.toLowerCase());
    const entry = { name, plus_one, dietary, ts: new Date().toISOString() };
    if (existing >= 0) state.rsvps[existing] = entry;
    else state.rsvps.push(entry);
    await saveGist(state);
    res.status(200).json({ ok: true, state });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
}
