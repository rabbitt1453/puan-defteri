// Arayüz çevirisi: Türkçe metni ekranda İngilizce/Fransızcaya çevirir. Kod ve veritabanı Türkçe kalır.
(()=>{
const DIL=localStorage.dil||(navigator.language.startsWith('tr')?'tr':navigator.language.startsWith('fr')?'fr':'en');
const sec=()=>{const s=document.createElement('select');s.ariaLabel='Language';s.className='dilsec';for(const[v,t]of[['tr','TR'],['en','EN'],['fr','FR']])s.add(new Option(t,v,false,v===DIL));s.onchange=()=>{localStorage.dil=s.value;location.reload()};return s};
document.getElementById('giris').before(sec());document.getElementById('yan').append(sec());
document.head.insertAdjacentHTML('beforeend','<style>html nav button span{white-space:nowrap}html select.dilsec{padding:6px 8px;font-weight:700;border:1.5px solid var(--ink)}#yan select.dilsec{align-self:flex-start;margin:6px 10px}@media(max-width:700px){header select.dilsec{display:none}}</style>');
if(DIL==='tr')return;document.documentElement.lang=DIL;
// Dış kaynaklardan gelen metinler de seçilen dilde istensin
const fetch0=window.fetch.bind(window);window.fetch=(u,o)=>fetch0(typeof u==='string'&&/^\/api\/(search|home|detail|games|music)\b/.test(u)?u+(u.includes('?')?'&':'?')+'lang='+DIL:u,o);
const SOZLUK=`Film|Movie|Film
Arkadaşını davet et|Invite a friend|Inviter un ami
Bu bağlantıdan üye olan arkadaşınla birbirinizi otomatik takip edersiniz.|You and a friend who signs up with this link will follow each other.|Toi et l’ami inscrit via ce lien vous suivrez mutuellement.
Paylaş|Share|Partager
Kopyalandı|Copied|Copié
Rabbithole’u uygulama gibi kullan|Use Rabbithole like an app|Utilise Rabbithole comme une appli
Paylaş düğmesine dokun|Tap the Share button|Touche le bouton Partager
“Ana Ekrana Ekle”yi seç|Choose “Add to Home Screen”|Choisis « Sur l’écran d’accueil »
Sağ üstten “Ekle”ye dokun|Tap “Add” at the top right|Touche « Ajouter » en haut à droite
Uygulamayı indir|Get the app|Installer l’appli
Safari’de Paylaş düğmesine, sonra “Ana Ekrana Ekle”ye dokun.|In Safari, tap Share, then “Add to Home Screen”.|Dans Safari, touche Partager puis « Sur l’écran d’accueil ».
Tarayıcı menüsünden “Uygulamayı yükle” ya da “Ana ekrana ekle”yi seç.|Choose “Install app” or “Add to Home screen” in your browser menu.|Choisis « Installer l’application » dans le menu du navigateur.
Seçenek yoksa siteyi Chrome ya da Edge ile aç.|If you don’t see it, open the site in Chrome or Edge.|Sinon, ouvre le site avec Chrome ou Edge.
Sansürsüz (E)|Explicit (E)|Explicite (E)
İçerik|Content|Contenu
Dizi|Series|Série
Şarkı|Song|Chanson
Albüm|Album|Album
Kitap|Book|Livre
Oyun|Game|Jeu
Mekân|Place|Lieu
Diğer|Other|Autre
Filmler|Movies|Films
Diziler|Series|Séries
Şarkılar|Songs|Chansons
Albümler|Albums|Albums
Kitaplar|Books|Livres
Üyeler|Members|Membres
Hepsi|All|Tout
Ana sayfa|Home|Accueil
Kategoriler|Categories|Catégories
Sen|You|Toi
Tümü|All|Tout
Ara|Search|Rechercher
Filmlerde ara|Search movies|Chercher un film
Dizilerde ara|Search series|Chercher une série
Şarkılarda ara|Search songs|Chercher une chanson
Albümlerde ara|Search albums|Chercher un album
Kitaplarda ara|Search books|Chercher un livre
Oyunlarda ara|Search games|Chercher un jeu
+ Ekle|+ Add|+ Ajouter
Giriş / Üye ol|Sign in / Sign up|Connexion / Inscription
Giriş|Sign in|Connexion
Giriş yap|Sign in|Se connecter
Üye ol|Sign up|S’inscrire
Kapat|Close|Fermer
Keşfet|Discover|Découvrir
Listem|My list|Ma liste
Profilim|My profile|Mon profil
Aksiyon|Action|Action
Komedi|Comedy|Comédie
Romantik|Romance|Romance
Bilim Kurgu|Sci-Fi|Science-fiction
Korku|Horror|Horreur
Gerilim|Thriller|Thriller
Dram|Drama|Drame
Animasyon|Animation|Animation
Suç|Crime|Policier
Belgesel|Documentary|Documentaire
Macera|Adventure|Aventure
Fantastik|Fantasy|Fantastique
Polisiye|Mystery|Polar
Tarih|History|Histoire
Biyografi|Biography|Biographie
Rol Yapma|RPG|Jeu de rôle
Strateji|Strategy|Stratégie
Simülasyon|Simulation|Simulation
Spor|Sports|Sport
Yarış|Racing|Course
Elektronik|Electronic|Électro
Alternatif|Alternative|Alternatif
Caz|Jazz|Jazz
Klasik|Classical|Classique
Bugün hangi deliğe dalıyoruz?|Which rabbit hole today?|Quel terrier aujourd’hui ?
Tavşanı takip et|Follow the rabbit|Suis le lapin
Tavşan seni nereye götürsün?|Where should the rabbit take you?|Où le lapin doit-il t’emmener ?
Fark etmez|Surprise me|Peu importe
Tavşanı takip ediyoruz…|Following the rabbit…|On suit le lapin…
Sıradaki|Up next|À suivre
★ Puanla|★ Rate|★ Noter
Popüler Filmler|Popular movies|Films populaires
Popüler Diziler|Popular series|Séries populaires
Popüler Şarkılar|Popular songs|Chansons populaires
Popüler Albümler|Popular albums|Albums populaires
Popüler Oyunlar|Popular games|Jeux populaires
Haftanın Kitapları|Books of the week|Livres de la semaine
Son puanlananlar|Recently rated|Notés récemment
Takip ettiklerin|From people you follow|Tes abonnements
Sitede en çok puanlananlar|Most rated here|Les plus notés ici
Hepsini gör|See all|Tout voir
Yükleniyor…|Loading…|Chargement…
Aranıyor…|Searching…|Recherche…
Sonuç yok.|No results.|Aucun résultat.
Burada henüz bir şey yok.|Nothing here yet.|Rien ici pour l’instant.
Senin puanın|Your rating|Ta note
Puansız|No rating|Sans note
Henüz puan yok|No ratings yet|Pas encore de note
Ne düşündün?|What did you think?|Qu’en as-tu pensé ?
#etiket (en fazla 5)|#tag (max 5)|#mot-clé (5 max)
Spoiler içerir|Contains spoilers|Contient des spoilers
Spoiler|Spoiler|Spoiler
Kaydet|Save|Enregistrer
Yorumlar|Reviews|Critiques
Yanıt yaz|Write a reply|Répondre
Gönder|Send|Envoyer
Sil|Delete|Supprimer
⚑ Bildir|⚑ Report|⚑ Signaler
+ Kendi listeme ekle|+ Add to one of my lists|+ Ajouter à une liste
Bağlantıyı kopyala|Copy link|Copier le lien
Görseller|Images|Images
Fragman|Trailer|Bande-annonce
Önizleme|Preview|Extrait
Şarkı sözleri|Lyrics|Paroles
Sözleri lisanslı kaynağında oku:|Read the lyrics at a licensed source:|Lis les paroles à la source :
Parça bilgileri|Track info|Infos du titre
Bu albümde|On this album|Sur cet album
Sanatçıdan daha fazla|More from this artist|Du même artiste
Süre|Length|Durée
Tür|Genre|Genre
Çıkış|Released|Sortie
Parça|Track|Piste
Yönetmen:|Director:|Réalisation :
Oyuncular:|Cast:|Distribution :
Yaratan:|Creator:|Créateur :
Tür:|Genre:|Genre :
Albüm:|Album:|Album :
Geliştirici:|Developer:|Développeur :
Konular:|Subjects:|Thèmes :
Konu bilgisi yok.|No description.|Pas de description.
Apple Music’te dinle|Listen on Apple Music|Écouter sur Apple Music
Spotify’da ara|Search on Spotify|Chercher sur Spotify
YouTube’da ara|Search on YouTube|Chercher sur YouTube
Profili düzenle|Edit profile|Modifier le profil
Yıl özetim|My year in review|Mon bilan de l’année
Yıl özetimi oluştur|Create my year in review|Créer mon bilan
Listeni taşı|Import your list|Importer ta liste
Ayarlar|Settings|Réglages
Şikâyetler|Reports|Signalements
Çıkış yap|Sign out|Se déconnecter
Üye ara|Find members|Trouver des membres
Kullanıcı adı ara|Search usernames|Chercher un pseudo
Bildirimler|Notifications|Notifications
Henüz bildirim yok.|No notifications yet.|Aucune notification.
Listeler|Lists|Listes
Listeye ekle|Add to list|Ajouter à une liste
Oluştur ve ekle|Create and add|Créer et ajouter
Eklendi.|Added.|Ajouté.
Takip et|Follow|Suivre
Takibi bırak|Unfollow|Ne plus suivre
Profil bağlantısını kopyala|Copy profile link|Copier le lien du profil
Özet|Summary|Résumé
Görünüm|Appearance|Apparence
Keşif|Browsing|Navigation
Profil|Profile|Profil
Hesap|Account|Compte
Verilerim|My data|Mes données
Koyu tema|Dark theme|Thème sombre
Mor gece görünümü|Purple night look|Ambiance nuit violette
Vurgu rengi|Accent colour|Couleur d’accent
Düğmeler ve öne çıkanlar|Buttons and highlights|Boutons et accents
Animasyonlar|Animations|Animations
Kayan, zıplayan efektler|Sliding and bouncing effects|Effets glissants et rebonds
Şarkı önizlemesi|Song previews|Extraits musicaux
Üzerine gelince ya da basılı tutunca çalsın|Play on hover or long press|Lecture au survol ou appui long
Bilgi pencereleri|Info cards|Fiches d’aperçu
Film, dizi, kitap ve oyunlarda|For movies, series, books and games|Films, séries, livres et jeux
Profilimi gizle|Hide my profile|Masquer mon profil
İncelemelerin ve puanların başkalarına görünmez|Others can’t see your reviews and ratings|Tes critiques et notes sont masquées
Listemi gizle|Hide my list|Masquer ma liste
Kuyruğunu yalnızca sen görürsün|Only you can see your queue|Toi seul vois ta liste
Şifre|Password|Mot de passe
Yeni şifre|New password|Nouveau mot de passe
Şifreyi kaydet|Save password|Enregistrer le mot de passe
E-posta|Email|E-mail
E-posta adresin|Your email|Ton e-mail
Yeni e-posta adresi|New email|Nouvel e-mail
Değiştir|Change|Modifier
Oturum|Session|Session
Tüm cihazlardan çık|Sign out everywhere|Déconnecter partout
Hesabı sil|Delete account|Supprimer le compte
Hesabımı sil|Delete my account|Supprimer mon compte
Puanların, yorumların ve listen kalıcı olarak silinir.|Your ratings, reviews and list will be permanently deleted.|Tes notes, critiques et listes seront définitivement supprimées.
Verilerimi indir|Download my data|Télécharger mes données
Gizlilik|Privacy|Confidentialité
Google ile devam et|Continue with Google|Continuer avec Google
ya da e-postayla|or with email|ou par e-mail
Şifresiz bağlantı gönder|Email me a sign-in link|Recevoir un lien de connexion
Şifre (en az 8 karakter)|Password (min. 8 characters)|Mot de passe (8 car. min.)
Tekrar hoş geldin|Welcome back|Content de te revoir
Deliğe katıl|Join the rabbit hole|Rejoins le terrier
E-posta ya da şifre yanlış.|Wrong email or password.|E-mail ou mot de passe incorrect.
Yeni bir şey ekle|Add something new|Ajouter un élément
Yeni ekle|Add new|Ajouter
Adı|Title|Titre
Devam|Continue|Continuer`;
const i=DIL==='en'?1:2,S=new Map(SOZLUK.split('\n').map(l=>{const p=l.split('|');return[p[0],p[i]]}));
const KALIP=[[/^(Film|Dizi|Şarkı|Albüm|Kitap|Oyun|Mekân|Diğer)(,.*)$/s,m=>S.get(m[1])+m[2]],
[/^\+ \S+ listesine ekle$/,()=>i===1?'+ Add to queue':'+ Ajouter à ma liste'],[/^✓ .* listende \(çıkar\)$/,()=>i===1?'✓ In your queue (remove)':'✓ Dans ta liste (retirer)'],
[/^Yanıtlar \((\d+)\)$/,m=>`${i===1?'Replies':'Réponses'} (${m[1]})`],[/^★ ([\d.]+) \((\d+) puan\)$/,m=>`★ ${m[1]} (${m[2]} ${i===1?'ratings':'notes'})`],
[/^(\d+) takipçi, (\d+) takip$/,m=>i===1?`${m[1]} followers, ${m[2]} following`:`${m[1]} abonnés, ${m[2]} abonnements`],
[/^(\S+) listesine ekle$/,m=>m[1]],[/^([🎬📺🎧📚🎮]) (\S+)$/u,m=>m[1]+' '+(S.get(m[2])||m[2])]];
const cevir=t=>{const k=t.trim();if(!k)return t;let y=S.get(k);if(y===undefined)for(const[r,f]of KALIP){const m=k.match(r);if(m){y=f(m);break}}return y===undefined?t:t.replace(k,()=>y)};
const KORU='textarea,script,style,.rev p,.tile>div,.parca b,.uye b,.kim,.bilgi h2,.kunye h1,#oneri b,.dilsec';
const metin=n=>{const p=n.parentElement;if(!p||p.closest(KORU))return;if(p.tagName==='OPTION'&&!p.hasAttribute('value'))p.value=p.text;const y=cevir(n.data);if(y!==n.data)n.data=y};
const tara=kok=>{if(kok.nodeType===3)return metin(kok);if(kok.nodeType!==1)return;const w=document.createTreeWalker(kok,4);for(let n;(n=w.nextNode());)metin(n);
for(const e of[kok,...kok.querySelectorAll('[placeholder],[aria-label],[title]')])for(const a of['placeholder','aria-label','title']){const v=e.getAttribute?.(a);if(v){const y=cevir(v);if(y!==v)e.setAttribute(a,y)}}};
const karsilama=()=>{const h=document.querySelector('.karsilama h1:not([data-cevrildi])');if(!h)return;h.dataset.cevrildi=1;const ad=h.querySelector('.ad');h.replaceChildren((i===1?'Which rabbit hole today':'Quel terrier aujourd’hui')+(ad?', ':i===1?'?':' ?'),...(ad?[ad]:[]))};
const bekleyen=()=>document.querySelectorAll('p').forEach(p=>p.classList.toggle('yukle',/(Yükleniyor|Aranıyor|yükleniyor|Kaydediliyor|Loading|Searching|Chargement|Recherche)…$/.test(p.textContent)));
new MutationObserver(l=>{karsilama();bekleyen();for(const m of l){if(m.type==='childList')m.addedNodes.forEach(tara);else tara(m.target)}}).observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['placeholder','aria-label','title']});
karsilama();tara(document.body);bekleyen();
for(const ad of['alert','confirm','prompt']){const f=window[ad].bind(window);const SOR={'Onaylamak için SİL yaz':['Type SİL to confirm','Tape SİL pour confirmer'],'Neden bildiriyorsun? (isteğe bağlı)':['Why are you reporting this? (optional)','Pourquoi ce signalement ? (facultatif)']};window[ad]=(t,...a)=>f(SOR[t]?.[i-1]||cevir(String(t)),...a)}
})();
