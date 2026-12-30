// Supabase webhook'u bunu çağırır: notifications tablosuna satır eklenince telefona bildirim gönderir.
const webpush = require('web-push');
const HOST = /(^|\.)(googleapis\.com|push\.apple\.com|mozilla\.com|windows\.com)$/;
module.exports = async (req, res) => {
  const { SUPABASE_URL: url, SUPABASE_SERVICE_KEY: key, PUSH_SECRET, VAPID_PUBLIC, VAPID_PRIVATE, CONTACT_EMAIL } = process.env;
  if (req.method !== 'POST' || !PUSH_SECRET || req.headers['x-push-secret'] !== PUSH_SECRET) return res.status(401).end();
  const n = req.body?.record;
  if (!n) return res.status(400).end();
  const db = async (path, opt = {}) => {
    const r = await fetch(`${url}/rest/v1/${path}`, { ...opt, headers: { apikey: key, Authorization: `Bearer ${key}` } });
    return opt.method ? null : r.json();
  };
  webpush.setVapidDetails(`mailto:${CONTACT_EMAIL || 'iletisim@example.com'}`, VAPID_PUBLIC, VAPID_PRIVATE);
  const [subs, who] = await Promise.all([db(`push_subs?user_id=eq.${n.user_id}`), db(`profiles?user_id=eq.${n.actor}&select=name`)]);
  const text = { follow: 'seni takip etti', like: 'incelemeni beğendi', comment: 'incelemene yanıt yazdı' }[n.kind];
  const payload = JSON.stringify({ title: 'Rabbithole', body: `${who[0]?.name || 'Biri'} ${text}`,
    url: n.item_id ? `/#i=${encodeURIComponent(n.item_id)}` : `/#u-${n.actor}` });
  await Promise.all(subs.map(async s => {
    if (!HOST.test(new URL(s.endpoint).hostname)) return;
    try { await webpush.sendNotification(s.sub, payload); }
    catch (e) { if (e.statusCode === 404 || e.statusCode === 410) await db(`push_subs?endpoint=eq.${encodeURIComponent(s.endpoint)}`, { method: 'DELETE' }); }
  }));
  res.json({ ok: true });
};
