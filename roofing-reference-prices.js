/* Public retail references checked 2026-12-20; not a live store feed. */
(function(root){
 'use strict';
 const hd='https://www.homedepot.com/';
 const sources={shingles:hd+'b/Building-Materials-Roofing/GAF/Free-Delivery-Today/N-5yc1vZaq7mZllZbwo6rZ1z175a5',kit:hd+'p/sets/GAF-Roofing-Combo-Shingles-StormGuard-Pro-Start-FeltBuster/338102802',ridge:hd+'b/GAF/25/N-5yc1vZllZ1z117sy',drip:hd+'b/Building-Materials-Roofing-Roof-Flashing/Gibraltar-Building-Products/Drip-Edge/Drip-Edge-Flashing/N-5yc1vZaqp7Z6h7Z1z0xd04Z1z19xg6',deck:hd+'p/202106230',nails:hd+'b/Hardware-Fasteners-Collated-Fasteners-Collated-Roofing-Nails/Roofing-Nail/7200/N-5yc1vZc2b6Z1z10rk0Z1z18ufd',boots:hd+'b/Building-Materials-Roofing-Roof-Flashing/Oatey/Aluminum/N-5yc1vZaqp7Z12zZ1z0usgq',vents:hd+'p/100041904',labor:'https://rippleroofs.com/blog/roof-replacement-cost-calculator-austin'};
 sources.barrier=hd+'p/100083515';
 sources.metal=hd+'b/Building-Materials-Roofing-Roof-Panels-Metal-Roofing/8-ft/N-5yc1vZapwhZ1z11605';
 const entries={
  metal:{price:1.67,product:'Gibraltar SM-Rib 987601 · 29 gauge · $39.98 / 8 ft panel (24 SqFt); rounded $/SqFt equivalent, not standing seam',source:'metal'},
  shingle:{price:42.97,bulkCost:38.67,bulkMin:39,coverage:33.33,field:'coverage',product:'GAF Timberline HDZ · 33.33 SqFt/bundle',source:'shingles'},
  underlay:{price:119,coverage:1000,field:'underlay',product:'GAF FeltBuster · nominal 1,000 SqFt/roll; adjust usable coverage for laps',source:'kit'},
  starter_bundle:{price:59.97,coverage:120,field:'starterCoverage',product:'GAF Pro-Start · 120 LinFt/bundle',source:'kit'},
  ridge_bundle:{price:62.97,coverage:25,field:'ridgeCoverage',product:'GAF Seal-A-Ridge · 25 LinFt/bundle',source:'ridge'},
  drip_piece:{price:8.74,coverage:10,field:'dripLength',product:'Gibraltar 15541 · galvanized 2 × 2 in · 10 ft/piece',source:'drip'},
  decking_sheet:{price:15.73,previousCost:13.63,bulkCost:14.94,bulkMin:68,coverage:32,field:'sheetCoverage',product:'OSB 386081 · 7/16 in · 4 × 8 ft · material only',source:'deck'},
  nails_box:{price:49.98,bulkCost:34.99,bulkMin:3,coverage:7200,field:'nailsPerBox',product:'Grip-Rite GRCR3DGAL · 1¼ in · 7,200/box',source:'nails'},
  boots:{price:9.74,product:'Oatey 12943 · aluminum flashing · 1–3 in · material only',source:'boots'},
  vents:{price:21.78,product:'Master Flow SSB960ABL · 60 sq in NFA · material only',source:'vents'},
  barrier_roll:{price:139,coverage:65,field:'barrierCoverage',product:'GAF StormGuard · 36 in × 66.8 ft nominal; planning usable length 65 ft/roll, verify laps',source:'barrier'},
  labor:{price:150,product:'Austin crew installation reference $100–$200 per actual square; routine accessory installation, separate demolition and disposal',source:'labor',allowance:true},
  tearoff:{price:65,product:'Austin planning allowance · tear-off $50–$80/square/layer; disposal separate',source:'labor',allowance:true}
 };
 // Separate supplier/crew references from the selling rates used by quotes.
 const allowances={starter:0.50,drip:0.88,ridge:2.52,valley:1.48,flashing:5,barrier:2.50,decking:0.43,disposal:650,barrier_roll:139,valley_roll:73.93,screws_box:50,decking_labor:100,chimney:450,ridge_vent:20,cap_nails:35,sealant:12.97,protection:150,cleanup:150,delivery:250,permit_allowance:250,extra_ton:80};
 for(const [key,cost] of Object.entries(allowances))if(!entries[key])entries[key]={price:cost,product:'Planning allowance / provisión editable; verify product, coverage and job scope',source:['delivery','disposal','extra_ton'].includes(key)?'services':'labor',allowance:true};
 sources.services='https://www.redboxplus.com/greater-austin/our-prices/';
 sources.market='https://www.theroofshepherd.com/service-areas/austin/roof-replacement/';
 const markup=25;
 const sell=cost=>Math.round(Math.round(cost*100)*(100+markup)/100)/100;
 for(const e of Object.values(entries)){e.cost=e.price;e.price=sell(e.cost);if(e.bulkCost)e.bulkPrice=sell(e.bulkCost);}
 // Installed market rates are already selling prices. Store retail products
 // separately so the materials markup is applied exactly once.
 sources.loa='https://www.loaconstruction.com/austin-pricing/';
 sources.austin='https://austinsroofing.com/roofing-tools/roof-cost-calculator/';
 sources.repairs='https://www.masterbuiltroofing.com/roof-repair-price-guide';
 sources.metalWork='https://austin-metal-roofing.com/';
 sources.panels=hd+'b/Building-Materials-Roofing-Roof-Panels/Gibraltar-Building-Products/Pick-Up-Today/N-5yc1vZaq4rZ6h7Z1z175a5';
 const manualGroups={
  asphalt:['Asphalt · installed per square (100 SqFt)','Asfalto · instalado por square (100 pies²)'],
  installedMetal:['Metal · installed per square (100 SqFt)','Metal · instalado por square (100 pies²)'],
  repairs:['Repairs · shingles & accessories','Reparaciones · tejas y accesorios'],
  metalRepairs:['Metal · repairs & coatings','Metal · reparaciones y recubrimientos'],
  panels:['Metal · materials only','Metal · solo materiales']
 };
 const manual={};
 function addGroup(group,source,rows){
  for(const [key,unit,amount,en,es] of rows){
   const material=group==='panels';
   manual[key]={unit,price:material?sell(amount):amount,source,group:manualGroups[group],description:[en,es],material,
    system:group==='asphalt'||group==='installedMetal',...(material?{cost:amount}:{})};
  }
 }
 addGroup('asphalt','loa',[
  ['class3','square',467.50,'Class 3 architectural shingles, installed','Tejas asfálticas arquitectónicas clase 3, instaladas'],
  ['class4','square',522.50,'Class 4 impact-resistant shingles, installed','Tejas asfálticas resistentes a impacto clase 4, instaladas']
 ]);
 addGroup('asphalt','austin',[
  ['three_tab','square',440,'3-tab asphalt shingles, installed','Tejas asfálticas de tres lengüetas, instaladas']
 ]);
 addGroup('installedMetal','loa',[
  ['seam_galvalume','square',1028.50,'Standing seam · Galvalume, installed','Junta alzada · Galvalume, instalada'],
  ['seam_color','square',1149.50,'Standing seam · standard color, installed','Junta alzada · color estándar, instalada']
 ]);
 addGroup('installedMetal','metalWork',[
  ['rib_installed','square',900,'Exposed-fastener panels · replacement with tear-off','Paneles con tornillos expuestos · reemplazo con retiro'],
  ['stone_installed','square',1200,'Stone-coated steel · replacement with tear-off','Acero con piedra granulada · reemplazo con retiro'],
  ['metal_shingle','square',900,'Metal shingles, installed','Tejas metálicas, instaladas'],
  ['copper_seam','square',2500,'Copper standing seam, installed','Junta alzada de cobre, instalada']
 ]);
 addGroup('repairs','repairs',[
  ['patch_shingles','job',450,'Replace up to 20 damaged shingles','Reemplazo de hasta 20 tejas dañadas'],
  ['pipe_first','each',350,'Metal pipe boot · first installed','Sello metálico de tubería · primera unidad instalada'],
  ['pipe_extra','each',150,'Metal pipe boot · additional unit','Sello metálico de tubería · unidad adicional'],
  ['vent_first','each',350,'Box vent repair · first unit','Reparación de ventilación de caja · primera unidad'],
  ['vent_extra','each',100,'Box vent repair · additional unit','Reparación de ventilación de caja · unidad adicional'],
  ['chimney_rebuild','each',1500,'Chimney flashing rebuild with cricket and wood repair','Reparación de tapajuntas de chimenea con desviador y madera'],
  ['deck_patch','job',550,'Deck & shingle repair · up to 4 × 8 ft','Reparación de base y tejas · hasta 4 × 8 pies'],
  ['tuneup','job',450,'Roof maintenance · seals, fasteners and flashing paint','Mantenimiento · sellos, fijaciones y pintura de tapajuntas'],
  ['solar_vent','each',1200,'Solar attic vent, installed','Ventilador solar de ático, instalado'],
  ['repair_base','job',350,'Service charge for linear flashing or drip-edge repair','Cargo de servicio para reparación lineal de tapajuntas o gotero'],
  ['wall_repair','linft',100,'Wall flashing repair · linear portion','Reparación de tapajuntas de pared · tramo lineal'],
  ['valley_repair','linft',100,'Valley repair · linear portion','Reparación de limahoya · tramo lineal'],
  ['transition_repair','linft',100,'Pitch transition flashing repair · linear portion','Reparación de tapajuntas de cambio de pendiente · tramo lineal'],
  ['drip_repair','linft',3,'Drip-edge repair · linear portion','Reparación de borde de goteo · tramo lineal']
 ]);
 addGroup('metalRepairs','metalWork',[
  ['fastener_fix','job',450,'Reseal up to 10 exposed fasteners','Resellado de hasta 10 tornillos expuestos'],
  ['seam_reseal','each',650,'Reseal one standing seam or penetration','Resellado de una junta alzada o penetración'],
  ['metal_replace','each',1200,'Replace one matching metal panel','Reemplazo de un panel metálico equivalente'],
  ['metal_chimney','each',800,'Metal roof · chimney flashing repair','Techo metálico · reparación de tapajuntas de chimenea'],
  ['metal_skylight','each',900,'Metal roof · skylight flashing repair','Techo metálico · reparación de tapajuntas de tragaluz'],
  ['metal_valley','each',1200,'Metal roof · replace valley flashing','Techo metálico · cambio de canal de limahoya'],
  ['metal_seam','linft',15,'Standing seam repair · reseal and refasten','Reparación de junta alzada · resellado y fijación'],
  ['rust','sqft',1.50,'Localized rust treatment','Tratamiento localizado de óxido'],
  ['acrylic','sqft',2.50,'Acrylic coating with surface preparation','Recubrimiento acrílico con preparación de superficie'],
  ['urethane','sqft',3.50,'Polyurethane coating','Recubrimiento de poliuretano'],
  ['silicone','sqft',4,'Silicone roof coating','Recubrimiento de silicona para techo'],
  ['tarp','job',300,'Temporary emergency roof tarp','Lona temporal de emergencia para techo']
 ]);
 addGroup('panels','panels',[
  ['corrugated8','each',19.98,'Galvanized corrugated panel · 8 ft, 31 ga','Panel corrugado galvanizado · 8 pies, calibre 31'],
  ['corrugated12','each',42.98,'Galvanized corrugated panel · 12 ft, 29 ga','Panel corrugado galvanizado · 12 pies, calibre 29'],
  ['rib8','each',39.98,'SM-Rib black panel · 8 ft, 29 ga','Panel SM-Rib negro · 8 pies, calibre 29'],
  ['rib12','each',78,'SM-Rib white panel · 12 ft, 29 ga','Panel SM-Rib blanco · 12 pies, calibre 29'],
  ['crimp12','each',39.98,'5V Crimp galvanized panel · 12 ft, 29 ga','Panel galvanizado 5V Crimp · 12 pies, calibre 29'],
  ['ridge_metal','each',24.98,'Galvanized ridge cap · 10 ft','Cumbrera galvanizada · 10 pies'],
  ['ridge_rc2','each',34.98,'RC2 white ridge cap · 10 ft, 29 ga','Cumbrera RC2 blanca · 10 pies, calibre 29'],
  ['closure','each',5.98,'5V Crimp foam closure · pack of 4','Cierre de espuma 5V Crimp · paquete de 4']
 ]);
 const isBlank=v=>v===''||v==null;
 function upgrade(state){
  state.rates=state.rates||{};state.referenceAutoRates=state.referenceAutoRates||{};
  for(const [key,e] of Object.entries(entries)){
   if(state.material==='metal'&&['shingle','starter_bundle','ridge_bundle','nails_box'].includes(key))continue;
   if(e.field){const owner=['coverage','underlay'].includes(e.field)?state:(state.products||{});if(!isBlank(owner[e.field])&&e.field!=='underlay'&&Math.abs(Number(owner[e.field])-e.coverage)>.001)continue;}
   const value=state.rates[key];
   // Only migrate recognized old reference costs, never an agreed/custom price or explicit zero.
   if(!state.manualRates?.[key]&&(isBlank(value)||(Number(value)>0&&[e.cost,e.price,e.previousCost,e.previousCost?sell(e.previousCost):null,e.bulkPrice].some(rate=>rate!=null&&Math.abs(Number(value)-rate)<.005)))){state.rates[key]=e.price.toFixed(2);state.referenceAutoRates[key]=state.rates[key];}
  }
  state.pricingVersion='selling-25-v1';
  prepare(state);
 }
 function prepare(state){
  state.products=state.products||{};state.rates=state.rates||{};state.referenceAutoRates=state.referenceAutoRates||{};
  if(isBlank(state.products.dripOverlap)&&(!state.products.dripLength||Number(state.products.dripLength)===10))state.products.dripOverlap='2';
  if(state.material==='metal'&&isBlank(state.coverage))state.coverage='36';
  if(state.material!=='metal'&&isBlank(state.products.nailsPerSquare))state.products.nailsPerSquare='320';
  for(const [key,e] of Object.entries(entries)){
   if(state.material==='metal'&&['shingle','starter_bundle','ridge_bundle','nails_box'].includes(key))continue;
   if(e.field){const owner=['coverage','underlay'].includes(e.field)?state:state.products;if(isBlank(owner[e.field]))owner[e.field]=String(e.coverage);}
   // Never overwrite entered prices (including 0), or assign a package price to a different package size.
   if(!isBlank(state.rates[key])||state.manualRates?.[key])continue;
   if(e.field){const owner=['coverage','underlay'].includes(e.field)?state:state.products;
    if(!['underlay'].includes(e.field)&&Math.abs(Number(owner[e.field])-e.coverage)>.001)continue;
   }
   state.rates[key]=e.price.toFixed(2);
   state.referenceAutoRates[key]=state.rates[key];
  }
 }
 function quantityRates(state,lines){
  for(const line of lines){
   const e=entries[line.key],key=line.key;
   if(!e?.bulkPrice||!state.referenceAutoRates?.[key]||state.rates[key]!==state.referenceAutoRates[key]||state.manualRates?.[key])continue;
   const owner=['coverage','underlay'].includes(e.field)?state:state.products;
   if(e.field&&Math.abs(Number(owner?.[e.field])-e.coverage)>.001)continue;
   const value=(line.qty>=e.bulkMin?e.bulkPrice:e.price).toFixed(2);
   state.rates[key]=value;state.referenceAutoRates[key]=value;
  }
 }
 const api={date:'2026-12-20',markup,entries,manual,sources,prepare,upgrade,quantityRates};
 root.KN3XRoofReferences=api;
 if(typeof module==='object')module.exports=api;
})(typeof window==='object'?window:globalThis);