const STORE='vinyl-collection-preview-local-v1', WISH='vinyl-collection-preview-wishlist-v1', PREF='vinyl-collection-preview-settings-v1', PROFILE='vinyl-collection-preview-profile-v1';
const initial=[
{id:'p1',artist:'Pearl Jam',title:'Vs.',year:'1993',format:'2×LP',edition:'Doble vinilo transparente',country:'',color:'Transparente',catalog:'',label:'',features:'',notes:'Comprado en FRAC',created:1},
{id:'p2',artist:'Editors',title:'Surface, Echo & Sound',year:'',format:'LP',edition:'Verde transparente',country:'',color:'Verde',catalog:'',label:'',features:'',notes:'',created:2},
{id:'p3',artist:'Leiva',title:'Monstruos',year:'',format:'LP',edition:'Edición estándar',country:'',color:'',catalog:'',label:'',features:'',notes:'',created:3},
{id:'p4',artist:"Guns N' Roses",title:'Use Your Illusion I',year:'1991',format:'2×LP',edition:'Reedición Geffen 2022',country:'',color:'Negro',catalog:'UPC 602445117307',label:'Geffen',features:'Doble LP negro de 180 g, funda gatefold e inserto',notes:'',created:4}
];
const $=id=>document.getElementById(id), esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function load(key,fallback){try{const x=JSON.parse(localStorage.getItem(key));return x??fallback}catch{return fallback}}
let profile={name:'',artists:'',genres:'',photo:'',...load(PROFILE,{})};\nlet records=load(STORE,initial.slice()), wishes=load(WISH,[]), pendingRecordCoverUrl='', editionMatches=[], editionSearchRun=0, prefs={theme:'auto',fontScale:100,palette:'vinyl',...load(PREF,{})}, editing=null, editingWish=null, currentView='library', coverCandidates=[], coverTarget=null, pendingWishCoverUrl='';
if(!Array.isArray(records))records=initial.slice();if(!Array.isArray(wishes))wishes=[];
records=records.map(r=>({...r,label:r.label||'',features:r.features||'',genre:r.genre||'',barcode:r.barcode||''}));
function normCode(v){return String(v||'').toUpperCase().replace(/[^A-Z0-9]/g,'')}
function duplicateRecord(candidate,excludeId=null){
 const artist=String(candidate.artist||'').trim().toLocaleLowerCase(),title=String(candidate.title||'').trim().toLocaleLowerCase();
 const barcode=String(candidate.barcode||'').replace(/\\D/g,'');
 const catalog=normCode(candidate.catalog);
 return records.find(r=>{
  if(excludeId&&r.id===excludeId)return false;
  const sameAlbum=String(r.artist||'').trim().toLocaleLowerCase()===artist&&String(r.title||'').trim().toLocaleLowerCase()===title;
  const otherBarcode=String(r.barcode||'').replace(/\\D/g,'');
  const otherCatalog=normCode(r.catalog);
  if(barcode&&otherBarcode&&barcode===otherBarcode)return true;
  if(sameAlbum&&catalog&&otherCatalog&&catalog===otherCatalog)return true;
  const sameEdition=sameAlbum&&String(r.year||'')===String(candidate.year||'')&&String(r.format||'')===String(candidate.format||'')&&String(r.country||'').trim().toLowerCase()===String(candidate.country||'').trim().toLowerCase()&&String(r.edition||'').trim().toLowerCase()===String(candidate.edition||'').trim().toLowerCase();
  return sameEdition&&!barcode&&!otherBarcode&&!catalog&&!otherCatalog;
 });
}
function save(){try{localStorage.setItem(STORE,JSON.stringify(records));localStorage.setItem(WISH,JSON.stringify(wishes))}catch(err){alert('No se han podido guardar los cambios en este iPhone. Puede que el almacenamiento esté lleno. Exporta una copia de seguridad antes de continuar.');return false}try{render()}catch(err){console.error('Error al actualizar la vista:',err)}return true}
function theme(){document.documentElement.dataset.theme=prefs.theme||'auto';document.documentElement.dataset.palette=prefs.palette||'vinyl';$('themeSelect').value=prefs.theme||'auto';document.querySelectorAll('.paletteSwatch').forEach(b=>{const selected=b.dataset.palette===(prefs.palette||'vinyl');b.classList.toggle('selected',selected);b.setAttribute('aria-pressed',selected?'true':'false')});const scale=Math.min(140,Math.max(90,Number(prefs.fontScale)||100));document.documentElement.style.setProperty('--font-scale',scale/100);$('fontScale').value=scale;$('fontScaleValue').textContent=scale+'%'}
function render(){
 $('total').textContent=records.length;$('sTotal').textContent=records.length;$('sWishes').textContent=wishes.length;
 $('sArtists').textContent=new Set(records.map(r=>(r.artist||'').toLowerCase())).size;
 $('sDecades').textContent=new Set(records.map(r=>r.year?Math.floor(Number(r.year)/10)*10:null).filter(Boolean)).size;
 const q=$('search').value.toLowerCase(),sort=$('sort').value,fmt=$('filterFormat').value,col=$('filterColor').value,dec=$('filterDecade').value,genre=$('filterGenre').value,artist=$('filterArtist').value;
 const artistSelect=$('filterArtist'),selectedArtist=artistSelect.value,artists=[...new Set(records.map(r=>(r.artist||'').trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'es'));artistSelect.innerHTML='<option value="">Todos los artistas</option>'+artists.map(a=>'<option value="'+esc(a)+'">'+esc(a)+'</option>').join('');artistSelect.value=artists.includes(selectedArtist)?selectedArtist:'';
 const genreSelect=$('filterGenre'),selectedGenre=genreSelect.value,genres=[...new Set(records.map(r=>(r.genre||'').trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'es'));genreSelect.innerHTML='<option value="">Todos los géneros</option>'+genres.map(g=>'<option value="'+esc(g)+'">'+esc(g)+'</option>').join('');genreSelect.value=genres.includes(selectedGenre)?selectedGenre:'';
 let list=records.filter(r=>([r.artist,r.title,r.edition,r.catalog,r.barcode,r.label,r.features,r.notes,r.genre].join(' ')).toLowerCase().includes(q)&&(!genre||r.genre===genre)&&(!artist||r.artist===artist)&&(!fmt||r.format===fmt)&&(!col||(r.color||'').toLowerCase().includes(col.toLowerCase()))&&(!dec||(r.year&&Math.floor(Number(r.year)/10)*10===Number(dec))));
 list.sort((a,b)=>sort==='title'?a.title.localeCompare(b.title):sort==='year'?(Number(b.year)||0)-(Number(a.year)||0):sort==='added'?(b.created||0)-(a.created||0):a.artist.localeCompare(b.artist));
 $('grid').innerHTML=list.map(r=>card(r,'record')).join('');$('grid').classList.toggle('list-view',(prefs.layout||'grid')==='list');document.querySelectorAll('[data-layout]').forEach(b=>{const active=b.dataset.layout===(prefs.layout||'grid');b.classList.toggle('active',active);b.setAttribute('aria-pressed',active?'true':'false')});$('empty').classList.toggle('hidden',records.length>0);
 let wl=wishes.filter(r=>([r.artist,r.title,r.edition,r.catalog,r.notes].join(' ')).toLowerCase().includes(q));
 $('wishGrid').innerHTML=wl.map(r=>card(r,'wish')).join('');$('wishEmpty').classList.toggle('hidden',wishes.length>0);
}
function coverImage(url,alt=''){return url?'<img src="'+esc(url)+'" alt="'+esc(alt)+'" loading="lazy">':''}
function readCover(file){return new Promise((ok,no)=>{const rd=new FileReader();rd.onload=()=>{const im=new Image();im.onload=()=>{const sc=Math.min(1,600/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*sc);c.height=Math.round(im.height*sc);c.getContext('2d').drawImage(im,0,0,c.width,c.height);ok(c.toDataURL('image/jpeg',.72))};im.onerror=no;im.src=rd.result};rd.onerror=no;rd.readAsDataURL(file)})}
function card(r,type){return `<article class="record" data-id="${esc(r.id)}" data-type="${type}"><div class="cover">${coverImage(r.coverUrl,r.artist+' - '+r.title)}${r.coverUrl?'': '◉'}<em>${type==='wish'?'♡ POR ENCONTRAR':'MI COPIA'}</em></div><div class="info"><b>${esc(r.artist)}</b><span>${esc(r.title)}${r.year?' · '+esc(r.year):''}</span>${type==='wish'?'<small class="priority p-'+esc(r.priority||'media')+'">Prioridad '+esc(r.priority||'media')+'</small><div class="wishActions"><button type="button" class="secondary wishEdit">Editar</button><button type="button" class="primary wishMove">Ya lo he comprado</button></div>':''}</div></article>`}
function view(name){currentView=name;['library','wishlist','stats'].forEach(v=>$(v).classList.toggle('hidden',v!==name));document.querySelectorAll('[data-view]').forEach(b=>b.classList.toggle('active',b.dataset.view===name));}
function openRecord(r=null){editionSearchRun++;stopBarcodeScan();editing=r?.id||null;pendingRecordCoverUrl=r?.coverUrl||'';editionMatches=[];$('editionResults').innerHTML='';$('barcodeInput').value='';$('findEdition').disabled=false;$('recordForm').reset();$('formTitle').textContent=r?'Editar vinilo':'Añadir vinilo';$('formEyebrow').textContent=r?'EDITAR REGISTRO':'NUEVO REGISTRO';if(r)Object.keys(r).forEach(k=>{if($('recordForm').elements[k])$('recordForm').elements[k].value=r[k]??''});$('formDialog').showModal()}
function openWish(r=null){editingWish=r?.id||null;pendingWishCoverUrl=r?.coverUrl||'';$('wishForm').reset();$('wishTitle').textContent=r?'Editar deseo':'Añadir a deseos';if(r)Object.keys(r).forEach(k=>{if($('wishForm').elements[k])$('wishForm').elements[k].value=r[k]??''});$('wishCoverPreview').innerHTML=pendingWishCoverUrl?coverImage(pendingWishCoverUrl,'Portada del deseo'):'<span class="muted tip">Sin portada seleccionada</span>';$('wishCoverRemove').classList.toggle('hidden',!pendingWishCoverUrl);$('wishCoverResults').innerHTML='';$('wishDialog').showModal()}
$('add').onclick=$('emptyAdd').onclick=()=>openRecord();$('addWish').onclick=()=>openWish();
$('closeForm').onclick=$('cancelForm').onclick=()=>$('formDialog').close();$('closeWish').onclick=$('cancelWish').onclick=()=>$('wishDialog').close();
$('search').oninput=render;['sort','filterFormat','filterColor','filterDecade','filterGenre','filterArtist'].forEach(id=>$(id).onchange=render);$('advancedFiltersToggle').onclick=()=>{const panel=$('advancedFilters');const opening=panel.classList.contains('hidden');panel.classList.toggle('hidden',!opening);$('advancedFiltersToggle').setAttribute('aria-expanded',opening?'true':'false');$('advancedFiltersToggle').textContent=opening?'Cerrar búsqueda avanzada':'＋ Búsqueda avanzada'};
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>view(b.dataset.view));
$('recordForm').onsubmit=e=>{e.preventDefault();const f=new FormData(e.target),old=records.find(x=>x.id===editing);const item={id:editing||crypto.randomUUID(),artist:f.get('artist').trim(),title:f.get('title').trim(),year:f.get('year'),label:f.get('label'),genre:f.get('genre'),country:f.get('country'),format:f.get('format'),color:f.get('color'),catalog:f.get('catalog'),barcode:f.get('barcode'),edition:f.get('edition'),features:f.get('features'),spotifyUrl:f.get('spotifyUrl').trim(),notes:f.get('notes'),coverUrl:pendingRecordCoverUrl||old?.coverUrl||'',created:old?.created||Date.now()};if(item.spotifyUrl&&!/^https:\/\/open\.spotify\.com\/(?:intl-[a-z]{2}\/)?album\/[A-Za-z0-9]+(?:\?.*)?$/i.test(item.spotifyUrl)){alert('Introduce un enlace válido de un álbum de Spotify (open.spotify.com/album/…).');return}const duplicate=duplicateRecord(item,editing);if(duplicate){alert('Este disco ya está en tu colección: '+duplicate.artist+' — '+duplicate.title+(duplicate.barcode?' (código '+duplicate.barcode+')':duplicate.catalog?' (catálogo '+duplicate.catalog+')':'')+'. No se ha guardado otra copia.');return}const previousRecords=records;records=editing?records.map(x=>x.id===editing?item:x):[item,...records];if(!save()){records=previousRecords;return}$('formDialog').close();editing=null};
$('wishForm').onsubmit=e=>{e.preventDefault();const f=new FormData(e.target),old=wishes.find(x=>x.id===editingWish);const item={id:editingWish||crypto.randomUUID(),artist:f.get('artist').trim(),title:f.get('title').trim(),year:f.get('year'),country:f.get('country'),edition:f.get('edition'),color:f.get('color'),catalog:f.get('catalog'),priority:f.get('priority'),notes:f.get('notes'),coverUrl:pendingWishCoverUrl,created:old?.created||Date.now()};const previousWishes=wishes;wishes=editingWish?wishes.map(x=>x.id===editingWish?item:x):[item,...wishes];if(!save()){wishes=previousWishes;return}$('wishDialog').close();editingWish=null};
async function searchCover(artist,title,resultsId,onPick){
 const out=$(resultsId);if(!out)return;
 out.innerHTML='<p class="muted tip">Buscando en varias fuentes…</p>';
 const found=[],seen=new Set();let services=0;
 const add=(url,item)=>{if(!url||seen.has(url))return;seen.add(url);found.push({...item,coverUrl:url})};
 const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
 const show=()=>{
  coverCandidates=found.slice(0,40);
  if(!coverCandidates.length){out.innerHTML='<p class="muted tip">No se han encontrado imágenes. Prueba con otra escritura del artista o álbum, o sube la portada manualmente.</p>';return}
  out.innerHTML='<p class="muted tip">'+coverCandidates.length+' portadas encontradas. Se combinan imágenes de ediciones y portadas generales; comprueba la edición antes de elegir.</p>'+coverCandidates.map((x,n)=>'<div class="coverCandidate"><img src="'+esc(x.coverUrl)+'" alt="" loading="lazy" onerror="this.style.opacity=\'.15\';this.closest(\'.coverCandidate\').querySelector(\'button\').disabled=true"><div><b>'+esc(x.title)+'</b><small>'+esc(x.artist||artist)+' · '+esc(x.detail||'Portada del álbum')+'</small><button type="button" class="secondary" data-cover-index="'+n+'">Usar esta portada</button></div></div>').join('');
  out.onclick=e=>{const b=e.target.closest('[data-cover-index]');if(!b)return;const x=coverCandidates[Number(b.dataset.coverIndex)];if(x)onPick(x.coverUrl,x)};
 };
 const qArtist=artist.replace(/["\\\\]/g,' ').trim(),qTitle=title.replace(/["\\\\]/g,' ').trim();
 try{
  const q=encodeURIComponent('release:"'+qTitle+'" AND artist:"'+qArtist+'"');
  const res=await fetch('https://musicbrainz.org/ws/2/release/?fmt=json&limit=25&query='+q);
  if(res.ok){
   services++;
   const data=await res.json();
   (data.releases||[]).filter(x=>x.id).forEach(x=>{
    const a=(x['artist-credit']||[]).map(v=>v.name||v.artist?.name||'').join('');
    const label=(x['label-info']||[]).map(v=>[v.label?.name,v['catalog-number']].filter(Boolean).join(' · ')).filter(Boolean).join(', ');
    add('https://coverartarchive.org/release/'+x.id+'/front-500',{title:x.title||title,artist:a,detail:['MusicBrainz · edición',x.date||'Año sin indicar',x.country||'País sin indicar',label].filter(Boolean).join(' · ')});
   });
  }
 }catch(e){}
 await wait(1100);
 try{
  const q=encodeURIComponent('releasegroup:"'+qTitle+'" AND artist:"'+qArtist+'"');
  const res=await fetch('https://musicbrainz.org/ws/2/release-group/?fmt=json&limit=20&query='+q);
  if(res.ok){
   services++;
   const data=await res.json();
   (data['release-groups']||[]).filter(x=>x.id).forEach(x=>{
    const a=(x['artist-credit']||[]).map(v=>v.name||v.artist?.name||'').join('');
    add('https://coverartarchive.org/release-group/'+x.id+'/front-500',{title:x.title||title,artist:a,detail:['MusicBrainz · portada del álbum',x['first-release-date']||'Año sin indicar'].join(' · ')});
   });
  }
 }catch(e){}
 // Apple/iTunes: probar búsqueda combinada y, si no devuelve el álbum,
 // búsquedas independientes por título para títulos con puntuación o indexación irregular.
 const appleQueries=[{term:qArtist+' '+qTitle,countries:['es','us','gb','jp']},{term:qTitle,countries:['es','us']}];
 for(const search of appleQueries){
  for(const country of search.countries){
   try{
    const res=await fetch('https://itunes.apple.com/search?term='+encodeURIComponent(search.term)+'&entity=album&limit=50&country='+country);
    if(!res.ok)continue;
    services++;
    const data=await res.json();
    (data.results||[]).filter(x=>x.artworkUrl100).forEach(x=>{
     const resultTitle=String(x.collectionName||'');
     const resultArtist=String(x.artistName||'');
     const titleMatch=resultTitle.toLowerCase().includes(qTitle.toLowerCase())||qTitle.toLowerCase().includes(resultTitle.toLowerCase());
     const artistMatch=resultArtist.toLowerCase().includes(qArtist.toLowerCase())||qArtist.toLowerCase().includes(resultArtist.toLowerCase());
     if(titleMatch&&artistMatch)add(x.artworkUrl100.replace(/\d+x\d+bb\./,'600x600bb.'),{title:resultTitle||title,artist:resultArtist||artist,detail:['Apple Music · portada general',x.releaseDate?.slice(0,4)||'Año sin indicar',x.primaryGenreName||''].filter(Boolean).join(' · ')});
    });
   }catch(e){}
  }
 }
 show();
 if(!services&&!found.length)out.innerHTML='<p class="muted tip">No se ha podido conectar con los servicios de portadas. Inténtalo más tarde o sube la imagen manualmente.</p>';
}
function details(r,type){const isWish=type==='wish';$('detail').innerHTML=`<div class="dialogHead"><div><p class="eyebrow">${isWish?'LISTA DE DESEOS':'FICHA DEL VINILO'}</p><h2>${esc(r.artist)}</h2></div><button class="ghost" id="closeDetail">✕</button></div><div class="detailCover">${coverImage(r.coverUrl,r.artist+' - '+r.title)||'◉'}</div><div class="coverTools"><div class="coverActions"><button class="secondary" id="uploadDetailCover">Subir imagen</button><button class="secondary" id="removeDetailCover">Quitar imagen</button></div><input id="detailCoverFile" type="file" accept="image/*"><button class="secondary" id="findCover">${r.coverUrl?'Cambiar portada':'Buscar portada'}</button><div id="coverResults"></div></div><h2 class="center">${esc(r.title)}</h2><p class="muted tip center">${esc(r.edition||'Edición sin especificar')}</p><div class="meta">${(isWish?[['Año',r.year],['País',r.country],['Color',r.color],['Catálogo',r.catalog],['Prioridad',r.priority],['Notas',r.notes]]:[['Año',r.year],['Tipo de música',r.genre],['Discográfica',r.label],['País',r.country],['Formato',r.format],['Color',r.color],['Catálogo',r.catalog],['Código de barras',r.barcode],['Edición',r.edition],['Peculiaridades',r.features],['Notas personales',r.notes],['Enlace Spotify',r.spotifyUrl]]).map(([k,v])=>`<div class="${k==='Notas personales'||k==='Enlace Spotify'?'wide':''}"><span>${k}</span><b>${k==='Enlace Spotify'&&/^https:\/\/open\.spotify\.com\/(?:intl-[a-z]{2}\/)?album\/[A-Za-z0-9]+(?:\?.*)?$/i.test(String(v||''))?'<a class="spotifyLink" href="'+esc(v)+'" target="_blank" rel="noopener noreferrer">Abrir álbum en Spotify ↗</a>':esc(v||'—')}</b></div>`).join('')}</div><div class="detailButtons">${isWish?'<button class="primary" id="moveToCollection">Ya lo he comprado</button>':''}<button class="secondary" id="editItem">Editar</button><button class="secondary" id="deleteItem">Eliminar</button></div>`;
$('detailDialog').showModal();coverTarget={id:r.id,type};coverCandidates=[];$('closeDetail').onclick=()=>$('detailDialog').close();$('removeDetailCover').disabled=!r.coverUrl;$('uploadDetailCover').onclick=()=>$('detailCoverFile').click();$('detailCoverFile').onchange=async e=>{const file=e.target.files[0];if(!file)return;try{const url=await readCover(file),arr=coverTarget.type==='wish'?wishes:records,target=arr.find(x=>x.id===coverTarget.id);if(target){target.coverUrl=url;save();const box=$('detail').querySelector('.detailCover');if(box)box.innerHTML=coverImage(url,target.artist+' - '+target.title);$('removeDetailCover').disabled=false}}catch(err){alert('No se pudo guardar la imagen. Prueba con una foto mas pequena.')}e.target.value=''};$('removeDetailCover').onclick=()=>{if(!confirm('Quitar la imagen de este disco?'))return;const arr=coverTarget.type==='wish'?wishes:records,target=arr.find(x=>x.id===coverTarget.id);if(target){target.coverUrl='';save();$('detail').querySelector('.detailCover').innerHTML='◉';$('removeDetailCover').disabled=true}};
$('findCover').onclick=()=>searchCover(r.artist,r.title,'coverResults',(url)=>{const arr=coverTarget.type==='wish'?wishes:records;const target=arr.find(x=>x.id===coverTarget.id);if(!target)return;target.coverUrl=url;save();const box=$('detail').querySelector('.detailCover');if(box)box.innerHTML=coverImage(url,target.artist+' - '+target.title);$('findCover').textContent='Cambiar portada';$('coverResults').innerHTML='<p class="muted tip">Portada guardada.</p>'});

$('editItem').onclick=()=>{$('detailDialog').close();isWish?openWish(r):openRecord(r)};
$('deleteItem').onclick=()=>{if(confirm(isWish?'¿Eliminar este deseo?':'¿Eliminar este disco?')){if(isWish)wishes=wishes.filter(x=>x.id!==r.id);else records=records.filter(x=>x.id!==r.id);save();$('detailDialog').close()}};
if(isWish)$('moveToCollection').onclick=()=>{records.unshift({id:crypto.randomUUID(),artist:r.artist,title:r.title,year:r.year||'',format:'LP',edition:r.edition||'',country:r.country||'',color:r.color||'',catalog:r.catalog||'',label:'',genre:r.genre||'',features:'',notes:r.notes||'',coverUrl:r.coverUrl||'',created:Date.now()});wishes=wishes.filter(x=>x.id!==r.id);save();$('detailDialog').close();view('library')};
}
['grid','wishGrid'].forEach(id=>$(id).onclick=e=>{const c=e.target.closest('[data-id]');if(!c)return;const type=c.dataset.type,arr=type==='wish'?wishes:records,r=arr.find(x=>x.id===c.dataset.id);if(!r)return;if(type==='wish'&&e.target.closest('.wishEdit')){openWish(r);return}if(type==='wish'&&e.target.closest('.wishMove')){records.unshift({id:crypto.randomUUID(),artist:r.artist,title:r.title,year:r.year||'',format:'LP',edition:r.edition||'',country:r.country||'',color:r.color||'',catalog:r.catalog||'',label:'',features:'',notes:r.notes||'',coverUrl:r.coverUrl||'',created:Date.now()});wishes=wishes.filter(x=>x.id!==r.id);save();view('library');return}details(r,type)});
function exportBackup(){const data={app:'Vinyl Collection',version:2,exportedAt:new Date().toISOString(),records,wishes,prefs};const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='vinyl-collection-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
$('backup').onclick=exportBackup;$('exportSettings').onclick=exportBackup;$('importSettings').onclick=()=>$('importFile').click();
$('importFile').onchange=async e=>{const file=e.target.files[0];if(!file)return;try{const data=JSON.parse(await file.text());const nr=Array.isArray(data)?data:data.records,nw=Array.isArray(data.wishes)?data.wishes:[];if(!Array.isArray(nr)||!nr.every(x=>x&&typeof x.artist==='string'&&typeof x.title==='string'))throw Error('Formato no válido');if(!confirm('La importación sustituirá la colección y la lista de deseos actuales. ¿Continuar?'))return;records=nr;wishes=nw;prefs=data.prefs||prefs;localStorage.setItem(STORE,JSON.stringify(records));localStorage.setItem(WISH,JSON.stringify(wishes));localStorage.setItem(PREF,JSON.stringify(prefs));theme();render();alert('Copia restaurada correctamente.')}catch(err){alert('No se pudo importar: '+err.message)}e.target.value=''};
function renderProfile(){
 const name=profile.name?.trim()||'Tu perfil',initials=name==='Tu perfil'?'●':name.slice(0,1).toUpperCase();
 $('profileDisplayName').textContent=name;$('profileName').value=profile.name||'';$('profileArtists').value=profile.artists||'';$('profileGenres').value=profile.genres||'';
 $('profileRecordCount').textContent=records.length;$('profileWishCount').textContent=wishes.length;$('profileArtistCount').textContent=new Set(records.map(r=>(r.artist||'').trim().toLowerCase()).filter(Boolean)).size;
 const avatar=profile.photo?'<img src="'+profile.photo+'" alt="Foto de perfil">':initials;
 $('profileAvatarLarge').innerHTML=avatar;$('profileNavAvatar').innerHTML=avatar;
}
function openProfile(){$('profileDialog').showModal();renderProfile()}
$('profileTop').onclick=openProfile;$('bottomProfile').onclick=openProfile;$('closeProfile').onclick=()=>$('profileDialog').close();
$('openProfileSettings').onclick=()=>{$('profileDialog').close();$('settingsDialog').showModal()};
$('profileForm').onsubmit=e=>{e.preventDefault();profile.name=$('profileName').value.trim();profile.artists=$('profileArtists').value.trim();profile.genres=$('profileGenres').value.trim();try{localStorage.setItem(PROFILE,JSON.stringify(profile));renderProfile();$('profileDialog').close()}catch(err){alert('No se pudo guardar el perfil. Prueba con una foto más pequeña.')}};
$('profilePhoto').onchange=e=>{const file=e.target.files?.[0];if(!file)return;if(!file.type.startsWith('image/'))return;const reader=new FileReader();reader.onload=()=>{const img=new Image();img.onload=()=>{const canvas=document.createElement('canvas'),size=320;canvas.width=size;canvas.height=size;const ctx=canvas.getContext('2d'),scale=Math.max(size/img.width,size/img.height),w=img.width*scale,h=img.height*scale;ctx.drawImage(img,(size-w)/2,(size-h)/2,w,h);profile.photo=canvas.toDataURL('image/jpeg',.78);renderProfile()};img.src=reader.result};reader.readAsDataURL(file);e.target.value=''};
$('removeProfilePhoto').onclick=()=>{profile.photo='';renderProfile()};
$('settingsBtn').onclick=()=>$('settingsDialog').showModal();$('closeSettings').onclick=()=>$('settingsDialog').close();$('themeSelect').onchange=e=>{prefs.theme=e.target.value;localStorage.setItem(PREF,JSON.stringify(prefs));theme()};document.querySelectorAll('.paletteSwatch').forEach(b=>b.onclick=()=>{prefs.palette=b.dataset.palette;localStorage.setItem(PREF,JSON.stringify(prefs));theme()});document.querySelectorAll('[data-layout]').forEach(b=>b.onclick=()=>{prefs.layout=b.dataset.layout;localStorage.setItem(PREF,JSON.stringify(prefs));render()});$('fontScale').oninput=e=>{const scale=Math.min(140,Math.max(90,Number(e.target.value)||100));prefs.fontScale=scale;document.documentElement.style.setProperty('--font-scale',scale/100);$('fontScaleValue').textContent=scale+'%'};$('fontScale').onchange=()=>localStorage.setItem(PREF,JSON.stringify(prefs));
$('wishFindCover').onclick=()=>{const artist=$('wishForm').elements.artist.value.trim(),title=$('wishForm').elements.title.value.trim();if(!artist||!title){$('wishCoverResults').innerHTML='<p class="muted tip">Escribe primero el artista y el álbum.</p>';return}searchCover(artist,title,'wishCoverResults',url=>{pendingWishCoverUrl=url;$('wishCoverPreview').innerHTML=coverImage(url,'Portada del deseo');$('wishCoverResults').innerHTML='<p class="muted tip">Portada seleccionada. Se guardará al guardar el deseo.</p>'})};
$('wishCoverFile').onchange=async e=>{const file=e.target.files[0];if(!file)return;try{pendingWishCoverUrl=await readCover(file);$('wishCoverPreview').innerHTML=coverImage(pendingWishCoverUrl,'Portada del deseo');$('wishCoverRemove').classList.remove('hidden')}catch(err){alert('No se pudo cargar la imagen.')}e.target.value=''};$('wishCoverRemove').onclick=()=>{pendingWishCoverUrl='';$('wishCoverPreview').innerHTML='<span class="muted tip">Sin portada seleccionada</span>';$('wishCoverRemove').classList.add('hidden')};
let musicBrainzLastRequestAt=0;
const waitMs=ms=>new Promise(resolve=>setTimeout(resolve,ms));
function retryDelay(response,attempt){
 const header=response?.headers?.get('Retry-After')||'';
 const seconds=Number(header);
 if(Number.isFinite(seconds)&&seconds>0)return Math.min(seconds,8)*1000;
 const date=Date.parse(header);
 if(Number.isFinite(date)&&date>Date.now())return Math.min(date-Date.now(),8000);
 return attempt===1?1600:3200;
}
async function fetchMusicBrainz(url){
 let lastError;
 for(let attempt=0;attempt<3;attempt++){
  const wait=Math.max(0,1100-(Date.now()-musicBrainzLastRequestAt));
  if(wait)await waitMs(wait);
  musicBrainzLastRequestAt=Date.now();
  try{
   const response=await fetch(url);
   if(![429,500,502,503,504].includes(response.status))return response;
   if(attempt===2)return response;
   await waitMs(retryDelay(response,attempt+1));
  }catch(error){
   lastError=error;
   if(attempt===2)throw error;
   await waitMs(attempt===0?1600:3200);
  }
 }
 if(lastError)throw lastError;
 throw new Error('MusicBrainz no disponible');
}
async function fetchWithRetry(url,attempts=3){
 let lastError;
 for(let attempt=0;attempt<attempts;attempt++){
  try{
   const response=await fetch(url);
   if(![429,500,502,503,504].includes(response.status)||attempt===attempts-1)return response;
   await waitMs(retryDelay(response,attempt+1));
  }catch(error){
   lastError=error;
   if(attempt===attempts-1)throw error;
   await waitMs(attempt===0?1200:2600);
  }
 }
 if(lastError)throw lastError;
 throw new Error('Servicio temporalmente no disponible');
}
async function findEditionByBarcodeOnce(){
 const barcode=$('barcodeInput').value.trim(),out=$('editionResults'),button=$('findEdition'),f=$('recordForm');
 const artist=f.elements.artist?.value.trim()||'',title=f.elements.title?.value.trim()||'',catalog=f.elements.catalog?.value.trim()||'';
 const run=++editionSearchRun;
 if(barcode&&!/^[0-9]{8,14}$/.test(barcode)){out.innerHTML='<p class="muted tip">El código debe tener entre 8 y 14 cifras. También puedes dejarlo vacío y buscar por artista y álbum.</p>';return}
 if(!barcode&&!catalog&&(!artist||!title)){out.innerHTML='<p class="muted tip">Para buscar sin código de barras, escribe el artista y el álbum. También puedes buscar por número de catálogo.</p>';return}
 button.disabled=true;out.innerHTML='<p class="muted tip">Buscando en MusicBrainz y Apple…</p>';editionMatches=[];
 const mbMatches=[], barcodeVariants=barcode?[barcode]:[];let musicBrainzAvailable=false,appleAvailable=false;
 if(barcode.length===13&&barcode.startsWith('0'))barcodeVariants.push(barcode.slice(1));
 if(barcode.length===12)barcodeVariants.push('0'+barcode);
 const queries=[];
 barcodeVariants.forEach(code=>queries.push('barcode:'+code));
 if(catalog)queries.push('catno:"'+catalog.replace(/["\\]/g,' ')+'"');
 if(artist&&title)queries.push('release:"'+title.replace(/["\\]/g,' ')+'" AND artist:"'+artist.replace(/["\\]/g,' ')+'"');
 const seenReleaseIds=new Set();
 for(const query of queries){
  if(run!==editionSearchRun)return;
  try{
   const response=await fetchMusicBrainz('https://musicbrainz.org/ws/2/release/?fmt=json&limit=50&query='+encodeURIComponent(query));
   if(response.ok){
    musicBrainzAvailable=true;
    const data=await response.json();
    (data.releases||[]).filter(x=>x.id&&!seenReleaseIds.has(x.id)).forEach(x=>{
     seenReleaseIds.add(x.id);
     const releaseArtist=(x['artist-credit']||[]).map(v=>(v.name||v.artist?.name||'')+(v.joinphrase||'')).join('');
     const labels=(x['label-info']||[]).map(v=>[v.label?.name,v['catalog-number']].filter(Boolean).join(' · ')).filter(Boolean);
     mbMatches.push({source:'MusicBrainz',id:x.id,artist:releaseArtist,title:x.title||'',year:(x.date||'').slice(0,4),country:x.country||'',label:labels[0]?.split(' · ')[0]||'',catalog:labels.join(', '),format:'',detail:['MusicBrainz',x.date||'Año sin indicar',x.country||'País sin indicar',labels.join(', ')||'Catálogo sin indicar','Formato por comprobar'].join(' · '),coverUrl:'https://coverartarchive.org/release/'+x.id+'/front-250'});
    });
   }
  }catch(e){}
 }
 let appleMatches=[];
 if(barcode){
  for(const code of barcodeVariants){
   for(const country of ['es','us','gb','jp']){
    if(run!==editionSearchRun)return;
    try{
     const response=await fetchWithRetry('https://itunes.apple.com/lookup?upc='+encodeURIComponent(code)+'&entity=album&country='+country);
     if(response.ok){appleAvailable=true;const data=await response.json(),items=(data.results||[]).filter(x=>x.wrapperType==='collection'||x.collectionType==='Album');if(items.length){appleMatches=items;break}}
    }catch(e){}
   }
   if(appleMatches.length)break;
  }
 }
 if(artist&&title){
  try{
   const response=await fetchWithRetry('https://itunes.apple.com/search?term='+encodeURIComponent(artist+' '+title)+'&entity=album&limit=15&country=es');
   if(response.ok){appleAvailable=true;const data=await response.json();appleMatches=[...appleMatches,...(data.results||[])];}
  }catch(e){}
 }
 appleMatches=appleMatches.filter(x=>x.collectionName&&x.artistName).map(x=>({
  source:'Apple Music',appleId:x.collectionId,artist:x.artistName,title:x.collectionName,year:(x.releaseDate||'').slice(0,4),country:'',label:'',catalog:'',format:'',
  detail:['Apple Music',(x.releaseDate||'').slice(0,4)||'Año sin indicar','Portada general; edición física sin confirmar'].join(' · '),
  coverUrl:(x.artworkUrl100||'').replace(/\d+x\d+bb\./,'600x600bb.')
 }));
 if(run!==editionSearchRun)return;
 const seen=new Set();
 editionMatches=[...mbMatches,...appleMatches].filter(x=>{
  const key=(x.artist+'|'+x.title+'|'+x.year).toLowerCase();
  if(seen.has(key))return false;seen.add(key);return true;
 });
 if(!editionMatches.length){
  out.innerHTML=!musicBrainzAvailable&&!appleAvailable?'<p class="muted tip">No se ha podido conectar con los servicios de búsqueda (MusicBrainz / Apple Music). No significa que el código no exista. Espera un poco y vuelve a intentarlo; si persiste, busca por artista y álbum o completa la ficha manualmente.</p>':'<p class="muted tip">No hemos encontrado coincidencias para ese código. Puede que la edición no esté catalogada en estas bases de datos. Prueba con artista y álbum o con el número de catálogo; también puedes completar la ficha manualmente.</p>';
  return;
 }
 out.innerHTML='<p class="muted tip">'+editionMatches.length+' posible(s) resultado(s). Se han combinado búsquedas por código, catálogo y/o artista y álbum. Comprueba que coincidan con tu edición física.</p>'+
  editionMatches.map((x,i)=>'<div class="coverCandidate editionCandidate"><img src="'+esc(x.coverUrl)+'" alt="" onerror="this.remove()"><div><b>'+esc(x.artist)+' — '+esc(x.title)+'</b><small>'+esc(x.detail)+'</small><button type="button" class="secondary" data-edition-index="'+i+'">Usar estos datos</button></div></div>').join('');
}
let queuedBarcodeSearch=false;
async function findEditionByBarcode(){
 const button=$('findEdition');
 if(button.disabled){queuedBarcodeSearch=true;return}
 queuedBarcodeSearch=false;button.disabled=true;
 try{await findEditionByBarcodeOnce()}
 catch(error){$('editionResults').innerHTML='<p class="muted tip">Ha ocurrido un error al buscar. Puedes volver a intentarlo o completar la ficha manualmente.</p>'}
 finally{
  button.disabled=false;
  if(queuedBarcodeSearch&&$('formDialog').open){queuedBarcodeSearch=false;setTimeout(()=>findEditionByBarcode(),0)}
 }
}
$('findEdition').addEventListener('click',findEditionByBarcode);
$('editionResults').addEventListener('click',async e=>{
 const button=e.target.closest('[data-edition-index]');if(!button)return;
 const x=editionMatches[Number(button.dataset.editionIndex)];if(!x)return;
 const out=$('editionResults'),f=$('recordForm');
 button.disabled=true;
 if(x.source==='Apple Music'){
  const values={artist:x.artist,title:x.title,year:x.year};
  Object.keys(values).forEach(k=>{if(f.elements[k]&&values[k])f.elements[k].value=values[k]});
  f.elements.barcode.value=$('barcodeInput').value.trim();
  pendingRecordCoverUrl=x.coverUrl||'';
  out.innerHTML='<p class="muted tip">Datos de Apple seleccionados. Apple no confirma el prensado ni el formato físico: completa y revisa discográfica, país, catálogo y edición antes de guardar.</p>';
  return;
 }
 out.insertAdjacentHTML('beforeend','<p class="muted tip">Completando los datos de MusicBrainz…</p>');
 try{
  const response=await fetchMusicBrainz('https://musicbrainz.org/ws/2/release/'+x.id+'?fmt=json&inc=artist-credits+labels+media');
  if(!response.ok)throw Error('No se pudo ampliar la ficha');
  const full=await response.json();
  const artist=(full['artist-credit']||[]).map(v=>(v.name||v.artist?.name||'')+(v.joinphrase||'')).join('');
  const labels=(full['label-info']||[]).map(v=>[v.label?.name,v['catalog-number']].filter(Boolean).join(' · ')).filter(Boolean);
  const media=full.media||[],first=media.find(m=>/vinyl/i.test(m.format||''))||media[0],formatText=first?.format||'';
  let format='';
  if(media.length>1)format=media.length+'×LP';
  else if(/7/i.test(formatText))format='7”';
  else if(/10/i.test(formatText))format='10”';
  else if(/12/i.test(formatText))format='12”';
  else if(/vinyl/i.test(formatText))format='LP';
  else if(formatText)format='Otro';
  const values={artist:artist||x.artist,title:full.title||x.title,year:(full.date||x.year||'').slice(0,4),country:full.country||x.country,label:labels[0]?.split(' · ')[0]||x.label,catalog:labels.join(', ')||x.catalog,format};
  Object.keys(values).forEach(k=>{if(f.elements[k]&&values[k])f.elements[k].value=values[k]});
  f.elements.barcode.value=$('barcodeInput').value.trim();pendingRecordCoverUrl=x.coverUrl||'';
  out.innerHTML='<p class="muted tip">Edición seleccionada y datos ampliados. Revisa la ficha antes de guardar.</p>';
 }catch(err){button.disabled=false;out.insertAdjacentHTML('beforeend','<p class="muted tip">No se pudieron ampliar los datos; puedes revisar y completar la ficha manualmente.</p>')}
});
let barcodeReader=null,barcodeHandled=false;
const scanBarcodeButton=$('scanBarcode'),stopBarcodeButton=$('stopBarcode'),scannerBox=$('scannerBox'),barcodeVideo=$('barcodeVideo');
function stopBarcodeScan(){try{barcodeReader?.reset()}catch(e){}barcodeReader=null;if(barcodeVideo?.srcObject){barcodeVideo.srcObject.getTracks().forEach(t=>t.stop());barcodeVideo.srcObject=null}scannerBox?.classList.add('hidden');stopBarcodeButton?.classList.add('hidden');scanBarcodeButton?.classList.remove('hidden')}
scanBarcodeButton?.addEventListener('click',async()=>{barcodeHandled=false;$('barcodeInput').value='';editionMatches=[];$('editionResults').innerHTML='';$('scannerStatus').textContent='Preparando cámara…';if(!window.ZXingBrowser){$('scannerStatus').textContent='No se ha podido cargar el lector. Comprueba la conexión e inténtalo de nuevo.';scannerBox.classList.remove('hidden');return}try{scannerBox.classList.remove('hidden');$('scannerStatus').textContent='Solicitando acceso a la cámara…';scanBarcodeButton.classList.add('hidden');stopBarcodeButton.classList.remove('hidden');barcodeReader=new ZXingBrowser.BrowserMultiFormatReader();await barcodeReader.decodeFromVideoDevice(undefined,barcodeVideo,(result,error)=>{if(result&&!barcodeHandled){barcodeHandled=true;const code=result.getText();$('barcodeInput').value=code;$('scannerStatus').textContent='Código leído: '+code;stopBarcodeScan();$('barcodeInput').focus();setTimeout(()=>findEditionByBarcode(),250)}});$('scannerStatus').textContent='Enfoca el código de barras dentro del recuadro.'}catch(err){stopBarcodeScan();scannerBox.classList.remove('hidden');$('scannerStatus').textContent=err?.name==='NotAllowedError'?'No hay permiso para usar la cámara. Actívalo en los ajustes de Safari.':'No se pudo iniciar la cámara. Abre la app desde Safari con conexión HTTPS.'}});
stopBarcodeButton?.addEventListener('click',stopBarcodeScan);
$('formDialog').addEventListener('close',()=>{editionSearchRun++;queuedBarcodeSearch=false;stopBarcodeScan();editionMatches=[];$('editionResults').innerHTML='';$('barcodeInput').value='';$('findEdition').disabled=false});$('closeForm').addEventListener('click',stopBarcodeScan);$('cancelForm').addEventListener('click',stopBarcodeScan);
$('recordForm').addEventListener('submit',stopBarcodeScan);
theme();render();renderProfile();if('serviceWorker'in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
$('bottomSearch').onclick=()=>{$('search').focus();$('search').scrollIntoView({behavior:'smooth',block:'center'});};
