(()=>{
'use strict';
const root=document.getElementById('projectsContainer');
const es=()=>document.documentElement.lang==='es';
const t=(en,sp)=>es()?sp:en;
const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const services=window.KN3XProjectServices;
const serviceProfile=data=>services.profile(data||{});
const serviceTypeLabel=record=>services.typeLabel(record.estimateMode,es()?'es':'en');
const serviceCategoryLabels=record=>(Array.isArray(record.serviceCategories)?record.serviceCategories:[]).map(key=>services.categoryLabel(key,es()?'es':'en')).filter(Boolean);
const statuses=['pending','planned','starting','active','paused','completed','cancelled'];
const statusText=value=>({pending:t('Pending','Pendiente'),starting:t('Starting','Comenzando'),planned:t('Planned','Programado'),active:t('In progress','En progreso'),paused:t('On hold','En pausa'),completed:t('Completed','Finalizado'),cancelled:t('Cancelled','Cancelado')}[value]||value);
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');};
const dateText=value=>value?new Intl.DateTimeFormat(es()?'es-US':'en-US',{month:'short',day:'numeric',year:'numeric'}).format(new Date(value+'T12:00:00')):t('Not set','Sin definir');
const icon='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7h7l2 2h9v11H3z"/><path d="M3 7V4h7l2 3M7 13h10M7 16h6"/></svg>';
const shareStyle=document.createElement('style');shareStyle.textContent=`
html #projectsContainer [data-project-share]{display:inline-flex!important;align-items:center!important;gap:6px!important;margin-right:auto!important;min-height:40px!important}
html #projectsContainer [data-project-share] svg{width:18px!important;height:18px!important;fill:none!important;stroke:currentColor!important;display:block!important}
html #projectShareDialog button,html #projectShareDialog a{font:600 14px/1.3 Arial,sans-serif!important;color:#24476e!important;background:#dfe9f4!important;border:1px solid #b8cbe1!important;border-radius:18px!important;padding:10px 14px!important;box-shadow:none!important;text-decoration:none!important;cursor:pointer!important;min-height:40px!important}
html #projectShareDialog button::before,html #projectShareDialog button::after{display:none!important}
html #projectShareDialog button[hidden]{display:none!important}
html #projectShareDialog::backdrop{background:#15253b88;backdrop-filter:blur(3px)}
`;document.head.append(shareStyle);
let rows=[],filter='all',query='',generation=0;
function database(){return new Promise((resolve,reject)=>{const r=indexedDB.open('kn3x-projects',1);r.onupgradeneeded=()=>r.result.createObjectStore('projects',{keyPath:'id'});r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}
async function read(){const db=await database();try{return await new Promise((resolve,reject)=>{const r=db.transaction('projects').objectStore('projects').getAll();r.onsuccess=()=>resolve(r.result.filter(p=>!p._deleted));r.onerror=()=>reject(r.error);});}finally{db.close();}}
async function write(record,remove=false){const db=await database();try{await new Promise((resolve,reject)=>{const tx=db.transaction('projects','readwrite');const s=tx.objectStore('projects');if(remove){s.get(record.id).onsuccess=event=>{const current=event.target.result;if(!current)return;if(current.invoiceId||current.estimateId)s.put({id:current.id,invoiceId:current.invoiceId||'',estimateId:current.estimateId||'',_deleted:true});else s.delete(current.id);};}else s.put(record);tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error);tx.onerror=()=>{};});}finally{db.close();}window.dispatchEvent(new Event('kn3x:projectschanged'));}
function projectFromInvoice(invoice,existing,source){
 if(!invoice||!invoice.id||existing?._deleted)return null;
 const depositGate=KN3XInvoiceDeposit.deposit(invoice);
 const recorded=serviceProfile(invoice),linked=serviceProfile(source),previous=serviceProfile(existing);
 const classification=invoice.estimateMode&&recorded.estimateMode?recorded:linked.estimateMode?linked:recorded.estimateMode?recorded:previous;
 if(invoice.status==='void'&&(!existing||!depositGate.gated))return null;
 if(existing){
  if(existing.invoiceId===invoice.id&&existing.invoiceNumber===invoice.number&&JSON.stringify(existing.depositGate||null)===JSON.stringify(depositGate.gated?depositGate:null)&&existing.estimateMode===classification.estimateMode&&JSON.stringify(existing.serviceCategories||[])===JSON.stringify(classification.serviceCategories))return null;
  return {...existing,...classification,invoiceId:invoice.id,invoiceNumber:invoice.number,depositGate:depositGate.gated?depositGate:null};
 }
 return {id:'invoice-project:'+invoice.id,...classification,estimateId:invoice.id,estimateNumber:invoice.estimateNumber||'',invoiceId:invoice.id,invoiceNumber:invoice.number||'',depositGate:depositGate.gated?depositGate:null,clientName:invoice.clientName||'',name:invoice.estimateNumber||invoice.number||'',address:invoice.address||'',startDate:'',endDate:'',status:'pending',progress:0,notes:'',createdAt:invoice.approvedAt||new Date().toISOString(),updatedAt:new Date().toISOString()};
}

async function linkInvoice(invoice,source){
 if(!invoice||!invoice.id)return;
 const db=await database();
 try{await new Promise((resolve,reject)=>{
  const tx=db.transaction('projects','readwrite'),store=tx.objectStore('projects');
  const request=store.getAll();
  request.onsuccess=()=>{
   const matches=p=>p.invoiceId===invoice.id||p.estimateId===invoice.id||p.id==='invoice-project:'+invoice.id;
   const existing=request.result.find(p=>!p._deleted&&matches(p))||request.result.find(matches);
   const record=projectFromInvoice(invoice,existing,source);
   if(record)store.put(record);
  };
  tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error);tx.onerror=()=>{};
 });}finally{db.close();}
}
async function reconcileInvoices(){
 if(!window.kn3xAdminAccounting?.records)return;
 const invoices=await window.kn3xAdminAccounting.records();
 let sources=[];try{sources=await window.kn3xAdminAccounting.projects(true);}catch{}
 const byId=new Map(sources.map(source=>[source.id,source]));
 for(const invoice of invoices)await linkInvoice(invoice,byId.get(invoice.id));
 const direct=(await read()).filter(record=>!record.invoiceId&&record.estimateId&&byId.has(record.estimateId));
 if(direct.length){const db=await database();try{await new Promise((resolve,reject)=>{const tx=db.transaction('projects','readwrite'),store=tx.objectStore('projects');for(const record of direct){const profile=serviceProfile(byId.get(record.estimateId));if(!profile.estimateMode)continue;const req=store.get(record.id);req.onsuccess=()=>{const current=req.result;if(current&&!current._deleted&&!current.invoiceId&&(current.estimateMode!==profile.estimateMode||JSON.stringify(current.serviceCategories||[])!==JSON.stringify(profile.serviceCategories)))store.put({...current,...profile});};}tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error);tx.onerror=()=>{};});}finally{db.close();}}
}
window.kn3xProjects={openFromSearch:async id=>{const data=await read();const record=data.find(r=>String(r.id)===String(id));if(!record)throw Error(t('Project unavailable','Proyecto no disponible'));rows=data;filter='all';query='';render();const card=Array.from(root.querySelectorAll('[data-project-id]')).find(e=>e.dataset.projectId===String(id));card?.scrollIntoView({block:'center',behavior:'smooth'});openUpdate(record.id);},fromInvoice:async (invoice,source)=>{await linkInvoice(invoice,source);window.dispatchEvent(new Event('kn3x:projectschanged'));}};

function stableProjectOrder(a,b){
 return String(a.createdAt||'').localeCompare(String(b.createdAt||''))||String(a.id).localeCompare(String(b.id));
}
function progressEntries(project){
 return (Array.isArray(project.progressHistory)?project.progressHistory:[]).filter(e=>e&&validProgressDate(e.date)&&Number.isFinite(Number(e.progress))&&Number(e.progress)>=0&&Number(e.progress)<=100).slice().sort((a,b)=>a.date.localeCompare(b.date)||(Number(a.sequence)||0)-(Number(b.sequence)||0)||String(a.recordedAt||'').localeCompare(String(b.recordedAt||''))||String(a.id).localeCompare(String(b.id)));
}
function validProgressDate(value){return typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&!Number.isNaN(Date.parse(value+'T12:00:00Z'))&&new Date(value+'T12:00:00Z').toISOString().slice(0,10)===value;}
function lineProgressEntries(project){
 const seen=new Set();
 return progressEntries(project).filter(entry=>{
  if(entry.source==='manual-line'||Number.isFinite(entry.linePosition))return true;
  if(!String(entry.note||'').trim()&&!String(entry.stage||'').trim())return false;
  const key=[entry.date,entry.progress,entry.stage||'',entry.note||''].join('\u001f');
  if(seen.has(key))return false;seen.add(key);return true;
 });
}
function formatTimelineDate(value){if(!validProgressDate(value))return '';const [year,month,day]=value.split('-');return month+'/'+day+'/'+year;}

const progressStatusColors={pending:'#ca8a04',planned:'#8b5cf6',starting:'#0891b2',active:'#2563eb',paused:'#ea580c',completed:'#16a34a',cancelled:'#dc2626'};
function progressStatusColor(status){return progressStatusColors[status]||'#64748b';}
function projectProgressMarkers(project){
 const saved=(Array.isArray(project.progressMarkers)?project.progressMarkers:[]).filter(entry=>entry&&Number.isInteger(Number(entry.progress))&&Number(entry.progress)>=0&&Number(entry.progress)<=100);
 const current=Number(project.progress||0),entries=saved.slice();
 if(current>0&&!entries.some(entry=>Number(entry.progress)===current))entries.push({progress:current,date:project.progressAsOfDate||String(project.updatedAt||'').slice(0,10),status:project.status});
 const positions=new Map();for(const entry of entries)positions.set(Number(entry.progress),{...entry,status:statuses.includes(entry.status)?entry.status:project.status});
 return [...positions.values()].sort((a,b)=>Number(a.progress)-Number(b.progress));
}
function recordProgressMarker(existing,nextProgress,nextStatus,now){
 const previous=Number(existing.progress||0),markers=(Array.isArray(existing.progressMarkers)?existing.progressMarkers:[]).map(entry=>({...entry,status:statuses.includes(entry.status)?entry.status:existing.status}));
 if(previous>0&&!markers.some(entry=>Number(entry.progress)===previous))markers.push({progress:previous,date:existing.progressAsOfDate||String(existing.updatedAt||'').slice(0,10),status:existing.status,recordedAt:existing.updatedAt||now});
 if(previous!==nextProgress)markers.push({progress:nextProgress,date:today(),status:nextStatus,recordedAt:now});
 return markers;
}
function progressSegmentBackground(project,progress){
 if(progress<=0)return 'none';
 const stops=[];let previous=0;
 for(const entry of projectProgressMarkers(project)){
  const end=Math.min(progress,Number(entry.progress));if(end>previous){
   const color=progressStatusColor(entry.status);stops.push(color+' '+(previous/progress*100)+'%',color+' '+(end/progress*100)+'%');previous=end;
  }
  if(previous>=progress)break;
 }
 if(previous<progress){const color=progressStatusColor(project.status);stops.push(color+' '+(previous/progress*100)+'%',color+' 100%');}
 return 'linear-gradient(to right,'+stops.join(',')+')';
}
function applyProjectUpdate(existing,patch){
 if(!existing||existing._deleted)throw Error('Project not found');
 const progress=Number(patch.progress),status=patch.status,endDate=patch.endDate||'';
 if(!statuses.includes(status)||!Number.isInteger(progress)||progress<0||progress>100)throw Error('Invalid project progress');
 if(endDate&&(!validProgressDate(endDate)||(existing.startDate&&endDate<existing.startDate)))throw Error('Invalid delivery date');
 const manual=!!patch.progressEntry;
 const now=new Date().toISOString(),nextProgress=status==='completed'&&!manual?100:progress;
 let result={...existing,status,endDate,startDate:existing.startDate||(status==='starting'?today():''),progress:nextProgress,updatedAt:now};
 if(!manual&&Number(existing.progress||0)!==nextProgress)result.progressAsOfDate=today();
 if(manual){
  const entry={id:crypto.randomUUID(),sequence:Math.max(0,...(existing.progressHistory||[]).map(e=>Number(e.sequence)||0))+1,date:manual?patch.progressEntry.date:today(),progress:nextProgress,stage:manual?String(patch.progressEntry.stage||'').trim().slice(0,180):String(existing.progressStage||''),note:manual?String(patch.progressEntry.note||'').trim().slice(0,1200):'',status,recordedAt:now,source:'manual-line',...(manual&&Number.isFinite(patch.progressEntry.linePosition)?{linePosition:Math.min(1,Math.max(0,patch.progressEntry.linePosition))}:{})};
  if(!validProgressDate(entry.date)||entry.date>today())throw Error('Invalid progress date');
  result.progressHistory=[...(Array.isArray(existing.progressHistory)?existing.progressHistory:[]),entry];
  const latest=progressEntries(result).at(-1);
  // Older entries expand the history without replacing a more recent update.
  const cutoff=existing.progressAsOfDate||progressEntries(existing).at(-1)?.date||String(existing.updatedAt||'').slice(0,10);
  if(latest?.id!==entry.id||(manual&&cutoff&&entry.date<cutoff))result={...result,status:existing.status,progress:existing.progress,progressStage:existing.progressStage||''};
  else{if(status==='completed'&&nextProgress<100)throw Error('Reopen completed project before reducing current progress');result.progressStage=entry.stage;result.progressAsOfDate=entry.date;}
 }
 if(Number(existing.progress||0)!==Number(result.progress)||existing.status!==result.status)result.progressMarkers=recordProgressMarker(existing,Number(result.progress),result.status,now);
 return result;
}
function applyProgressEntryEdit(existing,entryId,patch){
 if(!existing||existing._deleted)throw Error('Project not found');
 const history=Array.isArray(existing.progressHistory)?existing.progressHistory:[];
 const original=history.find(e=>e.id===entryId);
 if(!original)throw Error('Progress entry not found');
 const progress=Number(patch.progress),date=String(patch.date||'');
 if(!Number.isInteger(progress)||progress<0||progress>100||!validProgressDate(date)||date>today())throw Error('Invalid progress entry');
 const before=progressEntries(existing).at(-1),cutoff=existing.progressAsOfDate||before?.date||'';
 const revised={...original,date,progress,stage:String(patch.stage||'').trim().slice(0,180),note:String(patch.note||'').trim().slice(0,1200),editedAt:new Date().toISOString()};
 const result={...existing,progressHistory:history.map(e=>e.id===entryId?revised:e),updatedAt:new Date().toISOString()};
 const latest=progressEntries(result).at(-1);
 const wasCurrent=before?.id===entryId&&(!cutoff||before.date>=cutoff);
 const becameCurrent=latest?.id===entryId&&(!cutoff||latest.date>=cutoff);
 if(latest&&(wasCurrent||becameCurrent)){
  if(existing.status==='completed'&&Number(latest.progress)<100)throw Error('Reopen completed project before reducing current progress');
  result.progress=Number(latest.progress);result.progressStage=latest.stage||'';result.progressAsOfDate=latest.date;
 }
 return result;
}

function depositError(){return Error(t('The initial deposit must be paid in full before the project can start.','El anticipo debe estar pagado completamente para iniciar el proyecto.'));}
async function currentInvoiceGates(){
 return window.kn3xAdminAccounting?.records?await window.kn3xAdminAccounting.records():[];
}
function gateFor(record,invoices){
 const invoice=invoices.find(i=>i.id===(record.invoiceId||record.estimateId));
 if(invoice)return KN3XInvoiceDeposit.deposit(invoice);
 return record.depositGate?.gated?{...record.depositGate,locked:true,reason:'unavailable'}:null;
}
async function updateProject(projectId,patch){
 const invoices=await currentInvoiceGates();
 const db=await database();
 try{await new Promise((resolve,reject)=>{
  let failure;const tx=db.transaction('projects','readwrite'),store=tx.objectStore('projects');
  store.get(projectId).onsuccess=event=>{
   try{
    const existing=event.target.result,change=typeof patch==='function'?patch(existing):patch;
    const next=change.editProgressEntry?applyProgressEntryEdit(existing,change.editProgressEntry.id,change.editProgressEntry):applyProjectUpdate(existing,change);
    const gate=gateFor(existing,invoices);
    if(!KN3XInvoiceDeposit.projectChangeAllowed(gate,existing,next))throw depositError();
    store.put({...next,depositGate:gate?.gated?gate:null});
   }catch(error){failure=error;tx.abort();}
  };
  tx.oncomplete=resolve;tx.onabort=()=>reject(failure||tx.error||Error('Project not saved'));tx.onerror=()=>{};
 });}finally{db.close();}
 window.dispatchEvent(new Event('kn3x:projectschanged'));
}

function overdue(r){return r.endDate&&r.endDate<today()&&!['completed','cancelled'].includes(r.status);}
function statusOptions(selected,gate){return statuses.map(s=>'<option value="'+s+'" '+(s===selected?'selected':'')+' '+(gate?.locked&&s!==selected&&!['pending','planned','paused','cancelled'].includes(s)?'disabled':'')+'>'+statusText(s)+'</option>').join('');}
function depositNotice(record,withLink=false){
 const gate=record.depositGate;if(!gate?.gated)return '';
 const label=gate.reason==='void'?t('Invoice voided','Factura anulada'):gate.locked?t('Waiting for initial deposit','En espera del anticipo'):(['pending','planned'].includes(record.status)?t('Deposit paid · Ready to start','Anticipo pagado · Listo para iniciar'):t('Initial deposit paid','Anticipo pagado'));
 const amount=new Intl.NumberFormat(es()?'es-US':'en-US',{style:'currency',currency:'USD'}).format(gate.remaining/100);
 return '<div class="project-deposit-notice" data-deposit-status="'+(gate.locked?'waiting':'ready')+'"><strong>'+label+'</strong>'+(gate.locked&&gate.reason==='pending'?'<p>'+t('Remaining deposit','Anticipo pendiente')+': '+escape(amount)+'</p>':'')+(withLink&&record.invoiceId?'<button type="button" data-deposit-invoice="'+escape(record.invoiceId)+'">'+t('Open invoice','Abrir factura')+'</button>':'')+'</div>';
}
function render(){
 const active=rows.filter(r=>['starting','active'].includes(r.status)).length,done=rows.filter(r=>r.status==='completed').length;
 const ongoing=rows.filter(r=>!['completed','cancelled'].includes(r.status)),avg=ongoing.length?Math.round(ongoing.reduce((a,r)=>a+Number(r.progress||0),0)/ongoing.length):0;
 root.innerHTML='<div class="projects-heading"><div><p class="projects-eyebrow">'+t('PROJECT OVERVIEW','RESUMEN DE PROYECTOS')+'</p><h2>'+t('Projects','Proyectos')+'</h2><p>'+t('Track each client, schedule and job progress.','Sigue el avance, las fechas y el estado de cada trabajo.')+'</p></div><button type="button" class="projects-add" data-project-new>+ '+t('New project','Nuevo proyecto')+'</button></div>'+
 '<div class="projects-summary">'+[[rows.length,t('Total projects','Proyectos totales')],[active,t('In progress','En progreso')],[done,t('Completed','Finalizados')],[avg+'%',t('Average active progress','Avance de proyectos abiertos')]].map(([n,l])=>'<div><strong>'+n+'</strong><span>'+l+'</span></div>').join('')+'</div>'+
 '<div class="projects-controls"><div class="projects-filters" role="group" aria-label="'+t('Project status','Estado del proyecto')+'">'+['all',...statuses].map(s=>'<button type="button" data-project-filter="'+s+'" aria-pressed="'+(filter===s)+'">'+(s==='all'?t('All','Todos'):statusText(s))+' <span>'+rows.filter(r=>s==='all'||r.status===s).length+'</span></button>').join('')+'</div><input class="projects-search" type="search" aria-label="'+t('Search projects','Buscar proyectos')+'" placeholder="'+t('Search client or project…','Buscar cliente o proyecto…')+'"></div><div class="projects-grid"></div><p class="projects-storage">'+t('Projects are saved on this device and browser.','Los proyectos se guardan en este dispositivo y navegador.')+'</p>';
 const search=root.querySelector('.projects-search');search.value=query;search.addEventListener('input',()=>{query=search.value;renderCards();});
 root.querySelector('[data-project-new]').onclick=()=>openEditor();
 root.querySelectorAll('[data-project-filter]').forEach(b=>b.onclick=()=>{filter=b.dataset.projectFilter;render();});
 renderCards();
}
function compactProgressDate(value){if(!validProgressDate(value))return '—';return value.slice(5,7)+'/'+value.slice(8,10)+'/'+value.slice(2,4);}
function projectProgressTrack(project,progress){
 const entries=projectProgressMarkers(project);
 return '<div class="project-progress-track"><div class="project-progress" role="progressbar" aria-label="'+t('Project progress','Avance del proyecto')+'" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+progress+'"><span style="width:'+progress+'%;--progress-segment-background:'+progressSegmentBackground(project,progress)+'"></span>'+
 entries.map(entry=>'<i class="project-progress-marker" style="left:'+Number(entry.progress)+'%;--progress-marker-color:'+progressStatusColor(entry.status)+'" title="'+escape(Number(entry.progress)+'% · '+statusText(entry.status)+(validProgressDate(entry.date)?' · '+dateText(entry.date):''))+'" aria-hidden="true"></i>').join('')+'</div>'+
 '<div class="project-progress-dates">'+entries.map(entry=>'<small class="project-progress-date" data-progress-position="'+Number(entry.progress)+'" title="'+escape(Number(entry.progress)+'% · '+statusText(entry.status)+(validProgressDate(entry.date)?' · '+dateText(entry.date):''))+'">'+compactProgressDate(entry.date)+'</small>').join('')+'</div></div>';
}
function layoutProgressDates(){
 root.querySelectorAll('.project-progress-dates').forEach(container=>{
  const width=container.getBoundingClientRect().width;if(!width)return;
  const ends=[];container.querySelectorAll('.project-progress-date').forEach(label=>{
   const half=label.getBoundingClientRect().width/2;
   const x=Math.max(half,Math.min(width-half,Number(label.dataset.progressPosition)/100*width));
   let lane=ends.findIndex(end=>x-half>=end+6);if(lane<0)lane=ends.length;
   ends[lane]=x+half;label.style.left=x+'px';label.style.top=(lane*15)+'px';
  });
  container.style.height=(ends.length*15)+'px';
 });
}

function renderCards(){
 const grid=root.querySelector('.projects-grid');if(!grid)return;
 const q=query.trim().toLocaleLowerCase();
 const visible=rows.filter(r=>(filter==='all'||r.status===filter)&&(!q||[r.clientName,r.name,r.address,r.estimateNumber,r.invoiceNumber,serviceTypeLabel(r),...serviceCategoryLabels(r)].join(' ').toLocaleLowerCase().includes(q))).sort(stableProjectOrder);
 if(!visible.length){grid.innerHTML='<div class="projects-empty">'+icon+'<h3>'+(!rows.length?t('Your projects, in one place','Tus proyectos, en un solo lugar'):t('No matching projects','No hay proyectos con este filtro'))+'</h3><p>'+(!rows.length?t('Create a project to start tracking dates and progress.','Crea un proyecto para comenzar a registrar fechas y avances.'):t('Try another status or search.','Prueba con otro estado o búsqueda.'))+'</p>'+(!rows.length?'<button class="projects-add" type="button" data-empty-new>+ '+t('Create project','Crear proyecto')+'</button>':'')+'</div>';grid.querySelector('[data-empty-new]')?.addEventListener('click',()=>openEditor());return;}
 grid.innerHTML=visible.map(r=>{
 const p=Math.min(100,Math.max(0,Number(r.progress)||0));
 return '<article class="project-card" data-project-id="'+escape(r.id)+'" data-status="'+escape(r.status)+'"><header><div class="project-avatar">'+escape((r.clientName||'?').trim().slice(0,2).toUpperCase())+'</div><div class="project-name"><h3 title="'+escape(r.clientName)+'">'+escape(r.clientName)+'</h3><p class="project-reference">'+escape(r.estimateNumber||t('Direct project','Proyecto directo'))+'</p><p class="project-address-top" title="'+escape(r.address||'')+'">'+escape(r.address||t('Address not recorded','Dirección sin registrar'))+'</p></div><button class="project-delete-card" type="button" data-project-delete="'+escape(r.id)+'" title="'+t('Delete project','Eliminar proyecto')+'" aria-label="'+t('Delete project: ','Eliminar proyecto: ')+escape(r.clientName)+'">×</button></header><div class="project-status-row"><div class="project-status-stack"><span class="project-status">'+escape(statusText(r.status))+'</span>'+(overdue(r)?'<span class="project-overdue">'+t('Overdue','Atrasado')+'</span>':'')+'</div><div class="project-service-type"><strong>'+escape(serviceTypeLabel(r))+'</strong>'+((r.estimateMode==='general')?'<span>'+escape(serviceCategoryLabels(r).join(' · ')||t('Category not recorded','Categoría sin registrar'))+'</span>':'')+'</div></div>'+depositNotice(r,true)+'<div class="project-progress-title"><span>'+t('Progress','Avance')+'</span><strong>'+p+'%</strong></div>'+projectProgressTrack(r,p)+'<p class="project-current-stage" title="'+escape(r.progressStage||'')+'">'+escape(r.progressStage||'')+'</p><div class="project-dates"><div><span>'+t('Start date','Fecha de inicio')+'</span><strong>'+escape(dateText(r.startDate))+'</strong></div><span aria-hidden="true">→</span><div><span>'+t('Delivery date','Fecha de entrega')+'</span><strong>'+escape(dateText(r.endDate))+'</strong></div></div><footer><button type="button" data-project-share="'+escape(r.id)+'" aria-label="'+t('Share project','Compartir proyecto')+'"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 10.5 6.8-4M8.6 13.5l6.8 4"/></svg> '+t('Share','Compartir')+'</button><button type="button" data-project-edit="'+escape(r.id)+'">'+t('Update project','Actualizar proyecto')+' ↗</button></footer></article>';
 }).join('');
 grid.querySelectorAll('[data-deposit-invoice]').forEach(b=>b.onclick=()=>window.kn3xAdminAccounting.openInvoice(b.dataset.depositInvoice));
 grid.querySelectorAll('[data-project-edit]').forEach(b=>b.onclick=()=>openUpdate(b.dataset.projectEdit));
 grid.querySelectorAll('[data-project-delete]').forEach(b=>b.onclick=()=>openProjectDelete(b.dataset.projectDelete));
 grid.querySelectorAll('[data-project-share]').forEach(b=>b.onclick=()=>shareProject(b));
 layoutProgressDates();
}


function renderProjectCardImage(card,record){
 // Draw an export surface directly: no HTML screenshot engine, inherited panel
 // backgrounds, fixed CSS row heights or browser text-baseline reconstruction.
 const night=document.documentElement.dataset.workspaceTheme==='night';
 const width=Math.max(320,Math.ceil(card.getBoundingClientRect().width)),pad=20,inner=width-pad*2;
 const color=(selector,fallback)=>{const el=card.querySelector(selector);return el?getComputedStyle(el).color:fallback;};
 const textColor=color('.project-name h3',night?'#e9eff7':'#253244');
 const muted=color('.project-address-top',night?'#c4d2e3':'#65768b');
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
 if(!ctx)throw Error('Canvas unavailable');
 const font=(size,weight=400)=>{ctx.font=weight+' '+size+'px Arial, sans-serif';};
 function wrap(value,max,size,weight=400){
  font(size,weight);const lines=[];let line='';
  for(const word of String(value||'').split(/\s+/)){
   const next=line?line+' '+word:word;
   if(ctx.measureText(next).width<=max){line=next;continue;}
   if(line){lines.push(line);line='';}
   let part='';for(const c of word){if(part&&ctx.measureText(part+c).width>max){lines.push(part);part='';}part+=c;}line=part;
  }if(line)lines.push(line);return lines;
 }
 const name=wrap(record.clientName,width-pad*2-48,13,700);
 const reference=wrap(record.estimateNumber||t('Direct project','Proyecto directo'),inner-48,11,700);
 const address=wrap(record.address||t('Address not recorded','Dirección sin registrar'),inner-48,11);
 const headHeight=Math.max(76,name.length*18+reference.length*16+address.length*16+10);
 const statusY=pad+headHeight+8,label=statusText(record.status);font(14,700);const pillWidth=Math.min(inner*.52,ctx.measureText(label).width+20),statusLines=wrap(label,pillWidth-20,14,700),pillHeight=statusLines.length*18+10;
 const typeWidth=Math.max(80,inner-pillWidth-12),typeLines=wrap(serviceTypeLabel(record),typeWidth,12,700),categoryLines=record.estimateMode==='general'?wrap(serviceCategoryLabels(record).join(' · ')||t('Category not recorded','Categoría sin registrar'),typeWidth,11):[];
 const progressY=statusY+Math.max(49,pillHeight+(overdue(record)?24:8),typeLines.length*16+categoryLines.length*14+10),barY=progressY+27;
 const progress=Math.min(100,Math.max(0,Number(record.progress)||0));
 const markers=projectProgressMarkers(record);
 const ends=[];const dates=markers.map(entry=>{
  const label=compactProgressDate(entry.date);font(10,500);const half=ctx.measureText(label).width/2;
  const x=pad+Math.max(half,Math.min(inner-half,Number(entry.progress)/100*inner));
  let lane=ends.findIndex(end=>x-half>=end+6);if(lane<0)lane=ends.length;
  ends[lane]=x+half;return {label,x,lane};
 });
 const stage=wrap(record.progressStage||'',inner,11);
 const datesY=barY+24+ends.length*15+Math.max(8,stage.length*16);
 const height=Math.ceil(datesY+55+pad);
 canvas.width=width*2;canvas.height=height*2;ctx.scale(2,2);
 function rounded(x,y,w,h,r,fill,stroke){ctx.beginPath();ctx.roundRect(x,y,w,h,r);if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1;ctx.stroke();}}
 function text(value,x,y,size=11,weight=400,fill=muted,align='left'){font(size,weight);ctx.fillStyle=fill;ctx.textAlign=align;ctx.textBaseline='top';ctx.fillText(String(value),x,y);}
 // One opaque card background prevents page/panel backgrounds leaking into PNG.
 if(night)rounded(.5,.5,width-1,height-1,24,'#242e3b','#435164');
 else{const g=ctx.createLinearGradient(0,0,width,height);g.addColorStop(0,'#f2f4f5');g.addColorStop(1,'#e5eaee');rounded(.5,.5,width-1,height-1,24,g,getComputedStyle(card).borderTopColor||'#cbd5e1');}
 rounded(pad,pad,38,38,19,night?'#cfdae9':'#cfdae9');
 text((record.clientName||'?').trim().slice(0,2).toUpperCase(),pad+19,pad+12,12,700,'#36517e','center');
 let y=pad;for(const line of name){text(line,pad+48,y,13,700,textColor);y+=18;}
 y+=3;for(const line of reference){text(line,pad+48,y,11,700,night?'#dce7f5':'#426288');y+=16;}
 y+=6;for(const line of address){text(line,pad+48,y,11,400,muted);y+=16;}
 const status=card.querySelector('.project-status'),sc=status?getComputedStyle(status):null;
 rounded(pad,statusY,pillWidth,pillHeight,12,sc?.backgroundColor||'#dce7ff');
 statusLines.forEach((line,i)=>{
  const lineY=statusY+5+i*18,ink=sc?.color||'#325cbb';
  text(line,pad+10,lineY,14,700,ink);
  ctx.fillStyle=ink;ctx.fillRect(pad+10,lineY+16,ctx.measureText(line).width,1);
 });
 if(overdue(record))text(t('Overdue','Atrasado'),pad,statusY+pillHeight+4,10,700,'#dc6b61');
 let typeY=statusY;typeLines.forEach(line=>{text(line,width-pad,typeY,12,700,textColor,'right');typeY+=16;});categoryLines.forEach(line=>{text(line,width-pad,typeY,11,500,muted,'right');typeY+=14;});
 text(t('Progress','Avance'),pad,progressY,11,400,muted);text(progress+'%',width-pad,progressY-1,13,700,textColor,'right');
 rounded(pad,barY,inner,7,4,night?'#47566a':'#d3dae0');
 ctx.save();ctx.beginPath();ctx.roundRect(pad,barY,inner,7,4);ctx.clip();
 let previous=0;for(const entry of markers){const end=Math.min(progress,Number(entry.progress));if(end>previous){ctx.fillStyle=progressStatusColor(entry.status);ctx.fillRect(pad+previous/100*inner,barY,(end-previous)/100*inner,7);previous=end;}if(previous>=progress)break;}
 if(previous<progress){ctx.fillStyle=progressStatusColor(record.status);ctx.fillRect(pad+previous/100*inner,barY,(progress-previous)/100*inner,7);}ctx.restore();
 for(const entry of markers){const x=pad+Number(entry.progress)/100*inner;ctx.beginPath();ctx.arc(x,barY+3.5,4.5,0,Math.PI*2);ctx.fillStyle=progressStatusColor(entry.status);ctx.fill();ctx.strokeStyle='#ffffff';ctx.lineWidth=2;ctx.stroke();}
 for(const entry of dates)text(entry.label,entry.x,barY+18+entry.lane*15,10,500,muted,'center');
 let stageY=barY+24+ends.length*15;for(const line of stage){text(line,pad,stageY,11,400,muted);stageY+=16;}
 text(t('Start date','Fecha de inicio'),pad,datesY,10,400,muted);
 text(t('Delivery date','Fecha de entrega'),width-pad,datesY,10,400,muted,'right');
 text(dateText(record.startDate),pad,datesY+20,11,600,textColor);
 text(dateText(record.endDate),width-pad,datesY+20,11,600,textColor,'right');
 text('→',width/2,datesY+19,13,400,muted,'center');
 return canvas;
}

