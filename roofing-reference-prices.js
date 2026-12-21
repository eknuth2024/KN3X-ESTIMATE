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
 const api={date:'2026-12-20',markup,entries,sources,prepare,upgrade,quantityRates};
 root.KN3XRoofReferences=api;
 if(typeof module==='object')module.exports=api;
})(typeof window==='object'?window:globalThis);