// Tek müzik kaynağı: Apple (iTunes Search) + Supabase önbelleği.
const DAY = 864e5;
const REFRESH_AFTER = 7 * DAY;

// ---- veritabanı (service anahtarı yalnızca sunucuda) ----
async function db(path, opt = {}) {
  const key = process.env.SUPABASE_SERVICE_KEY;
  const r = await fetch(`${process.env.SUPABASE_URL}/rest/v1/${path}`, {
    ...opt, headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' } });
  if (!r.ok) throw new Error(`db ${r.status}`);
  return opt.method ? null : r.json();
}
// Önbellek bozulsa da site çalışsın.
const read = path => db(path).catch(e => (console.error(e.message), []));
const write = (path, body, method = 'POST') => db(path, { method, body: JSON.stringify(body) }).catch(e => console.error(e.message));

// ---- Apple ----
async function apple(path) {
  const r = await fetch(`https://itunes.apple.com/${path}`);
  if (!r.ok) throw new Error(`apple ${r.status}`);
  return (await r.json()).results;
}
function toRow(x) {
  const album = x.wrapperType === 'collection';
  if (!album && x.kind !== 'song') return null;
  return {
    apple_id: album ? x.collectionId : x.trackId, kind: album ? 'album' : 'song',
    title: String(album ? x.collectionName : x.trackName).slice(0, 200),
    artist: String(x.artistName || '').slice(0, 100), album: x.collectionName || '', album_id: x.collectionId || null,
    year: (x.releaseDate || '').slice(0, 4),
    artwork_url: x.artworkUrl100?.replace('100x100', '600x600') || null,
    preview_url: x.previewUrl || null, apple_url: (album ? x.collectionViewUrl : x.trackViewUrl) || null,
    removed: false, checked_at: new Date().toISOString()
  };
}
const save = rows => rows.length && write('apple_music?on_conflict=apple_id,kind', rows);
const toItem = r => ({ id: `am-${r.kind}-${r.apple_id}`, type: r.kind === 'song' ? 'Şarkı' : 'Albüm',
  title: r.title, creator: r.artist, year: r.year, poster: r.artwork_url });
const find = async (id, kind) => (await read(`apple_music?apple_id=eq.${id}&kind=eq.${kind}`))[0];

// ---- arama ----
async function search(q, kind) {
  const where = `q=eq.${encodeURIComponent(q)}&kind=eq.${kind}`;
  const [old] = await read(`apple_searches?${where}`);
  const cached = async () => {
    if (!old?.ids.length) return [];
    const rows = await read(`apple_music?kind=eq.${kind}&apple_id=in.(${old.ids.join(',')})`);
    return old.ids.map(id => rows.find(r => r.apple_id === id)).filter(Boolean);
  };
  if (old && Date.now() - Date.parse(old.fetched_at) < DAY) {
    const rows = await cached();
    if (rows.length) return rows;
  }
  try {
    const ara = country => apple(`search?media=music&entity=${kind}&limit=25&country=${country}&term=${encodeURIComponent(q)}`);
    let found = await ara('TR');
    // Albümler ve boş sonuçlar için ABD mağazasına da bak (bazı kayıtlar TR'de yok).
    if (kind === 'album' || !found.length) {
      const us = await ara('US').catch(() => []);
      const ids = new Set(found.map(x => x.collectionId + ':' + x.trackId));
      found = found.concat(us.filter(x => !ids.has(x.collectionId + ':' + x.trackId)));
      // Adı birebir tutanlar öne
      found.sort((a, b) => (String(b.collectionName).toLocaleLowerCase('tr') === q) - (String(a.collectionName).toLocaleLowerCase('tr') === q));
    }
    // Apple araması bazı albümleri atlıyor: adı tutan yoksa sanatçının albüm listesine bak.
    const ad = x => String(x.collectionName || '').toLocaleLowerCase('en');
    const tutar = x => ad(x) && (ad(x).includes(q) || q.split(' ').includes(ad(x)));
    if (kind === 'album' && !found.some(tutar) && found[0]?.artistId) {
      for (const country of ['US', 'TR']) {
        const hepsi = await apple(`lookup?id=${found[0].artistId}&entity=album&limit=200&country=${country}`).catch(() => []);
        const eslesen = hepsi.filter(x => x.wrapperType === 'collection' && tutar(x));
        if (eslesen.length) { found = eslesen.concat(found); break; }
      }
    }
    const rows = found.map(toRow).filter(Boolean);
    await save(rows);
    await write('apple_searches?on_conflict=q,kind', { q, kind, ids: rows.map(r => r.apple_id), fetched_at: new Date().toISOString() });
    return rows;
  } catch (e) {
    const rows = await cached(); // Apple yanıt vermezse eski sonuç
    if (rows.length) return rows;
    throw e;
  }
}

// ---- Apple şarkı aramasının atladıklarını tamamla ----
async function songs(q) {
  const found = await search(q, 'song').catch(() => []);
  const low = x => String(x).toLocaleLowerCase('en');
  const words = q.replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter(Boolean);
  // 1) Daha önce kaydedilmiş şarkılar (ör. açılmış albümlerin parçaları)
  const w = encodeURIComponent([...words].sort((a, b) => b.length - a.length)[0] || '');
  const own = !w ? [] : (await read(`apple_music?kind=eq.song&removed=eq.false&or=(title.ilike.*${w}*,album.ilike.*${w}*)&limit=200`))
    .filter(r => words.every(x => low(`${r.artist} ${r.title} ${r.album}`).includes(x))).slice(0, 25);
  // 2) Arama bir albüm adıysa parçaları
  let parca = [];
  if (!found.some(r => low(r.title) === q)) {
    const albums = await search(q, 'album').catch(() => []);
    const a = albums.find(x => low(x.title) === q || (words.includes(low(x.title)) && words.every(y => low(`${x.artist} ${x.title}`).includes(y))));
    if (a) parca = await tracks(a).catch(() => []);
  }
  const all = [...new Map([...parca, ...own, ...found].map(r => [r.apple_id, r])).values()];
  return all.slice(0, 40);
}

// ---- tek kayıt: oku, gerekirse yenile ----
async function record(id, kind, force) {
  const row = await find(id, kind);
  const age = row ? Date.now() - Date.parse(row.checked_at) : Infinity;
  // force: tarayıcı önizlemeyi çalamadı. 10 dakikada birden sık yenileme.
  if (row && age < REFRESH_AFTER && !(force && age > 6e5)) return row;
  try {
    for (const country of ['TR', 'US']) {
      const fresh = (await apple(`lookup?id=${id}&country=${country}`)).map(toRow).find(r => r?.kind === kind);
      if (fresh) { await save([fresh]); return { ...row, ...fresh }; }
    }
    if (!row) return null;
    // Apple'dan kalkmış: ad ve kapak kalsın, önizleme silinsin.
    const gone = { removed: true, preview_url: null, checked_at: new Date().toISOString() };
    await write(`apple_music?apple_id=eq.${id}&kind=eq.${kind}`, gone, 'PATCH');
    return { ...row, ...gone };
  } catch (e) {
    if (row) return row;
    throw e;
  }
}

// Şarkı sayfasının sağ sütunu (yalnızca sayfa açılınca istenir)
async function extra(id, yerel = 'tr-TR') {
  const x = (await apple(`lookup?id=${id}&country=TR`))[0];
  if (!x) return undefined;
  const list = async path => (await apple(path).catch(() => [])).map(toRow).filter(r => r?.kind === 'song');
  const [album, artist] = await Promise.all([
    list(`lookup?id=${x.collectionId}&entity=song&limit=30&country=TR`),
    list(`lookup?id=${x.artistId}&entity=song&limit=12&country=TR`)]);
  const rows = [...new Map([...album, ...artist].map(r => [r.apple_id, r])).values()];
  await save(rows);
  const sure = x.trackTimeMillis ? Math.round(x.trackTimeMillis / 1000) : 0;
  return {
    facts: [['Süre', sure ? `${Math.floor(sure / 60)}:${String(sure % 60).padStart(2, '0')}` : ''], ['Tür', x.primaryGenreName],
      ['Çıkış', x.releaseDate ? new Date(x.releaseDate).toLocaleDateString(yerel, { day: 'numeric', month: 'long', year: 'numeric' }) : ''],
      ['Parça', x.trackNumber ? `${x.trackNumber} / ${x.trackCount}` : ''], ['İçerik', x.trackExplicitness === 'explicit' ? 'Sansürsüz (E)' : '']].filter(f => f[1]),
    album: album.filter(r => r.apple_id !== Number(id)).map(toItem),
    artist: artist.filter(r => r.apple_id !== Number(id) && r.album_id !== x.collectionId).slice(0, 6).map(toItem)
  };
}

async function tracks(row) {
  if (row.tracks_at && Date.now() - Date.parse(row.tracks_at) < REFRESH_AFTER)
    return read(`apple_music?kind=eq.song&album_id=eq.${row.apple_id}&order=apple_id`);
  const rows = (await apple(`lookup?id=${row.apple_id}&entity=song&limit=100&country=TR`)).map(toRow).filter(r => r?.kind === 'song');
  if (!rows.length) rows.push(...(await apple(`lookup?id=${row.apple_id}&entity=song&limit=100&country=US`)).map(toRow).filter(r => r?.kind === 'song'));
  if (rows.length) {
    await save(rows);
    await write(`apple_music?apple_id=eq.${row.apple_id}&kind=eq.album`, { tracks_at: new Date().toISOString() }, 'PATCH');
  }
  return rows;
}

module.exports = async (req, res) => {
  try {
    const m = String(req.query.id || '').match(/^am-(song|album)-(\d+)$/);
    if (m) {
      const row = await record(m[2], m[1], req.query.refresh === '1');
      if (!row) return res.status(404).json({ error: 'Bulunamadı' });
      res.setHeader('Cache-Control', req.query.refresh ? 'no-store' : 's-maxage=3600');
      return res.json({
        extra: m[1] === 'song' && req.query.tam ? await extra(m[2], { en: 'en-US', fr: 'fr-FR' }[req.query.lang]).catch(() => undefined) : undefined,
        base: toItem(row), preview: row.preview_url, link: row.removed ? null : row.apple_url,
        rows: row.kind === 'song' ? [['Albüm', row.album]] : [],
        tracks: row.kind === 'album' ? (await tracks(row).catch(() => [])).map(toItem) : undefined
      });
    }
    const q = String(req.query.q || '').slice(0, 80).toLocaleLowerCase('tr').replace(/\s+/g, ' ').trim();
    if (!q) return res.json([]);
    const rows = req.query.type === 'album' ? await search(q, 'album') : req.query.tek ? await search(q, 'song') : await songs(q);
    res.setHeader('Cache-Control', 's-maxage=3600');
    res.json(rows.map(toItem));
  } catch (e) {
    console.error(e.message);
    res.status(502).json({ error: 'Müzik servisi yanıt vermedi' });
  }
};