async function shareProject(button){
 if(document.getElementById('projectShareDialog'))return;
 const card=button.closest('.project-card');if(!card)return;
 button.disabled=true;
 let dialog,url;
 try{
  await document.fonts.ready;
  const record=rows.find(r=>r.id===card.dataset.projectId);
  if(!record)throw Error('Project unavailable');
  const canvas=renderProjectCardImage(card,record);
  const blob=await new Promise((resolve,reject)=>canvas.toBlob(value=>value?resolve(value):reject(Error('Image unavailable')),'image/png'));
  const name=('KN3X-'+(record?.estimateNumber||record?.clientName||'project')).replace(/[^a-z0-9_-]/gi,'-')+'.png';
  const file=new File([blob],name,{type:'image/png'});
  url=URL.createObjectURL(blob);
  dialog=document.createElement('dialog');dialog.id='projectShareDialog';
  dialog.style.cssText='width:min(460px,calc(100vw - 32px));max-height:90dvh;box-sizing:border-box;border:1px solid #9bafc6;border-radius:22px;padding:20px;color:#24364c;background:#eef3f8;overflow:auto';
  dialog.setAttribute('aria-labelledby','projectShareTitle');
  dialog.innerHTML='<h3 id="projectShareTitle" style="margin:0 0 12px">'+t('Share project progress','Compartir avance del proyecto')+'</h3><img alt="'+t('Project card preview','Vista previa de la ficha')+'" style="display:block;width:100%;height:auto;border-radius:18px"><p role="status" style="font-size:14px">'+t('Share the image, or download it and attach it to an email.','Comparte la imagen o descárgala y adjúntala a un correo.')+'</p><div style="display:flex;gap:10px;flex-wrap:wrap"><button type="button" data-share-native>'+t('Share image','Compartir imagen')+'</button><a data-share-download style="padding:10px" download>'+t('Download PNG','Descargar PNG')+'</a><button type="button" data-share-close>'+t('Close','Cerrar')+'</button></div>';
  dialog.querySelector('img').src=url;
  const download=dialog.querySelector('[data-share-download]');download.href=url;download.download=name;
  const native=dialog.querySelector('[data-share-native]');
  let supported=false;try{supported=!!navigator.canShare?.({files:[file]});}catch{}
  native.hidden=!supported;
  native.onclick=async()=>{
   native.disabled=true;
   try{await navigator.share({files:[file],title:t('Project progress','Avance del proyecto')+' · '+(record?.clientName||'KN3X')});}
   catch(error){if(error.name!=='AbortError')dialog.querySelector('[role=status]').textContent=t('Sharing is unavailable. Download the PNG and attach it to your email.','No se pudo compartir. Descarga el PNG y adjúntalo a tu correo.');}
   finally{native.disabled=false;}
  };
  dialog.querySelector('[data-share-close]').onclick=()=>dialog.close();
  dialog.addEventListener('close',()=>{URL.revokeObjectURL(url);dialog.remove();},{once:true});
  document.body.append(dialog);dialog.showModal();
 }catch(error){
  if(url)URL.revokeObjectURL(url);dialog?.remove();
  alert(t('The project image could not be created. Please try again.','No se pudo crear la imagen del proyecto. Intenta nuevamente.'));
 }finally{button.disabled=false;}
}

