// TMDB anahtarı yalnızca sunucuda durur.
module.exports = async (req, res) => {
  const dil = { en: ['en-US', 'english'], fr: ['fr-FR', 'french'] }[req.query.lang] || ['tr-TR', 'turkish'];
  const q = String(req.query.q || '').slice(0, 80);
  const path = q ? `search/multi?query=${encodeURIComponent(q)}&` : 'trending/all/week?';
  try {
    const r = await fetch(`https://api.themoviedb.org/3/${path}language=${dil[0]}&include_adult=false`,
      { headers: { Authorization: `Bearer ${process.env.TMDB_TOKEN}` } });
    if (!r.ok) throw new Error(r.status);
    const { results } = await r.json();
    res.setHeader('Cache-Control', 's-maxage=3600');
    res.json(results.filter(x => x.media_type === 'movie' || x.media_type === 'tv').map(x => ({
      id: `tmdb-${x.media_type}-${x.id}`,
      type: x.media_type === 'movie' ? 'Film' : 'Dizi',
      title: x.title || x.name,
      original: x.original_title || x.original_name,
      creator: '',
      year: (x.release_date || x.first_air_date || '').slice(0, 4),
      poster: x.poster_path ? `https://image.tmdb.org/t/p/w342${x.poster_path}` : null
    })));
  } catch { res.status(502).json({ error: 'TMDB yanıt vermedi' }); }
};
