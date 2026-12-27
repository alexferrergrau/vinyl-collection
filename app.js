const STORE='vinyl-collection-local-v1';
const initial=[
{id:'p1',artist:'Pearl Jam',title:'Vs.',year:'1993',format:'2×LP',edition:'Doble vinilo transparente',country:'',color:'Transparente',catalog:'',notes:'Comprado en FRAC',created:1},
{id:'p2',artist:'Editors',title:'Surface, Echo & Sound',year:'',format:'LP',edition:'Verde transparente',country:'',color:'Verde',catalog:'',notes:'',created:2},
{id:'p3',artist:'Leiva',title:'Monstruos',year:'',format:'LP',edition:'Edición estándar',country:'',color:'',catalog:'',notes:'',created:3},
{id:'p4',artist:"Guns N' Roses",title:'Use Your Illusion I',year:'1991',format:'2×LP',edition:'Reedición Geffen 2022 · 180 g',country:'',color:'Negro',catalog:'UPC 602445117307',notes:'Gatefold e inserto',created:4}
];
let records=read();let editing=null;
function read(){try{const x=JSON.parse(localStorage.getItem(STORE));return Array.isArray(x)?x:initial.slice()}catch{return initial.slice()}}
function persist(){localStorage.setItem(STORE,JSON.stringify(records));render()}
const $=id=>document.getElementById(id);
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function render(){
 $('total').textContent=records.length;$('sTotal').textContent=records.length;
 $('sArtists').textContent=new Set(records.map(r=>r.artist.toLowerCase())).size;
 $('sDecades').textContent=new Set(records.map(r=>r.year?Math.floor(Number(r.year)/10)*10:null).filter(Boolean)).size;
 const q=$('search').value.toLowerCase(),sort=$('sort').value;
 let list=records.filter(r=>(r.artist+' '+r.title+' '+(r.edition||'')+' '+(r.catalog||'')).toLowerCase().includes(q));
 list.sort((a,b)=>sort==='title'?a.title.localeCompare(b.title):sort==='year'?(Number(b.year)||0)-(Number(a.year)||0):sort==='added'?(b.created||0)-(a.created||0):a.artist.localeCompare(b.artist));
 $('grid').innerHTML=list.map(r=>`<article class="record" data-id="${esc(r.id)}"><div class="cover"><em>MI COPIA</em>◉</div><div class="info"><b>${esc(r.artist)}</b><span>${esc(r.title)}${r.year?' · '+esc(r.year):''}</span></div></article>`).join('');
 $('empty').classList.toggle('hidden',records.length>0);
}
function view(name){$('library').classList.toggle('hidden',name!=='library');$('stats').classList.toggle('hidden',name!=='stats');document.querySelectorAll('[data-view]').forEach(b=>b.classList.toggle('active',b.dataset.view===name))}
function openForm(record=null){editing=record?.id||null;$('recordForm').reset();$('formTitle').textContent=record?'Editar vinilo':'Añadir vinilo';if(record){for(const [k,v] of Object.entries(record)){if($('recordForm').elements[k])$('recordForm').elements[k].value=v??''}}$('formDialog').showModal()}
$('add').onclick=$('emptyAdd').onclick=$('bottomAdd').onclick=()=>openForm();
$('closeForm').onclick=$('cancelForm').onclick=()=>$('formDialog').close();
$('search').oninput=render;$('sort').onchange=render;
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>view(b.dataset.view));
$('recordForm').onsubmit=e=>{e.preventDefault();const f=new FormData(e.target);const item={id:editing||crypto.randomUUID(),artist:f.get('artist').trim(),title:f.get('title').trim(),year:f.get('year'),format:f.get('format'),edition:f.get('edition'),country:f.get('country'),color:f.get('color'),catalog:f.get('catalog'),notes:f.get('notes'),created:editing?(records.find(x=>x.id===editing)?.created||Date.now()):Date.now()};if(editing)records=records.map(x=>x.id===editing?item:x);else records.unshift(item);persist();$('formDialog').close();editing=null};
$('grid').onclick=e=>{const card=e.target.closest('[data-id]');if(!card)return;const r=records.find(x=>x.id===card.dataset.id);if(!r)return;
$('detail').innerHTML=`<div class="dialogHead"><div><p class="eyebrow">FICHA DEL VINILO</p><h2>${esc(r.artist)}</h2></div><button class="ghost" id="closeDetail">✕</button></div><div class="detailCover">◉</div><h2 style="text-align:center">${esc(r.title)}</h2><p class="muted tip" style="text-align:center">${esc(r.edition||'Edición sin especificar')}</p><div class="meta">${[['Año',r.year],['Formato',r.format],['País',r.country],['Color',r.color],['Catálogo',r.catalog],['Notas',r.notes]].map(([k,v])=>`<div><span>${k}</span><b>${esc(v||'—')}</b></div>`).join('')}</div><div class="detailButtons"><button class="secondary" id="edit">Editar</button><button class="secondary" id="delete">Eliminar</button></div>`;
$('detailDialog').showModal();$('closeDetail').onclick=()=>$('detailDialog').close();$('edit').onclick=()=>{$('detailDialog').close();openForm(r)};$('delete').onclick=()=>{if(confirm('¿Eliminar este disco?')){records=records.filter(x=>x.id!==r.id);persist();$('detailDialog').close()}}};
$('backup').onclick=()=>{const blob=new Blob([JSON.stringify({app:'Vinyl Collection',version:1,records},null,2)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='vinyl-collection-backup.json';a.click();URL.revokeObjectURL(a.href)};
if('serviceWorker'in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
render();