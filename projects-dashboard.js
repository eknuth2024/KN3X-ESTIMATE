(()=>{
'use strict';
const root=document.getElementById('projectsContainer');
const es=()=>document.documentElement.lang==='es';
const t=(en,sp)=>es()?sp:en;
const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const statuses=['pending','planned','starting','active','paused','completed','cancelled'];
const statusText=value=>({pending:t('Pending','Pendiente'),starting:t('Starting','Comenzando'),planned:t('Planned','Programado'),active:t('In progress','En progreso'),paused:t('On hold','En pausa'),completed:t('Completed','Finalizado'),cancelled:t('Cancelled','Cancelado')}[value]||value);
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');};
const dateText=value=>value?new Intl.DateTimeFormat(es()?'es-US':'en-US',{month:'short',day:'numeric',year:'numeric'}).format(new Date(value+'T12:00:00')):t('Not set','Sin definir');
const icon='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7h7l2 2h9v11H3z"/><path d="M3 7V4h7l2 3M7 13h10M7 16h6"/></svg>';
let rows=[],filter='all',query='',generation=0;
function database(){return new Promise((resolve,reject)=>{const r=indexedDB.open('kn3x-projects',1);r.onupgradeneeded=()=>r.result.createObjectStore('projects',{keyPath:'id'});r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}
async function read(){const db=await database();try{return await new Promise((resolve,reject)=>{const r=db.transaction('projects').objectStore('projects').getAll();r.onsuccess=()=>resolve(r.result.filter(p=>!p._deleted));r.onerror=()=>reject(r.error);});}finally{db.close();}}
async function write(record,remove=false){const db=await database();try{await new Promise((resolve,reject)=>{const tx=db.transaction('projects','readwrite');const s=tx.objectStore('projects');if(remove){if(record.invoiceId||record.estimateId)s.put({id:record.id,invoiceId:record.invoiceId||'',estimateId:record.estimateId||'',_deleted:true});else s.delete(record.id);}else s.put(record);tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error);tx.onerror=()=>{};});}finally{db.close();}window.dispatchEvent(new Event('kn3x:projectschanged'));}
function projectFromInvoice(invoice,existing){
 if(!invoice||!invoice.id||invoice.status==='void')return null;
 if(existing?._deleted)return null;
 if(existing){
  if(existing.invoiceId===invoice.id&&existing.invoiceNumber===invoice.number)return null;
  return {...existing,invoiceId:invoice.id,invoiceNumber:invoice.number};
 }
 return {id:'invoice-project:'+invoice.id,estimateId:invoice.id,estimateNumber:invoice.estimateNumber||'',invoiceId:invoice.id,invoiceNumber:invoice.number||'',clientName:invoice.clientName||'',name:invoice.estimateNumber||invoice.number||'',address:invoice.address||'',startDate:'',endDate:'',status:'pending',progress:0,notes:'',createdAt:invoice.approvedAt||new Date().toISOString(),updatedAt:new Date().toISOString()};
}

async function linkInvoice(invoice){
 if(!invoice||!invoice.id||invoice.status==='void')return;
 const db=await database();
 try{await new Promise((resolve,reject)=>{
  const tx=db.transaction('projects','readwrite'),store=tx.objectStore('projects');
  const request=store.getAll();
  request.onsuccess=()=>{
   const existing=request.result.find(p=>p.invoiceId===invoice.id||p.estimateId===invoice.id||p.id==='invoice-project:'+invoice.id);
   const record=projectFromInvoice(invoice,existing);
   if(record)store.put(record);
  };
  tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error);tx.onerror=()=>{};
 });}finally{db.close();}
}
async function reconcileInvoices(){
 if(!window.kn3xAdminAccounting?.records)return;
 const invoices=await window.kn3xAdminAccounting.records();
 for(const invoice of invoices)await linkInvoice(invoice);
}
window.kn3xProjects={fromInvoice:async invoice=>{await linkInvoice(invoice);window.dispatchEvent(new Event('kn3x:projectschanged'));}};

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

function applyProjectUpdate(existing,patch){
 if(!existing||existing._deleted)throw Error('Project not found');
 const progress=Number(patch.progress),status=patch.status,endDate=patch.endDate||'';
 if(!statuses.includes(status)||!Number.isInteger(progress)||progress<0||progress>100)throw Error('Invalid project progress');
 if(endDate&&(!validProgressDate(endDate)||(existing.startDate&&endDate<existing.startDate)))throw Error('Invalid delivery date');
 const manual=!!patch.progressEntry;
 const now=new Date().toISOString(),nextProgress=status==='completed'&&!manual?100:progress;
 let result={...existing,status,endDate,progress:nextProgress,updatedAt:now};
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

async function updateProject(projectId,patch){
 const db=await database();
 try{await new Promise((resolve,reject)=>{
  let failure;const tx=db.transaction('projects','readwrite'),store=tx.objectStore('projects');
  store.get(projectId).onsuccess=event=>{
   try{const existing=event.target.result,change=typeof patch==='function'?patch(existing):patch;store.put(change.editProgressEntry?applyProgressEntryEdit(existing,change.editProgressEntry.id,change.editProgressEntry):applyProjectUpdate(existing,change));}catch(error){failure=error;tx.abort();}
  };
  tx.oncomplete=resolve;tx.onabort=()=>reject(failure||tx.error||Error('Project not saved'));tx.onerror=()=>{};
 });}finally{db.close();}
 window.dispatchEvent(new Event('kn3x:projectschanged'));
}

function overdue(r){return r.endDate&&r.endDate<today()&&!['completed','cancelled'].includes(r.status);}
function statusOptions(selected){return statuses.map(s=>'<option value="'+s+'" '+(s===selected?'selected':'')+'>'+statusText(s)+'</option>').join('');}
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
function renderCards(){
 const grid=root.querySelector('.projects-grid');if(!grid)return;
 const q=query.trim().toLocaleLowerCase();
 const visible=rows.filter(r=>(filter==='all'||r.status===filter)&&(!q||[r.clientName,r.name,r.address,r.estimateNumber,r.invoiceNumber].join(' ').toLocaleLowerCase().includes(q))).sort(stableProjectOrder);
 if(!visible.length){grid.innerHTML='<div class="projects-empty">'+icon+'<h3>'+(!rows.length?t('Your projects, in one place','Tus proyectos, en un solo lugar'):t('No matching projects','No hay proyectos con este filtro'))+'</h3><p>'+(!rows.length?t('Create a project to start tracking dates and progress.','Crea un proyecto para comenzar a registrar fechas y avances.'):t('Try another status or search.','Prueba con otro estado o búsqueda.'))+'</p>'+(!rows.length?'<button class="projects-add" type="button" data-empty-new>+ '+t('Create project','Crear proyecto')+'</button>':'')+'</div>';grid.querySelector('[data-empty-new]')?.addEventListener('click',()=>openEditor());return;}
 grid.innerHTML=visible.map(r=>{
 const p=Math.min(100,Math.max(0,Number(r.progress)||0));
 return '<article class="project-card" data-project-id="'+escape(r.id)+'" data-status="'+escape(r.status)+'"><header><div class="project-avatar">'+escape((r.clientName||'?').trim().slice(0,2).toUpperCase())+'</div><div class="project-name"><h3 title="'+escape(r.clientName)+'">'+escape(r.clientName)+'</h3><p class="project-reference">'+escape(r.estimateNumber||t('Direct project','Proyecto directo'))+'</p><p class="project-address-top" title="'+escape(r.address||'')+'">'+escape(r.address||t('Address not recorded','Dirección sin registrar'))+'</p></div><button class="project-edit" type="button" data-project-edit="'+escape(r.id)+'" aria-label="'+t('Edit','Editar')+' '+escape(r.name)+'">•••</button></header><div class="project-status-row"><span class="project-status">'+escape(statusText(r.status))+'</span>'+(overdue(r)?'<span class="project-overdue">'+t('Overdue','Atrasado')+'</span>':'')+'</div><div class="project-progress-title"><span>'+t('Progress','Avance')+'</span><strong>'+p+'%</strong></div><div class="project-progress" role="progressbar" aria-label="'+t('Project progress','Avance del proyecto')+'" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+p+'"><span style="width:'+p+'%"></span></div><p class="project-current-stage" title="'+escape(r.progressStage||'')+'">'+escape(r.progressStage||'')+'</p><div class="project-dates"><div><span>'+t('Start date','Fecha de inicio')+'</span><strong>'+escape(dateText(r.startDate))+'</strong></div><span aria-hidden="true">→</span><div><span>'+t('Delivery date','Fecha de entrega')+'</span><strong>'+escape(dateText(r.endDate))+'</strong></div></div><footer><button class="project-detail-button" type="button" data-project-detail="'+escape(r.id)+'">'+t('Details','Detalle')+'</button><button type="button" data-project-edit="'+escape(r.id)+'">'+t('Update project','Actualizar proyecto')+' ↗</button></footer></article>';
 }).join('');
 grid.querySelectorAll('[data-project-edit]').forEach(b=>b.onclick=()=>openUpdate(b.dataset.projectEdit));
 grid.querySelectorAll('[data-project-detail]').forEach(b=>b.onclick=()=>openDetails(b.dataset.projectDetail));
}
async function refresh(){const g=++generation;try{let syncFailed=false;try{await reconcileInvoices();}catch{syncFailed=true;}const data=await read();if(g!==generation)return;rows=data;render();if(syncFailed)root.querySelector('.projects-storage').textContent=t('Some invoices could not be linked. Reload to try again.','No se pudieron vincular algunas facturas. Recarga para intentar nuevamente.');}catch{root.innerHTML='<div class="projects-empty"><h2>'+t('Projects could not be loaded','No se pudieron cargar los proyectos')+'</h2><p>'+t('Please reload the page and try again.','Recarga la página e intenta nuevamente.')+'</p></div>';}}
function progressChart(project){
 const entries=lineProgressEntries(project);
 return '<div class="project-free-line project-milestone-line project-clean-timeline" aria-label="'+t('Click the line to add a dated progress comment','Haz clic en la línea para agregar un comentario de avance con fecha')+'"><button type="button" class="project-free-line-hit" data-progress-line aria-label="'+t('Add progress at this position on the line','Agregar avance en este lugar de la línea')+'"><span aria-hidden="true"></span></button><svg class="project-comment-connectors" aria-hidden="true"></svg>'+entries.map((e,i)=>{
 const position=Number.isFinite(e.linePosition)?Math.min(1,Math.max(0,e.linePosition)):(i+1)/(entries.length+1);
 return '<time class="project-milestone-date" datetime="'+escape(e.date)+'">'+escape(formatTimelineDate(e.date))+'</time><article class="project-milestone-label" data-milestone-position="'+position+'"><strong>'+Number(e.progress)+'%</strong>'+((e.stage||e.note)?'<p>'+(e.stage?'<span>'+escape(e.stage)+'</span>':'')+escape(e.note||'')+'</p>':'')+'</article><button type="button" class="project-free-line-point" style="left:'+(position*100)+'%" data-progress-view="'+escape(e.id)+'" aria-label="'+escape(dateText(e.date)+' · '+Number(e.progress)+'%'+(e.note?' · '+e.note:''))+'"><span aria-hidden="true"></span></button>';
 }).join('')+'</div>';
}
function milestoneLayout(items,width,labelWidth){
 const gap=12,lanes=[],dateLanes=[];
 const placed=items.map((item,index)=>({...item,index,left:Math.max(0,Math.min(width-labelWidth,item.position*width-labelWidth)),dateLeft:Math.max(0,Math.min(width-72,item.position*width+5))})).sort((a,b)=>a.left-b.left||a.index-b.index);
 for(const item of placed){
  let lane=lanes.findIndex(l=>l.right+gap<=item.left);
  if(lane<0){lane=lanes.length;lanes.push({right:0,height:0});}
  lanes[lane].right=item.left+labelWidth;lanes[lane].height=Math.max(lanes[lane].height,item.height);item.lane=lane;
 }
 for(const item of placed.slice().sort((a,b)=>a.dateLeft-b.dateLeft)){
  let lane=dateLanes.findIndex(right=>right+8<=item.dateLeft);
  if(lane<0){lane=dateLanes.length;dateLanes.push(0);}
  dateLanes[lane]=item.dateLeft+68;item.dateLane=lane;
 }
 const baseline=items.length?110+Math.max(0,dateLanes.length-1)*66:48;
 for(const item of placed){
  item.top=baseline+32+lanes.slice(0,item.lane).reduce((s,l)=>s+l.height,0)+gap*item.lane;
  item.dateTop=baseline-55-item.dateLane*66;
  item.arrowX=item.position*width>=item.left+labelWidth/2?item.left+labelWidth-9:item.left+9;
 }
 const below=lanes.reduce((s,l)=>s+l.height,0)+gap*Math.max(0,lanes.length-1);
 return {baseline,height:items.length?baseline+32+below+18:95,items:placed.sort((a,b)=>a.index-b.index)};
}
function observeMilestoneLine(scope){
 const line=scope.querySelector('.project-milestone-line');if(!line)return {disconnect(){}};
 let frame=0;
 function layout(){
  frame=0;if(!line.isConnected)return;
  const width=line.clientWidth;if(!width)return;
  const labels=Array.from(line.querySelectorAll('.project-milestone-label')),dates=Array.from(line.querySelectorAll('.project-milestone-date')),points=Array.from(line.querySelectorAll('.project-free-line-point'));
  const labelWidth=Math.min(width,136);
  labels.forEach(label=>label.style.setProperty('width',labelWidth+'px','important'));
  const result=milestoneLayout(labels.map(label=>({position:Number(label.dataset.milestonePosition),height:label.offsetHeight})),width,labelWidth);
  line.style.setProperty('height',result.height+'px','important');
  line.querySelector('.project-free-line-hit').style.setProperty('top',(result.baseline-32)+'px','important');
  let paths='';
  result.items.forEach((item,i)=>{
   labels[i].style.setProperty('left',item.left+'px','important');labels[i].style.setProperty('top',item.top+'px','important');
   dates[i].style.setProperty('left',item.dateLeft+'px','important');dates[i].style.setProperty('top',item.dateTop+'px','important');
   points[i].style.setProperty('top',(result.baseline-22)+'px','important');
   const x=item.position*width,y=item.top+12,target=item.arrowX,direction=target<x?1:-1;
   paths+='<path d="M '+x+' '+(result.baseline+10)+' V '+y+' H '+target+'"/><path d="M '+(target+direction*4)+' '+(y-3)+' L '+target+' '+y+' L '+(target+direction*4)+' '+(y+3)+'"/>';
  });
  const svg=line.querySelector('.project-comment-connectors');svg.setAttribute('viewBox','0 0 '+width+' '+result.height);svg.setAttribute('width',width);svg.setAttribute('height',result.height);svg.innerHTML=paths;
 }
 function schedule(){if(!frame)frame=requestAnimationFrame(layout);}
 const observer=new ResizeObserver(schedule);observer.observe(line);schedule();
 return {disconnect(){observer.disconnect();if(frame)cancelAnimationFrame(frame);}};
}
function projectHistoryTable(project){
 const entries=lineProgressEntries(project).slice().reverse();
 if(!entries.length)return '<p class="project-detail-empty">'+t('The history starts with your next update. You can also record earlier progress manually.','El historial comienza con tu próxima actualización. También puedes registrar avances anteriores manualmente.')+'</p>';
 return '<div class="project-history-scroll"><table><thead><tr><th>'+t('Date','Fecha')+'</th><th>'+t('Progress','Avance')+'</th><th>'+t('Stage / work performed','Etapa / trabajo realizado')+'</th></tr></thead><tbody>'+entries.map(e=>'<tr><td>'+escape(dateText(e.date))+'</td><td><strong>'+Number(e.progress)+'%</strong></td><td>'+escape(e.stage||statusText(e.status||project.status))+(e.note?'<p>'+escape(e.note)+'</p>':'')+'</td></tr>').join('')+'</tbody></table></div>';
}
function clientProjectSummary(project){
 const entries=lineProgressEntries(project),last=entries.at(-1);
 return [t('KN3X PROJECT — PROGRESS REPORT','KN3X PROJECT — REPORTE DE AVANCE'),project.clientName,project.estimateNumber||project.name,project.address||'',t('Status: ','Estado: ')+statusText(project.status),t('Current progress: ','Avance actual: ')+Number(project.progress||0)+'%',t('Delivery date: ','Fecha de entrega: ')+dateText(project.endDate),...(last?[t('Latest dated update: ','Último avance con fecha: ')+dateText(last.date)+' · '+last.progress+'%',last.stage||'',last.note||'']:[])].filter(Boolean).join('\n');
}
function createProjectReport(project){
 if(!window.jspdf?.jsPDF)throw Error('PDF generator unavailable');
 const pdf=new window.jspdf.jsPDF({unit:'mm',format:'letter'}),pageW=215.9,pageH=279.4,margin=17,usable=pageW-margin*2;
 const blue=[40,90,165],ink=[36,52,72],muted=[100,117,137];let y=18,page=1;
 const text=(value,x,yy,size=10,color=ink)=>{pdf.setFont('helvetica','normal');pdf.setFontSize(size);pdf.setTextColor(...color);pdf.text(Array.isArray(value)?value.map(line=>String(line)):String(value??''),x,yy);};
 function footer(){pdf.setDrawColor(214,223,233);pdf.line(margin,pageH-17,pageW-margin,pageH-17);text('KN3X Project LLC',margin,pageH-11,8,muted);text(String(page),pageW-margin-4,pageH-11,8,muted);}
 function next(needed){if(y+needed>pageH-25){footer();pdf.addPage();page++;y=20;}}
 function paragraph(value,size=10,color=ink){const lines=pdf.splitTextToSize(String(value||''),usable);next(lines.length*size*.43+3);text(lines,margin,y,size,color);y+=lines.length*size*.43+3;}
 pdf.setFillColor(...blue);pdf.roundedRect(margin,y,usable,15,3,3,'F');text(t('PROJECT PROGRESS REPORT','REPORTE DE AVANCE DEL PROYECTO'),margin+5,y+9.5,14,[255,255,255]);y+=25;
 paragraph(project.clientName,14);paragraph([project.estimateNumber,project.invoiceNumber].filter(Boolean).join(' · ')||project.name,10,muted);
 if(project.name&&project.name!==project.estimateNumber)paragraph(project.name,10);
 if(project.address)paragraph(project.address,10);
 paragraph(t('Report date: ','Fecha del reporte: ')+dateText(today()),9,muted);
 paragraph(t('Status: ','Estado: ')+statusText(project.status)+'   |   '+t('Current progress: ','Avance actual: ')+Number(project.progress||0)+'%',11);
 paragraph(t('Expected delivery: ','Entrega prevista: ')+dateText(project.endDate),10);
 pdf.setFillColor(226,233,241);pdf.roundedRect(margin,y,usable,4,2,2,'F');const current=Math.min(100,Math.max(0,Number(project.progress)||0));if(current){pdf.setFillColor(...blue);pdf.roundedRect(margin,y,usable*current/100,4,Math.min(2,usable*current/200),2,'F');}y+=15;
 const entries=lineProgressEntries(project);
 paragraph(t('PROGRESS LINE','LÍNEA DE AVANCE'),11,blue);
 const recent=entries.slice(-3);
 if(recent.length){
  const cell=usable/recent.length;pdf.setFontSize(8);
  const cards=recent.map(e=>{const summary=[e.stage,e.note].filter(Boolean).join('\n'),allLines=summary?pdf.splitTextToSize(summary,cell-10):[],lines=allLines.slice(0,5);if(allLines.length>5)lines[4]=lines[4].replace(/.{3}$/,'')+'...';return {e,lines};});
  const noteHeight=Math.max(0,...cards.map(card=>card.lines.length))*3.3+5;next(25+16+noteHeight+12);const baseY=y+25;
  pdf.setDrawColor(11,52,69);pdf.setLineWidth(1);pdf.line(margin,baseY,pageW-margin,baseY);
  cards.forEach(({e,lines},i)=>{
   const x=margin+cell*(i+.5);pdf.setFontSize(9);pdf.setTextColor(...ink);pdf.text(formatTimelineDate(e.date),x+1,baseY-5,{angle:50});
   pdf.setFillColor(23,97,124);pdf.setDrawColor(11,52,69);pdf.setLineWidth(.4);pdf.circle(x,baseY,2,'FD');
   pdf.setDrawColor(23,97,124);pdf.setLineWidth(.3);pdf.line(x,baseY+2,x,baseY+9);pdf.line(x,baseY+9,x-4,baseY+9);pdf.line(x-4,baseY+9,x-2.5,baseY+8);pdf.line(x-4,baseY+9,x-2.5,baseY+10);
   text(Number(e.progress)+'%',x-17,baseY+11,12,ink);
   if(lines.length){pdf.setFillColor(255,255,0);pdf.rect(margin+cell*i+5,baseY+16,cell-10,lines.length*3.3+5,'F');text(lines,margin+cell*i+7,baseY+20,8,ink);}
  });
  y=baseY+16+noteHeight+11;
  if(entries.length>3)paragraph(t('The latest three updates are shown above; the full saved history follows.','Arriba se muestran los tres avances más recientes; debajo está todo el historial guardado.'),8,muted);
 }else paragraph(t('No dated updates recorded','Aún no hay avances con fecha'),10,muted);
 paragraph(t('DATED UPDATES','HISTORIAL DE AVANCES'),11,blue);
 if(!entries.length)paragraph(t('No dated updates have been recorded for this project.','No se han registrado avances con fecha para este proyecto.'),10,muted);
 for(const e of entries.slice().reverse()){
  const stage=e.stage||statusText(e.status||project.status),lines=pdf.splitTextToSize(stage+(e.note?'\n'+e.note:''),usable-47);
  // Long client notes continue across pages rather than clipping.
  next(12);text(dateText(e.date),margin,y,9,muted);text(Number(e.progress)+'%',margin+31,y,10,blue);
  for(let i=0;i<lines.length;i++){next(6);text(lines[i],margin+47,y,9);y+=4.4;}
  y+=4;pdf.setDrawColor(226,232,240);pdf.line(margin,y-2,pageW-margin,y-2);y+=4;
 }
 footer();pdf.setProperties({title:t('Project progress report','Reporte de avance del proyecto'),subject:project.estimateNumber||project.name,author:'KN3X Project LLC'});
 const filename=('KN3X_Progress_'+(project.estimateNumber||project.name||project.id)).replace(/[^a-zA-Z0-9_-]/g,'_').slice(0,110)+'.pdf';
 return {blob:pdf.output('blob'),filename};
}
function openProgressPoint(project,entryId,anchor,onSaved,linePosition){
 if(document.getElementById('projectPointEditor'))return;
 const entry=entryId?progressEntries(project).find(e=>e.id===entryId):null;if(entryId&&!entry)return;
 const dialog=document.createElement('dialog');dialog.id='projectPointEditor';dialog.setAttribute('aria-labelledby','projectPointEditorTitle');
 const header='<header><div><p>'+escape(project.clientName)+'</p><h3 id="projectPointEditorTitle">'+(entry?t('Saved progress','Avance guardado'):t('Record progress here','Registrar avance aquí'))+'</h3></div><button type="button" data-point-close aria-label="'+t('Close','Cerrar')+'">×</button></header>';
 if(entry){
  dialog.innerHTML='<div class="project-saved-point">'+header+'<dl><div><dt>'+t('Date','Fecha')+'</dt><dd>'+escape(dateText(entry.date))+'</dd></div><div><dt>'+t('Progress','Avance')+'</dt><dd>'+Number(entry.progress)+'%</dd></div></dl>'+(entry.stage?'<h4>'+escape(entry.stage)+'</h4>':'')+'<p class="project-saved-comment">'+escape(entry.note||t('No comments recorded','Sin comentarios registrados'))+'</p><button type="button" class="project-saved-close" data-point-close>'+t('Close','Cerrar')+'</button></div>';
 }else{
  dialog.innerHTML='<form>'+header+'<div class="project-point-fields"><label>'+t('Date','Fecha')+'<input type="date" name="date" required max="'+today()+'" value="'+today()+'"></label><label>'+t('Progress (%)','Porcentaje (%)')+'<input type="number" name="progress" min="0" max="100" step="1" required value="" placeholder="0–100"></label></div><label>'+t('Comment','Comentario')+'<textarea name="note" rows="4" maxlength="1200" placeholder="'+t('Write your comment for this point…','Escribe tu comentario para este punto…')+'"></textarea></label><p class="project-point-error" role="alert"></p><footer><button type="button" data-point-close>'+t('Cancel','Cancelar')+'</button><button type="submit">'+t('Save progress','Guardar avance')+'</button></footer></form>';
 }
 const rect=anchor?.getBoundingClientRect();anchor?.setAttribute('aria-expanded','true');
 let pendingPoint=null;if(!entry&&anchor?.parentElement&&Number.isFinite(linePosition)){pendingPoint=document.createElement('span');pendingPoint.className='project-free-line-pending';pendingPoint.style.left=(linePosition*100)+'%';pendingPoint.style.setProperty('top',((parseFloat(anchor.style.top)||16)+25)+'px','important');anchor.parentElement.append(pendingPoint);}
 dialog.addEventListener('close',()=>{pendingPoint?.remove();anchor?.setAttribute('aria-expanded','false');dialog.remove();});
 document.body.append(dialog);dialog.showModal();
 const size=dialog.getBoundingClientRect(),pointX=rect&&Number.isFinite(linePosition)?rect.left+rect.width*linePosition:rect?rect.left+rect.width/2:innerWidth/2;
 const left=Math.max(10,Math.min(pointX-size.width/2,innerWidth-size.width-10));
 const top=innerWidth<=700?Math.max(10,(innerHeight-size.height)/2):Math.max(10,Math.min(rect?rect.top-size.height-12:(innerHeight-size.height)/2,innerHeight-size.height-10));
 dialog.style.setProperty('left',left+'px','important');dialog.style.setProperty('top',top+'px','important');
 dialog.querySelectorAll('[data-point-close]').forEach(b=>b.onclick=()=>dialog.close());
 if(entry)return;
 const form=dialog.querySelector('form');
 form.onsubmit=async event=>{
  event.preventDefault();const error=form.querySelector('[role=alert]'),button=form.querySelector('[type=submit]');error.textContent='';
  if(!form.elements.progress.value.trim()){error.textContent=t('Enter the percentage for this point.','Escribe el porcentaje de este punto.');return;}
  button.disabled=true;
  const patch={date:form.elements.date.value,progress:form.elements.progress.value,stage:'',note:form.elements.note.value,linePosition:Math.min(1,Math.max(0,Number(linePosition)||0))};
  try{await updateProject(project.id,current=>({status:current.status,endDate:current.endDate||'',progress:patch.progress,progressEntry:patch}));await onSaved();dialog.close();}
  catch{error.textContent=t('Check the date and percentage. If the project is completed, change its status before lowering its current percentage.','Revisa la fecha y el porcentaje. Si el proyecto está finalizado, cambia su estado antes de bajar el porcentaje actual.');button.disabled=false;}
 };
}

function openDetails(projectId){
 if(document.getElementById('projectDetails'))return;
 const dialog=document.createElement('dialog');dialog.id='projectDetails';dialog.setAttribute('aria-labelledby','projectDetailsTitle');
 const reportUrls=[];let selectedId=projectId;let milestoneObserver=null;
 const close=()=>{dialog.close();dialog.remove();};dialog.addEventListener('close',()=>{milestoneObserver?.disconnect();reportUrls.forEach(url=>URL.revokeObjectURL(url));dialog.remove();});
 async function draw(){
  const project=(await read()).find(p=>p.id===selectedId);if(!project){close();return;}
  dialog.innerHTML='<header class="project-details-heading"><div><p class="project-details-eyebrow">'+t('PROJECT DETAILS','DETALLE DEL PROYECTO')+'</p><h2 id="projectDetailsTitle">'+escape(project.clientName)+'</h2><p>'+escape([project.estimateNumber,project.name!==project.estimateNumber?project.name:''].filter(Boolean).join(' · '))+'</p><p>'+escape(project.address||t('Address not recorded','Dirección sin registrar'))+'</p></div><button type="button" class="project-details-close" aria-label="'+t('Close','Cerrar')+'">×</button></header>'+
  '<div class="project-details-content">'+
  '<div class="project-detail-layout"><section class="project-detail-chart-card"><h3>'+t('Progress line','Línea de avance')+'</h3>'+progressChart(project)+'<p>'+t('Click the line to record an update. Dates appear above; your saved percentage and comment appear below.','Haz clic en la línea para registrar un avance. La fecha queda arriba; tu porcentaje y comentario guardados quedan debajo.')+'</p></section>'+
  '</div>'+
  '<div class="project-report-actions"><button type="button" class="project-details-primary" data-progress-share>'+t('Share report / PDF','Compartir reporte / PDF')+'</button><button type="button" data-progress-copy>'+t('Copy summary','Copiar resumen')+'</button><span class="project-report-status" role="status"></span></div><div class="project-report-downloads" hidden></div></div>';
  dialog.querySelector('.project-details-close').onclick=close;
  milestoneObserver?.disconnect();milestoneObserver=observeMilestoneLine(dialog);
  const line=dialog.querySelector('[data-progress-line]');
  line.onclick=event=>{const rect=line.getBoundingClientRect(),position=event.detail===0?.5:Math.min(1,Math.max(0,(event.clientX-rect.left)/rect.width));openProgressPoint(project,null,line,draw,position);};
  dialog.querySelectorAll('[data-progress-view]').forEach(button=>button.onclick=()=>openProgressPoint(project,button.dataset.progressView,button,draw));
  dialog.querySelector('[data-progress-copy]').onclick=async()=>{const message=dialog.querySelector('.project-report-status');try{await navigator.clipboard.writeText(clientProjectSummary(project));message.textContent=t('Summary copied. Paste it into your message to the client.','Resumen copiado. Pégalo en tu mensaje al cliente.');}catch{message.textContent=t('Copy is unavailable in this browser. Use the PDF report.','Este navegador no permite copiar. Usa el reporte PDF.');}};
  dialog.querySelector('[data-progress-share]').onclick=async()=>{
   const button=dialog.querySelector('[data-progress-share]'),message=dialog.querySelector('.project-report-status'),links=dialog.querySelector('.project-report-downloads');button.disabled=true;
   try{
    const {blob,filename}=createProjectReport(project),url=URL.createObjectURL(blob);reportUrls.push(url);
    links.hidden=false;links.innerHTML='<a href="'+url+'" download="'+escape(filename)+'">'+t('Download PDF','Descargar PDF')+'</a><a href="'+url+'" target="_blank" rel="noopener">'+t('Open / print PDF','Abrir / imprimir PDF')+'</a>';
    const file=new File([blob],filename,{type:'application/pdf'});
    message.textContent=t('PDF ready. Download it or share it with your client.','PDF listo. Descárgalo o compártelo con tu cliente.');
    if(navigator.canShare?.({files:[file]})){
     const share=document.createElement('button');share.type='button';share.textContent=t('Share PDF','Compartir PDF');links.append(share);
     share.onclick=async()=>{try{await navigator.share({files:[file],title:t('Project progress','Avance del proyecto')});message.textContent=t('Report shared.','Reporte compartido.');}catch(error){message.textContent=error.name==='AbortError'?t('PDF ready to download.','PDF listo para descargar.'):t('Use Download PDF to attach the report to your message.','Usa Descargar PDF para adjuntarlo a tu mensaje.');}};
    }
   }catch{message.textContent=t('The report could not be generated. Your progress history is saved.','No se pudo generar el reporte. Tu historial de avances está guardado.');}
   finally{button.disabled=false;}
  };
 }
 document.body.append(dialog);dialog.showModal();draw().catch(()=>{dialog.innerHTML='<p>'+t('Unable to load project details.','No se pudo cargar el detalle del proyecto.')+'</p><button type="button">'+t('Close','Cerrar')+'</button>';dialog.querySelector('button').onclick=close;});
}

function openUpdate(projectId){
 if(document.getElementById('projectEditor'))return;
 const record=rows.find(r=>r.id===projectId);
 if(!record)return;
 const selectedId=record.id;
 const dialog=document.createElement('dialog');dialog.id='projectEditor';dialog.setAttribute('aria-labelledby','projectEditorTitle');
 dialog.innerHTML='<form><header><div><h2 id="projectEditorTitle">'+t('Update project','Actualizar proyecto')+'</h2><p class="project-update-client">'+escape(record.clientName)+'<br><span>'+escape(record.name)+'</span></p></div><button type="button" data-close aria-label="'+t('Close','Cerrar')+'">×</button></header>'+
 '<div class="project-form-grid"><label>'+t('Status','Estado')+'<select name="status">'+statusOptions(record.status)+'</select></label><label>'+t('Delivery date','Fecha de entrega')+'<input name="endDate" type="date" value="'+escape(record.endDate)+'" min="'+escape(record.startDate)+'"></label>'+
 '<div class="project-wide project-progress-editor"><label>'+t('Progress (%)','Avance (%)')+'<input name="progress" type="number" min="0" max="100" step="1" required value="'+Number(record.progress||0)+'"></label><input name="progressRange" type="range" min="0" max="100" step="1" value="'+Number(record.progress||0)+'" aria-label="'+t('Adjust project progress','Ajustar avance del proyecto')+'"><output aria-live="polite">'+Number(record.progress||0)+'%</output></div></div><p class="project-form-error" role="alert"></p><footer><button type="button" class="project-delete">'+t('Delete project','Eliminar proyecto')+'</button><button type="button" data-close>'+t('Cancel','Cancelar')+'</button><button type="submit" class="projects-add">'+t('Save changes','Guardar cambios')+'</button></footer></form>';
 document.body.append(dialog);dialog.showModal();
 const form=dialog.querySelector('form'),field=name=>form.elements.namedItem(name),number=field('progress'),range=field('progressRange'),output=dialog.querySelector('output');
 const close=()=>{dialog.close();dialog.remove();};dialog.querySelectorAll('[data-close]').forEach(b=>b.onclick=close);dialog.addEventListener('close',()=>dialog.remove());
 function syncProgress(value,fromRange=false){const n=Math.min(100,Math.max(0,Number(value)||0));if(fromRange)number.value=n;range.value=n;output.textContent=n+'%';range.style.setProperty('--progress-value',n+'%');}
 number.addEventListener('input',()=>syncProgress(number.value));range.addEventListener('input',()=>syncProgress(range.value,true));syncProgress(number.value);
 field('status').addEventListener('change',()=>{if(field('status').value==='completed')syncProgress(100,true);});
 form.onsubmit=async event=>{
  event.preventDefault();const error=dialog.querySelector('.project-form-error');error.textContent='';const button=form.querySelector('[type=submit]');button.disabled=true;
  try{await updateProject(selectedId,{status:field('status').value,endDate:field('endDate').value,progress:number.value});close();}
  catch{error.textContent=t('Check the delivery date and progress (0–100), then try again.','Revisa la fecha de entrega y el avance (0–100) e intenta nuevamente.');button.disabled=false;}
 };
 dialog.querySelector('.project-delete').addEventListener('click',async event=>{
  const button=event.currentTarget;if(button.dataset.confirm!=='yes'){button.dataset.confirm='yes';button.textContent=t('Confirm delete','Confirmar eliminación');dialog.querySelector('.project-form-error').textContent=t('Click Confirm delete to permanently remove this project. Its estimate and customer will remain.','Pulsa Confirmar eliminación para borrar este proyecto definitivamente. Su presupuesto y cliente se conservarán.');return;}
  button.disabled=true;try{await write(record,true);close();}catch{dialog.querySelector('.project-form-error').textContent=t('Project could not be deleted.','No se pudo eliminar el proyecto.');button.disabled=false;}
 });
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
 try{await write({...r,id:r.id||crypto.randomUUID(),clientName,name,address:field('address').value.trim(),startDate:field('startDate').value,endDate:field('endDate').value,status,progress:status==='completed'?100:progress,notes:field('notes').value.trim(),estimateId:sourceId,estimateNumber:sourceNumber,createdAt:r.createdAt||new Date().toISOString(),updatedAt:new Date().toISOString()});close();}catch{error.textContent=t('Project could not be saved. Please try again.','No se pudo guardar el proyecto. Intenta nuevamente.');button.disabled=false;}};
 dialog.querySelector('.project-delete')?.addEventListener('click',async event=>{const button=event.currentTarget;if(button.dataset.confirm!=='yes'){button.dataset.confirm='yes';button.textContent=t('Confirm delete','Confirmar eliminación');dialog.querySelector('.project-form-error').textContent=t('Click Confirm delete to permanently remove this project. Its estimate and customer will remain.','Pulsa Confirmar eliminación para borrar este proyecto definitivamente. Su presupuesto y cliente se conservarán.');return;}button.disabled=true;try{await write(r,true);close();}catch{dialog.querySelector('.project-form-error').textContent=t('Project could not be deleted.','No se pudo eliminar el proyecto.');}});
 try{sources=await window.kn3xAdminAccounting.projects();if(!dialog.isConnected)return;field('source').innerHTML='<option value="">'+t('Enter details manually','Ingresar datos manualmente')+'</option>'+sources.map(s=>'<option value="'+escape(s.id)+'">'+escape(s.number+' — '+(s.clientName||s.name))+'</option>').join('');field('source').value=sourceId;}catch{}
}
window.addEventListener('kn3x:viewchange',e=>{if(e.detail==='projects')refresh();});
window.addEventListener('kn3x:projectschanged',refresh);
window.addEventListener('focus',()=>{if(!root.classList.contains('hidden'))refresh();});
new MutationObserver(()=>{if(!root.classList.contains('hidden')){render();document.getElementById('topBarTitle').textContent=t('PROJECTS','PROYECTOS');}}).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
refresh();
})();