async function refresh(){const g=++generation;try{let syncFailed=false;try{await reconcileInvoices();}catch{syncFailed=true;}const data=await read();if(g!==generation)return;rows=data;render();if(syncFailed)root.querySelector('.projects-storage').textContent=t('Some invoices could not be linked. Reload to try again.','No se pudieron vincular algunas facturas. Recarga para intentar nuevamente.');}catch{root.innerHTML='<div class="projects-empty"><h2>'+t('Projects could not be loaded','No se pudieron cargar los proyectos')+'</h2><p>'+t('Please reload the page and try again.','Recarga la página e intenta nuevamente.')+'</p></div>';}}
async function openProjectDelete(projectId){
 if(document.getElementById('projectDeleteDialog'))return;
 const record=(await read()).find(p=>p.id===projectId);if(!record)return;
 const dialog=document.createElement('dialog');dialog.id='projectDeleteDialog';dialog.setAttribute('aria-labelledby','projectDeleteTitle');
 dialog.innerHTML='<div><h3 id="projectDeleteTitle">'+t('Delete this project?','¿Eliminar este proyecto?')+'</h3><p class="project-delete-target"><strong>'+escape(record.clientName)+'</strong><span>'+escape(record.estimateNumber||record.name)+'</span></p><p>'+t('This removes this project card and its tracking data. Its estimate and invoice will remain.','Se eliminarán esta tarjeta y sus datos de seguimiento. Su presupuesto y factura se conservarán.')+'</p><p class="project-delete-error" role="alert"></p><footer><button type="button" data-delete-cancel>'+t('Cancel','Cancelar')+'</button><button type="button" data-delete-confirm>'+t('Delete project','Eliminar proyecto')+'</button></footer></div>';
 dialog.addEventListener('close',()=>dialog.remove());document.body.append(dialog);dialog.showModal();
 dialog.querySelector('[data-delete-cancel]').onclick=()=>dialog.close();
 dialog.querySelector('[data-delete-confirm]').onclick=async event=>{const button=event.currentTarget;button.disabled=true;try{await write(record,true);dialog.close();}catch{dialog.querySelector('[role=alert]').textContent=t('Project could not be deleted. Please try again.','No se pudo eliminar el proyecto. Intenta nuevamente.');button.disabled=false;}};
}

