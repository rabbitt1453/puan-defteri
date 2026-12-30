// Bildirimler, listeler, şikâyet ve yıl özeti
const git=hash=>{dlg.close();history.replaceState(null,'',location.pathname);location.hash=hash};
const pencere=(baslik,...ic)=>{dlg.replaceChildren(close(),el('h2',{textContent:baslik}),...ic);if(!dlg.open)dlg.showModal()};
const adlar=async ids=>(await db.from('profiles').select('*').in('user_id',ids)).data||[];

async function zil(){$('zil')?.remove();if(!user)return;
const b=el('button',{id:'zil',ariaLabel:'Bildirimler',textContent:'🔔',onclick:bildirimler});$('giris').before(b);
const{count}=await db.from('notifications').select('*',{count:'exact',head:true}).eq('user_id',user.id).eq('read',false);if(count)b.append(el('em',{textContent:count>9?'9+':count}))}
async function bildirimler(){pencere('Bildirimler',el('p',{textContent:'Yükleniyor…'}));
const{data,error}=await db.from('notifications').select('*').eq('user_id',user.id).order('created_at',{ascending:false}).limit(30);
if(error)return pencere('Bildirimler',el('p',{textContent:'Yüklenemedi.'}));
const who=await adlar(data.map(n=>n.actor)),metin={follow:'seni takip etti',like:'incelemeni beğendi',comment:'incelemene yanıt yazdı'};
pencere('Bildirimler',...(data.length?data.map(n=>{const p=who.find(w=>w.user_id===n.actor);return el('button',{className:'uye'+(n.read?'':' yeni'),onclick:()=>git(n.item_id?'i='+encodeURIComponent(n.item_id):'u-'+n.actor)},avatar(p),el('span',{},el('b',{textContent:(p?.name||'Biri')+' '+metin[n.kind]}),el('small',{textContent:new Date(n.created_at).toLocaleDateString('tr-TR')})))}):[el('p',{textContent:'Henüz bildirim yok.'})]));
await db.from('notifications').update({read:true}).eq('user_id',user.id).eq('read',false);$('zil')?.querySelector('em')?.remove()}

async function listeyeEkle(i){if(!user)return login(false);
const{data,error}=await db.from('lists').select('*').eq('user_id',user.id).order('created_at');if(error)return say('Listeler açılamadı.');
const msg=el('p',{role:'status'}),ad=el('input',{placeholder:'Yeni liste adı (ör. En iyi 10 filmim)',maxLength:80});
const ekle=async id=>{try{const{score,votes,alts,backdrop,overview,kuyruk,original,...item}=i;check(await db.from('items').upsert(item,{onConflict:'id',ignoreDuplicates:true}));check(await db.from('list_items').upsert({list_id:id,item_id:i.id},{onConflict:'list_id,item_id',ignoreDuplicates:true}));msg.textContent='Eklendi.'}catch(e){msg.textContent='Eklenemedi.'}};
pencere('Listeye ekle',el('div',{className:'form'},...data.map(l=>el('button',{textContent:l.title,onclick:()=>ekle(l.id)})),ad,el('button',{className:'main',textContent:'Oluştur ve ekle',onclick:async()=>{if(!ad.value.trim())return;const r=await db.from('lists').insert({title:ad.value.trim()}).select().single();if(r.error)return msg.textContent='Liste açılamadı.';await ekle(r.data.id);listeyeEkle(i)}})),msg)}

let listeId='';
async function listeSayfasi(my){say('Yükleniyor…');
const{data:l}=await db.from('lists').select('*,list_items(added_at,items(*))').eq('id',listeId).maybeSingle();if(my!==seq)return;
if(!l)return say('Bu liste bulunamadı.');const[p]=await adlar([l.user_id]);if(my!==seq)return;say('');
const benim=user?.id===l.user_id,msg=el('span',{role:'status'});
$('sayfa').replaceChildren(el('h1',{textContent:l.title}),el('div',{className:'row'},el('button',{textContent:p?.name||'Üye',onclick:()=>git('u-'+l.user_id)}),el('button',{textContent:'Bağlantıyı kopyala',onclick:()=>navigator.clipboard.writeText(location.href).then(()=>msg.textContent='Kopyalandı')}),(benim||admin)&&el('button',{className:'tehlike',textContent:'Listeyi sil',onclick:async()=>{if(!confirm('Liste silinsin mi?'))return;await db.from('lists').delete().eq('id',l.id);git('')}}),msg),
el('div',{className:'grid'},...l.list_items.sort((a,b)=>a.added_at.localeCompare(b.added_at)).map((x,n)=>el('div',{},el('b',{textContent:'#'+(n+1)}),tile(x.items),benim&&el('button',{textContent:'Çıkar',onclick:async()=>{await db.from('list_items').delete().eq('list_id',l.id).eq('item_id',x.items.id);load()}})))))}

