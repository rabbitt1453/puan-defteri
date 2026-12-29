// Ana sayfa listeleri: TMDB (film, dizi), ListenBrainz (şarkı, albüm), Open Library (kitap).
module.exports = async (req, res) => {
  const dil = { en: ['en-US', 'english'], fr: ['fr-FR', 'french'] }[req.query.lang] || ['tr-TR', 'turkish'];
  const k = String(req.query.k || '');
  const genre = /^[A-Za-z0-9_]{1,30}$/.test(req.query.genre || '') ? req.query.genre : '';
  const get = async (url, headers) => {
    const r = await fetch(url, { headers: { 'User-Agent': 'PuanDefteri/1.0 (https://puan-defteri.vercel.app)', ...headers } });
    if (!r.ok) throw new Error(r.status);
    return r.json();
  };
  const item = (id, type, title, creator, year, poster) =>
    ({ id, type, title: String(title).slice(0, 200), creator: String(creator || '').slice(0, 100), year: String(year || '').slice(0, 4), poster });
  const caa = m => m ? `https://coverartarchive.org/release/${m}/front-250` : null;
  try {
    let out;
    if (genre && (k === 'song' || k === 'album')) {
      const d = await get(`https://itunes.apple.com/tr/rss/top${k}s/limit=24/genre=${genre}/json`);
      out = [].concat(d.feed.entry || []).map(x => item(`am-${k}-${x.id.attributes['im:id']}`, k === 'song' ? 'Şarkı' : 'Albüm', x['im:name'].label, x['im:artist'].label,
        x['im:releaseDate']?.label, x['im:image']?.at(-1).label.replace(/\/\d+x\d+/, '/600x600') || null));
    } else if (genre && k === 'book') {
      const d = await get(`https://openlibrary.org/subjects/${genre}.json?limit=24`);
      out = d.works.map(x => item(`ol-${x.key.replace('/works/', '')}`, 'Kitap', x.title, (x.authors || []).map(a => a.name).join(', '),
        x.first_publish_year, x.cover_id ? `https://covers.openlibrary.org/b/id/${x.cover_id}-M.jpg` : null));
    } else if (genre && k === 'game') {
      const d = await get(`https://steamspy.com/api.php?request=genre&genre=${genre}`);
      const cdn = 'https://cdn.cloudflare.steamstatic.com/steam/apps/';
      out = Object.values(d).sort((a, b) => b.positive - a.positive).slice(0, 24).map(x => ({
        ...item(`steam-${x.appid}`, 'Oyun', x.name, x.developer, '', `${cdn}${x.appid}/library_600x900.jpg`), alts: [`${cdn}${x.appid}/header.jpg`] }));
    } else if (k === 'hero') {
      const d = await get(`https://api.themoviedb.org/3/trending/all/day?language=${dil[0]}`, { Authorization: `Bearer ${process.env.TMDB_TOKEN}` });
      out = d.results.filter(x => x.backdrop_path && x.poster_path && (x.media_type === 'movie' || x.media_type === 'tv')).slice(0, 8).map(x => ({
        ...item(`tmdb-${x.media_type}-${x.id}`, x.media_type === 'movie' ? 'Film' : 'Dizi', x.title || x.name, '', x.release_date || x.first_air_date, `https://image.tmdb.org/t/p/w342${x.poster_path}`),
        backdrop: `https://image.tmdb.org/t/p/w1280${x.backdrop_path}`, overview: x.overview }));
    } else if (k === 'movie' || k === 'tv') {
      const path = genre ? `discover/${k}?with_genres=${genre}&sort_by=popularity.desc&` : `${k}/popular?`;
      const d = await get(`https://api.themoviedb.org/3/${path}language=${dil[0]}&include_adult=false`, { Authorization: `Bearer ${process.env.TMDB_TOKEN}` });
      out = d.results.map(x => item(`tmdb-${k}-${x.id}`, k === 'movie' ? 'Film' : 'Dizi', x.title || x.name, '',
        x.release_date || x.first_air_date, x.poster_path ? `https://image.tmdb.org/t/p/w342${x.poster_path}` : null));
    } else if (k === 'song' || k === 'album') {
      const d = await get(`https://rss.applemarketingtools.com/api/v2/tr/music/most-played/24/${k}s.json`);
      out = d.feed.results.map(x => item(`am-${k}-${x.id}`, k === 'song' ? 'Şarkı' : 'Albüm', x.name, x.artistName, x.releaseDate,
        x.artworkUrl100?.replace('100x100', '600x600') || null));
    } else if (k === 'book') {
      const d = await get('https://openlibrary.org/trending/weekly.json?limit=24');
      out = d.works.map(x => item(`ol-${x.key.replace('/works/', '')}`, 'Kitap', x.title, (x.author_name || []).join(', '),
        x.first_publish_year, x.cover_i ? `https://covers.openlibrary.org/b/id/${x.cover_i}-M.jpg` : null));
    } else return res.status(400).json({ error: 'Bilinmeyen liste' });
    res.setHeader('Cache-Control', 's-maxage=21600, stale-while-revalidate=86400');
    res.json(out);
  } catch { res.status(502).json({ error: 'Liste alınamadı' }); }
};