async function openUpdate(projectId){
 if(document.getElementById('projectEditor'))return;
 let record=rows.find(r=>r.id===projectId);
 if(!record)return;
 try{const gate=gateFor(record,await currentInvoiceGates());record={...record,depositGate:gate?.gated?gate:null};}catch{if(record.depositGate?.gated)record={...record,depositGate:{...record.depositGate,locked:true,reason:'unavailable'}};}
 if(document.getElementById('projectEditor'))return;
 const selectedId=record.id;
 const dialog=document.createElement('dialog');dialog.id='projectEditor';dialog.setAttribute('aria-labelledby','projectEditorTitle');
 dialog.innerHTML='<form><header><div><h2 id="projectEditorTitle">'+t('Update project','Actualizar proyecto')+'</h2><p class="project-update-client">'+escape(record.clientName)+'<br><span>'+escape(record.name)+'</span></p></div><button type="button" data-close aria-label="'+t('Close','Cerrar')+'">×</button></header>'+
 depositNotice(record)+'<div class="project-form-grid"><label>'+t('Status','Estado')+'<select name="status">'+statusOptions(record.status,record.depositGate)+'</select></label><label>'+t('Delivery date','Fecha de entrega')+'<input name="endDate" type="date" value="'+escape(record.endDate)+'" min="'+escape(record.startDate)+'"></label>'+
 '<div class="project-wide project-progress-editor"><label>'+t('Progress (%)','Avance (%)')+'<input name="progress" type="number" min="0" max="100" step="1" required value="'+Number(record.progress||0)+'"></label><input name="progressRange" type="range" min="0" max="100" step="1" value="'+Number(record.progress||0)+'" aria-label="'+t('Adjust project progress','Ajustar avance del proyecto')+'"><output aria-live="polite">'+Number(record.progress||0)+'%</output></div></div><p class="project-form-error" role="alert"></p><footer><button type="button" data-close>'+t('Cancel','Cancelar')+'</button><button type="submit" class="projects-add">'+t('Save changes','Guardar cambios')+'</button></footer></form>';
 document.body.append(dialog);dialog.showModal();
 const form=dialog.querySelector('form'),field=name=>form.elements.namedItem(name),number=field('progress'),range=field('progressRange'),output=dialog.querySelector('output');
 if(record.depositGate?.locked){number.max=String(record.progress||0);range.max=String(record.progress||0);if(!Number(record.progress)){number.readOnly=true;range.disabled=true;}}
 const close=()=>{dialog.close();dialog.remove();};dialog.querySelectorAll('[data-close]').forEach(b=>b.onclick=close);dialog.addEventListener('close',()=>dialog.remove());
 function syncProgress(value,fromRange=false){const n=Math.min(100,Math.max(0,Number(value)||0));if(fromRange)number.value=n;range.value=n;output.textContent=n+'%';range.style.setProperty('--progress-value',n+'%');}
 number.addEventListener('input',()=>syncProgress(number.value));range.addEventListener('input',()=>syncProgress(range.value,true));syncProgress(number.value);
 field('status').addEventListener('change',()=>{if(field('status').value==='completed')syncProgress(100,true);});
 form.onsubmit=async event=>{
  event.preventDefault();const error=dialog.querySelector('.project-form-error');error.textContent='';const button=form.querySelector('[type=submit]');button.disabled=true;
  try{await updateProject(selectedId,{status:field('status').value,endDate:field('endDate').value,progress:number.value});close();}
  catch(err){error.textContent=err.message===depositError().message?err.message:t('Check the delivery date and progress (0–100), then try again.','Revisa la fecha de entrega y el avance (0–100) e intenta nuevamente.');button.disabled=false;}
 };
}