async function bildir(kim,item){if(!user)return login(false);const neden=prompt('Neden bildiriyorsun? (isteğe bağlı)');if(neden===null)return;
const{error}=await db.from('reports').insert({review_user:kim,item_id:item,reason:neden.slice(0,200)});alert(!error?'Bildirildi, teşekkürler.':error.code==='23505'?'Bunu zaten bildirmiştin.':'Bildirilemedi.')}
async function sikayetler(){const{data,error}=await db.from('reports').select('*').order('created_at',{ascending:false}).limit(50);if(error)return pencere('Şikâyetler',el('p',{textContent:'Yüklenemedi.'}));
const satir=await Promise.all(data.map(async r=>{const{data:y}=await db.from('reviews').select('body,author').eq('user_id',r.review_user).eq('item_id',r.item_id).maybeSingle();
return el('div',{className:'rev'},el('b',{textContent:y?.author||'Üye'}),el('p',{textContent:y?.body||'(yazısız puan)'}),el('small',{textContent:'Neden: '+(r.reason||'belirtilmedi')}),el('div',{className:'row'},el('button',{textContent:'Aç',onclick:()=>git('i='+encodeURIComponent(r.item_id))}),el('button',{textContent:'Yorumu sil',onclick:async()=>{await db.from('reviews').delete().eq('user_id',r.review_user).eq('item_id',r.item_id);sikayetler()}}),el('button',{textContent:'Yoksay',onclick:async()=>{await db.from('reports').delete().eq('id',r.id);sikayetler()}})))}));
pencere('Şikâyetler',...(satir.length?satir:[el('p',{textContent:'Bekleyen şikâyet yok.'})]))}

// Yıl özeti: paylaşılabilir görsel
async function yilOzeti(){if(!user)return login(false);const yil=new Date().getFullYear();
const{data,error}=await db.from('reviews').select('rating,items(title,type,creator)').eq('user_id',user.id).gte('created_at',yil+'-01-01').limit(1000);
if(error||!data.length)return pencere('Yıl özeti',el('p',{textContent:error?'Yüklenemedi.':'Bu yıl henüz kayıt yok.'}));
const say1=a=>Object.entries(a.filter(Boolean).reduce((s,x)=>(s[x]=(s[x]||0)+1,s),{})).sort((x,y)=>y[1]-x[1]);
const turler=say1(data.map(r=>r.items.type)).slice(0,5),sanatci=say1(data.filter(r=>/Şarkı|Albüm/.test(r.items.type)).map(r=>r.items.creator))[0],puanli=data.filter(r=>r.rating>0),iyi=[...puanli].sort((a,b)=>b.rating-a.rating).slice(0,3);
const c=el('canvas',{width:1080,height:1350,className:'ozet'}),g=c.getContext('2d');await document.fonts.load('800 60px "Bricolage Grotesque"').catch(()=>{});
const yaz=(t,x,y,boy,renk='#241a33',w=800)=>{g.fillStyle=renk;g.font=`${w} ${boy}px "Bricolage Grotesque",sans-serif`;g.fillText(t,x,y,1080-x-70)};
g.fillStyle='#f4eee2';g.fillRect(0,0,1080,1350);g.fillStyle='#d9432f';g.fillRect(0,0,1080,360);
yaz('rabbithole',70,110,48,'#fff');yaz(yil+' özetim',70,240,110,'#fff');yaz(me?.name||'',70,310,44,'#ffe3df',600);
yaz(String(data.length),70,520,150,'#d9432f');yaz('kayıt',70,580,44);if(puanli.length){yaz((puanli.reduce((a,r)=>a+ +r.rating,0)/puanli.length).toFixed(1)+' ★',600,520,120,'#a96f00');yaz('ortalama puan',600,580,44)}
turler.forEach(([t,n],k)=>{yaz(t,70,680+k*58,42,'#241a33',600);yaz(String(n),420,680+k*58,42)});
if(sanatci){yaz('En çok dinlediğim',600,680,34,'#6b6275',600);yaz(sanatci[0],600,735,52)}
yaz('En sevdiklerim',70,1030,40,'#6b6275',600);iyi.forEach((r,k)=>yaz(`${k+1}. ${r.items.title}`,70,1095+k*60,46));yaz('rabbithole-tr.vercel.app',70,1310,30,'#6b6275',600);
pencere('Yıl özetin',c,el('div',{className:'row'},el('button',{className:'main',textContent:'Görseli indir',onclick:()=>el('a',{href:c.toDataURL('image/png'),download:`rabbithole-${yil}.png`}).click()}),navigator.share&&el('button',{textContent:'Paylaş',onclick:()=>c.toBlob(b=>navigator.share({files:[new File([b],'rabbithole.png',{type:'image/png'})]}).catch(()=>{}))})))}

