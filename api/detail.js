// Bilgi penceresi: TMDB (film, dizi), Open Library (kitap), Apple (30 sn şarkı önizlemesi).
module.exports = async (req, res) => {
  const dil = { en: ['en-US', 'english'], fr: ['fr-FR', 'french'] }[req.query.lang] || ['tr-TR', 'turkish'];
  const id = String(req.query.id || '');
  const get = async (url, headers) => {
    const ask = () => fetch(url, { headers: { 'User-Agent': 'PuanDefteri/1.0 (https://puan-defteri.vercel.app)', ...headers } });
    let r = await ask();
    if (r.status === 503) { await new Promise(x => setTimeout(x, 1500)); r = await ask(); } // istek sınırı: bir kez daha dene
    if (!r.ok) throw new Error(r.status);
    return r.json();
  };
  try {
    let out = {}, m;
    if ((m = id.match(/^tmdb-(movie|tv)-(\d+)$/))) {
      const d = await get(`https://api.themoviedb.org/3/${m[1]}/${m[2]}?language=${dil[0]}&append_to_response=credits,videos,images&include_video_language=${dil[0].slice(0,2)},en,null&include_image_language=null`, { Authorization: `Bearer ${process.env.TMDB_TOKEN}` });
      const names = a => (a || []).map(x => x.name).join(', ');
      out = {
        base: { type: m[1] === 'movie' ? 'Film' : 'Dizi', title: d.title || d.name, creator: '', year: (d.release_date || d.first_air_date || '').slice(0, 4), poster: d.poster_path ? `https://image.tmdb.org/t/p/w342${d.poster_path}` : null },
        trailer: d.videos?.results.find(v => v.site === 'YouTube' && v.type === 'Trailer')?.key,
        shots: (d.images?.backdrops || []).slice(1, 7).map(x => `https://image.tmdb.org/t/p/w500${x.file_path}`),
        image: d.backdrop_path ? `https://image.tmdb.org/t/p/w780${d.backdrop_path}` : null,
        text: d.overview,
        rows: [[m[1] === 'movie' ? 'Yönetmen' : 'Yaratan', names(m[1] === 'movie' ? d.credits.crew.filter(c => c.job === 'Director') : d.created_by)],
          ['Oyuncular', names(d.credits.cast.slice(0, 5))], ['Tür', names(d.genres)]]
      };
    } else if ((m = id.match(/^ol-(OL\d+W)$/))) {
      const d = await get(`https://openlibrary.org/works/${m[1]}.json`);
      out = {
        base: { type: 'Kitap', title: d.title, creator: '', year: '', poster: d.covers?.[0] > 0 ? `https://covers.openlibrary.org/b/id/${d.covers[0]}-M.jpg` : null },
        image: d.covers?.[0] > 0 ? `https://covers.openlibrary.org/b/id/${d.covers[0]}-L.jpg` : null,
        text: typeof d.description === 'string' ? d.description : d.description?.value,
        rows: [['Konular', (d.subjects || []).slice(0, 5).join(', ')]]
      };
    } else if ((m = id.match(/^mb-album-([0-9a-f-]{36})$/))) {
      const mb = 'https://musicbrainz.org/ws/2';
      const names = a => (a || []).map(x => x.name + (x.joinphrase || '')).join('');
      const g = await get(`${mb}/release-group/${m[1]}?fmt=json&inc=artist-credits+releases`);
      const poster = `https://coverartarchive.org/release-group/${m[1]}/front-250`;
      const year = (g['first-release-date'] || '').slice(0, 4);
      out = { base: { type: 'Albüm', title: g.title, creator: names(g['artist-credit']).slice(0, 100), year, poster }, tracks: [] };
      const release = g.releases?.find(r => r.status === 'Official') || g.releases?.[0];
      if (release) {
        await new Promise(r => setTimeout(r, 1100)); // MusicBrainz: saniyede 1 istek
        const d = await get(`${mb}/release/${release.id}?fmt=json&inc=recordings+artist-credits`);
        out.tracks = d.media.flatMap(x => x.tracks || []).map(t => ({ id: `mb-song-${t.recording.id}`, type: 'Şarkı', title: t.title.slice(0, 200), creator: names(t['artist-credit']).slice(0, 100), year, poster }));
      }
    } else if ((m = id.match(/^mb-song-([0-9a-f-]{36})$/))) {
      let title = String(req.query.title || '').slice(0, 100), artist = String(req.query.artist || '').slice(0, 100);
      let base;
      if (!title) {
        const r = await get(`https://musicbrainz.org/ws/2/recording/${m[1]}?fmt=json&inc=artist-credits+releases+release-groups`);
        const rg = r.releases?.[0]?.['release-group']?.id;
        title = r.title;
        artist = (r['artist-credit'] || []).map(x => x.name + (x.joinphrase || '')).join('').slice(0, 100);
        base = { type: 'Şarkı', title, creator: artist, year: (r['first-release-date'] || '').slice(0, 4), poster: rg ? `https://coverartarchive.org/release-group/${rg}/front-250` : null };
      }
      const norm = s => String(s).toLocaleLowerCase('en').replace(/[^\p{L}\p{N}]/gu, '');
      // Şarkı adı birebir tutmalı; parantez, "feat." ve "- Remastered" ekleri yok sayılır.
      const ad = s => norm(String(s).replace(/\(.*?\)|\[.*?\]/g, '').split(/ - | feat\.? | ft\.? /i)[0]) || norm(s);
      const a = norm(artist.split(/ & |, | feat/)[0].replace(/^the\s+/i, ''));
      // Önce Türkiye, sonra ABD mağazası.
      for (const country of ['TR', 'US']) {
        const d = await get(`https://itunes.apple.com/search?media=music&entity=song&limit=50&country=${country}&term=${encodeURIComponent(`${artist} ${title}`)}`).catch(() => ({ results: [] }));
        const temiz = d.results.filter(x => !/dj mix|megamix|karaoke|mixed/i.test(`${x.collectionName} ${x.trackName}`));
        const hit = temiz.find(x => x.previewUrl && a && ad(x.trackName) === ad(title) && norm(x.artistName).includes(a));
        if (hit) { out = { preview: hit.previewUrl, link: hit.trackViewUrl }; break; }
      }
      // Apple'da yoksa YouTube (günde 100 arama hakkı var).
      if (!out.preview && process.env.YOUTUBE_API_KEY) {
        const y = await get(`https://www.googleapis.com/youtube/v3/search?part=id&type=video&videoEmbeddable=true&maxResults=1&q=${encodeURIComponent(`${artist} ${title}`)}&key=${process.env.YOUTUBE_API_KEY}`).catch(() => null);
        if (y?.items?.[0]) out = { video: y.items[0].id.videoId };
        else if (!y) return res.json({ base });
      }
      out.base = base;
    }
    res.setHeader('Cache-Control', 's-maxage=86400');
    res.json(out);
  } catch { res.status(502).json({ error: 'Bilgi alınamadı' }); }
};
