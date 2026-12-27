// POST + oturum jetonu. Kullanıcı yalnızca kendi hesabını silebilir.
module.exports = async (req, res) => {
  const { SUPABASE_URL: url, SUPABASE_ANON_KEY: anon, SUPABASE_SERVICE_KEY: key } = process.env;
  const token = (req.headers.authorization || '').replace('Bearer ', '');
  if (req.method !== 'POST' || !token) return res.status(401).json({ error: 'Yetkisiz' });
  const who = await fetch(`${url}/auth/v1/user`, { headers: { apikey: anon, Authorization: `Bearer ${token}` } });
  if (!who.ok) return res.status(401).json({ error: 'Oturum geçersiz' });
  const { id } = await who.json();
  const admin = { apikey: key, Authorization: `Bearer ${key}` };
  await fetch(`${url}/storage/v1/object/avatars/${id}/a.jpg`, { method: 'DELETE', headers: admin });
  const r = await fetch(`${url}/auth/v1/admin/users/${id}`, { method: 'DELETE', headers: admin });
  res.status(r.ok ? 200 : 502).json(r.ok ? { ok: true } : { error: 'Silinemedi' });
};
