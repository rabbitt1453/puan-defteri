// Steam mağaza uçları (anahtarsız, resmî belgesi yok).
module.exports = async (req, res) => {
  const dil = { en: ['en-US', 'english'], fr: ['fr-FR', 'french'] }[req.query.lang] || ['tr-TR', 'turkish'];
  const get = async u => { const r = await fetch(u); if (!r.ok) throw new Error(r.status); return r.json(); };
  const cdn = 'https://cdn.cloudflare.steamstatic.com/steam/apps/';
  const item = (id, title, creator = '', year = '') => ({ id: `steam-${id}`, type: 'Oyun', title: String(title).slice(0, 200), creator: String(creator).slice(0, 100), year, poster: `${cdn}${id}/library_600x900.jpg`, alts: [`${cdn}${id}/header.jpg`] });
  try {
    const id = String(req.query.id || '').replace('steam-', ''), q = String(req.query.q || '').slice(0, 80);
    let out;
    if (/^\d+$/.test(id)) {
      const d = (await get(`https://store.steampowered.com/api/appdetails?appids=${id}&l=${dil[1]}`))[id].data;
      const list = a => (a || []).join(', ');
      out = {
        base: item(id, d.name, list(d.developers), (d.release_date?.date || '').match(/\d{4}/)?.[0] || ''),
        text: String(d.short_description || '').replace(/<[^>]*>/g, '').replace(/&quot;/g, '"').replace(/&amp;/g, '&'),
        rows: [['Geliştirici', list(d.developers)], ['Tür', list((d.genres || []).map(g => g.description))]],
        image: d.screenshots?.[0]?.path_full || d.header_image,
        shots: (d.screenshots || []).slice(0, 6).map(s => s.path_thumbnail)
      };
    } else if (q) {
      const d = await get(`https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(q)}&l=${dil[1]}&cc=TR`);
      out = d.items.filter(x => x.type === 'app').map(x => item(x.id, x.name));
    } else {
      const d = await get(`https://store.steampowered.com/api/featuredcategories?l=${dil[1]}&cc=TR`);
      out = [...new Map(d.top_sellers.items.filter(x => x.type === 0).map(x => [x.id, item(x.id, x.name)])).values()];
    }
    res.setHeader('Cache-Control', 's-maxage=21600');
    res.json(out);
  } catch { res.status(502).json({ error: 'Steam yanıt vermedi' }); }
};