// ---- mevcut işlevlere bağlanma ----
const ikon=d=>el('span',{className:'mi',innerHTML:`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`});
const YOL={Profilim:'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c1-5 15-5 16 0','Profili düzenle':'M4 20h4L19 9l-4-4L4 16zM13 7l4 4','Yıl özetim':'M4 20V10M10 20V4M16 20v-7M21 20H3','Listeni taşı':'M12 15V3M7 8l5-5 5 5M4 15v5h16v-5',Ayarlar:'M4 7h10M18 7h2M4 17h4M12 17h8M16 9a2 2 0 100-4 2 2 0 000 4zM10 19a2 2 0 100-4 2 2 0 000 4z','Şikâyetler':'M5 21V4h13l-3 4 3 4H5','Çıkış yap':'M10 4H4v16h6M15 8l4 4-4 4M19 12H9'};
const susle=x=>{const ad=x.textContent;x.prepend(ikon(YOL[ad]||YOL.Profilim));return x};
const header0=header;header=function(){header0();zil();if(!user)return;const m=$('menu'),b=Object.fromEntries([...m.querySelectorAll('button')].map(x=>[x.textContent,x]));
const yap=(ad,f)=>el('button',{textContent:ad,onclick:()=>{m.hidden=true;f()}}),grup=(...x)=>el('div',{className:'grup'},...x.filter(Boolean).map(susle));
m.replaceChildren(el('div',{className:'kim'},avatar(me,user.email),el('span',{},el('b',{textContent:me?.name||'Adın yok'}),el('small',{textContent:user.email}))),
grup(b.Profilim,b['Profili düzenle']),grup(yap('Yıl özetim',yilOzeti),b['Listeni taşı']),grup(b.Ayarlar,admin&&yap('Şikâyetler',sikayetler)),grup(b['Çıkış yap']))};
// Sol menüdeki "Sen" bölümü
{const k=document.querySelector('.yanalt');if(k){const var1=[...k.children],bul=ad=>var1.find(x=>x.textContent===ad);
const yap=(ad,f)=>el('button',{onclick:()=>{drawer(false);f()}},...ikon(YOL[ad]).childNodes,el('span',{textContent:ad}));
k.replaceChildren(...[yap('Profilim',()=>{if(!user)return login(false);document.querySelector('[data-v=d]').click()}),yap('Yıl özetim',yilOzeti),bul('Üye ara'),bul('Listeni taşı'),bul('Ayarlar')].filter(Boolean))}}
document.head.append(el('style',{textContent:`
#linkler{gap:2px;padding:4px;border:1.5px solid var(--ink);border-radius:99px;background:var(--card);box-shadow:3px 3px 0 var(--ink)}
html #linkler button{padding:6px 12px;border:0;border-radius:99px;background:none;transition:background .2s,color .2s,transform .2s}
html #linkler button:hover{background:color-mix(in srgb,var(--acc) 16%,transparent);transform:translateY(-2px)}html #linkler button[aria-pressed=true]{background:var(--acc);color:#fff}
@media(max-width:1000px){#linkler{box-shadow:none}}@media(max-width:700px){#linkler{display:flex}}
html #ara{border:1.5px solid var(--ink);padding-left:44px;background:var(--card) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%238a8194' stroke-width='2.4' stroke-linecap='round'%3E%3Ccircle cx='11' cy='11' r='7'/%3E%3Cpath d='M20 20l-4-4'/%3E%3C/svg%3E") no-repeat 16px 50%/18px}
html #ara:focus{box-shadow:3px 3px 0 var(--acc);outline:0;border-color:var(--acc)}
html #menu{width:264px;padding:8px;border-radius:18px;box-shadow:6px 6px 0 var(--ink)}#menu:not([hidden]){gap:0}
.kim{display:flex;align-items:center;gap:12px;padding:8px 8px 12px}.kim span:last-child{min-width:0}.kim b{display:block;font-size:17px}.kim small{display:block;opacity:.6;overflow:hidden;text-overflow:ellipsis}
.grup{display:grid;gap:2px;padding:6px 0;border-top:1px solid color-mix(in srgb,var(--ink) 16%,transparent)}
html #menu .grup button{display:flex;align-items:center;gap:12px;width:100%;padding:9px 10px;border:0;border-radius:12px;background:none;text-align:left}
html #menu .grup button:hover{background:color-mix(in srgb,var(--acc) 14%,transparent)}
.mi{display:flex}.mi svg{width:19px;height:19px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}`}));
if(user)header();
const yorumlar0=yorumlar;yorumlar=async function(i,hedef){await yorumlar0(i,hedef);hedef.firstElementChild?.after(el('button',{textContent:'+ Kendi listeme ekle',onclick:()=>listeyeEkle(i)}))};
const ozet0=ozet;ozet=async function(uid,rows){const my=seq;await ozet0(uid,rows);const{data}=await db.from('lists').select('*,list_items(item_id)').eq('user_id',uid).order('created_at',{ascending:false});if(my!==seq)return;
if(user?.id===uid)$('profil').append(el('button',{className:'main',textContent:'Yıl özetimi oluştur',onclick:yilOzeti}));
if(data?.length)$('profil').append(el('h2',{textContent:'Listeler'}),el('div',{className:'row'},...data.map(l=>el('button',{textContent:`${l.title} (${l.list_items.length})`,onclick:()=>git('l='+l.id)}))))};
const route0=route;route=function(){const m=location.hash.match(/^#l=([0-9a-f-]{36})$/);if(m){view='liste';listeId=m[1];return true}return route0()};
const load0=load;load=async function(){if(view!=='liste')return load0();const my=++seq;for(const k of['profil','satir','sayfa','liste'])$(k).replaceChildren();return listeSayfasi(my)};
window.onhashchange=()=>{durdur();if(route()){scrollTo(0,0);load()}else if(['i','u','t','liste'].includes(view)){view='k';load()}};
route();

// Uygulamayı indir düğmesi
{let istem=null;const iosMu=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);const kurulu=matchMedia('(display-mode: standalone)').matches||navigator.standalone;
navigator.serviceWorker?.register('/sw.js').catch(()=>{});
addEventListener('beforeinstallprompt',e=>{e.preventDefault();istem=e});
const indir=async()=>{drawer(false);if(istem){istem.prompt();await istem.userChoice;istem=null;return}
const ios=iosMu;
pencere('Uygulamayı indir',el('p',{textContent:ios?'Safari’de Paylaş düğmesine, sonra “Ana Ekrana Ekle”ye dokun.':'Tarayıcı menüsünden “Uygulamayı yükle” ya da “Ana ekrana ekle”yi seç.'}),el('p',{textContent:'Seçenek yoksa siteyi Chrome ya da Edge ile aç.'}))};
if(!kurulu&&iosMu&&!localStorage.kurNot){const paylas='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3M8 6l4-4 4 4M7 10H5v11h14V10h-2"/></svg>';
const kart=el('aside',{id:'kurkart'},el('button',{className:'x',textContent:'✕',ariaLabel:'Kapat',onclick:()=>{localStorage.kurNot=1;kart.remove()}}),el('b',{textContent:'Rabbithole’u uygulama gibi kullan'}),
el('ol',{},el('li',{},el('span',{textContent:'Paylaş düğmesine dokun'}),el('i',{innerHTML:paylas})),el('li',{textContent:'“Ana Ekrana Ekle”yi seç'}),el('li',{textContent:'Sağ üstten “Ekle”ye dokun'})));document.body.append(kart);
document.head.append(el('style',{textContent:`#kurkart{position:fixed;left:12px;right:12px;bottom:calc(86px + env(safe-area-inset-bottom,0px));z-index:12;max-width:420px;margin:auto;padding:14px 16px;background:var(--card);border:1.5px solid var(--ink);border-radius:18px;box-shadow:5px 5px 0 var(--ink)}
#kurkart b{display:block;padding-right:36px}#kurkart ol{margin:8px 0 0;padding-left:20px}#kurkart li{margin:4px 0}#kurkart i{display:inline-block;vertical-align:middle;margin-left:8px}#kurkart i svg{width:22px;height:22px;fill:none;stroke:var(--acc);stroke-width:2;stroke-linecap:round;stroke-linejoin:round}html #kurkart .x{position:absolute;top:8px;right:8px;width:32px;height:32px;padding:0;border-radius:50%}`}))}
if(!kurulu){const b=el('button',{className:'main indir',onclick:indir},el('span',{textContent:'Uygulamayı indir'}));$('yan').querySelector('.yanalt')?.after(b);
window.addEventListener('appinstalled',()=>b.remove());
document.head.append(el('style',{textContent:'html #yan button.indir{margin:10px 6px 0;padding:11px;border-radius:99px;justify-content:center;text-align:center;box-shadow:3px 3px 0 var(--ink)}'}))}}

// Davet bağlantısı: ?davet=KOD
{const kod=new URLSearchParams(location.search).get('davet');
if(/^[0-9a-f-]{36}$/.test(kod||'')){localStorage.davet=kod;history.replaceState(null,'',location.pathname+location.hash);
setTimeout(()=>{if(!user&&db&&!dlg.open)login(true)},2000)}
async function davet(){if(!user)return login(true);
let{data}=await db.from('invites').select('code').eq('user_id',user.id).maybeSingle();
if(!data)({data}=await db.from('invites').insert({user_id:user.id}).select('code').single());
if(!data)return pencere('Arkadaşını davet et',el('p',{textContent:'Bağlantı oluşturulamadı.'}));
const url=location.origin+'/?davet='+data.code,msg=el('p',{role:'status'});
pencere('Arkadaşını davet et',el('p',{textContent:'Bu bağlantıdan üye olan arkadaşınla birbirinizi otomatik takip edersiniz.'}),el('div',{className:'form'},el('input',{readOnly:true,value:url,ariaLabel:'Davet bağlantısı'}),
el('button',{className:'main',textContent:'Bağlantıyı kopyala',onclick:()=>navigator.clipboard.writeText(url).then(()=>msg.textContent='Kopyalandı')}),
navigator.share&&el('button',{textContent:'Paylaş',onclick:()=>navigator.share({title:'Rabbithole',url}).catch(()=>{})})),msg)}
const header1=header;header=function(){header1();if(!user)return;
if(localStorage.davet){const d=localStorage.davet;db.rpc('accept_invite',{davet:d}).then(({error})=>{if(!error)delete localStorage.davet})}
$('menu').querySelector('.grup')?.after(el('div',{className:'grup'},el('button',{onclick:()=>{$('menu').hidden=true;davet()}},el('span',{textContent:'💌'}),el('span',{textContent:'Arkadaşını davet et'}))))};
$('yan').querySelector('.yanalt')?.append(el('button',{onclick:()=>{drawer(false);davet()}},el('span',{textContent:'💌'}),el('span',{textContent:'Arkadaşını davet et'})));
if(user)header()}

// ---- Uygulama hissi, kısayollar, anlık bildirim ----
{const uygulama=matchMedia('(display-mode: standalone)').matches||navigator.standalone;
const ara=()=>{scrollTo({top:0,behavior:'smooth'});$('ara').focus()};
const hedef=new URLSearchParams(location.search).get('git');
if(hedef){history.replaceState(null,'',location.pathname+location.hash);setTimeout(()=>({ara,tavsan,listem:()=>document.querySelector('[data-v=l]').click(),bildirim:()=>user?bildirimler():login(false)})[hedef]?.(),900)}
document.head.append(el('style',{textContent:`
#sayfa>*,#satir>*,#liste>*{animation:gir .35s cubic-bezier(.22,1,.36,1) both}@keyframes gir{from{opacity:0;transform:translateY(14px)}}
button{-webkit-tap-highlight-color:transparent}button:active{scale:.96}
html.uygulama{overscroll-behavior-y:contain}html.uygulama body{-webkit-user-select:none;user-select:none}html.uygulama input,html.uygulama textarea{user-select:text}
html.uygulama nav{left:0;right:0;transform:none;bottom:0;width:100%;border-width:1.5px 0 0;border-radius:24px 24px 0 0;box-shadow:0 -6px 24px #0002;padding:8px 8px calc(8px + env(safe-area-inset-bottom,0px))}
html.uygulama nav button{flex:1;flex-direction:column;gap:2px;font-size:11px;padding:6px 2px}html.uygulama nav button[aria-pressed=true]{flex-grow:1}
#acilis{position:fixed;inset:0;z-index:99;display:grid;place-content:center;justify-items:center;gap:14px;background:#241a33;color:#ff7a5c;font-weight:800;font-size:30px;transition:opacity .4s}
#acilis img{width:128px;border-radius:30px;animation:zip .6s ease-in-out infinite alternate}`}));
if(uygulama){document.documentElement.classList.add('uygulama');
const a=el('div',{id:'acilis'},el('img',{src:'/app-192.png',alt:''}),el('span',{textContent:'rabbithole'}));document.body.append(a);setTimeout(()=>{a.style.opacity=0;setTimeout(()=>a.remove(),400)},900);
const ek=(ad,d,f)=>el('button',{onclick:f},...ikon(d).childNodes,el('span',{textContent:ad}));
document.querySelector('[data-v=k]').after(ek('Ara','M11 18a7 7 0 100-14 7 7 0 000 14zM20 20l-4-4',ara),ek('Tavşan','M9 11C6 8 6 3 8 3s3 4 3 7M15 11c3-3 3-8 1-8s-3 4-3 7M12 21a6 5 0 100-10 6 5 0 000 10z',()=>tavsan()))}
// Anlık bildirim aç/kapat
async function anlik(){if(!user)return login(false);const msg=el('p',{role:'status'});
const calisir='serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;
pencere('Telefon bildirimleri',el('p',{textContent:calisir?'Beğeni, yanıt ve takipçilerden haberin olsun.':'Bu tarayıcı desteklemiyor. iPhone’da önce siteyi ana ekrana ekleyip oradan aç.'}),...(calisir?[el('div',{className:'form'},el('button',{className:'main',textContent:'Bildirimleri aç',onclick:async()=>{try{
if(await Notification.requestPermission()!=='granted')return msg.textContent='İzin verilmedi.';
const{vapid}=await(await fetch('/api/config')).json();if(!vapid)return msg.textContent='Bildirimler henüz ayarlanmadı.';
const key=Uint8Array.from(atob(vapid.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
const reg=await navigator.serviceWorker.ready,sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key});
check(await db.rpc('save_push',{s:sub.toJSON()}));msg.textContent='Bildirimler açık.'}catch(e){msg.textContent='Açılamadı: '+e.message}}}),
el('button',{textContent:'Kapat bu cihazda',onclick:async()=>{const reg=await navigator.serviceWorker.ready,sub=await reg.pushManager.getSubscription();if(sub){await db.from('push_subs').delete().eq('endpoint',sub.endpoint);await sub.unsubscribe()}msg.textContent='Bildirimler kapalı.'}}))]:[]),msg)}
$('yan').querySelector('.yanalt')?.append(el('button',{onclick:()=>{drawer(false);anlik()}},el('span',{textContent:'🔔'}),el('span',{textContent:'Telefon bildirimleri'})))}
