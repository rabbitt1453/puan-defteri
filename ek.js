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
const header0=header;header=function(){header0();zil();if(user)$('menu').prepend(el('button',{textContent:'Yıl özetim',onclick:()=>{$('menu').hidden=true;yilOzeti()}}),...(admin?[el('button',{textContent:'Şikâyetler',onclick:()=>{$('menu').hidden=true;sikayetler()}})]:[]))};
const yorumlar0=yorumlar;yorumlar=async function(i,hedef){await yorumlar0(i,hedef);hedef.firstElementChild?.after(el('button',{textContent:'+ Kendi listeme ekle',onclick:()=>listeyeEkle(i)}))};
const ozet0=ozet;ozet=async function(uid,rows){const my=seq;await ozet0(uid,rows);const{data}=await db.from('lists').select('*,list_items(item_id)').eq('user_id',uid).order('created_at',{ascending:false});if(my!==seq)return;
if(user?.id===uid)$('profil').append(el('button',{className:'main',textContent:'Yıl özetimi oluştur',onclick:yilOzeti}));
if(data?.length)$('profil').append(el('h2',{textContent:'Listeler'}),el('div',{className:'row'},...data.map(l=>el('button',{textContent:`${l.title} (${l.list_items.length})`,onclick:()=>git('l='+l.id)}))))};
const route0=route;route=function(){const m=location.hash.match(/^#l=([0-9a-f-]{36})$/);if(m){view='liste';listeId=m[1];return true}return route0()};
const load0=load;load=async function(){if(view!=='liste')return load0();const my=++seq;for(const k of['profil','satir','sayfa','liste'])$(k).replaceChildren();return listeSayfasi(my)};
window.onhashchange=()=>{durdur();if(route()){scrollTo(0,0);load()}else if(['i','u','t','liste'].includes(view)){view='k';load()}};
route();
