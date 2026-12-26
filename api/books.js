// Open Library: anahtar gerekmez; kim olduğunu belirten User-Agent ister.
module.exports = async (req, res) => {
  const q = String(req.query.q || '').slice(0, 80).trim();
  if (q.length < 2) return res.json([]);
  try {
    const contact = process.env.CONTACT_EMAIL || 'https://puan-defteri.vercel.app';
    const r = await fetch(`https://openlibrary.org/search.json?limit=24&fields=key,title,author_name,first_publish_year,cover_i&q=${encodeURIComponent(q)}`,
      { headers: { 'User-Agent': `PuanDefteri/1.0 (${contact})` } });
    if (!r.ok) throw new Error(r.status);
    const { docs } = await r.json();
    res.setHeader('Cache-Control', 's-maxage=86400');
    res.json(docs.map(x => ({
      id: `ol-${String(x.key).replace('/works/', '')}`,
      type: 'Kitap',
      title: String(x.title).slice(0, 200),
      creator: (x.author_name || []).slice(0, 2).join(', ').slice(0, 100),
      year: String(x.first_publish_year || '').slice(0, 4),
      poster: x.cover_i ? `https://covers.openlibrary.org/b/id/${x.cover_i}-M.jpg` : null
    })));
  } catch { res.status(502).json({ error: 'Open Library yanıt vermedi' }); }
};
