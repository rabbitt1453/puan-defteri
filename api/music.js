// MusicBrainz arar, ListenBrainz dinlenme sayısıyla popülerliğe göre sıralar.
const UA = { 'User-Agent': 'PuanDefteri/1.0 (https://puan-defteri.vercel.app)' };
const get = async (url, opt = {}) => {
  const r = await fetch(url, { ...opt, headers: { ...UA, ...opt.headers } });
  if (!r.ok) throw new Error(r.status);
  return r.json();
};
const norm = s => String(s).toLocaleLowerCase('en').replace(/^the\s+/, '').replace(/[^\p{L}\p{N}]/gu, '');
const caa = m => m ? `https://coverartarchive.org/release/${m}/front-250` : null;

module.exports = async (req, res) => {
  const q = String(req.query.q || '').slice(0, 80).replace(/[+\-!(){}\[\]^"~*?:\\\/&|']/g, ' ').toLowerCase().trim();
  const album = req.query.type === 'album';
  if (!q) return res.json([]);
  const kind = album ? 'release-group' : 'recording';
  const field = album ? 'releasegroup' : 'recording';
  try {
    // Her kelime şarkı adında ya da sanatçı adında geçmeli.
    const query = q.split(/\s+/).map(w => `(${field}:${w} OR artist:${w})`).join(' AND ');
    const data = await get(`https://musicbrainz.org/ws/2/${kind}?fmt=json&limit=100&query=${encodeURIComponent(query)}`);
    const found = data[`${kind}s`] || [];
    const make = (id, title, creator, year, poster) => ({
      id: `mb-${album ? 'album' : 'song'}-${id}`, type: album ? 'Albüm' : 'Şarkı',
      title: String(title).slice(0, 200), creator: String(creator).slice(0, 100), year, poster
    });
    let out;
    // Yalnızca sanatçı adı yazıldıysa o sanatçının en çok dinlenenleri.
    const artist = !album && found.flatMap(x => x['artist-credit'] || []).find(a => norm(a.name) === norm(q));
    if (artist) {
      const top = await get(`https://api.listenbrainz.org/1/popularity/top-recordings-for-artist/${artist.artist.id}`).catch(() => []);
      out = top.map(x => ({ ...make(x.recording_mbid, x.recording_name, x.artist_name, '', caa(x.caa_release_mbid || x.release_mbid)), alts: [caa(x.release_mbid)].filter(Boolean) }));
    }
    if (!out?.length) {
      const counts = {};
      const pop = await get(`https://api.listenbrainz.org/1/popularity/${kind}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ [`${album ? 'release_group' : 'recording'}_mbids`]: found.map(x => x.id) })
      }).catch(() => []);
      for (const p of pop) counts[p.recording_mbid || p.release_group_mbid] = p.total_listen_count || 0;
      out = found.sort((a, b) => (counts[b.id] || 0) - (counts[a.id] || 0)).map(x => {
        // Önce resmî stüdyo albümü, sonra diğer yayınlar.
        const puan = r => (r.status === 'Official' ? 4 : 0) + (r['release-group']?.['primary-type'] === 'Album' ? 2 : 0) + (r['release-group']?.['secondary-types'] ? 0 : 8);
        const releases = (x.releases || []).filter(r => !r['release-group']?.['secondary-types']?.includes('DJ-mix')).sort((a, b) => puan(b) - puan(a));
        const release = releases[0];
        const covers = [...new Set((album ? [x.id] : releases.map(r => r['release-group']?.id)).filter(Boolean))]
          .slice(0, 5).map(g => `https://coverartarchive.org/release-group/${g}/front-250`);
        const creator = (x['artist-credit'] || []).map(a => a.name + (a.joinphrase || '')).join('');
        return { ...make(x.id, x.title, creator, (x['first-release-date'] || release?.date || '').slice(0, 4), covers[0] || null), alts: covers.slice(1) };
      });
    }
    const seen = new Set();
    out = out.filter(x => { const k = norm(x.title) + '|' + norm(x.creator); return !seen.has(k) && seen.add(k); }).slice(0, 30);
    res.setHeader('Cache-Control', 's-maxage=86400');
    res.json(out);
  } catch { res.status(502).json({ error: 'MusicBrainz yanıt vermedi' }); }
};
