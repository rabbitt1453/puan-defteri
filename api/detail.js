// Bilgi penceresi: TMDB (film, dizi), Open Library (kitap), Apple (30 sn şarkı önizlemesi).
module.exports = async (req, res) => {
  const id = String(req.query.id || '');
  const get = async (url, headers) => {
    const r = await fetch(url, { headers: { 'User-Agent': 'PuanDefteri/1.0 (https://puan-defteri.vercel.app)', ...headers } });
    if (!r.ok) throw new Error(r.status);
    return r.json();
  };
  try {
    let out = {}, m;
    if ((m = id.match(/^tmdb-(movie|tv)-(\d+)$/))) {
      const d = await get(`https://api.themoviedb.org/3/${m[1]}/${m[2]}?language=tr-TR&append_to_response=credits`, { Authorization: `Bearer ${process.env.TMDB_TOKEN}` });
      const names = a => (a || []).map(x => x.name).join(', ');
      out = {
        image: d.backdrop_path ? `https://image.tmdb.org/t/p/w780${d.backdrop_path}` : null,
        text: d.overview,
        rows: [[m[1] === 'movie' ? 'Yönetmen' : 'Yaratan', names(m[1] === 'movie' ? d.credits.crew.filter(c => c.job === 'Director') : d.created_by)],
          ['Oyuncular', names(d.credits.cast.slice(0, 5))], ['Tür', names(d.genres)]]
      };
    } else if ((m = id.match(/^ol-(OL\d+W)$/))) {
      const d = await get(`https://openlibrary.org/works/${m[1]}.json`);
      out = {
        image: d.covers?.[0] > 0 ? `https://covers.openlibrary.org/b/id/${d.covers[0]}-L.jpg` : null,
        text: typeof d.description === 'string' ? d.description : d.description?.value,
        rows: [['Konular', (d.subjects || []).slice(0, 5).join(', ')]]
      };
    } else if (id.startsWith('mb-song-')) {
      const title = String(req.query.title || '').slice(0, 100), artist = String(req.query.artist || '').slice(0, 100);
      const d = await get(`https://itunes.apple.com/search?media=music&entity=song&limit=50&country=TR&term=${encodeURIComponent(`${artist} ${title}`)}`);
      const norm = s => String(s).toLocaleLowerCase('tr').replace(/[^\p{L}\p{N}]/gu, '');
      const a = norm(artist.split(/ & |, | feat/)[0]);
      // Şarkı adı da birebir tutmalı; parantez, "feat." ve "- Remastered" ekleri yok sayılır.
      const ad = s => norm(String(s).replace(/\(.*?\)|\[.*?\]/g, '').split(/ - | feat\.? | ft\.? /i)[0]) || norm(s);
      const hit = d.results.find(x => x.previewUrl && a && ad(x.trackName) === ad(title) && norm(x.artistName).includes(a));
      if (hit) out = { preview: hit.previewUrl, link: hit.trackViewUrl };
    }
    res.setHeader('Cache-Control', 's-maxage=86400');
    res.json(out);
  } catch { res.status(502).json({ error: 'Bilgi alınamadı' }); }
};
