/* Client-facing roofing projection. Internal quantities/rates never become separate billing lines. */
(function(root){
 'use strict';
 const labels={shingle:['Supply of architectural shingles','Suministro de shingles arquitectónicos'],metal:['Supply of metal roof panels','Suministro de paneles metálicos'],underlay:['Synthetic underlayment','Membrana sintética base'],labor:['Installation of the specified roof system','Instalación del sistema de cubierta especificado'],tearoff:['Removal of existing roof covering','Retiro de cubierta existente'],starter:['Starter strips','Tiras de arranque'],ridge:['Hip and ridge caps','Terminación de cumbreras y limatesas'],drip:['Drip-edge flashing','Bordes de goteo'],valley:['Valley protection','Protección de limahoyas'],barrier:['Waterproof leak barrier','Barrera impermeable'],flashing:['Flashing at specified joints','Tapajuntas en encuentros especificados'],boots:['Pipe flashing and seals','Tapajuntas y sellos de tubería'],vents:['Roof ventilation','Ventilación del techo'],decking:['Specified decking supply','Suministro de base especificado'],disposal:['Debris hauling and disposal','Transporte y disposición de escombros'],decking_labor:['Installation of replacement decking','Colocación de base de reemplazo'],chimney:['Chimney flashing work','Trabajo de tapajuntas de chimenea'],ridge_vent:['Ridge ventilation, 4 ft sections','Ventilación de cumbrera, secciones de 4 ft'],nails_box:['Roofing fasteners','Fijaciones de la cubierta'],screws_box:['Metal roof fasteners','Fijaciones de cubierta metálica'],cap_nails:['Underlayment fasteners','Fijaciones de membrana'],sealant:['Compatible roof sealant','Sellador compatible para techo'],protection:['Property protection','Protección del inmueble'],cleanup:['Final cleanup','Limpieza final'],delivery:['Delivery of roofing materials','Entrega de materiales'],permit_allowance:['Specified permit allowance','Provisión de permisos especificada'],extra_ton:['Additional debris disposal','Disposición adicional de escombros']};
 const aliases={starter_bundle:'starter',ridge_bundle:'ridge',drip_piece:'drip',barrier_roll:'barrier',valley_roll:'valley',decking_sheet:'decking'};
 function cleanDetails(rows){return Array.isArray(rows)?rows.slice(0,150).filter(x=>x&&typeof x==='object').map(x=>({description_en:String(x.description_en||'Roofing work').slice(0,500),description_es:String(x.description_es||'Trabajo de roofing').slice(0,500),qty:Number.isFinite(Number(x.qty))&&Number(x.qty)>0?String(x.qty):'',unit:String(x.unit||'').slice(0,30)})):[];}
 function details(items){return items.flatMap(x=>{
  const key=String(x.serviceId||'').replace(/^roof_/,'');if(!String(x.serviceId||'').startsWith('roof_')||!(Number(x.qty)>0))return [];
  if(key==='complete'){
   const saved=cleanDetails(x.roofScope);if(saved.length)return saved;
   return String(x.nota||'').split(/\.\s+/).filter(Boolean).map(text=>({description_en:text,description_es:text,qty:'',unit:''}));
  }
  const name=labels[aliases[key]||key]||['Specified roofing work','Trabajo de roofing especificado'];
  return [{description_en:name[0],description_es:name[1],qty:String(x.qty),unit:String(x.unit||'')}];
 });}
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
  const combined={serviceId:'roof_complete',roofLineKey:'complete',group:'Roofing',qty:'1',unit:'job',price:(total/100).toFixed(2),nota:[...new Set(scope)].join(' '),roofScope:details(roof)};
  let inserted=false;return items.flatMap(x=>{
   if(!roof.includes(x))return [x];if(inserted)return [];inserted=true;return [combined];
  });
 }
 function renderPdf(rootNode,source,lang,savedDetails=[]){
  const original=[...source.querySelectorAll('#listaItems > tr')],copy=[...rootNode.querySelectorAll('#listaItems > tr')];
  const items=original.map(r=>({serviceId:r.querySelector('.catalogo-select')?.selectedOptions[0]?.dataset.id,qty:r.querySelector('.qty')?.value,unit:r.querySelector('.unit-display')?.dataset.unit,price:r.querySelector('.price')?.value,nota:r.querySelector('.nota-input')?.value,roofScope:r.querySelector('.catalogo-select')?.selectedOptions[0]?.dataset.id==='roof_complete'?savedDetails:undefined}));
  const roofIndexes=items.map((x,i)=>String(x.serviceId||'').startsWith('roof_')?i:-1).filter(i=>i>=0);if(!roofIndexes.length)return;
  const combined=project(items,lang).find(x=>x.serviceId==='roof_complete');if(!combined)return;
  const doc=rootNode.ownerDocument,anchor=copy[roofIndexes[0]],es=lang==='es';
  const unitLabel=u=>({bundle:es?'paquetes':'bundles',roll:es?'rollos':'rolls',linft:es?'pies lineales':'LinFt',sqft:es?'pies²':'SqFt',square:'squares',box:es?'cajas':'boxes',sheet:es?'láminas':'sheets',each:es?'unidades':'units',job:es?'trabajo':'job',trip:es?'viajes':'trips',ton:es?'toneladas':'tons'})[u]||u;
  const row=(text,amount)=>{const tr=doc.createElement('tr'),td=doc.createElement('td');td.colSpan=amount?4:5;td.style.cssText='display:table-cell!important;padding:7px 5px;vertical-align:top;white-space:normal;overflow-wrap:anywhere;font-size:12px;line-height:1.45';td.textContent=text;tr.append(td);if(amount){td.style.fontWeight='700';const value=doc.createElement('td');value.style.cssText='display:table-cell!important;text-align:right;white-space:nowrap;font-weight:700;padding:7px 5px';value.textContent='$'+Number(amount).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});tr.append(value);}anchor.before(tr);};
  row(es?'Reemplazo completo de techo - alcance detallado':'Complete roof replacement - detailed scope');
  combined.roofScope.forEach((d,i)=>row((i+1)+'. '+(es?d.description_es:d.description_en)+(d.qty?' — '+Number(d.qty).toLocaleString(es?'es-US':'en-US',{maximumFractionDigits:2})+' '+unitLabel(d.unit):'')));
  row(es?'Precio completo del trabajo de roofing':'Complete roofing job price',combined.price);
  roofIndexes.forEach(i=>copy[i]?.remove());
 }
 const api={project,renderPdf,details,cleanDetails};root.KN3XRoofClient=api;if(typeof module==='object')module.exports=api;
})(typeof window==='object'?window:globalThis);