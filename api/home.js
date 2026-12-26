// Ana sayfa listeleri: TMDB (film, dizi), ListenBrainz (şarkı, albüm), Open Library (kitap).
module.exports = async (req, res) => {
  const k = String(req.query.k || '');
  const genre = /^\d{1,6}$/.test(req.query.genre || '') ? req.query.genre : '';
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
    if (k === 'hero') {
      const d = await get('https://api.themoviedb.org/3/trending/all/day?language=tr-TR', { Authorization: `Bearer ${process.env.TMDB_TOKEN}` });
      out = d.results.filter(x => x.backdrop_path && x.poster_path && (x.media_type === 'movie' || x.media_type === 'tv')).slice(0, 8).map(x => ({
        ...item(`tmdb-${x.media_type}-${x.id}`, x.media_type === 'movie' ? 'Film' : 'Dizi', x.title || x.name, '', x.release_date || x.first_air_date, `https://image.tmdb.org/t/p/w342${x.poster_path}`),
        backdrop: `https://image.tmdb.org/t/p/w1280${x.backdrop_path}`, overview: x.overview }));
    } else if (k === 'movie' || k === 'tv') {
      const path = genre ? `discover/${k}?with_genres=${genre}&sort_by=popularity.desc&` : `${k}/popular?`;
      const d = await get(`https://api.themoviedb.org/3/${path}language=tr-TR&include_adult=false`, { Authorization: `Bearer ${process.env.TMDB_TOKEN}` });
      out = d.results.map(x => item(`tmdb-${k}-${x.id}`, k === 'movie' ? 'Film' : 'Dizi', x.title || x.name, '',
        x.release_date || x.first_air_date, x.poster_path ? `https://image.tmdb.org/t/p/w342${x.poster_path}` : null));
    } else if (k === 'song' || k === 'album') {
      const kind = k === 'song' ? 'recordings' : 'release-groups';
      const d = await get(`https://api.listenbrainz.org/1/stats/sitewide/${kind}?range=month&count=24`);
      const rows = d.payload.recordings || d.payload.release_groups || [];
      out = rows.filter(x => k === 'song' ? x.recording_mbid : x.release_group_mbid).map(x => k === 'song'
        ? item(`mb-song-${x.recording_mbid}`, 'Şarkı', x.track_name || x.recording_name, x.artist_name, '', caa(x.caa_release_mbid))
        : item(`mb-album-${x.release_group_mbid}`, 'Albüm', x.release_group_name, x.artist_name, '', caa(x.caa_release_mbid)));
    } else if (k === 'book') {
      const d = await get('https://openlibrary.org/trending/weekly.json?limit=24');
      out = d.works.map(x => item(`ol-${x.key.replace('/works/', '')}`, 'Kitap', x.title, (x.author_name || []).join(', '),
        x.first_publish_year, x.cover_i ? `https://covers.openlibrary.org/b/id/${x.cover_i}-M.jpg` : null));
    } else return res.status(400).json({ error: 'Bilinmeyen liste' });
    res.setHeader('Cache-Control', 's-maxage=21600, stale-while-revalidate=86400');
    res.json(out);
  } catch { res.status(502).json({ error: 'Liste alınamadı' }); }
};
