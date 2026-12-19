(function adminDashboardApp(){
'use strict';
const root=document.getElementById('adminDashboardContainer');
const main=document.getElementById('mainWrapper');
const api=window.kn3xAdminAccounting;
if(!root||!api)return;
const t=(en,es)=>document.documentElement.lang==='es'?es:en;
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=value=>new Intl.NumberFormat(document.documentElement.lang==='es'?'es-US':'en-US',{style:'currency',currency:'USD'}).format((Number(value)||0)/100);
const paths={
 dashboard:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 income:'M12 3v18M7 8l5-5 5 5M4 15v6h16v-6',
 expense:'M12 21V3M7 16l5 5 5-5M4 9V3h16v6',
 payments:'M3 5h18v14H3zM3 9h18M7 14h3',
 materials:'M3 7l9-4 9 4v11l-9 4-9-4zM3 7l9 4 9-4M12 11v11',
 receivables:'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 7h6M9 11h6',
 team:'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M16 3a4 4 0 0 1 0 8M22 21v-2a4 4 0 0 0-3-3.87',
 file:'M14 2H6v20h12V6zM14 2v5h5M8 12h6M8 16h6',
 plus:'M12 5v14M5 12h14',menu:'M4 6h16M4 12h16M4 18h16'
};
const dashboardMonitorIcon='<svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" stroke="none"><path fill-rule="evenodd" d="M2.5 3h19A1.5 1.5 0 0 1 23 4.5v12a1.5 1.5 0 0 1-1.5 1.5H14v2l2.1 2H7.9l2.1-2v-2H2.5A1.5 1.5 0 0 1 1 16.5v-12A1.5 1.5 0 0 1 2.5 3Zm.8 1.8a.5.5 0 0 0-.5.5v10.4a.5.5 0 0 0 .5.5h17.4a.5.5 0 0 0 .5-.5V5.3a.5.5 0 0 0-.5-.5H3.3Z"/><path d="M6.8 8.1a3.2 3.2 0 1 1-3.2 3.5h3.5V8.1h-.3Z"/><path d="M6.4 8.1a3.2 3.2 0 0 0-2.8 2.8h2.8V8.1ZM11.5 10.8h1v3.5h-1zM13.8 9.4h1v4.9h-1zM16.1 11.7h1v2.6h-1zM18.4 9.8h1v4.5h-1z"/><path d="m11.7 9.6 2.2-2.4a.5.5 0 0 1 .8 0l2.1 3a.4.4 0 0 0 .7 0l2.3-3.6" fill="none" stroke="currentColor" stroke-width=".65" stroke-linecap="round" stroke-linejoin="round"/><path d="m18.9 6.7 1.5-.4-.2 1.5z"/></svg>';
const moneyFlowIcon=outgoing=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none"><path fill="currentColor" d="M2 10h3.5v6.2L12 21l6.5-4.8V10H22v12H2V10Z"/><path fill="currentColor" d="'+(outgoing?'M6.2 15h11.6V7h3L12 .2 3.2 7h3v8Z':'M6.2 2h11.6v10h3L12 18.8 3.2 12h3V2Z')+'"/><path '+(outgoing?'transform="translate(0 1.5)" ':'')+'d="M13.8 5.7c-.5-.5-1.2-.8-2-.8-1.2 0-2.1.7-2.1 1.7 0 2.5 4.6 1.1 4.6 3.7 0 1.1-1 1.9-2.3 1.9-.9 0-1.8-.4-2.4-1M12 4v9.2" stroke="#0e426e" stroke-width=".8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const icon=key=>key==='income'?moneyFlowIcon(false):key==='expense'?moneyFlowIcon(true):key==='dashboard'?dashboardMonitorIcon:'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[key]+'"/>'+(key==='team'?'<circle cx="9" cy="7" r="4"/>':'')+'</svg>';
const sections=[
 ['dashboard','dashboard','Dashboard','Resumen'],
 ['income','income','Income','Ingresos'],
 ['expense','expense','Expenses','Salidas'],
 ['materials','materials','Materials','Materiales'],
 ['receivables','receivables','Accounts receivable','Cuentas por cobrar']
];
let selected='dashboard',period='month',active=false,generation=0,showAllReportRows=false;
let allInvoices=[],allMovements=[],manual=[],allProjects=[],auditEntries=[];
const menu=document.createElement('aside');menu.id='adminBlueMenu';menu.hidden=true;menu.setAttribute('aria-label','Admin');
main.append(menu);
const backdrop=document.createElement('div');backdrop.id='adminMenuBackdrop';backdrop.hidden=true;document.body.append(backdrop);
const dialog=document.createElement('dialog');dialog.id='adminMovementDialog';document.body.append(dialog);
function closeMenu(){if(matchMedia('((max-width:1023px) or ((orientation:portrait) and (max-width:1366px)))').matches){menu.hidden=true;backdrop.hidden=true;}document.getElementById('estimate-team-toggle').setAttribute('aria-expanded',String(!menu.hidden));}
function showMenu(){
 if(matchMedia('((max-width:1023px) or ((orientation:portrait) and (max-width:1366px)))').matches){menu.hidden=true;backdrop.hidden=true;document.getElementById('estimate-team-toggle').setAttribute('aria-expanded','false');return;}
 main.append(menu);menu.hidden=false;backdrop.hidden=true;document.getElementById('desktop-team-toggle').setAttribute('aria-expanded','true');
}
function renderMenu(){
 menu.innerHTML=sections.map(([key,symbol,en,es])=>'<button type="button" data-admin-section="'+key+'" aria-label="'+t(en,es)+'" title="'+t(en,es)+'" '+(key===selected?'aria-current="page"':'')+'>'+icon(symbol)+'<span class="admin-nav-label">'+t(en,es)+'</span></button>').join('');
 menu.querySelectorAll('[data-admin-section]').forEach(button=>button.onclick=()=>{
 selected=button.dataset.adminSection;
 if(root.classList.contains('hidden'))cambiarSeccion('admin');else renderDashboard();
 renderMenu();
 });

}
backdrop.onclick=closeMenu;
document.addEventListener('keydown',event=>{if(event.key==='Escape')closeMenu();});
function range(){
 const today=api.localDate(),year=today.slice(0,4),month=today.slice(0,7);
 if(period==='all')return {start:'0000-00-00',end:today};
 if(period==='year')return {start:year+'-01-01',end:today};
 if(period==='30'){const date=new Date(today+'T12:00:00');date.setDate(date.getDate()-29);return {start:date.toISOString().slice(0,10),end:today};}
 return {start:month+'-01',end:today};
}
function inRange(date){const {start,end}=range();return date>=start&&date<=end;}
function extractMovements(invoices,expenses){
 const payments=invoices.filter(r=>r.status!=='void').flatMap(r=>(r.payments||[]).map(p=>({
  id:p.id||p.number,kind:'income',date:p.date,party:r.clientName,description:p.description||t('Invoice payment','Cobro de factura'),category:'customer-payment',reference:p.number||p.reference||'',invoiceId:r.id,invoiceNumber:r.number,projectId:r.id,projectNumber:r.estimateNumber||r.number,projectName:r.clientName,clientName:r.clientName,amount:p.amount,method:p.method||'',source:'invoice',auditCount:(p.auditTrail||[]).length,attachments:Array.isArray(p.attachments)?p.attachments:[]
 })));
 return payments.concat(expenses.filter(e=>e.status!=='void').map(e=>({
  id:e.id,kind:e.kind==='income'?'income':'expense',date:e.date,party:e.payee,description:e.description,category:e.category,reference:e.reference,invoiceId:e.invoiceId,invoiceNumber:invoices.find(r=>r.id===e.invoiceId)?.number||'',projectId:e.projectId||e.invoiceId||'',projectNumber:e.projectNumber||invoices.find(r=>r.id===e.invoiceId)?.estimateNumber||'',projectName:e.projectName||allProjects.find(p=>p.id===(e.projectId||e.invoiceId))?.name||'',clientName:e.clientName||allProjects.find(p=>p.id===(e.projectId||e.invoiceId))?.clientName||'',amount:e.amount,method:e.method||'',source:'manual',auditCount:(e.auditTrail||[]).length,attachments:Array.isArray(e.attachments)?e.attachments:[]
 }))).sort((a,b)=>String(b.date).localeCompare(String(a.date)));
}
async function loadDashboard(){
 const ticket=++generation;
 root.setAttribute('aria-busy','true');
 if(!root.hasChildNodes())root.innerHTML='<div class="admin-card admin-empty">'+t('Loading financial activity…','Cargando actividad financiera…')+'</div>';
 try{
  const [invoices,expenses,projects]=await Promise.all([api.records(),api.expenses(null,true),api.projects().catch(()=>[])]);
  if(ticket!==generation)return;
  allInvoices=invoices;manual=expenses;
  auditEntries=collectAuditEntries(invoices,expenses);
  const projectMap=new Map(projects.map(project=>[project.id,project]));
  invoices.forEach(invoice=>{if(!projectMap.has(invoice.id))projectMap.set(invoice.id,{id:invoice.id,number:invoice.estimateNumber||invoice.number,name:invoice.clientName,clientName:invoice.clientName,address:invoice.address||''});});
  allProjects=Array.from(projectMap.values());
  allMovements=extractMovements(invoices,expenses);renderDashboard();
 }catch(error){
  if(ticket===generation)root.innerHTML='<div class="admin-card admin-error">'+t('Unable to load financial activity. Reload to try again.','No se pudo cargar la actividad financiera. Recarga para volver a intentar.')+'</div>';
 }finally{root.removeAttribute('aria-busy');}
}
function heading(){
 const label=sections.find(s=>s[0]===selected);
 return '<nav class="admin-mobile-commands" aria-label="'+t('Administration sections','Secciones de administración')+'">'+sections.map(([key,symbol,en,es])=>'<button type="button" data-mobile-admin-command="'+key+'" aria-label="'+esc(t(en,es))+'" title="'+esc(t(en,es))+'" '+(key===selected?'aria-current="page"':'')+'>'+icon(symbol)+'<span>'+esc(t(key==='receivables'?'Receivables':en,key==='receivables'?'Por cobrar':es))+'</span></button>').join('')+'</nav><div class="admin-heading"><div><h2>'+t(selected==='dashboard'?'Financial dashboard':label[2],selected==='dashboard'?'Panel financiero':label[3])+'</h2><p class="admin-subtitle">KN3X Project LLC · '+t('Recorded financial activity','Actividad financiera registrada')+'</p></div><div class="admin-actions"><label class="admin-period-field"><span>'+t('Period','Período')+'</span><select class="admin-period" aria-label="'+t('Period','Período')+'">'+[['month','This month','Este mes'],['30','Last 30 days','Últimos 30 días'],['year','This year','Este año'],['all','All activity','Todo el historial']].map(([value,en,es])=>'<option value="'+value+'" '+(value===period?'selected':'')+'>'+t(en,es)+'</option>').join('')+'</select></label></div></div>';
}
const movementKey=r=>JSON.stringify([r.source,r.invoiceId||'',r.id]);
function table(rows,title){
 return '<section class="admin-card"><h3 class="admin-card-title">'+esc(title)+'</h3>'+(!rows.length?'<p class="admin-empty">'+t('No recorded movements in this period.','No hay movimientos registrados en este período.')+'</p>':'<div class="admin-table-scroll"><table><thead><tr>'+[t('Date','Fecha'),t('Description / category','Concepto / categoría'),t('Type','Tipo'),t('Reference','Referencia'),t('Client / vendor','Cliente / proveedor'),t('Amount','Importe'),t('Actions','Acciones')].map(v=>'<th>'+v+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr><td>'+esc(r.date)+'</td><td>'+esc(r.description||categoryLabel(r.category))+(r.auditCount?'<small class="admin-audit-badge">'+t('Corrected - see history','Corregido - ver historial')+'</small>':'')+(r.projectName||r.projectNumber?'<small class="admin-movement-project">'+esc([r.projectNumber,r.projectName].filter(Boolean).join(' · '))+'</small>':'')+(r.source==='manual'||r.attachments?.length?'<button class="admin-receipt-link" type="button" data-movement-images="'+esc(r.id)+'">'+(r.attachments?.length?t('View receipt images','Ver fotos del recibo')+' ('+r.attachments.length+')':t('Attach receipt images','Adjuntar fotos del recibo'))+'</button>':'')+'<small style="display:block;color:#647184">'+esc(categoryLabel(r.category))+'</small></td><td>'+t(r.kind==='income'?'Income':'Expense',r.kind==='income'?'Ingreso':'Salida')+'</td><td>'+esc(r.reference||r.invoiceNumber||'—')+'</td><td>'+esc(r.party||'—')+'</td><td class="'+(r.kind==='income'?'amount-in':'amount-out')+'">'+(r.kind==='expense'?'−':'')+money(r.amount)+'</td><td><div class="admin-movement-actions"><button type="button" data-edit-movement="'+esc(movementKey(r))+'">'+t('Edit','Editar')+'</button><button type="button" class="admin-delete-movement" data-delete-movement="'+esc(movementKey(r))+'">'+t('Void','Anular')+'</button></div></td></tr>').join('')+'</tbody></table></div>')+'</section>';
}
function barChart(){
 const now=new Date(api.localDate()+'T12:00:00'),points=[];
 for(let i=11;i>=0;i--){const d=new Date(now.getFullYear(),now.getMonth()-i,1);const key=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');
 const list=allMovements.filter(r=>String(r.date).startsWith(key)&&inRange(r.date));
 points.push({label:d.toLocaleDateString(document.documentElement.lang==='es'?'es-US':'en-US',{month:'short'}),income:list.filter(r=>r.kind==='income').reduce((n,r)=>n+r.amount,0),expense:list.filter(r=>r.kind==='expense').reduce((n,r)=>n+r.amount,0)});
 }
 const compact=innerWidth<700,width=compact?520:1040,left=compact?60:85,right=width-12,baseline=250,plotHeight=220,step=(right-left)/12,barWidth=compact?16:28,barGap=compact?3:5;
 const max=Math.max(100,...points.flatMap(p=>[p.income,p.expense])),ticks=4;
 let svg='<svg class="admin-chart" viewBox="0 0 '+width+' 300" role="img" aria-label="'+t('Monthly income and expenses for the selected period','Ingresos y salidas mensuales del período seleccionado')+'">';
 for(let i=0;i<=ticks;i++){const y=baseline-i*(plotHeight/ticks);svg+='<line x1="'+left+'" y1="'+y+'" x2="'+right+'" y2="'+y+'" stroke="#aab5c655"/><text x="'+(left-8)+'" y="'+(y+4)+'" text-anchor="end" fill="#627184" font-size="9">'+esc(money(max*i/ticks))+'</text>';}
 points.forEach((p,i)=>{const x=left+i*step+(step-2*barWidth-barGap)/2;svg+='<rect x="'+x+'" y="'+(baseline-p.income/max*plotHeight)+'" width="'+barWidth+'" height="'+(p.income/max*plotHeight)+'" rx="3" fill="#13996c"><title>'+esc(p.label+' '+t('Income','Ingresos')+': '+money(p.income))+'</title></rect><rect x="'+(x+barWidth+barGap)+'" y="'+(baseline-p.expense/max*plotHeight)+'" width="'+barWidth+'" height="'+(p.expense/max*plotHeight)+'" rx="3" fill="#df5b43"><title>'+esc(p.label+' '+t('Expenses','Salidas')+': '+money(p.expense))+'</title></rect><text x="'+(left+(i+.5)*step)+'" y="276" text-anchor="middle" font-size="9" fill="#627184">'+esc(p.label)+'</text>';});
 return svg+'</svg>';
}
function donut(rows,kind='expense'){
 const groups=new Map();
 rows.filter(r=>r.kind===kind).forEach(r=>groups.set(r.category,(groups.get(r.category)||0)+r.amount));
 const total=[...groups.values()].reduce((a,b)=>a+b,0);
 if(!total)return '<div class="admin-empty">'+t(kind==='income'?'Income categories will appear when you record receipts.':'Expense categories will appear when you record payments.',kind==='income'?'Las categorías aparecerán cuando registres ingresos.':'Las categorías aparecerán cuando registres salidas.')+'</div>';
 const colorFor=categoryColor;let offset=0;
 const entries=[...groups].sort((a,b)=>b[1]-a[1]);
 const stops=entries.map(([key,value],index)=>{const from=offset;offset+=value/total*100;return colorFor(key)+' '+from+'% '+offset+'%';});
 return '<div class="admin-donut-wrap"><div class="admin-donut" role="img" aria-label="'+esc(t(kind==='income'?'Income total ':'Expense total ',kind==='income'?'Total de ingresos ':'Total de salidas ')+money(total))+'" style="background:conic-gradient('+stops.join(',')+')"></div><div class="admin-donut-legend">'+entries.map(([key,value],index)=>'<span><i class="admin-dot" style="background:'+colorFor(key)+'"></i>'+esc(categoryLabel(key))+' · '+money(value)+'</span>').join('')+'</div></div>';
}
function receivables(){
 const invoices=allInvoices.filter(r=>r.status!=='void').map(r=>({...r,balance:Math.max(0,r.total-(r.payments||[]).reduce((n,p)=>n+p.amount,0))})).filter(r=>r.balance>0);
 return '<section class="admin-card"><h3 class="admin-card-title">'+t('Current accounts receivable · all periods','Cuentas por cobrar actuales · todos los períodos')+'</h3>'+(!invoices.length?'<p class="admin-empty">'+t('There are no outstanding invoice balances.','No hay saldos pendientes en facturas.')+'</p>':'<div class="admin-table-scroll"><table><thead><tr>'+[t('Invoice','Factura'),t('Client','Cliente'),t('Issued','Emisión'),t('Total','Total'),t('Balance','Saldo')].map(v=>'<th>'+v+'</th>').join('')+'</tr></thead><tbody>'+invoices.map(r=>'<tr><td><button class="admin-table-btn" data-open-invoice="'+esc(r.id)+'">'+esc(r.number)+'</button></td><td>'+esc(r.clientName)+'</td><td>'+esc(r.issueDate||(r.approvedAt||'').slice(0,10))+'</td><td>'+money(r.total)+'</td><td>'+money(r.balance)+'</td></tr>').join('')+'</tbody></table></div>')+'</section>';
}

function collectAuditEntries(invoices,movements){
 const manualEvents=movements.flatMap(record=>(record.auditTrail||[]).map(event=>({...event,kind:record.kind==='income'?'income':'expense',movementId:record.id,party:record.payee||'',reference:record.reference||'',source:'manual'})));
 const paymentEvents=invoices.flatMap(invoice=>[...(invoice.payments||[]),...(invoice.voidedPayments||[])].flatMap(payment=>(payment.auditTrail||[]).map(event=>({...event,kind:'income',movementId:payment.id||payment.number,party:invoice.clientName||'',reference:payment.number||invoice.number,source:'invoice'}))));
 return manualEvents.concat(paymentEvents).sort((a,b)=>String(b.at).localeCompare(String(a.at)));
}
function auditSelection(){
 return auditEntries.filter(entry=>inRange(entry.date||String(entry.at).slice(0,10))&&(selected==='income'?entry.kind==='income':selected==='expense'?entry.kind==='expense':selected==='materials'?(entry.before?.category==='materials'||entry.after?.category==='materials'):true));
}
function auditSnapshotText(record){
 if(!record)return t('Voided - excluded from totals','Anulado - excluido de totales');
 return [money(record.amount),record.date,record.category?categoryLabel(record.category):'',record.payee||'',record.description||'',record.method||'',record.reference||''].filter(Boolean).join(' · ');
}
function auditHistory(){
 const rows=auditSelection();
 return '<section class="admin-card admin-audit-history"><h3 class="admin-card-title">'+t('Movement corrections & voids','Correcciones y anulaciones de movimientos')+'</h3><p class="admin-subtitle">'+t('History by correction date. Voided movements are excluded from totals. Earlier changes are not reconstructed.','Historial por fecha de corrección. Los anulados no suman a los totales. No se reconstruyen cambios anteriores.')+'</p>'+
 (!rows.length?'<p class="admin-empty">'+t('No recorded corrections or voids in this period.','No hay correcciones ni anulaciones registradas en este período.')+'</p>':
 '<div class="admin-table-scroll"><table><thead><tr>'+[t('Changed at / user','Fecha del cambio / usuario'),t('Movement','Movimiento'),t('Status','Estado'),t('Before','Antes'),t('After','Después'),t('Reason','Motivo')].map(label=>'<th>'+label+'</th>').join('')+'</tr></thead><tbody>'+rows.map(entry=>'<tr><td>'+esc(entry.at)+'<small>'+esc(entry.actor||t('Local user','Usuario local'))+'</small></td><td>'+esc([entry.reference,entry.party].filter(Boolean).join(' · '))+'</td><td>'+t(entry.action==='void'?'Voided':'Corrected',entry.action==='void'?'Anulado':'Corregido')+'</td><td>'+esc(auditSnapshotText(entry.before))+'</td><td>'+esc(auditSnapshotText(entry.after))+'</td><td>'+esc(entry.reason)+'</td></tr>').join('')+'</tbody></table></div>')+'</section>';
}

function accountingFacts(){
 const rows=allMovements.filter(r=>inRange(r.date));
 const invoices=allInvoices.filter(r=>inRange(r.issueDate||String(r.approvedAt||'').slice(0,10)));
 const issued=invoices.filter(r=>r.status!=='void');
 return {rows,invoices,issued,voided:invoices.filter(r=>r.status==='void'),invoiced:issued.reduce((n,r)=>n+r.total,0),tax:issued.reduce((n,r)=>n+(r.tax||0),0)};
}
function invoiceReportTable(invoices){
 if(!invoices.length)return '<p class="admin-empty">'+t('No invoices issued in this period.','No hay facturas emitidas en este período.')+'</p>';
 return '<div class="admin-table-scroll"><table><thead><tr>'+[t('Invoice','Factura'),t('Client','Cliente'),t('Status','Estado'),t('Total','Total'),t('Paid to date','Cobrado a la fecha'),t('Current balance','Saldo actual')].map(label=>'<th>'+label+'</th>').join('')+'</tr></thead><tbody>'+invoices.map(r=>{
 const paid=(r.payments||[]).reduce((n,p)=>n+p.amount,0);
 return '<tr><td>'+esc(r.number)+'</td><td>'+esc(r.clientName)+'</td><td>'+t(r.status==='void'?'Void':'Issued',r.status==='void'?'Anulada':'Emitida')+'</td><td>'+money(r.total)+'</td><td>'+money(paid)+'</td><td>'+money(r.status==='void'?0:Math.max(0,r.total-paid))+'</td></tr>';
 }).join('')+'</tbody></table></div>';
}
function accountingCard(){
 const facts=accountingFacts(),bounds=range();
 const periodLabel=period==='all'?t('All activity through ','Todo el historial hasta ')+bounds.end:bounds.start+' — '+bounds.end;
 return '<section class="admin-card admin-accounting-report"><h3 class="admin-card-title">'+t('Movements & accounting report','Movimientos y reporte contable')+'</h3><div class="admin-report-toolbar"><p class="admin-subtitle">'+esc(periodLabel)+'</p><div><button class="admin-btn" type="button" data-report-csv>'+t('Download CSV','Descargar CSV')+'</button><button class="admin-btn" type="button" data-report-print>'+t('Print / PDF','Imprimir / PDF')+'</button></div></div><div class="admin-report-summary">'+[
 [t('Issued invoices incl. tax','Facturado con impuestos'),money(facts.invoiced)],
 [t('Tax on issued invoices','Impuesto facturado'),money(facts.tax)],
 [t('Invoices issued','Facturas emitidas'),facts.issued.length],
 [t('Voided invoices','Facturas anuladas'),facts.voided.length]
 ].map(([label,value])=>'<div><span>'+label+'</span><strong>'+value+'</strong></div>').join('')+'</div>'+
 table(showAllReportRows?facts.rows:facts.rows.slice(0,12),t('Movements in the selected period','Movimientos del período seleccionado')).replace('<section class="admin-card">','<div class="admin-report-movements">').replace('</section>','</div>')+
 (facts.rows.length>12?'<button class="admin-btn" type="button" data-report-toggle>'+t(showAllReportRows?'Show latest 12':'Show all movements',showAllReportRows?'Mostrar últimos 12':'Ver todos los movimientos')+'</button>':'')+
 '<details class="admin-report-invoices"><summary>'+t('Invoice details','Detalle de facturas')+' ('+facts.invoices.length+')</summary>'+invoiceReportTable(facts.invoices)+'</details></section>';
}
function exportAccountingCsv(){
 const facts=accountingFacts();
 const cell=value=>'"'+String(value??'').replace(/^\s*[=+@-]/,"'$&").replace(/"/g,'""')+'"';
 const rows=[
 [t('Date','Fecha'),t('Type','Tipo'),t('Client / vendor','Cliente / proveedor'),t('Description','Descripción'),t('Category','Categoría'),t('Reference','Referencia'),t('Invoice','Factura'),t('Method','Método'),t('Money in USD','Entrada USD'),t('Money out USD','Salida USD'),t('Receipt images','Fotos de recibo'),t('Customer project','Proyecto del cliente'),t('Customer','Cliente')],
 ...facts.rows.map(r=>[r.date,t(r.kind==='income'?'Income':'Expense',r.kind==='income'?'Ingreso':'Salida'),r.party,r.description,api.categoryLabel(r.category),r.reference,r.invoiceNumber,r.method,r.kind==='income'?(r.amount/100).toFixed(2):'0.00',r.kind==='expense'?(r.amount/100).toFixed(2):'0.00',r.attachments?.length||0,[r.projectNumber,r.projectName].filter(Boolean).join(' · '),r.clientName||'']),
 [],[t('Issued invoices incl. tax','Facturado con impuestos'),(facts.invoiced/100).toFixed(2)],[t('Tax on issued invoices','Impuesto facturado'),(facts.tax/100).toFixed(2)],
 [],[t('Invoice','Factura'),t('Client','Cliente'),t('Status','Estado'),t('Total USD','Total USD'),t('Paid to date','Cobrado a la fecha'),t('Current balance','Saldo actual'),t('Void reason','Motivo de anulación')],
 ...facts.invoices.map(r=>{const paid=(r.payments||[]).reduce((n,p)=>n+p.amount,0);return [r.number,r.clientName,t(r.status==='void'?'Void':'Issued',r.status==='void'?'Anulada':'Emitida'),(r.total/100).toFixed(2),(paid/100).toFixed(2),((r.status==='void'?0:Math.max(0,r.total-paid))/100).toFixed(2),r.voidReason||''];})
 ];
 rows.push([], [t('Movement corrections & voids','Correcciones y anulaciones')], [t('Changed at','Fecha del cambio'),t('User','Usuario'),t('Reference','Referencia'),t('Party','Persona'),t('Action','Acción'),t('Before','Antes'),t('After','Después'),t('Reason','Motivo')], ...auditSelection().map(entry=>[entry.at,entry.actor,entry.reference,entry.party,entry.action,auditSnapshotText(entry.before),auditSnapshotText(entry.after),entry.reason]));
 const blob=new Blob(['\uFEFF'+rows.map(row=>row.map(cell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'});
 const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download='KN3X-accounting-'+api.localDate()+'.csv';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function printAccountingReport(){
 const facts=accountingFacts(),bounds=range(),incoming=facts.rows.filter(r=>r.kind==='income').reduce((n,r)=>n+r.amount,0),outgoing=facts.rows.filter(r=>r.kind==='expense').reduce((n,r)=>n+r.amount,0);
 const popup=window.open('','_blank');if(!popup){alert(t('Allow the print window to open and try again.','Permite abrir la ventana de impresión y vuelve a intentar.'));return;}
 const reportTitle=t('ACCOUNTING REPORT','REPORTE CONTABLE');
 const summary=[
 [t('Money in','Entradas'),incoming],[t('Money out','Salidas'),outgoing],[t('Net cash movement','Balance neto de caja'),incoming-outgoing],[t('Issued invoices incl. tax','Facturado con impuestos'),facts.invoiced],[t('Tax on issued invoices','Impuesto facturado'),facts.tax]
 ].map(([label,value])=>'<div><span>'+label+'</span><strong>'+money(value)+'</strong></div>').join('');
 const movements='<table><thead><tr>'+[t('Date','Fecha'),t('Client / vendor','Cliente / proveedor'),t('Description / reference','Descripción / referencia'),t('Type','Tipo'),t('Amount','Importe')].map(label=>'<th>'+label+'</th>').join('')+'</tr></thead><tbody>'+facts.rows.map(r=>'<tr><td>'+esc(r.date)+'</td><td>'+esc(r.party)+'</td><td>'+esc(r.description)+'<small>'+esc([r.projectNumber,r.projectName,r.reference].filter(Boolean).join(' · '))+'</small></td><td>'+t(r.kind==='income'?'Income':'Expense',r.kind==='income'?'Ingreso':'Salida')+'</td><td>'+(r.kind==='expense'?'−':'')+money(r.amount)+'</td></tr>').join('')+'</tbody></table>';
 popup.document.open();popup.onload=()=>popup.print();
 popup.document.write('<!doctype html><html lang="'+document.documentElement.lang+'"><head><meta charset="utf-8"><title>KN3X '+reportTitle+'</title><style>body{font:12px Arial,sans-serif;color:#243449;margin:26px}header{display:flex;align-items:center;justify-content:space-between;border-bottom:2px solid #f47713;padding-bottom:15px;margin-bottom:15px}img{width:160px}h1{font-size:20px;margin:0 0 7px}h2{font-size:15px;margin-top:22px}header div{text-align:right}.summary{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:20px 0}.summary div{border:1px solid #ccd4de;border-radius:8px;padding:12px}.summary span,.summary strong{display:block}.summary strong{font-size:17px;margin-top:7px}table{width:100%;border-collapse:collapse;font-size:10px}th{background:#dbe4ed;text-align:left}th,td{padding:9px 6px;border-bottom:1px solid #d5dce5;vertical-align:top}td:last-child,th:last-child{text-align:right;white-space:nowrap}small{display:block;color:#68768a;margin-top:4px}tr{break-inside:avoid}footer{margin-top:25px;color:#68768a;font-size:10px}@media print{@page{size:letter;margin:14mm}body{margin:0}thead{display:table-header-group}}</style></head><body><header><img src="'+esc(new URL('logo.PNG',document.baseURI).href)+'" alt="KN3X Project LLC"><div><h1>'+reportTitle+'</h1><span>'+(period==='all'?t('Through ','Hasta ')+bounds.end:bounds.start+' — '+bounds.end)+'</span></div></header><div class="summary">'+summary+'</div><h2>'+t('Movements','Movimientos')+'</h2>'+movements+auditHistory()+'<h2>'+t('Invoices · includes voided invoices','Facturas · incluye anuladas')+'</h2>'+invoiceReportTable(facts.invoices)+'<footer>KN3X Project LLC · '+t('Recorded financial activity. Current invoice balances include payments recorded to date.','Actividad financiera registrada. Los saldos de facturas incluyen pagos registrados a la fecha.')+'</footer></body></html>');popup.document.close();
}
function renderDashboard(){
 const rows=allMovements.filter(r=>inRange(r.date)),income=rows.filter(r=>r.kind==='income').reduce((n,r)=>n+r.amount,0),expense=rows.filter(r=>r.kind==='expense').reduce((n,r)=>n+r.amount,0);
 const balance=allInvoices.filter(r=>r.status!=='void').reduce((n,r)=>n+Math.max(0,r.total-(r.payments||[]).reduce((a,p)=>a+p.amount,0)),0);
 let html=heading();
 html+='<div class="admin-kpis" data-card-count="'+(['income','expense'].includes(selected)?3:4)+'">'+[
 [t('Total money in','Ingresos totales'),income,'income',t('Recorded receipts and money in','Cobros y entradas registrados')],
 [t('Total money out','Salidas totales'),expense,'outflow',t('All payments, including project materials','Todos los pagos, incluidos materiales')],
 [t('Net cash movement','Balance neto de caja'),income-expense,'',t('Money in less money out','Entradas menos salidas')],
 [t('Accounts receivable','Cuentas por cobrar'),balance,'',t('Outstanding invoice balances · all periods','Saldos pendientes · todos los períodos')]
 ].filter(([, ,cls])=>!(selected==='income'&&cls==='outflow')&&!(selected==='expense'&&cls==='income')).map(([label,value,cls,note])=>'<article class="admin-card admin-kpi '+cls+'"><span>'+label+'</span><strong>'+money(value)+'</strong><small>'+note+'</small>'+(cls==='income'?'<div class="admin-kpi-action"><button type="button" class="admin-btn blue" data-receive>'+icon('plus')+t('Record income','Registrar ingreso')+'</button></div>':cls==='outflow'?'<div class="admin-kpi-action"><button type="button" class="admin-btn orange" data-new-expense>'+icon('plus')+t('Record expense','Registrar salida')+'</button></div>':'')+'</article>').join('')+'</div>';
 if(selected==='dashboard'){
 html+='<div class="admin-charts"><section class="admin-card admin-comparison-chart"><h3 class="admin-card-title">'+t('Income vs expenses','Ingresos vs salidas')+'</h3><div class="admin-legend"><span><i class="admin-dot" style="background:#13996c"></i>'+t('Income','Ingresos')+'</span><span><i class="admin-dot" style="background:#df5b43"></i>'+t('Expenses','Salidas')+'</span></div>'+barChart()+'<p class="admin-subtitle" style="text-align:center">'+t('Last 12 months within the selected period','Últimos 12 meses dentro del período seleccionado')+'</p></section><section class="admin-card"><h3 class="admin-card-title">'+t('Income by category','Ingresos por categoría')+'</h3>'+donut(rows,'income')+'</section><section class="admin-card"><h3 class="admin-card-title">'+t('Expense distribution','Distribución de salidas')+'</h3>'+donut(rows)+'</section></div>'+accountingCard();
 }else if(selected==='receivables')html+=receivables();
 else{
 if(selected==='income'){
 html+='<div class="admin-section-actions"><button type="button" class="admin-btn blue" data-customer-payments>'+icon('income')+t('Customer payments','Cobros de clientes')+'</button><button type="button" class="admin-btn" data-new-income>'+icon('plus')+t('Other income','Otros ingresos')+'</button></div><p class="admin-subtitle admin-section-help">'+t('All customer collections and other recorded income in one place.','Todos los cobros de clientes y otras entradas registradas, en un solo lugar.')+'</p>';
 html+='<section class="admin-card admin-income-breakdown"><h3 class="admin-card-title">'+t('Income by category','Ingresos por categoría')+'</h3>'+donut(rows,'income')+'</section>';html+=table(rows.filter(r=>r.kind==='income'),t('Income · customer payments and other receipts','Ingresos · cobros de clientes y otras entradas'));
 }else if(selected==='expense'){
 const general=rows.filter(r=>r.kind==='expense'&&r.category!=='materials');
 html+='<p class="admin-subtitle admin-section-help">'+t('Employee payments, fuel, services and general expenses. Project material purchases are shown separately in Materials; total money out includes both.','Pagos a empleados, gasolina, servicios y gastos generales. Las compras del proyecto se muestran aparte en Materiales; el total de salidas incluye ambos.')+'</p>';
 html+='<div class="admin-section-total"><span>'+t('General expenses in this period','Salidas generales del período')+'</span><strong>'+money(general.reduce((sum,r)=>sum+r.amount,0))+'</strong></div>';
 html+=table(general,t('General payments & expenses','Pagos y gastos generales'));
 }else if(selected==='materials'){
 html+='<div class="admin-section-actions"><button type="button" class="admin-btn orange" data-material-purchase>'+icon('plus')+t('Record material purchase','Registrar compra de materiales')+'</button><button class="admin-btn" type="button" data-project-materials>'+icon('materials')+t('Project materials & equipment','Materiales y equipos del proyecto')+'</button></div><p class="admin-subtitle admin-section-help">'+t('Material purchases are grouped by the customer project and remain included in total money out.','Las compras de materiales se agrupan por proyecto del cliente y siguen incluidas en el total de salidas.')+'</p>';
 html+=materialPurchases(rows);
 }
 }

 html+=auditHistory();
 root.innerHTML=html;
 root.querySelector('.admin-period').onchange=event=>{period=event.target.value;showAllReportRows=false;renderDashboard();};
 root.querySelectorAll('[data-mobile-admin-command]').forEach(button=>button.onclick=()=>{
  selected=button.dataset.mobileAdminCommand;renderMenu();renderDashboard();document.getElementById('mainContent').scrollTop=0;
 });
 root.querySelector('[data-report-csv]')?.addEventListener('click',exportAccountingCsv);
 root.querySelector('[data-report-print]')?.addEventListener('click',printAccountingReport);
 root.querySelector('[data-report-toggle]')?.addEventListener('click',()=>{showAllReportRows=!showAllReportRows;renderDashboard();});
 
 root.querySelector('[data-new-expense]')?.addEventListener('click',()=>openMovement('expense'));
 root.querySelector('[data-receive]')?.addEventListener('click',openIncomeChoice);
 root.querySelector('[data-new-income]')?.addEventListener('click',()=>openMovement('income'));
 root.querySelector('[data-customer-payments]')?.addEventListener('click',openIncomeChoice);
 
 root.querySelector('[data-material-purchase]')?.addEventListener('click',()=>openMovement('expense','materials'));
 root.querySelector('[data-project-materials]')?.addEventListener('click',()=>cambiarSeccion('materials'));
 root.querySelectorAll('[data-open-invoice]').forEach(button=>button.onclick=()=>api.openInvoice(button.dataset.openInvoice));
 root.querySelectorAll('[data-edit-movement]').forEach(button=>button.onclick=()=>openMovementCorrection(button.dataset.editMovement));
 root.querySelectorAll('[data-delete-movement]').forEach(button=>button.onclick=()=>openMovementDelete(button.dataset.deleteMovement));
 root.querySelectorAll('[data-movement-images]').forEach(button=>button.onclick=()=>openReceiptImages(button.dataset.movementImages));
}
const categoryColors={
 'customer-payment':'#00a651','other-revenue':'#0070c0','owner-contribution':'#ffc000',loan:'#7030a0','transfer-in':'#f0529c',
 employees:'#ffc000',fuel:'#00a651',services:'#0070c0',utilities:'#e32636',subcontractors:'#7030a0',vehicle:'#f0529c','other-expense':'#00bcd4','owner-withdrawal':'#ed7d31','loan-payment':'#795548','transfer-out':'#607d8b',materials:'#92d050'
};
const categoryColor=key=>categoryColors[key]||'#475569';
const categoryLabel=key=>key==='customer-payment'?t('Customer payment','Cobro de cliente'):api.categoryLabel(key)||key;
function mountCategoryPicker(form){
 const select=form.elements.category,host=select.closest('label');
 host.classList.add('admin-category-field');
 const button=document.createElement('button');button.type='button';button.className='admin-category-trigger';button.setAttribute('aria-haspopup','listbox');button.setAttribute('aria-expanded','false');
 button.setAttribute('aria-label',t('Category','Categoría'));
 const list=document.createElement('div');list.className='admin-category-options';list.role='listbox';list.hidden=true;list.id='adminCategoryOptions';button.setAttribute('aria-controls',list.id);
 const required=select.required;select.required=false;select.hidden=true;select.setAttribute('aria-hidden','true');select.tabIndex=-1;
 function sync(){
  const key=select.value;
  button.innerHTML='<span>'+esc(key?categoryLabel(key):t('Select category…','Seleccionar categoría…'))+'</span><b aria-hidden="true">⌄</b>';
  button.disabled=select.disabled;
  list.querySelectorAll('[role="option"]').forEach(option=>option.setAttribute('aria-selected',String(option.dataset.value===key)));
 }
 function close(){list.hidden=true;button.setAttribute('aria-expanded','false');}
 Array.from(select.options).filter(option=>option.value).forEach(option=>{
  const item=document.createElement('button');item.type='button';item.role='option';item.dataset.value=option.value;
  item.innerHTML='<span>'+esc(categoryLabel(option.value))+'</span>';
  item.onclick=()=>{select.value=option.value;select.dispatchEvent(new Event('change',{bubbles:true}));close();sync();button.focus();};
  list.append(item);
 });
 button.onclick=()=>{list.hidden=!list.hidden;button.setAttribute('aria-expanded',String(!list.hidden));};
 host.append(button,list);select.addEventListener('change',sync);
 host.addEventListener('keydown',event=>{if(event.key==='Escape'){event.stopPropagation();close();button.focus();}});
 const outside=event=>{if(!host.contains(event.target))close();};
 document.addEventListener('pointerdown',outside);dialog.addEventListener('close',()=>document.removeEventListener('pointerdown',outside),{once:true});
 sync();
 return {sync,validate(){if(required&&!select.value){close();button.focus();return false;}return true;}};
}
function normalizeReceiptImage(file){
 return new Promise(async(resolve,reject)=>{
  try{
   if(!file||file.size>20*1024*1024)throw Error(t('Choose an image smaller than 20 MB.','Elige una imagen de menos de 20 MB.'));
   if(!/^image\/(jpeg|png|webp|heic|heif|gif)$/i.test(file.type)&&!/\.(jpe?g|png|webp|heic|heif|gif)$/i.test(file.name||''))throw Error(t('Choose a photo or a JPG, PNG or WebP image.','Elige una foto o una imagen JPG, PNG o WebP.'));
   const data=await new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=()=>no(Error('read'));r.readAsDataURL(file);});
   const image=await new Promise((ok,no)=>{const img=new Image();img.onload=()=>ok(img);img.onerror=()=>no(Error(t('This image could not be opened. Try a JPG or PNG copy.','No se pudo abrir esta imagen. Prueba una copia JPG o PNG.')));img.src=data;});
   if(!image.naturalWidth||!image.naturalHeight||image.naturalWidth*image.naturalHeight>60000000)throw Error(t('The image is too large to process. Choose a smaller copy.','La imagen es demasiado grande. Elige una copia más pequeña.'));
   const scale=Math.min(1,1800/Math.max(image.naturalWidth,image.naturalHeight));
   const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
   const context=canvas.getContext('2d');if(!context)throw Error('Canvas unavailable');
   context.fillStyle='#fff';context.fillRect(0,0,canvas.width,canvas.height);context.drawImage(image,0,0,canvas.width,canvas.height);
   let quality=.86,url=canvas.toDataURL('image/jpeg',quality);
   while(url.length>1400000&&quality>.5){quality-=.1;url=canvas.toDataURL('image/jpeg',quality);}
   if(url.length>1800000)throw Error(t('The image is too detailed. Choose a smaller copy.','La imagen es demasiado pesada. Elige una copia más pequeña.'));
   resolve({id:crypto.randomUUID(),name:(file.name||'receipt').replace(/\.[^.]+$/,'').slice(0,130)+'.jpg',type:'image/jpeg',dataUrl:url,width:canvas.width,height:canvas.height,createdAt:new Date().toISOString()});
  }catch(error){reject(error);}
 });
}
function mountReceiptPicker(host,existingCount=0){
 const selectedImages=[];let pending=false;
 host.innerHTML='<h4>'+t('Receipt images (optional)','Fotos del recibo (opcional)')+'</h4><p class="admin-form-note">'+t('Attach up to 5 photos per movement. Images are optimized and saved with the record on this device.','Adjunta hasta 5 fotos por movimiento. Las imágenes se optimizan y guardan con el registro en este dispositivo.')+'</p><label class="admin-upload-choice"><span>＋ '+t('Upload images','Subir imágenes')+'</span><input type="file" accept="image/*" multiple aria-label="'+t('Receipt images','Fotos del recibo')+'"></label><div class="admin-receipt-thumbnails"></div><p class="admin-upload-status" role="status"></p>';
 const input=host.querySelector('input'),thumbs=host.querySelector('.admin-receipt-thumbnails'),status=host.querySelector('[role="status"]');
 function draw(){
  thumbs.replaceChildren();selectedImages.forEach((image,index)=>{
   const figure=document.createElement('figure'),img=document.createElement('img'),remove=document.createElement('button');
   img.src=image.dataUrl;img.alt=image.name;figure.append(img);
   remove.type='button';remove.textContent='×';remove.setAttribute('aria-label',t('Remove image ','Quitar imagen ')+image.name);
   remove.onclick=()=>{selectedImages.splice(index,1);draw();status.textContent='';};figure.append(remove);thumbs.append(figure);
  });
  input.disabled=existingCount+selectedImages.length>=5;
 }
 input.onchange=async()=>{
  const files=Array.from(input.files||[]);input.value='';if(!files.length)return;
  if(existingCount+selectedImages.length+files.length>5){status.textContent=t('You can attach up to 5 images to each movement.','Puedes adjuntar hasta 5 imágenes por movimiento.');return;}
  pending=true;input.disabled=true;
  const save=host.closest('dialog')?.querySelector('.admin-save');if(save)save.disabled=true;
  status.textContent=t('Preparing images…','Preparando imágenes…');
  const errors=[];
  for(const file of files){try{selectedImages.push(await normalizeReceiptImage(file));}catch(error){errors.push(file.name+': '+error.message);}}
  pending=false;draw();if(save)save.disabled=false;
  status.textContent=errors.length?errors.join(' '):t('Images ready. Save the movement to keep them.','Imágenes listas. Guarda el movimiento para conservarlas.');
 };
 draw();
 return {get images(){return selectedImages.slice();},get pending(){return pending;}};
}
function openReceiptImages(id){
 const record=manual.find(r=>r.id===id)||allMovements.find(r=>r.id===id);if(!record)return;
 const images=(record.attachments||[]).filter(image=>/^data:image\/(?:jpeg|png|webp);base64,/.test(image.dataUrl||''));
 dialog.innerHTML='<div class="dialog-heading"><h3>'+t('Receipt images','Fotos del recibo')+'</h3><button type="button" class="dialog-close" aria-label="'+t('Close','Cerrar')+'">×</button></div><p class="admin-form-note">'+esc(record.date+' · '+record.payee+' · '+money(record.amount))+'</p><div class="admin-receipt-gallery">'+images.map(image=>'<figure><a href="'+esc(image.dataUrl)+'" download="'+esc(image.name||'receipt.jpg')+'" title="'+t('Download image','Descargar imagen')+'"><img src="'+esc(image.dataUrl)+'" alt="'+esc(image.name||t('Receipt','Recibo'))+'"></a><figcaption>'+esc(image.name||'')+'</figcaption></figure>').join('')+'</div>';
 dialog.querySelector('.dialog-close').onclick=()=>dialog.close();
 if(images.length<5&&manual.some(r=>r.id===id)){
  const host=document.createElement('section');host.className='admin-attachment-upload';dialog.append(host);
  const picker=mountReceiptPicker(host,images.length);
  const save=document.createElement('button');save.type='button';save.className='admin-save';save.textContent=t('Save attached images','Guardar imágenes adjuntas');dialog.append(save);
  save.onclick=async()=>{if(picker.pending||!picker.images.length)return;save.disabled=true;try{await api.attachImages(record.id,picker.images);dialog.close();await loadDashboard();}catch{host.querySelector('[role="status"]').textContent=t('Images could not be saved. Please try again.','No se pudieron guardar las imágenes. Vuelve a intentar.');save.disabled=false;}};
 }
 dialog.showModal();
}
function openIncomeChoice(){openMovement('income');}
function materialPurchases(rows){
 const items=rows.filter(r=>r.kind==='expense'&&r.category==='materials');
 if(!items.length)return table([],t('Project material purchases','Compras de materiales por proyecto'));
 const groups=new Map();
 items.forEach(row=>{const key=row.projectId||[row.projectNumber,row.projectName,row.clientName].join('|');if(!groups.has(key))groups.set(key,[]);groups.get(key).push(row);});
 return '<div class="admin-material-projects">'+Array.from(groups.values()).map(group=>{
 const r=group[0],label=[r.projectNumber,r.projectName].filter(Boolean).join(' · ')||t('Unassigned project','Sin proyecto asignado');
 const total=group.reduce((sum,row)=>sum+row.amount,0);
 return '<section class="admin-card"><h3 class="admin-card-title">'+esc(label)+'</h3><div class="admin-project-cost"><span>'+esc(r.clientName||t('Client not linked','Cliente sin vincular'))+'</span><strong>'+money(total)+'</strong></div>'+
 table(group,t('Material purchases','Compras de materiales')).replace('<section class="admin-card">','<div class="admin-report-movements">').replace('</section>','</div>')+'</section>';
 }).join('')+'</div>';
}
function openMovement(kind,presetCategory=null){
 const income=kind==='income',categories=income?['customer-payment','other-revenue','owner-contribution','loan','transfer-in']:['employees','fuel','services','utilities','subcontractors','vehicle','other-expense','owner-withdrawal','loan-payment','transfer-out','materials'];
 dialog.innerHTML='<div class="dialog-heading"><h3>'+(presetCategory==='materials'?t('Record material purchase','Registrar compra de materiales'):t(income?'Record money in':'Record expense',income?'Registrar entrada':'Registrar salida'))+'</h3><button type="button" class="dialog-close" aria-label="'+t('Close','Cerrar')+'">×</button></div><form><label>'+t('Category','Categoría')+' <span class="admin-required">*</span><select name="category" required><option value="" disabled selected>'+t('Select category…','Seleccionar categoría…')+'</option>'+categories.map(k=>'<option value="'+k+'">'+esc(k==='customer-payment'?t('Customer payment','Cobro de cliente'):api.categoryLabel(k))+'</option>').join('')+'</select></label><label>'+t('Date','Fecha')+' <span class="admin-required">*</span><input type="date" name="date" required value="'+api.localDate()+'"></label><label>'+t('Person / company','Persona / empresa')+' <span class="admin-required">*</span><input name="payee" maxlength="150" required></label><label>'+t('Amount USD','Importe USD')+' <span class="admin-required">*</span><input type="number" inputmode="decimal" name="amount" min=".01" step=".01" required></label><label class="full">'+t('Description','Descripción')+' <span class="admin-required">*</span><input name="description" maxlength="300" required></label><label>'+t('Payment method','Método de pago')+' <span class="admin-required">*</span><input name="method" maxlength="60" required></label><label>'+t('Payment reference','Referencia del pago')+' <span class="admin-required">*</span><input name="reference" maxlength="200" required></label><label class="full"><span data-project-label>'+t('Customer project (optional)','Proyecto del cliente (opcional)')+'</span><select name="projectId"><option value="">—</option>'+allProjects.map(project=>'<option value="'+esc(project.id)+'">'+esc(project.number+' — '+project.clientName)+'</option>').join('')+'<option value="__manual__">'+t('Enter client and project…','Indicar cliente y proyecto…')+'</option></select></label><label class="full" data-income-installment hidden>'+t('Invoice installment','Cuota de la factura')+'<select name="incomeStage"></select><span data-income-balance class="admin-form-note"></span></label><div class="admin-manual-project full" hidden><label>'+t('Client','Cliente')+' <span class="admin-required">*</span><input name="projectClient" maxlength="150" disabled></label><label>'+t('Project / job name','Nombre del proyecto / trabajo')+' <span class="admin-required">*</span><input name="projectName" maxlength="180" disabled></label></div><p class="admin-form-note admin-project-help full" hidden>'+t('Material purchases require a client project. Choose a saved estimate or enter the client and project manually.','Las compras de materiales requieren un proyecto del cliente. Elige un presupuesto guardado o indica el cliente y proyecto manualmente.')+'</p><section class="admin-attachment-upload full"></section><p class="admin-form-note full">'+(income?t('Select a project to fill the customer, or leave it blank for a manual income. Invoice payments also update the invoice balance.','Selecciona un proyecto para completar el cliente o déjalo vacío para un ingreso manual. Los cobros de facturas también actualizan su saldo.'):t('Keep the purchase receipt or proof of payment.','Conserva el comprobante de compra o pago.'))+'</p><p class="full admin-form-note" role="status"></p><button class="admin-save full" type="submit">'+t('Save movement','Guardar movimiento')+'</button></form>';
 dialog.querySelector('.dialog-close').onclick=()=>dialog.close();
 const uploadHost=dialog.querySelector('.admin-attachment-upload');
 const uploadDetails=document.createElement('details');uploadDetails.className='admin-receipt-details full';
 uploadDetails.innerHTML='<summary>＋ '+t('Receipt images (optional)','Fotos del recibo (opcional)')+'</summary>';uploadHost.replaceWith(uploadDetails);uploadDetails.append(uploadHost);
 const picker=mountReceiptPicker(uploadHost);
 const movementForm=dialog.querySelector('form'),projectFields=dialog.querySelector('.admin-manual-project');
 if(presetCategory)movementForm.elements.category.value=presetCategory;
 if(income)movementForm.elements.category.value='customer-payment';
 const categoryPicker=mountCategoryPicker(movementForm);
 let incomeInvoice=null;
 function syncIncomeInvoice(){
  incomeInvoice=income?allInvoices.find(r=>r.id===movementForm.elements.projectId.value&&r.status!=='void'):null;
  const host=dialog.querySelector('[data-income-installment]'),select=movementForm.elements.incomeStage;
  host.hidden=!incomeInvoice;host.style.setProperty('display',incomeInvoice?'flex':'none','important');
  select.required=!!incomeInvoice;select.disabled=!incomeInvoice;
  movementForm.elements.category.disabled=!!incomeInvoice;categoryPicker.sync();
  if(!incomeInvoice)return;
  const options=api.paymentOptions(incomeInvoice);
  select.innerHTML=options.map(s=>'<option value="'+s.stage+'">'+esc(t('Installment ','Cuota ')+(s.stage+1)+' · '+money(s.remaining))+'</option>').join('');
  dialog.querySelector('[data-income-balance]').textContent=options.length?t('Invoice balance: ','Saldo de factura: ')+money(incomeInvoice.total-(incomeInvoice.payments||[]).reduce((n,p)=>n+p.amount,0)):t('This invoice is already fully paid.','Esta factura ya está pagada por completo.');
  movementForm.elements.category.value='customer-payment';categoryPicker.sync();
  movementForm.elements.amount.max=options.length?(options[0].remaining/100).toFixed(2):'0';
 }
 movementForm.elements.incomeStage.onchange=()=>{const s=api.paymentOptions(incomeInvoice).find(s=>s.stage===Number(movementForm.elements.incomeStage.value));movementForm.elements.amount.max=((s?.remaining||0)/100).toFixed(2);};
 function syncProject(){
  const materials=!income&&movementForm.elements.category.value==='materials',manualProject=movementForm.elements.projectId.value==='__manual__';
  movementForm.elements.projectId.required=materials;
  dialog.querySelector('[data-project-label]').innerHTML=materials?t('Customer project','Proyecto del cliente')+' <span class="admin-required">*</span>':t('Customer project (optional)','Proyecto del cliente (opcional)');
  dialog.querySelector('.admin-project-help').hidden=!materials;
  projectFields.hidden=!manualProject;
  ['projectClient','projectName'].forEach(name=>{movementForm.elements[name].disabled=!manualProject;movementForm.elements[name].required=manualProject;});
 }
 movementForm.elements.category.addEventListener('change',syncProject);
 movementForm.elements.projectId.addEventListener('change',()=>{syncProject();const p=allProjects.find(p=>p.id===movementForm.elements.projectId.value);if(income&&p){movementForm.elements.payee.value=p.clientName||p.name||'';}movementForm.elements.amount.removeAttribute('max');syncIncomeInvoice();});syncProject();syncIncomeInvoice();
 if(income){const projectLabel=movementForm.elements.projectId.closest('label');movementForm.prepend(projectLabel);}
 dialog.querySelector('form').onsubmit=async event=>{
  event.preventDefault();const form=event.target;if(picker.pending||!categoryPicker.validate()||!form.reportValidity())return;
  const project=allProjects.find(p=>p.id===form.elements.projectId.value),manualProject=form.elements.projectId.value==='__manual__';
  if(manualProject&&(!form.elements.projectClient.value.trim()||!form.elements.projectName.value.trim())){form.querySelector('[role="status"]').textContent=t('Enter the client and project name.','Indica el cliente y nombre del proyecto.');return;}
  const amount=api.parseCents(form.elements.amount.value);if(!Number.isSafeInteger(amount)||amount<=0)return;
  const button=form.querySelector('button[type="submit"]');button.disabled=true;
  try{
   if(incomeInvoice){
    if(!movementForm.elements.incomeStage.value)throw Error('No unpaid installment');
    await api.recordPayment(incomeInvoice.id,{id:crypto.randomUUID(),stage:Number(form.elements.incomeStage.value),amount,date:form.elements.date.value,method:form.elements.method.value.trim(),reference:form.elements.reference.value.trim(),description:form.elements.description.value.trim(),attachments:picker.images,recordedAt:new Date().toISOString()});
   }else await api.save({id:crypto.randomUUID(),kind,category:form.elements.category.value,date:form.elements.date.value,payee:form.elements.payee.value.trim(),description:form.elements.description.value.trim(),amount,invoiceId:allInvoices.find(r=>r.id===project?.id)?.id||'',projectId:project?.id||'',projectNumber:project?.number||'',projectName:manualProject?form.elements.projectName.value.trim():project?.name||'',clientName:manualProject?form.elements.projectClient.value.trim():project?.clientName||'',method:form.elements.method.value.trim(),reference:form.elements.reference.value.trim(),attachments:picker.images,recordedAt:new Date().toISOString()});
   dialog.close();await loadDashboard();
  }catch{form.querySelector('[role="status"]').textContent=t('Movement could not be saved. Please try again.','No se pudo guardar el movimiento. Vuelve a intentar.');button.disabled=false;}
 };
 dialog.showModal();
}

function findMovement(key){return allMovements.find(r=>movementKey(r)===key);}
function movementTarget(row){
 return row.source==='invoice'?allInvoices.find(r=>r.id===row.invoiceId)?.payments?.find(p=>(p.id||p.number)===row.id):manual.find(r=>r.id===row.id);
}
function openMovementCorrection(key){
 const row=findMovement(key);if(!row)return;
 const record=movementTarget(row);if(!record)return;
 const invoice=row.source==='invoice',kind=row.kind;
 const categories=kind==='income'?['customer-payment','other-revenue','owner-contribution','loan','transfer-in']:['employees','fuel','services','utilities','subcontractors','vehicle','other-expense','owner-withdrawal','loan-payment','transfer-out','materials'];
 dialog.innerHTML='<div class="dialog-heading"><h3>'+t('Edit movement','Editar movimiento')+'</h3><button type="button" class="dialog-close" aria-label="'+t('Close','Cerrar')+'">×</button></div>'+
 '<p class="admin-form-note">'+esc([row.invoiceNumber,row.party].filter(Boolean).join(' · '))+'</p><form>'+
 (invoice?'':'<label>'+t('Category','Categoría')+' *<select name="category" required>'+categories.map(c=>'<option value="'+c+'">'+esc(categoryLabel(c))+'</option>').join('')+'</select></label>')+
 '<label>'+t('Date','Fecha')+' *<input type="date" name="date" required></label>'+
 (invoice?'':'<label>'+t('Person / company','Persona / empresa')+' *<input name="payee" maxlength="150" required></label>')+
 '<label>'+t('Amount USD','Importe USD')+' *<input type="number" name="amount" inputmode="decimal" min=".01" step=".01" required></label>'+
 '<label class="full">'+t('Description','Concepto')+' *<input name="description" maxlength="300" required></label>'+
 '<label>'+t('Payment method','Método de pago')+' *<input name="method" maxlength="60" required></label>'+
 '<label>'+t('Payment reference','Referencia del pago')+' *<input name="reference" maxlength="200" required></label>'+
 '<p class="admin-form-note full">'+(invoice?t('This correction updates the invoice balance and payment receipt.','Esta corrección actualiza el saldo de la factura y su recibo de pago.'):t('The movement is updated without creating another entry. Receipt images are kept.','El movimiento se actualiza sin crear otro registro. Se conservan las fotos del recibo.'))+'</p>'+
 '<label class="full">'+t('Reason for correction','Motivo de la corrección')+' *<input name="reason" maxlength="500" required></label><p class="admin-form-note full" role="status"></p><button class="admin-save full" type="submit">'+t('Save changes','Guardar cambios')+'</button></form>';
 dialog.querySelector('.dialog-close').onclick=()=>dialog.close();
 const form=dialog.querySelector('form');
 for(const name of ['date','description','method','reference'])form.elements[name].value=record[name]|| (name==='description'?row.description:'');
 form.elements.amount.value=(record.amount/100).toFixed(2);
 let picker=null;
 if(!invoice){form.elements.payee.value=record.payee||'';form.elements.category.value=record.category;picker=mountCategoryPicker(form);}
 let saving=false;
 form.onsubmit=async event=>{
  event.preventDefault();if(saving||picker&&!picker.validate()||!form.reportValidity())return;
  const amount=api.parseCents(form.elements.amount.value);if(!Number.isSafeInteger(amount)||amount<=0)return;
  const patch={amount,reason:form.elements.reason.value.trim(),date:form.elements.date.value,description:form.elements.description.value.trim(),method:form.elements.method.value.trim(),reference:form.elements.reference.value.trim()};
  if(!invoice){patch.category=form.elements.category.value;patch.payee=form.elements.payee.value.trim();}
  saving=true;form.querySelector('[type="submit"]').disabled=true;
  try{
   if(invoice)await api.correctPayment(row.invoiceId,row.id,patch);
   else await api.correctMovement(row.id,patch);
   dialog.close();await loadDashboard();
  }catch(error){form.querySelector('[role="status"]').textContent=invoice?t('Could not save. Check the amount: it cannot exceed the remaining installment or invoice balance. Reload if this record changed elsewhere.','No se pudo guardar. Revisa el monto: no puede superar la cuota ni el saldo disponible. Recarga si el registro cambió en otra ventana.'):t('Could not save. Check the fields; material purchases must have a linked project.','No se pudo guardar. Revisa los campos; las compras de materiales deben tener un proyecto vinculado.');saving=false;form.querySelector('[type="submit"]').disabled=false;}
 };
 dialog.showModal();
}
function openMovementDelete(key){
 const row=findMovement(key);if(!row)return;
 dialog.innerHTML='<div class="dialog-heading"><h3>'+t('Void this movement?','¿Anular este movimiento?')+'</h3><button type="button" class="dialog-close" aria-label="'+t('Close','Cerrar')+'">×</button></div>'+
 '<p class="admin-form-note">'+esc([row.date,row.party,row.description,money(row.amount)].filter(Boolean).join(' · '))+'</p>'+
 '<p class="admin-form-note">'+(row.source==='invoice'?t('The payment will be removed from income and the invoice balance will be recalculated. The invoice stays.','El cobro se quitará de ingresos y se recalculará el saldo de la factura. La factura se conserva.'):t('The movement and receipt images are kept as voided. Totals and charts will be recalculated.','El movimiento y sus fotos se conservan como anulados. Los totales y gráficos se recalcularán.'))+'</p>'+
 '<label class="admin-void-reason">'+t('Reason for voiding','Motivo de la anulación')+' *<input name="voidReason" maxlength="500" required></label><div class="admin-correction-actions"><button type="button" data-cancel>'+t('Cancel','Cancelar')+'</button><button type="button" class="admin-delete-confirm" data-confirm>'+t('Void movement','Anular movimiento')+'</button></div><p class="admin-form-note" role="status"></p>';
 dialog.querySelector('.dialog-close').onclick=dialog.querySelector('[data-cancel]').onclick=()=>dialog.close();
 const button=dialog.querySelector('[data-confirm]');
 button.onclick=async()=>{
  if(button.disabled)return;const reasonInput=dialog.querySelector('[name="voidReason"]');if(!reasonInput.reportValidity()||!reasonInput.value.trim())return;const patch={reason:reasonInput.value.trim()};button.disabled=true;
  try{if(row.source==='invoice')await api.correctPayment(row.invoiceId,row.id,patch,true);else await api.correctMovement(row.id,patch,true);dialog.close();await loadDashboard();}
  catch{dialog.querySelector('[role="status"]').textContent=t('Could not void. Reload and try again.','No se pudo anular. Recarga y vuelve a intentar.');button.disabled=false;}
 };
 dialog.showModal();
}

window.kn3xAdminSearch={openMovement:async id=>{
 await loadDashboard();
 const row=allMovements.find(r=>r.source==='manual'&&String(r.id)===String(id));
 if(!row)throw Error(t('Movement unavailable','Movimiento no disponible'));
 selected=row.kind==='income'?'income':'expense';period='all';renderMenu();renderDashboard();
 openMovementCorrection(movementKey(row));
}};
function syncView(view){
 active=view==='admin'||active&&view==='cashflow';
 main.classList.toggle('admin-workspace-active',active);
 if(!active){menu.hidden=true;backdrop.hidden=true;return;}
 document.getElementById('desktop-team-toggle').setAttribute('aria-current','page');
 document.getElementById('estimate-team-toggle').setAttribute('aria-current','page');
 if(view==='admin')loadDashboard();
 if(matchMedia('((min-width:1024px) and ((orientation:landscape) or (min-width:1367px)))').matches)showMenu();
}
window.addEventListener('kn3x:viewchange',event=>syncView(event.detail));
window.addEventListener('kn3x:accountingchanged',()=>{if(!root.classList.contains('hidden'))loadDashboard();});
matchMedia('(min-width:700px)').addEventListener('change',()=>{if(active)renderDashboard();});
matchMedia('((min-width:1024px) and ((orientation:landscape) or (min-width:1367px)))').addEventListener('change',()=>{if(!active)return;if(matchMedia('((min-width:1024px) and ((orientation:landscape) or (min-width:1367px)))').matches)showMenu();else{document.body.append(menu);closeMenu();}});
new MutationObserver(()=>{renderMenu();if(!root.classList.contains('hidden')){document.getElementById('topBarTitle').textContent=t('ADMINISTRATION','ADMINISTRACIÓN');loadDashboard();}}).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});

document.querySelectorAll('[data-management-entry]').forEach(button=>button.addEventListener('click',()=>{selected='dashboard';renderMenu();},true));
renderMenu();
if(!root.classList.contains('hidden')){active=true;syncView('admin');}
})();