async function openEditor(record){
 if(record)return openUpdate(record.id);
 if(document.getElementById('projectEditor'))return;
 const dialog=document.createElement('dialog');dialog.id='projectEditor';dialog.setAttribute('aria-labelledby','projectEditorTitle');
 const r=record||{clientName:'',name:'',address:'',startDate:today(),endDate:'',status:'pending',progress:0,notes:''};
 dialog.innerHTML='<form><header><h2 id="projectEditorTitle">'+(record?t('Update project','Actualizar proyecto'):t('New project','Nuevo proyecto'))+'</h2><button type="button" data-close aria-label="'+t('Close','Cerrar')+'">×</button></header>'+
 '<label class="project-source-label">'+t('Use a saved estimate (optional)','Usar un presupuesto guardado (opcional)')+'<select name="source"><option value="">'+t('Enter details manually','Ingresar datos manualmente')+'</option></select></label>'+
 '<div class="project-form-grid"><label>'+t('Client name','Nombre del cliente')+' <b>*</b><input name="clientName" list="projectCustomerNames" required maxlength="180" value="'+escape(r.clientName)+'"><datalist id="projectCustomerNames"></datalist></label><label>'+t('Project name','Nombre del proyecto')+' <b>*</b><input name="name" required maxlength="180" value="'+escape(r.name)+'"></label><label class="project-wide">'+t('Job address','Dirección del trabajo')+'<input name="address" maxlength="300" value="'+escape(r.address)+'"></label><label>'+t('Start date','Fecha de inicio')+'<input name="startDate" type="date" value="'+escape(r.startDate)+'"></label><label>'+t('Expected finish date','Fecha prevista de finalización')+'<input name="endDate" type="date" value="'+escape(r.endDate)+'"></label><label>'+t('Status','Estado')+'<select name="status">'+statusOptions(r.status)+'</select></label><label>'+t('Progress (%)','Avance (%)')+'<input name="progress" type="number" min="0" max="100" step="1" required value="'+Number(r.progress||0)+'"></label><label class="project-wide">'+t('Notes','Notas')+'<textarea name="notes" rows="3" maxlength="2000">'+escape(r.notes)+'</textarea></label></div><p class="project-form-error" role="alert"></p><footer>'+(record?'<button type="button" class="project-delete">'+t('Delete project','Eliminar proyecto')+'</button>':'')+'<button type="button" data-close>'+t('Cancel','Cancelar')+'</button><button type="submit" class="projects-add">'+t('Save project','Guardar proyecto')+'</button></footer></form>';
 document.body.append(dialog);dialog.showModal();
 const form=dialog.querySelector('form'),field=n=>form.elements.namedItem(n);
 let sources=[];let sourceId=r.estimateId||'',sourceNumber=r.estimateNumber||'';
 const close=()=>{dialog.close();dialog.remove();};dialog.querySelectorAll('[data-close]').forEach(b=>b.onclick=close);dialog.addEventListener('close',()=>dialog.remove());
 field('status').addEventListener('change',()=>{if(field('status').value==='completed')field('progress').value=100;});
 field('endDate').min=field('startDate').value;field('startDate').onchange=()=>{field('endDate').min=field('startDate').value;};
 field('source').onchange=()=>{const s=sources.find(s=>s.id===field('source').value);sourceId=s?.id||'';sourceNumber=s?.number||'';if(s){field('clientName').value=s.clientName||s.name||'';if(!record||!field('name').value)field('name').value=s.number+' — '+(s.clientName||s.name||'');field('address').value=s.address||'';}};
 try{if(typeof customerLedger!=='undefined'){dialog.querySelector('datalist').innerHTML=customerLedger.map(c=>'<option value="'+escape(c.name||c.clientName||c.company||'')+'">').join('');field('clientName').addEventListener('change',()=>{const customer=customerLedger.find(c=>(c.name||c.clientName||c.company||'')===field('clientName').value);if(customer&&!field('address').value)field('address').value=customer.addr||customer.address||'';});}}catch{}
 form.onsubmit=async event=>{event.preventDefault();const error=dialog.querySelector('.project-form-error');error.textContent='';const clientName=field('clientName').value.trim(),name=field('name').value.trim(),progress=Number(field('progress').value),status=field('status').value;
 if(!clientName||!name||!Number.isInteger(progress)||progress<0||progress>100||!statuses.includes(status)||(field('endDate').value&&field('startDate').value&&field('endDate').value<field('startDate').value)){error.textContent=t('Check the name, dates and progress (0–100).','Revisa el nombre, las fechas y el avance (0–100).');return;}
 const button=form.querySelector('[type=submit]');button.disabled=true;
 try{
  const selectedSource=sources.find(s=>s.id===sourceId);const next={...r,...serviceProfile(selectedSource),id:r.id||crypto.randomUUID(),clientName,name,address:field('address').value.trim(),startDate:field('startDate').value,endDate:field('endDate').value,status,progress:status==='completed'?100:progress,notes:field('notes').value.trim(),estimateId:sourceId,estimateNumber:sourceNumber,createdAt:r.createdAt||new Date().toISOString(),updatedAt:new Date().toISOString()};
  if(sourceId){
   const invoices=await currentInvoiceGates(),invoice=invoices.find(i=>i.id===sourceId);
   if(invoice){
    await linkInvoice(invoice);
    const existing=(await read()).find(pr=>pr.invoiceId===sourceId||pr.estimateId===sourceId);
    if(existing){close();rows=await read();render();openUpdate(existing.id);return;}
    const gate=KN3XInvoiceDeposit.deposit(invoice);
    if(!KN3XInvoiceDeposit.projectChangeAllowed(gate,null,next))throw depositError();
    next.invoiceId=invoice.id;next.invoiceNumber=invoice.number;next.depositGate=gate.gated?gate:null;
   }
  }
  await write(next);close();
 }catch(err){error.textContent=err.message===depositError().message?err.message:t('Project could not be saved. Please try again.','No se pudo guardar el proyecto. Intenta nuevamente.');button.disabled=false;}};

 dialog.querySelector('.project-delete')?.addEventListener('click',async event=>{const button=event.currentTarget;if(button.dataset.confirm!=='yes'){button.dataset.confirm='yes';button.textContent=t('Confirm delete','Confirmar eliminación');dialog.querySelector('.project-form-error').textContent=t('Click Confirm delete to permanently remove this project. Its estimate and customer will remain.','Pulsa Confirmar eliminación para borrar este proyecto definitivamente. Su presupuesto y cliente se conservarán.');return;}button.disabled=true;try{await write(r,true);close();}catch{dialog.querySelector('.project-form-error').textContent=t('Project could not be deleted.','No se pudo eliminar el proyecto.');}});
 try{sources=await window.kn3xAdminAccounting.projects();if(!dialog.isConnected)return;field('source').innerHTML='<option value="">'+t('Enter details manually','Ingresar datos manualmente')+'</option>'+sources.map(s=>'<option value="'+escape(s.id)+'">'+escape(s.number+' — '+(s.clientName||s.name))+'</option>').join('');field('source').value=sourceId;}catch{}
}
let progressLayoutWidth=0;
new ResizeObserver(entries=>{const width=entries[0]?.contentRect.width||0;if(width&&width!==progressLayoutWidth){progressLayoutWidth=width;layoutProgressDates();}}).observe(root);
window.addEventListener('kn3x:viewchange',e=>{if(e.detail==='projects')refresh();});
window.addEventListener('kn3x:projectschanged',refresh);
window.addEventListener('kn3x:accountingchanged',()=>{if(!root.classList.contains('hidden'))refresh();});
window.addEventListener('focus',()=>{if(!root.classList.contains('hidden'))refresh();});
new MutationObserver(()=>{if(!root.classList.contains('hidden')){render();document.getElementById('topBarTitle').textContent=t('PROJECTS','PROYECTOS');}}).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
refresh();
})();