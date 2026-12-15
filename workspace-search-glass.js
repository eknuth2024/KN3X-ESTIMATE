(()=>{
'use strict';
const search=document.getElementById('invoiceHeaderSearch'),input=search?.querySelector('input');
if(!input)return;
const media=matchMedia('(min-width:0px)'),es=()=>document.documentElement.lang==='es';
const normalize=value=>String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
let opened=false,scope='all',active=0,rows=[],matches=[],loading=false,limit=60;
const scopes={all:['All','Todo'],people:['People','Personas'],documents:['Documents','Documentos'],projects:['Projects','Proyectos'],accounting:['Movements','Movimientos'],services:['Services / materials','Servicios / materiales']};
const groups={people:['customerLedger','ledger'],documents:['estimate','invoice'],projects:['projects'],accounting:['cashflow'],services:['services','materials']};
const names={projects:['Projects','Proyectos'],customerLedger:['Customers','Clientes'],estimate:['Estimate','Presupuesto'],invoice:['Invoice','Factura'],ledger:['Vendors','Proveedores'],cashflow:['Movements','Movimientos'],materials:['Materials / equipment','Materiales / equipos'],services:['Services','Servicios']};

const iconColors={
 estimate:['#2563eb','#8ab8ff'],invoice:['#c75b14','#ffb578'],projects:['#7c3aed','#c5a4ff'],
 customerLedger:['#087f91','#74dcea'],ledger:['#be185d','#ff9dc3'],cashflow:['#a96b08','#f9d36b'],
 materials:['#0b875b','#79e4b1'],services:['#d13438','#ff9da2']
};
function resultIcon(view){
 const selector={estimate:'[data-sidebar-view="estimate"] svg',invoice:'[data-sidebar-view="invoice"] svg',projects:'[data-sidebar-view="projects"] svg',ledger:'#desktop-team-toggle .desktop-menu-icon'}[view];
 const source=selector&&document.querySelector(selector);
 if(source){const copy=source.cloneNode(true);copy.removeAttribute('id');copy.setAttribute('class','workspace-search-category-svg');copy.setAttribute('aria-hidden','true');return copy;}
 const paths={
 customerLedger:'<path d="M5 3h15v18H5zM2 7h5M2 12h5M2 17h5"/><circle cx="12.5" cy="9" r="2.5"/><path d="M9 17v-1a3.5 3.5 0 0 1 7 0v1"/>',
 cashflow:'<path d="M7 20V4M3 8l4-4 4 4M17 4v16M13 16l4 4 4-4"/>',
 materials:'<path d="m3 7 9-4 9 4v11l-9 4-9-4V7Zm0 0 9 4 9-4M12 11v11M7.5 5 16.5 9"/>',
 services:'<path d="m14 6 4-4 4 4-4 4M15 9 5 19l-3-3L12 6M3 2l5 2 1 4-3 1-4-4 1-3ZM14 14l7 7M18 14l3 3"/>'
 };
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('fill','none');svg.setAttribute('stroke','currentColor');svg.setAttribute('stroke-width','1.7');svg.setAttribute('stroke-linecap','round');svg.setAttribute('stroke-linejoin','round');svg.setAttribute('aria-hidden','true');svg.setAttribute('class','workspace-search-category-svg');svg.innerHTML=paths[view]||paths.services;return svg;
}

const shade=document.createElement('div');shade.id='workspaceSearchShade';shade.hidden=true;
const dialog=document.createElement('section');dialog.id='desktopWorkspaceSearch';dialog.hidden=true;dialog.setAttribute('role','dialog');dialog.setAttribute('aria-modal','true');
const top=document.createElement('div');top.className='workspace-search-top';
const icon=document.createElement('span');icon.className='workspace-search-magnifier';icon.setAttribute('aria-hidden','true');icon.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></svg>';
const field=document.createElement('input');field.type='search';field.autocomplete='off';field.setAttribute('role','combobox');field.setAttribute('aria-autocomplete','list');field.setAttribute('aria-controls','desktopSearchList');field.setAttribute('aria-expanded','true');
const close=document.createElement('button');close.type='button';close.className='workspace-search-close';close.textContent='Esc';close.onclick=()=>hide(true);
top.append(icon,field,close);
const tabs=document.createElement('div');tabs.className='workspace-search-scopes';tabs.setAttribute('role','group');
const list=document.createElement('div');list.id='desktopSearchList';list.setAttribute('role','listbox');
const footer=document.createElement('div');footer.className='workspace-search-footer';const help=document.createElement('span'),count=document.createElement('span');count.setAttribute('role','status');const more=document.createElement('button');more.type='button';more.className='workspace-search-more';more.hidden=true;more.onclick=()=>{const top=list.scrollTop;limit+=60;render();list.scrollTop=top;};footer.append(help,more,count);
dialog.append(top,tabs,list,footer);document.body.append(shade,dialog);
Object.entries(scopes).forEach(([key])=>{const b=document.createElement('button');b.type='button';b.dataset.scope=key;b.onclick=()=>{scope=key;active=0;limit=60;render();field.focus();};tabs.append(b);});
function hide(restore=false){opened=false;dialog.hidden=true;shade.hidden=true;input.setAttribute('aria-expanded','false');field.removeAttribute('aria-activedescendant');if(restore)input.focus();}
function show(){
 if(!media.matches||opened)return;
 opened=true;scope='all';active=0;limit=60;loading=true;field.value=input.value;
 document.getElementById('workspaceSearchResults').hidden=true;
 dialog.hidden=false;shade.hidden=false;input.setAttribute('aria-expanded','true');render();field.focus();
}
function match(){
 const terms=normalize(field.value.trim()).split(/\s+/).filter(Boolean);if(!terms.length)return [];
 return rows.map((row,index)=>({row,index,label:normalize(row.label),hay:normalize(row.label+' '+row.details)}))
 .filter(item=>terms.every(t=>item.hay.includes(t)))
 .sort((a,b)=>(Number(b.label.startsWith(terms[0]))*4+Number(terms.every(t=>b.label.includes(t)))*2)-(Number(a.label.startsWith(terms[0]))*4+Number(terms.every(t=>a.label.includes(t)))*2)||a.index-b.index).map(x=>x.row);
}
function highlight(node,value,terms){
 const text=String(value||''),norm=normalize(text),ranges=[];terms.forEach(t=>{let p=norm.indexOf(t);while(p>=0){ranges.push([p,p+t.length]);p=norm.indexOf(t,p+t.length);}});
 ranges.sort((a,b)=>a[0]-b[0]);let cursor=0;for(const [start,end] of ranges){if(start<cursor)continue;node.append(document.createTextNode(text.slice(cursor,start)));let mark=document.createElement('mark');mark.textContent=text.slice(start,end);node.append(mark);cursor=end;}node.append(document.createTextNode(text.slice(cursor)));
}
function select(){
 const items=Array.from(list.querySelectorAll('[role="option"]'));active=Math.max(0,Math.min(active,items.length-1));
 items.forEach((b,i)=>b.setAttribute('aria-selected',String(i===active)));
 if(items[active])field.setAttribute('aria-activedescendant',items[active].id);else field.removeAttribute('aria-activedescendant');
}
function render(){
 if(!opened)return;
 dialog.setAttribute('aria-label',es()?'Buscar en el programa':'Search the workspace');
 field.placeholder=es()?'Buscar en todo el programa…':'Search all program data…';field.setAttribute('aria-label',field.placeholder);
 close.setAttribute('aria-label',es()?'Cerrar búsqueda':'Close search');tabs.setAttribute('aria-label',es()?'Filtrar resultados':'Filter results');
 const all=match(),filtered=all.filter(r=>scope==='all'||groups[scope].includes(r.view));matches=filtered.slice(0,limit);
 tabs.querySelectorAll('button').forEach(b=>{const key=b.dataset.scope,n=key==='all'?all.length:all.filter(r=>groups[key].includes(r.view)).length;b.textContent=scopes[key][es()?1:0]+(field.value.trim()?' '+n:'');b.setAttribute('aria-pressed',String(scope===key));});
 list.replaceChildren();const terms=normalize(field.value.trim()).split(/\s+/).filter(Boolean);
 if(!matches.length){const empty=document.createElement('div');empty.className='workspace-search-empty';empty.textContent=!terms.length?(es()?'Escribe para buscar clientes, presupuestos, facturas, proyectos y servicios.':'Type to find customers, estimates, invoices, projects and services.'):loading?(es()?'Buscando…':'Searching…'):(es()?'No se encontraron coincidencias. Prueba con otro nombre o número.':'No matches found. Try another name or number.');list.append(empty);}
 matches.forEach((row,i)=>{
  const b=document.createElement('button');b.type='button';b.className='workspace-search-result';b.id='workspace-search-option-'+i;b.tabIndex=-1;b.setAttribute('role','option');b.dataset.category=row.view;const colors=iconColors[row.view]||iconColors.services;b.style.setProperty('--search-category-color',colors[0]);b.style.setProperty('--search-category-night',colors[1]);
  const glyph=document.createElement('span');glyph.className='workspace-search-result-icon';glyph.setAttribute('aria-hidden','true');glyph.append(resultIcon(row.view));
  const body=document.createElement('span');body.className='workspace-search-result-content';const title=document.createElement('strong');highlight(title,row.label,terms);
  const detail=document.createElement('small');const p=normalize(row.details).indexOf(terms[0]),from=Math.max(0,p-35);highlight(detail,(from?'…':'')+row.details.slice(from,from+160),terms);
  const type=document.createElement('span');type.className='workspace-search-result-type';type.textContent=(names[row.view]||['Data','Datos'])[es()?1:0];
  const titleLine=document.createElement('span');titleLine.className='workspace-search-title-line';titleLine.append(title,type);body.append(titleLine,detail);b.append(glyph,body);b.onclick=async()=>{hide();try{await window.kn3xOpenSearchResult(row);}catch(error){alert(error.message);}};list.append(b);
 });
 select();help.textContent=es()?'↑ ↓ Navegar · Enter Abrir · Esc Cerrar':'↑ ↓ Navigate · Enter Open · Esc Close';
 more.hidden=loading||filtered.length<=limit;more.textContent=es()?'Ver más':'Show more';
 count.textContent=loading?(es()?'Buscando…':'Searching…'):(filtered.length>limit?limit+' / ':'')+filtered.length+' '+(es()?'resultados':'results');
}
window.KN3XDesktopSearch={update(next){rows=next;loading=false;if(opened)render();}};
input.addEventListener('input',()=>{if(media.matches){if(!opened)show();else{field.value=input.value;active=0;render();}}});
field.addEventListener('input',()=>{input.value=field.value;active=0;limit=60;render();input.dispatchEvent(new Event('input',{bubbles:true}));});
field.addEventListener('keydown',e=>{
 if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();active+=e.key==='ArrowDown'?1:-1;select();list.querySelector('[aria-selected="true"]')?.scrollIntoView({block:'nearest'});}
 if(e.key==='Enter'&&matches.length){e.preventDefault();list.querySelector('[aria-selected="true"]')?.click();}
});
dialog.addEventListener('keydown',e=>{
 if(e.key==='Escape'){e.preventDefault();e.stopPropagation();hide(true);}
 if(e.key==='Tab'){const controls=[field,close,...tabs.querySelectorAll('button'),...(more.hidden?[]:[more])],first=controls[0],last=controls[controls.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}
});
shade.addEventListener('click',()=>hide(true));
document.addEventListener('keydown',e=>{if(media.matches&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();show();input.dispatchEvent(new Event('input',{bubbles:true}));}});
window.addEventListener('kn3x:viewchange',()=>hide());media.addEventListener('change',()=>{if(!media.matches)hide();});
function sizeToKeyboard(){const viewport=window.visualViewport;dialog.style.setProperty('--search-viewport-height',(viewport?.height||innerHeight)+'px');dialog.style.setProperty('--search-viewport-top',(viewport?.offsetTop||0)+'px');}
window.visualViewport?.addEventListener('resize',sizeToKeyboard,{passive:true});window.visualViewport?.addEventListener('scroll',sizeToKeyboard,{passive:true});window.addEventListener('resize',sizeToKeyboard,{passive:true});sizeToKeyboard();
new MutationObserver(()=>{if(opened)render();}).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
})();