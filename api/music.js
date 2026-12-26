// MusicBrainz araması: anahtar gerekmez, saniyede 1 istek sınırı ve User-Agent şartı vardır.
module.exports = async (req, res) => {
  const q = String(req.query.q || '').slice(0, 80).replace(/[+\-!(){}\[\]^"~*?:\\\/&|]/g, ' ').trim();
  const album = req.query.type === 'album';
  if (!q) return res.json([]);
  try {
    const r = await fetch(`https://musicbrainz.org/ws/2/${album ? 'release-group' : 'recording'}?fmt=json&limit=24&query=${encodeURIComponent(q)}`,
      { headers: { 'User-Agent': 'PuanDefteri/1.0 (https://puan-defteri.vercel.app)' } });
    if (!r.ok) throw new Error(r.status);
    const data = await r.json();
    const seen = new Set();
    const out = [];
    for (const x of data[album ? 'release-groups' : 'recordings'] || []) {
      const creator = (x['artist-credit'] || []).map(a => a.name + (a.joinphrase || '')).join('').slice(0, 100);
      const k = (x.title + '|' + creator).toLowerCase();
      if (seen.has(k)) continue;
      seen.add(k);
      const release = x.releases?.[0];
      const group = album ? x.id : release?.['release-group']?.id;
      out.push({
        id: `mb-${album ? 'album' : 'song'}-${x.id}`,
        type: album ? 'Albüm' : 'Şarkı',
        title: x.title.slice(0, 200),
        creator,
        year: (x['first-release-date'] || release?.date || '').slice(0, 4),
        poster: group ? `https://coverartarchive.org/release-group/${group}/front-250` : null
      });
    }
    res.setHeader('Cache-Control', 's-maxage=86400');
    res.json(out);
  } catch { res.status(502).json({ error: 'MusicBrainz yanıt vermedi' }); }
};
