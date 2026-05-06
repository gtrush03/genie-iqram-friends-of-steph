// GET /api/state — returns { venue, rsvps }
const GIST_ID = process.env.GIST_ID;
const GIST_TOKEN = process.env.GIST_TOKEN;

async function loadGist() {
  const r = await fetch(`https://api.github.com/gists/${GIST_ID}`, {
    headers: {
      'Authorization': `Bearer ${GIST_TOKEN}`,
      'Accept': 'application/vnd.github+json',
      'User-Agent': 'friends-of-steph'
    }
  });
  if (!r.ok) throw new Error('gist fetch failed: ' + r.status);
  const data = await r.json();
  const file = data.files['_initial_rsvp.json'] || data.files['state.json'];
  if (!file) return { venue: null, rsvps: [] };
  try { return JSON.parse(file.content); }
  catch { return { venue: null, rsvps: [] }; }
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const state = await loadGist();
    res.status(200).json(state);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
}
