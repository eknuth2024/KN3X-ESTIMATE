/* Client-facing roofing projection. Internal quantities/rates never become separate billing lines. */
(function(root){
 'use strict';
 function project(items,lang='en'){
  const es=lang==='es',roof=items.filter(x=>String(x.serviceId||'').startsWith('roof_')&&Number(x.qty)>0);
  if(!roof.length)return items;
  const keys=new Set(roof.map(x=>x.serviceId.slice(5)));
  const total=roof.reduce((sum,x)=>sum+Math.round(Number(x.qty)*Number(x.price)*100),0);
  if(!Number.isSafeInteger(total)||total<0)throw Error('roofPrice');
  const scope=[];const add=(en,sp)=>scope.push(es?sp:en),has=(...ks)=>ks.some(k=>keys.has(k));
  if(has('complete')){
   roof.filter(x=>x.serviceId==='roof_complete'&&x.nota).forEach(x=>scope.push(String(x.nota)));
  }
  if(has('shingle'))add('Architectural shingle roofing system.','Sistema de cubierta de shingles arquitectónicos.');
  if(has('metal'))add('Metal roofing system; panel type and finish as agreed.','Sistema de cubierta metálica; tipo de panel y acabado según lo acordado.');
  if(has('tearoff'))add('Removal of existing roof covering for the specified layers.','Retiro de la cubierta existente para las capas especificadas.');
  if(has('underlay'))add('Synthetic underlayment.','Membrana sintética base.');
  if(has('starter','starter_bundle'))add('Starter strips.','Tiras de arranque.');
  if(has('ridge','ridge_bundle'))add('Hip and ridge caps.','Terminación de cumbreras y limatesas.');
  if(has('drip','drip_piece'))add('Drip-edge flashing.','Bordes de goteo.');
  if(has('valley','valley_roll','barrier','barrier_roll'))add('Valley / leak-barrier protection at the specified locations.','Protección de valles / barrera impermeable en las zonas especificadas.');
  if(has('flashing','boots','vents','ridge_vent'))add('Flashing, pipe seals and ventilation as specified.','Tapajuntas, sellos de tubería y ventilación según lo especificado.');
  if(has('labor'))add('Installation of the specified roof system.','Instalación del sistema de cubierta especificado.');
  if(has('disposal','cleanup'))add('The specified debris removal / cleanup services.','Servicios de retiro de escombros / limpieza especificados.');
  if(has('decking','decking_sheet'))add('Specified decking supply; installation included only when separately specified in the scope.','Suministro de base indicado; colocación incluida solo cuando esté especificada en el alcance.');
  if(has('decking_labor'))add('Installation of the specified replacement decking.','Colocación de las láminas de base de reemplazo especificadas.');
  if(has('chimney'))add('Specified chimney flashing work.','Trabajo de tapajuntas de chimenea especificado.');
  if(has('protection'))add('Property protection.','Protección del inmueble.');
  if(has('delivery','extra_ton','permit_allowance'))add('Specified delivery, disposal surcharges and/or permit allowances.','Entregas, cargos de disposición y/o provisiones de permisos especificados.');
  if(!scope.length)add('Roofing work according to the agreed scope.','Trabajo de roofing conforme al alcance acordado.');
  const combined={serviceId:'roof_complete',roofLineKey:'complete',group:'Roofing',qty:'1',unit:'job',price:(total/100).toFixed(2),nota:[...new Set(scope)].join(' ')};
  let inserted=false;return items.flatMap(x=>{
   if(!roof.includes(x))return [x];if(inserted)return [];inserted=true;return [combined];
  });
 }
 function renderPdf(rootNode,source,lang){
  const original=[...source.querySelectorAll('#listaItems > tr')],copy=[...rootNode.querySelectorAll('#listaItems > tr')];
  const items=original.map(r=>({serviceId:r.querySelector('.catalogo-select')?.selectedOptions[0]?.dataset.id,qty:r.querySelector('.qty')?.value,price:r.querySelector('.price')?.value,nota:r.querySelector('.nota-input')?.value}));
  const roofIndexes=items.map((x,i)=>String(x.serviceId||'').startsWith('roof_')?i:-1).filter(i=>i>=0);if(!roofIndexes.length)return;
  const combined=project(items,lang).find(x=>x.serviceId==='roof_complete');if(!combined)return;
  const doc=rootNode.ownerDocument,tr=doc.createElement('tr');
  [lang==='es'?'Reemplazo completo de techo - suministro e instalación':'Complete roof replacement - supply & installation','1',lang==='es'?'Trabajo':'Job','$'+combined.price,'$'+combined.price].forEach((text,i)=>{
   const td=doc.createElement('td');td.style.cssText='display:table-cell!important;padding:8px 5px;vertical-align:top;white-space:normal;overflow-wrap:anywhere';td.textContent=text;
   if(i===0){td.style.width='60%';const p=doc.createElement('p');p.style.cssText='font-size:11px;line-height:1.4;font-weight:400;margin:6px 0 0';p.textContent=combined.nota;td.append(p);}else td.style.textAlign='right';tr.append(td);
  });
  copy[roofIndexes[0]].before(tr);roofIndexes.forEach(i=>copy[i]?.remove());
 }
 const api={project,renderPdf};root.KN3XRoofClient=api;if(typeof module==='object')module.exports=api;
})(typeof window==='object'?window:globalThis);