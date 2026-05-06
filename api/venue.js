// POST /api/venue { name, address, lat, lng, place_id, by, passcode? }
const GIST_ID = process.env.GIST_ID;
const GIST_TOKEN = process.env.GIST_TOKEN;
const STEPH_PASSCODE = process.env.STEPH_PASSCODE || 'thirteen';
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
  const r = await fetch(`https://api.github.com/gists/${GIST_ID}`, {
    method: 'PATCH',
    headers: { 'Authorization': `Bearer ${GIST_TOKEN}`, 'Accept': 'application/vnd.github+json', 'Content-Type': 'application/json', 'User-Agent': 'friends-of-steph' },
    body: JSON.stringify({ files: { [FILENAME]: { content: JSON.stringify(state, null, 2) } } })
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
  const passcode = (body?.passcode || '').toString().trim();
  if (passcode !== STEPH_PASSCODE) {
    return res.status(403).json({ error: 'only steph picks the spot. wrong passcode.' });
  }
  const venue = {
    name: (body?.name || '').toString().slice(0, 200),
    address: (body?.address || '').toString().slice(0, 300),
    lat: typeof body?.lat === 'number' ? body.lat : null,
    lng: typeof body?.lng === 'number' ? body.lng : null,
    place_id: (body?.place_id || '').toString().slice(0, 200),
    locked: !!body?.locked,
    by: 'steph',
    ts: new Date().toISOString()
  };
  if (!venue.name && !venue.address) return res.status(400).json({ error: 'venue name or address required' });

  try {
    const state = await loadGist();
    state.venue = venue;
    await saveGist(state);
    res.status(200).json({ ok: true, venue });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
}
