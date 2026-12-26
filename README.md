# Puan Defteri kurulumu
1. supabase.com: proje aç, SQL Editor'e schema.sql içeriğini yapıştırıp çalıştır.
2. themoviedb.org: hesap aç, Ayarlar > API bölümünden "API Read Access Token" al.
3. Bu klasörü bir GitHub deposuna yükle, vercel.com'da içe aktar (Framework: Other).
4. Vercel > Settings > Environment Variables:
   - SUPABASE_URL
   - SUPABASE_ANON_KEY (anon / publishable anahtar; service_role anahtarını ASLA kullanma)
   - TMDB_TOKEN
5. Yeniden deploy et.
6. Supabase > Authentication > URL Configuration: Site URL'ye Vercel adresini yaz.

Yayına açmadan önce: TMDB logosunu alt bilgiye ekle (TMDB şartı), Supabase'de kendi SMTP ayarını yap
(varsayılan e-posta gönderimi çok sınırlıdır). TMDB'nin ücretsiz kullanımı ticari olmayan projeler içindir.
