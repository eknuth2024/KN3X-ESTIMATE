/* Client-facing roofing projection. Internal quantities/rates never become separate billing lines. */
(function(root){
 'use strict';
 const labels={shingle:['Supply of architectural shingles','Suministro de shingles arquitectónicos'],metal:['Supply of metal roof panels','Suministro de paneles metálicos'],underlay:['Synthetic underlayment','Membrana sintética base'],labor:['Installation of the specified roof system','Instalación del sistema de cubierta especificado'],tearoff:['Removal of existing roof covering','Retiro de cubierta existente'],starter:['Starter strips','Tiras de arranque'],ridge:['Hip and ridge caps','Terminación de cumbreras y limatesas'],drip:['Drip-edge flashing','Bordes de goteo'],valley:['Valley protection','Protección de limahoyas'],barrier:['Waterproof leak barrier','Barrera impermeable'],flashing:['Flashing at specified joints','Tapajuntas en encuentros especificados'],boots:['Pipe flashing and seals','Tapajuntas y sellos de tubería'],vents:['Roof ventilation','Ventilación del techo'],decking:['Specified decking supply','Suministro de base especificado'],disposal:['Debris hauling and disposal','Transporte y disposición de escombros'],decking_labor:['Installation of replacement decking','Colocación de base de reemplazo'],chimney:['Chimney flashing work','Trabajo de tapajuntas de chimenea'],ridge_vent:['Ridge ventilation, 4 ft sections','Ventilación de cumbrera, secciones de 4 ft'],nails_box:['Roofing fasteners','Fijaciones de la cubierta'],screws_box:['Metal roof fasteners','Fijaciones de cubierta metálica'],cap_nails:['Underlayment fasteners','Fijaciones de membrana'],sealant:['Compatible roof sealant','Sellador compatible para techo'],protection:['Property protection','Protección del inmueble'],cleanup:['Final cleanup','Limpieza final'],delivery:['Delivery of roofing materials','Entrega de materiales'],permit_allowance:['Specified permit allowance','Provisión de permisos especificada'],extra_ton:['Additional debris disposal','Disposición adicional de escombros']};
 const aliases={starter_bundle:'starter',ridge_bundle:'ridge',drip_piece:'drip',barrier_roll:'barrier',valley_roll:'valley',decking_sheet:'decking'};
 labels.tearoff=['Demolition and removal of the existing roof covering','Demolición y retiro de la cubierta existente'];
 const displayMeasure=(qty,unit,installation)=>installation&&unit==='square'&&Number(qty)>0
  ?{qty:String(Math.round(Number(qty)*10000)/100),unit:'sqft'}:{qty,unit};
 function cleanDetails(rows){return Array.isArray(rows)?rows.slice(0,150).filter(x=>x&&typeof x==='object').map(x=>{
  const description_en=String(x.description_en||'Roofing work').slice(0,500),description_es=String(x.description_es||'Trabajo de roofing').slice(0,500);
  const qty=Number.isFinite(Number(x.qty))&&Number(x.qty)>0?String(x.qty):'',unit=String(x.unit||'').slice(0,30);
  return {description_en,description_es,...displayMeasure(qty,unit,description_en===labels.labor[0]||description_es===labels.labor[1])};
 }):[];}
 function details(items){return items.flatMap(x=>{
  const key=String(x.serviceId||'').replace(/^roof_/,'');if(!String(x.serviceId||'').startsWith('roof_')||!(Number(x.qty)>0))return [];
  if(key==='complete'){
   const saved=cleanDetails(x.roofScope);if(saved.length)return saved;
   return String(x.nota||'').split(/\.\s+/).filter(Boolean).map(text=>({description_en:text,description_es:text,qty:'',unit:''}));
  }
  const manual=root.KN3XRoofReferences?.manual?.[key];
  const name=manual?.description||labels[aliases[key]||key]||['Additional roofing work','Trabajo adicional de techo'];
  const unit=key==='tearoff'?'square-layer':String(x.unit||(key==='labor'?'square':''));
  const note=String(x.nota||'').trim();
  const suffix=note?' — '+note:'';
  return [{description_en:name[0]+suffix,description_es:name[1]+suffix,...displayMeasure(String(x.qty),unit,key==='labor'||manual?.system)}];
 }).sort((a,b)=>Number(b.description_en===labels.tearoff[0])-Number(a.description_en===labels.tearoff[0]));}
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
  if(has('tearoff'))add('Demolition and removal of the existing roof covering for the specified layers.','Demolición y retiro de la cubierta existente según las capas especificadas.');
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
  for(const item of roof){
   const manual=root.KN3XRoofReferences?.manual?.[item.serviceId.slice(5)];
   if(manual)add(...manual.description);
   if(item.serviceId!=='roof_complete'&&item.nota?.trim())scope.push(item.nota.trim());
  }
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
  const unitLabel=u=>({bundle:es?'paquetes':'bundles',roll:es?'rollos':'rolls',linft:'LinFt',sqft:'SqFt',square:'squares','square-layer':es?'sq × capas':'sq × layers',box:es?'cajas':'boxes',sheet:es?'láminas':'sheets',each:es?'unidades':'units',job:es?'trabajo':'job',trip:es?'viajes':'trips',ton:es?'toneladas':'tons'})[u]||u;
  const row=(text,amount)=>{const tr=doc.createElement('tr'),td=doc.createElement('td');const isTotal=amount!==undefined;if(isTotal)tr.className='roof-pdf-job-total';td.colSpan=isTotal?4:5;td.style.cssText='display:table-cell!important;padding:7px 5px;vertical-align:top;white-space:normal;overflow-wrap:anywhere;font-size:12px;line-height:1.45';td.textContent=text;tr.append(td);if(isTotal){td.style.fontWeight='700';const value=doc.createElement('td');value.style.cssText='display:table-cell!important;text-align:right;white-space:nowrap;font-weight:700;padding:7px 5px';value.textContent='$'+Number(amount).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});tr.append(value);}anchor.before(tr);};
  const full=items.some(x=>x.serviceId==='roof_complete'||root.KN3XRoofReferences?.manual?.[x.serviceId?.slice(5)]?.system);
  row(full?(es?'Reemplazo completo de techo - alcance detallado':'Complete roof replacement - detailed scope'):(es?'Trabajos de techo - alcance detallado':'Roofing work - detailed scope'));
  combined.roofScope.forEach((d,i)=>{
   const tr=doc.createElement('tr');
   const cells=[(i+1)+'. '+(es?d.description_es:d.description_en),d.qty?Number(d.qty).toLocaleString(es?'es-US':'en-US',{maximumFractionDigits:2}):'',d.qty?unitLabel(d.unit):'','',''];
   cells.forEach((text,index)=>{
    const td=doc.createElement('td');td.textContent=text;
    td.style.cssText='display:table-cell!important;vertical-align:top;font-size:12px;line-height:1.45;'+(index===1||index===2?'text-align:center!important;':'');
    if(index===1)td.style.fontVariantNumeric='tabular-nums';
    tr.append(td);
   });
   anchor.before(tr);
  });
  row(es?'Precio completo del trabajo de roofing':'Complete roofing job price',combined.price);
  roofIndexes.forEach(i=>copy[i]?.remove());
 }
 function profilesFor(model){
  const section=(role,kind,span,pitch)=>{
   const run=kind==='gable'?span/2:span;
   return {role,kind,span,run,pitch,rise:run*pitch/12};
  };
  const connected=model.kind==='tee'||model.kind==='cross';
  const profiles=[section(connected?'main':'roof',model.kind==='flat'?'flat':model.kind==='shed'?'shed':'gable',model.mainWidth||model.width,model.pitch)];
  if(connected)profiles.push(section('wing','gable',model.footprints[1].w,model.branchPitch??model.pitch));
  return profiles;
 }
 function capturePlan(state,math=root.KN3XRoofMath){
  try{
   const measured=math.measureFacets(state);
   const area=measured.reduce((sum,f)=>sum+f.area,0);
   const layout=math.layoutPlan(state.visual?.blocks||[]);
   const measuredLayout=math.quoteLayout(layout,state.visual?.coverage);
   const expected=measuredLayout.parts.flatMap(({model})=>model.facets);
   const applied=state.facets.filter(f=>f.layout);
   const same=!state.visual?.layoutDirty&&!layout.overlaps.size&&expected.length&&expected.length===applied.length&&expected.every((f,i)=>['shape','length','width','topWidth','pitch','basis'].every(k=>String(f[k])===String(applied[i][k]))&&JSON.stringify(f.modelPoints||[])===JSON.stringify(applied[i].modelPoints||[]));
   if(same){
    const sections=layout.parts.map(({model,point,w,h,x,y,block},i)=>({w,h,x,y,level:math.levelOf(block),eave:Number(block.eave)||0,pitch:model.pitch,area:measuredLayout.parts[i].model.area,profiles:profilesFor(model),facePitches:model.facets.map(f=>Number(f.pitch)),...(model.branchPitch?{branchPitch:model.branchPitch}:{}),faces:model.facets.map(f=>f.plan.map(point)),...(model.valleys?{valleys:model.valleys.map(line=>line.map(point))}:{})}));
    const mode=state.visual?.viewMode==='perspective'?'perspective':'isometric',angle=Number.isFinite(Number(state.visual?.viewAngle))?Number(state.visual.viewAngle):45;
    const view=math.isometricRoof(layout,angle,mode,state.visual?.viewElevation,true,state.visual.markers||[]),roofView=view?{mode,maxRise:view.maxRise,faces:view.faces.map(f=>({shade:f.shade,points:f.points.map(p=>p.slice(0,2))})),valleys:view.valleys.map(l=>l.map(p=>p.slice(0,2))),objects:(view.objects||[]).map(o=>({color:o.color,points:o.points.map(p=>p.slice(0,2))})),dimensions:view.dimensions||[]}:null;
    return {mode:'layout',area,sections,coverage:layout.stacked.length?state.visual.coverage:'',roofView,notes:math.planAnnotations?.(layout),annotations:state.visual.annotations||[],marks:(state.visual.markers||[]).map(({kind,x,y,w,h,flip,level})=>({kind,x,y,w,h,level:level==='2'?'2':'1',...(['wall','valley'].includes(kind)?{flip:flip===true}:{})}))};
   }
   const image=measured.filter(f=>f.points?.length);
   if(image.length&&state.scale?.points?.length===2){
    const [a,b]=state.scale.points;
    const ft=Number(state.scale.feet)/Math.hypot((b[0]-a[0])*state.imageWidth,(b[1]-a[1])*state.imageHeight);
    return {mode:'image',area,sections:image.map(f=>({pitch:Number(f.pitch),area:f.area,faces:[f.points.map(([x,y])=>[x*state.imageWidth*ft,y*state.imageHeight*ft])]})),marks:[]};
   }
   return {mode:'manual',area,sections:measured.map(f=>({w:Number(f.width),h:Number(f.length),top:Number(f.topWidth)||0,shape:f.shape||'rectangle',surface:f.basis==='surface',pitch:Number(f.pitch),area:f.area})),marks:[]};
  }catch{return null;}
 }
 function cleanPlan(p){
  const num=n=>typeof n==='number'&&Number.isFinite(n)&&Math.abs(n)<=1e8;
  if(!p||!['layout','image','manual'].includes(p.mode)||!num(p.area)||p.area<=0||!Array.isArray(p.sections))return null;
  const sections=p.sections.slice(0,100).flatMap(s=>{
   if(!s||!num(s.pitch)||!num(s.area))return [];
   if(p.mode==='manual')return [s.w,s.h,s.top].every(num)?[{w:s.w,h:s.h,top:s.top,pitch:s.pitch,area:s.area,shape:['triangle','trapezoid'].includes(s.shape)?s.shape:'rectangle',surface:s.surface===true}]:[];
   if(!Array.isArray(s.faces))return [];
   const faces=s.faces.slice(0,100).filter(f=>Array.isArray(f)&&f.length>=3&&f.length<=80&&f.every(q=>Array.isArray(q)&&q.length===2&&q.every(num))).map(f=>f.map(q=>q.slice()));
   const valleys=Array.isArray(s.valleys)?s.valleys.slice(0,80).filter(line=>Array.isArray(line)&&line.length===2&&line.every(p=>Array.isArray(p)&&p.length===2&&p.every(num))):[];
   const profiles=Array.isArray(s.profiles)?s.profiles.slice(0,2).flatMap(v=>v&&['roof','main','wing'].includes(v.role)&&['gable','shed','flat'].includes(v.kind)&&num(v.span)&&v.span>0&&num(v.pitch)&&v.pitch>=0&&v.pitch<=36?[profile(v)]:[]):[];
   function profile(v){const run=v.kind==='gable'?v.span/2:v.span;return {role:v.role,kind:v.kind,span:v.span,run,pitch:v.pitch,rise:run*v.pitch/12};}
   return faces.length?[{faces,level:s.level==='2'?'2':'1',eave:num(s.eave)?s.eave:0,pitch:s.pitch,area:s.area,...(profiles.length?{profiles}:{}),...(Array.isArray(s.facePitches)&&s.facePitches.length===faces.length&&s.facePitches.every(num)?{facePitches:s.facePitches}:{}),...(num(s.branchPitch)?{branchPitch:s.branchPitch}:{}),...(valleys.length?{valleys}:{}),...([s.x,s.y,s.w,s.h].every(num)?{x:s.x,y:s.y,w:s.w,h:s.h}:{})}]:[];
  });
  const marks=Array.isArray(p.marks)?p.marks.slice(0,30).flatMap(m=>m&&['duct','chimney','pipe','vent','decking','valley','wall'].includes(m.kind)&&[m.x,m.y,m.w,m.h].every(num)&&(['valley','wall'].includes(m.kind)?m.w>=0&&m.h>=0&&Math.hypot(m.w,m.h)>0:m.w>0&&m.h>0)?[{kind:m.kind,level:m.level==='2'?'2':'1',x:m.x,y:m.y,w:m.w,h:m.h,...(['valley','wall'].includes(m.kind)?{flip:m.flip===true}:{})}]:[]):[];
  const annotations=p.mode==='layout'&&Array.isArray(p.annotations)?p.annotations.slice(0,30).flatMap(n=>{
   if(!n||!num(n.x)||!num(n.y)||typeof n.text!=='string'||!n.text.trim())return [];
   return [{text:n.text.trim().slice(0,100),x:n.x,y:n.y,level:n.level==='2'?'2':'1'}];
  }):[];
  const rv=p.roofView,point=v=>Array.isArray(v)&&v.length===2&&v.every(num);
  const viewFaces=Array.isArray(rv?.faces)?rv.faces.slice(0,150).filter(f=>f&&num(f.shade)&&Array.isArray(f.points)&&f.points.length>=3&&f.points.length<=80&&f.points.every(point)).map(f=>({shade:Math.max(30,Math.min(75,f.shade)),points:f.points})):[];
  const viewDimensions=Array.isArray(rv?.dimensions)?rv.dimensions.slice(0,1200).filter(l=>l&&point(l.a)&&point(l.b)&&num(l.length)&&l.length>0&&['edge','ridge','hip','valley'].includes(l.kind)):[];
  const objects=Array.isArray(rv?.objects)?rv.objects.slice(0,1200).filter(o=>o&&/^#[0-9a-f]{6}$/i.test(o.color)&&Array.isArray(o.points)&&o.points.length>=2&&o.points.length<=80&&o.points.every(point)).map(o=>({color:o.color,points:o.points})):[];
  const roofView=viewFaces.length&&num(rv.maxRise)?{mode:rv.mode==='perspective'?'perspective':'isometric',maxRise:rv.maxRise,faces:viewFaces,valleys:Array.isArray(rv.valleys)?rv.valleys.slice(0,80).filter(l=>Array.isArray(l)&&l.length===2&&l.every(point)):[],objects,dimensions:viewDimensions}:null;
  const lines=Array.isArray(p.notes?.lines)?p.notes.lines.slice(0,1200).filter(l=>l&&point(l.a)&&point(l.b)&&num(l.length)&&l.length>0&&['edge','ridge','hip','valley'].includes(l.kind)&&Array.isArray(l.blocks)).map(l=>({a:l.a,b:l.b,length:l.length,kind:l.kind,blocks:l.blocks.filter(i=>Number.isInteger(i)&&i>=0&&i<sections.length)})):[];
  const slopes=Array.isArray(p.notes?.slopes)?p.notes.slopes.slice(0,150).filter(l=>l&&point(l.a)&&point(l.b)&&num(l.length)&&l.length>0&&num(l.pitch)&&Number.isInteger(l.block)&&l.block>=0&&l.block<sections.length&&Number.isInteger(l.face)&&l.face>=0).map(l=>({a:l.a,b:l.b,length:l.length,pitch:l.pitch,block:l.block,face:l.face})):[];
  const notes=lines.length?{lines,slopes}:null;
  return sections.length?{mode:p.mode,area:p.area,sections,marks,annotations,coverage:['full','exposed'].includes(p.coverage)?p.coverage:'',...(roofView?{roofView}:{}),...(notes?{notes}:{})}:null;
 }
 function sameLayoutGeometry(a,b){
  if(a?.mode!=='layout'||b?.mode!=='layout'||Math.abs(a.area-b.area)>1e-6||a.sections.length!==b.sections.length||a.coverage!==b.coverage||JSON.stringify(a.marks)!==JSON.stringify(b.marks))return false;
  return a.sections.every((s,i)=>{
   const next=b.sections[i];
   return ['x','y','w','h','pitch','area','level','eave'].every(k=>s[k]===next[k])&&JSON.stringify(s.faces)===JSON.stringify(next.faces)&&
     (!s.branchPitch||s.branchPitch===next.branchPitch)&&(!s.facePitches||JSON.stringify(s.facePitches)===JSON.stringify(next.facePitches));
  });
 }
 function appendPlan(pdf,saved,lang,site='',brand=null){
  const p=cleanPlan(saved);if(!p)return false;
  const es=lang==='es',t=(en,sp)=>es?sp:en,fmt=n=>n.toLocaleString(es?'es-US':'en-US',{maximumFractionDigits:2});
  const shift=brand?.client?40:brand?24:0;
  const heading=(title,note)=>{pdf.addPage();
   if(brand){
    pdf.setFont('helvetica','bold');pdf.setFontSize(9);pdf.setTextColor(80,94,111);pdf.text('KN3X PROJECT LLC',14,12);
    if(brand.folio)pdf.text(String(brand.folio).slice(0,35),201,12,{align:'right'});
    pdf.setDrawColor(174,183,195);pdf.setLineWidth(.25);pdf.line(14,15,201,15);
    if(brand.logo?.data&&brand.logo.ratio>0){const w=Math.min(43,14*brand.logo.ratio);pdf.addImage(brand.logo.data,'PNG',14,18,w,w/brand.logo.ratio);}
    pdf.setFont('helvetica','normal');pdf.setFontSize(8);
    const contacts=(brand.contacts||[]).slice(0,5).map(s=>String(s).trim()).filter(Boolean);
    for(let i=0;i<contacts.length;i+=3)pdf.text(contacts.slice(i,i+3).join('  |  '),65,23+i*2);
    if(brand.client){
     const field=(label,value,x,y,width,maxLines=2)=>{
      pdf.setFont('helvetica','bold');pdf.setFontSize(7);pdf.setTextColor(100,116,139);pdf.text(label,x,y);
      pdf.setFont('helvetica','normal');pdf.setTextColor(26,36,48);
      let size=9,lines=[];
      do{pdf.setFontSize(size);lines=pdf.splitTextToSize(String(value||''),width);if(lines.length<=maxLines||size<=6.5)break;size-=.5;}while(true);
      pdf.text(lines,x,y+3.5,{lineHeightFactor:1.15});
     };
     const customer=brand.client;
     field(t('CLIENT / PROJECT NAME','CLIENTE / PROYECTO'),customer.name,14,35,140);
     field(t('DATE','FECHA'),customer.date,160,35,41);
     field(t('EMAIL ADDRESS','CORREO ELECTRÓNICO'),customer.email,14,44,70);
     field(t('PHONE NUMBER','TELÉFONO'),customer.phone,87,44,39);
     field(t('JOB SITE ADDRESS','DIRECCIÓN DE OBRA'),site,130,44,70,3);
     pdf.setDrawColor(203,213,225);pdf.setLineWidth(.2);pdf.line(14,55.5,201,55.5);
    }
   }
   pdf.setFont('helvetica','bold');pdf.setFontSize(brand?.client?15:17);pdf.setTextColor(27,56,82);pdf.text(title,14,21+shift);pdf.setFont('helvetica','normal');pdf.setFontSize(9);pdf.text(note,14,28+shift);
   const address=String(site).trim().replace(/\s+/g,' ').slice(0,180);
   if(address&&!brand?.client)pdf.text(pdf.splitTextToSize(address,185).slice(0,2),14,33+shift);
  };
  const summary=t('Total measured roof surface: ','Superficie de techo medida: ')+fmt(p.area)+' ft²';
  const multi=new Set(p.sections.map(s=>s.level)).size>1;
  const profiles=p.mode==='layout'?p.sections.flatMap((s,i)=>(s.profiles||[]).map(profile=>({...profile,block:i+1,level:s.level,eave:s.eave}))):
   p.mode==='manual'?p.sections.flatMap((s,i)=>{
    const run=s.surface?s.h/Math.hypot(1,s.pitch/12):s.h;
    return run>0?[{block:i+1,role:'roof',kind:s.pitch===0?'flat':'shed',span:run,run,pitch:s.pitch,rise:run*s.pitch/12}]:[];
   }):[];
  const panelTop=(brand?.client?35:45)+shift,panelBottom=p.roofView?176:245,planX=14,planW=112,profileX=130,profileW=71;
  const illustrated=p.roofView?Math.min(profiles.length,profiles.length>4?1:2):profiles.length>4?2:profiles.length;
  const visibleProfiles=profiles.slice(0,illustrated),startY=panelTop+4,otherCount=profiles.length-illustrated,otherSpace=otherCount?Math.min(48,12+otherCount*5):0;
  const chartH=illustrated?Math.min(70,(panelBottom-startY-otherSpace-(illustrated-1)*3)/illustrated):0;
  const profileTop=startY+(otherCount?0:Math.max(0,(panelBottom-startY-illustrated*chartH-(illustrated-1)*3)/2));
  const planPoints=p.mode==='manual'?[]:p.sections.flatMap(s=>s.faces.flat());
  const bounds=planPoints.length?{x0:Math.min(...planPoints.map(v=>v[0])),x1:Math.max(...planPoints.map(v=>v[0])),y0:Math.min(...planPoints.map(v=>v[1])),y1:Math.max(...planPoints.map(v=>v[1]))}:null;
  const planTop=panelTop+10,planHeight=panelBottom-planTop-10;
  const annotationSpan=axis=>bounds?Math.max(...p.annotations.map(n=>Math.abs(2*n[axis]-bounds[axis+'0']-bounds[axis+'1'])),bounds[axis+'1']-bounds[axis+'0'],.01):1;
  const planScale=bounds?Math.min((planW-28)/annotationSpan('x'),(planHeight-14)/annotationSpan('y')):Infinity;
  const profileScale=illustrated?Math.min((profileW-19)/Math.max(...visibleProfiles.map(v=>v.span),.01),Math.max(1,chartH-28)/Math.max(...visibleProfiles.map(v=>v.rise),.01)):Infinity;
  const drawingScale=Math.min(planScale,profileScale);
  const headingText=(title,x,y)=>{pdf.setFont('helvetica','bold');pdf.setFontSize(10);pdf.setTextColor(27,56,82);pdf.text(title,x,y);};
  const profileName=v=>multi?'B'+v.block+' · '+t('Level','Nivel')+' '+v.level+' · '+t('Eave','Alero')+' '+fmt(v.eave)+' ft':(p.mode==='manual'?'F':'B')+v.block+' · '+(v.role==='main'?t('Main roof','Techo principal'):v.role==='wing'?t('Wing','Ala'):t('Roof section','Corte del techo'));
  function drawProfile(v,x,y,w,h){
   pdf.setFillColor(242,247,251);pdf.setDrawColor(187,203,216);pdf.setLineWidth(.22);pdf.roundedRect(x,y,w,h,2,2,'FD');
   headingText(profileName(v),x+3,y+5);
   pdf.setTextColor(27,56,82);pdf.setFontSize(8);pdf.text(fmt(v.pitch)+'/12 · '+fmt(Math.atan(v.pitch/12)*180/Math.PI)+'°',x+w-3,y+10,{align:'right'});
   const chartBottom=y+h-13,chartWidth=w-19,scale=drawingScale;
   const baseY=chartBottom-2;
   const left=x+4+(chartWidth-v.span*scale)/2,right=left+v.span*scale,peak=left+v.run*scale,top=baseY-v.rise*scale;
   pdf.setDrawColor(145,161,175);pdf.setLineWidth(.25);pdf.line(left,baseY,right,baseY);
   pdf.setDrawColor(44,129,184);pdf.setLineWidth(.8);
   if(v.kind==='flat')pdf.line(left,baseY,right,baseY);
   else{pdf.line(left,baseY,peak,top);if(v.kind==='gable')pdf.line(peak,top,right,baseY);}
   if(v.rise>0){
    pdf.setDrawColor(6,75,42);pdf.setLineWidth(.3);pdf.setLineDashPattern?.([1,1],0);pdf.line(peak,top,peak,baseY);pdf.setLineDashPattern?.([],0);
    pdf.line(peak-1.2,top,peak+1.2,top);pdf.line(peak-1.2,baseY,peak+1.2,baseY);
   }
   pdf.setDrawColor(6,75,42);pdf.setLineWidth(.22);pdf.line(left,baseY+3,right,baseY+3);pdf.line(left,baseY,left,baseY+4);pdf.line(right,baseY,right,baseY+4);
   pdf.setTextColor(49,72,95);pdf.setFont('helvetica','normal');pdf.setFontSize(7.5);
   pdf.text(t('Run','Recorrido')+' '+fmt(v.run)+' ft',x+3,y+h-5);
   pdf.text(t('Span','Ancho')+' '+fmt(v.span)+' ft',x+w-3,y+h-5,{align:'right'});
   pdf.setFont('helvetica','bold');pdf.setTextColor(6,75,42);pdf.setFontSize(8);
   pdf.text(t('Rise','Altura')+' '+fmt(v.rise)+' ft',x+w/2,y+h-1.7,{align:'center'});
  }
  heading(t('Roof plan & side section','Plano de techo y corte lateral'),p.notes?t('Orange: overall horizontal dimensions. Green: actual roof edge lengths (ft).','Naranja: cotas generales horizontales. Verde: longitudes reales de aristas (ft).'):bounds&&illustrated?t('Plan dimensions are horizontal projections (ft). Plan and sections share one scale.','Cotas en planta: proyección horizontal (ft). Planta y cortes a la misma escala.'):t('Dimensions in feet (ft). Pitch is rise per 12 horizontal inches.','Cotas en pies (ft). Pendiente: subida por cada 12 pulgadas horizontales.'));
  headingText(p.mode==='manual'?t('Measured roof faces','Faldones medidos'):t('Dimensioned top view','Planta acotada'),planX,panelTop);
  headingText(t('Side section & height','Corte lateral y altura'),profileX,panelTop);
  pdf.setDrawColor(203,213,225);pdf.setLineWidth(.2);pdf.line(128,panelTop+3,128,panelBottom);
  if(p.mode!=='manual'){
   const {x0,x1,y0,y1}=bounds,scale=drawingScale;
   const at=([x,y])=>[planX+planW/2+(x-(x0+x1)/2)*scale,planTop+planHeight/2+(y-(y0+y1)/2)*scale];
   const fills=[[219,237,247],[233,244,239],[246,234,218],[238,233,248]];
   p.sections.map((s,i)=>({s,i})).sort((a,b)=>Number(a.s.level)-Number(b.s.level)).forEach(({s,i})=>s.faces.forEach((f,j)=>{
    const poly=f.map(at);pdf.setFillColor(...fills[(i+j)%fills.length]);pdf.setDrawColor(53,90,120);pdf.setLineWidth(.22);
    pdf.lines(poly.slice(1).map((v,n)=>[v[0]-poly[n][0],v[1]-poly[n][1]]),poly[0][0],poly[0][1],[1,1],'FD',true);
   }));
   // Keep architectural annotations apart from roof geometry and from one another.
   const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t),dist=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
   const polygons=p.sections.flatMap(s=>s.faces.map(f=>f.map(at)));
   const geometry=polygons.flatMap(f=>f.map((a,i)=>[a,f[(i+1)%f.length]])),ink=[...geometry],occupied=[],arrows=[],dimInk=[],unplaced=[];
   const limits=[planX+1,panelTop+4,planX+planW-1,panelBottom-2];
   const font=6.5;
   const overlaps=(a,b)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1];
   function box(value,point,angle,size=font){
    pdf.setFont('helvetica','normal');pdf.setFontSize(size);
    const w=pdf.getTextWidth(value)/2+1.0,h=size*.3528/2+.9,rad=angle*Math.PI/180,cos=Math.cos(rad),sin=Math.sin(rad);
    const ex=Math.abs(cos)*w+Math.abs(sin)*h,ey=Math.abs(sin)*w+Math.abs(cos)*h;
    return {point,w,h,cos,sin,bounds:[point[0]-ex,point[1]-ey,point[0]+ex,point[1]+ey]};
   }
   function hits(a,b,rect){
    const local=([x,y])=>{const dx=x-rect.point[0],dy=y-rect.point[1];return [dx*rect.cos+dy*rect.sin,-dx*rect.sin+dy*rect.cos];};
    const first=local(a),last=local(b);let lo=0,hi=1;
    for(let k=0;k<2;k++){
     const half=k?rect.h:rect.w,d=last[k]-first[k];
     if(Math.abs(d)<1e-9){if(Math.abs(first[k])>half)return false;continue;}
     const t1=(-half-first[k])/d,t2=(half-first[k])/d;lo=Math.max(lo,Math.min(t1,t2));hi=Math.min(hi,Math.max(t1,t2));if(lo>hi)return false;
    }
    return true;
   }
   function clear(rect){
    const b=rect.bounds;
    return b[0]>=limits[0]&&b[1]>=limits[1]&&b[2]<=limits[2]&&b[3]<=limits[3]&&!occupied.some(r=>overlaps(b,r.bounds))&&!ink.some(([a,b])=>hits(a,b,rect));
   }
   function writeLabel(value,point,angle=0,size=font,color=[6,75,42]){
    const rect=box(value,point,angle,size);
    occupied.push(rect);pdf.setTextColor(...color);pdf.setFont('helvetica','normal');pdf.setFontSize(size);
    const rad=angle*Math.PI/180,d=[Math.cos(rad),Math.sin(rad)],normal=[-d[1],d[0]],half=pdf.getTextWidth(value)/2,baseline=size*.3528*.3;
    pdf.text(value,point[0]-d[0]*half+normal[0]*baseline,point[1]-d[1]*half+normal[1]*baseline,{angle:-angle});
   }
   function roofContains(point){
    return polygons.some(poly=>{
     let inside=false;
     for(let i=0,j=poly.length-1;i<poly.length;j=i++){
      const a=poly[i],b=poly[j];
      if((a[1]>point[1])!==(b[1]>point[1])&&point[0]<(b[0]-a[0])*(point[1]-a[1])/(b[1]-a[1])+a[0])inside=!inside;
     }
     return inside;
    });
   }
   function intersects(a,b,c,d){const cross=(p,q,r)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);return cross(a,b,c)*cross(a,b,d)<-1e-8&&cross(c,d,a)*cross(c,d,b)<-1e-8;}
   function parallelCrowding(a,b,c,d){const length=dist(a,b),ux=(b[0]-a[0])/length,uy=(b[1]-a[1])/length;const normal=p=>Math.abs((p[0]-a[0])*uy-(p[1]-a[1])*ux),along=p=>(p[0]-a[0])*ux+(p[1]-a[1])*uy;return normal(c)<2&&normal(d)<2&&Math.min(length,Math.max(along(c),along(d)))-Math.max(0,Math.min(along(c),along(d)))>1;}
   function measure(a,b,value,kind='edge',preferred=null){
    if(b[0]<a[0]-1e-7||(Math.abs(b[0]-a[0])<=1e-7&&b[1]<a[1]))[a,b]=[b,a];
    const length=dist(a,b);if(length<.1)return;
    const d=[(b[0]-a[0])/length,(b[1]-a[1])/length],n=[d[1],-d[0]],angle=Math.atan2(d[1],d[0])*180/Math.PI;
    const offsetPoint=(p,s)=>[p[0]+n[0]*s,p[1]+n[1]*s],mid=mix(a,b,.5),valueText=fmt(value)+' ft',color=kind==='overall'?[170,81,16]:[6,75,42];
    const outside=kind==='edge'&&roofContains(offsetPoint(mid,.25))!==roofContains(offsetPoint(mid,-.25))?(roofContains(offsetPoint(mid,.25))?-1:1):0;
    const offsets=preferred!=null?[preferred,preferred-Math.sign(preferred)*2,preferred-Math.sign(preferred)*4,preferred+Math.sign(preferred)*2]:outside?[3,5,7,9,11].map(v=>v*outside):[3,-3,5,-5,7,-7,9,-9,11,-11];
    let choice=null;
    for(const offset of offsets){
     const side=Math.sign(offset),first=offsetPoint(a,offset),last=offsetPoint(b,offset);
     if(occupied.some(rect=>hits(first,last,rect))||arrows.some(([a,b])=>intersects(first,last,a,b))||dimInk.some(([a,b])=>parallelCrowding(first,last,a,b)))continue;
     for(const along of [.5,.32,.68,.2,.8]){
      const point=offsetPoint(mix(a,b,along),offset+side*2.5),rect=box(valueText,point,angle);
      if(clear(rect)){choice={offset,point,first,last};break;}
     }
     if(choice)break;
    }
    if(choice){
     const {offset,point,first,last}=choice,side=Math.sign(offset);
     const extA=[offsetPoint(a,side*.45),offsetPoint(a,offset+side*.8)],extB=[offsetPoint(b,side*.45),offsetPoint(b,offset+side*.8)];
     pdf.setDrawColor(...color);pdf.setLineWidth(.18);
     for(const [u,v] of [extA,extB,[first,last]])pdf.line(...u,...v);
     for(const q of [first,last])pdf.line(q[0]-d[0]*.65-n[0]*.65,q[1]-d[1]*.65-n[1]*.65,q[0]+d[0]*.65+n[0]*.65,q[1]+d[1]*.65+n[1]*.65);
     ink.push(extA,extB,[first,last]);dimInk.push([first,last]);writeLabel(valueText,point,angle,font,color);return true;
    }
    // A leader preserves the measurement when a conventional parallel dimension cannot fit.
    for(const textAngle of [angle,0])for(const offset of [...offsets,14,-14,17,-17,21,-21,26,-26,32,-32])for(const along of [.5,.25,.75,.1,.9]){
     const from=mix(a,b,along),point=offsetPoint(from,offset),rect=box(valueText,point,textAngle);
     if(!clear(rect))continue;
     const dx=from[0]-point[0],dy=from[1]-point[1],lx=dx*rect.cos+dy*rect.sin,ly=-dx*rect.sin+dy*rect.cos;
     const x=Math.max(-rect.w,Math.min(rect.w,lx)),y=Math.max(-rect.h,Math.min(rect.h,ly)),to=[point[0]+x*rect.cos-y*rect.sin,point[1]+x*rect.sin+y*rect.cos];
     if(occupied.some(r=>hits(from,to,r))||arrows.some(([a,b])=>intersects(from,to,a,b)))continue;
     pdf.setDrawColor(...color);pdf.setLineWidth(.18);pdf.line(...from,...to);ink.push([from,to]);writeLabel(valueText,point,textAngle,font,color);return true;
    }
   }
   const edgeLines=p.notes?p.notes.lines:p.sections.flatMap(s=>s.faces.flatMap(face=>face.map((a,i)=>{const b=face[(i+1)%face.length];return {a,b,length:dist(a,b),kind:'edge'};})));
   const [left,top]=at([x0,y0]),[right,bottom]=at([x1,y1]),samePoint=(a,b)=>dist(a,b)<.001;
   const sameEdge=(a,b,c,d)=>(samePoint(a,c)&&samePoint(b,d))||(samePoint(a,d)&&samePoint(b,c));
   const totalTop=[[left,top],[right,top]],totalLeft=[[left,top],[left,bottom]];
   for(const l of edgeLines){
    const a=at(l.a),b=at(l.b);pdf.setDrawColor(...(l.kind==='valley'?[198,103,28]:[53,90,120]));pdf.setLineWidth(l.kind==='valley'?.45:.24);pdf.line(...a,...b);ink.push([a,b]);
   }
   for(const s of p.sections)for(const valley of s.valleys||[]){const a=at(valley[0]),b=at(valley[1]);pdf.setDrawColor(198,103,28);pdf.setLineWidth(.55);pdf.line(...a,...b);ink.push([a,b]);}
   // Reserve fall arrows before placing any dimension labels.
   const slopeLabels=[];
   for(const s of p.notes?.slopes||[]){
    const a=at(s.a),b=at(s.b),length=dist(a,b);if(length<5)continue;
    const d=[(b[0]-a[0])/length,(b[1]-a[1])/length],n=[-d[1],d[0]],first=mix(a,b,.18),last=mix(a,b,.82),head=Math.min(2.3,length*.17);
    const tip1=[last[0]-d[0]*head+n[0]*head*.45,last[1]-d[1]*head+n[1]*head*.45],tip2=[last[0]-d[0]*head-n[0]*head*.45,last[1]-d[1]*head-n[1]*head*.45];
    pdf.setDrawColor(197,0,137);pdf.setLineWidth(.38);pdf.setLineDashPattern?.([1.1,.8],0);pdf.line(...first,...last);pdf.setLineDashPattern?.([],0);pdf.line(...tip1,...last);pdf.line(...tip2,...last);
    ink.push([first,last],[tip1,last],[tip2,last]);arrows.push([first,last],[tip1,last],[tip2,last]);slopeLabels.push({s,a,b,n});
   }
   const markerLabels=[];
   p.marks.forEach((m,i)=>{
    if(m.x<x0||m.y<y0||m.x+m.w>x1||m.y+m.h>y1)return;
    const [x,y]=at([m.x,m.y]),w=m.w*scale,h=m.h*scale;pdf.setDrawColor(155,61,31);pdf.setFillColor(255,231,197);
    if(['valley','wall'].includes(m.kind)){if(m.kind==='wall')pdf.setDrawColor(175,115,0);const a=[x,y+(m.flip?h:0)],b=[x+w,y+(m.flip?0:h)];pdf.setLineWidth(.6);pdf.line(...a,...b);ink.push([a,b]);}
    else{pdf.rect(x,y,w,h,'FD');const corners=[[x,y],[x+w,y],[x+w,y+h],[x,y+h]];corners.forEach((a,i)=>ink.push([a,corners[(i+1)%4]]));}
    markerLabels.push({text:'P'+(i+1)+' · '+fmt(m.w)+' × '+fmt(m.h)+' ft',points:[[x+w/2,y-2],[x+w/2,y+h+2],[x+w/2,y-5]]});
   });
   for(const n of p.annotations){
    const size=8;
    pdf.setFont('helvetica','normal');pdf.setFontSize(size);
    const lines=pdf.splitTextToSize(n.text,Math.min(52,planW-8));
    const width=Math.max(...lines.map(line=>pdf.getTextWidth(line)))+3,height=lines.length*3.5+2;
    const [px,py]=at([n.x,n.y]);
    const x=Math.max(limits[0]+width/2,Math.min(limits[2]-width/2,px));
    const y=Math.max(limits[1]+height/2,Math.min(limits[3]-height/2,py));
    occupied.push({point:[x,y],w:width/2,h:height/2,cos:1,sin:0,bounds:[x-width/2,y-height/2,x+width/2,y+height/2]});
    pdf.setFillColor(255,255,255);pdf.rect(x-width/2,y-height/2,width,height,'F');
    pdf.setTextColor(23,50,75);
    lines.forEach((line,j)=>pdf.text(line,x,y-height/2+3.3+j*3.5,{align:'center'}));
   }
   // Overall dimensions are outside the perimeter. Suppress their identical edge dimensions.
   measure(...totalTop,x1-x0,'overall',10);
   measure(...totalLeft,y1-y0,'overall',-10);
   // Dimension actual roof edges once. Overall H dimensions describe the horizontal footprint.
   const unique=[],axis=(a,b)=>Math.abs(a[1]-b[1])<.001?'x':Math.abs(a[0]-b[0])<.001?'y':null;
   const interval=(a,b,k)=>{const n=k==='x'?0:1;return [Math.min(a[n],b[n]),Math.max(a[n],b[n])];};
   const sameInterval=(a,b)=>Math.abs(a[0]-b[0])<.001&&Math.abs(a[1]-b[1])<.001;
   const sortedEdges=[...edgeLines].sort((a,b)=>Math.min(a.a[0],a.b[0])-Math.min(b.a[0],b.b[0])||Math.min(a.a[1],a.b[1])-Math.min(b.a[1],b.b[1]));
   for(const l of sortedEdges){
    const a=at(l.a),b=at(l.b),length=l.length,projected=dist(l.a,l.b),direction=axis(a,b),range=direction?interval(a,b,direction):null;
    const overall=direction==='x'?interval(...totalTop,'x'):direction==='y'?interval(...totalLeft,'y'):null;
    if((l.kind==='edge'||l.kind==='ridge')&&overall&&sameInterval(range,overall)&&Math.abs(length-projected)<.001)continue;
    if(unique.some(v=>sameEdge(a,b,v.a,v.b)))continue;
    // Matching opposing perimeter segments of the same roof block locate the same
    // horizontal or vertical reference; retain the first dimension on the chain.
    if(l.kind==='edge'&&direction&&l.blocks?.length&&unique.some(v=>v.kind==='edge'&&axis(v.a,v.b)===direction&&JSON.stringify(v.blocks||[])===JSON.stringify(l.blocks)&&sameInterval(interval(v.a,v.b,direction),range)&&Math.abs(v.length-length)<.001))continue;
    unique.push({...l,a,b,length});
   }
   unique.sort((a,b)=>Number(a.kind==='edge')-Number(b.kind==='edge')||b.length-a.length);
   for(const {s,a,b,n} of slopeLabels){
    const faceName=(p.sections.length>1?'B'+(s.block+1)+' ':'')+'F'+(s.face+1),value=faceName+' · '+fmt(s.pitch)+'/12';
    let placed=false;
    for(const offset of [4,-4,6,-6,9,-9,12,-12,16,-16,20,-20,24,-24,30,-30]){
     if(placed)break;
     for(const along of [.5,.3,.7,.9,.1]){
      const mid=mix(a,b,along),point=[mid[0]+n[0]*offset,mid[1]+n[1]*offset],rect=box(value,point,0,font);
      if(!clear(rect))continue;
      const outside=!roofContains(point);
      if(outside||Math.abs(offset)>12){
       const to=[point[0]-Math.sign(point[0]-mid[0])*rect.w,point[1]];
       if(occupied.some(r=>hits(mid,to,r)))continue;
       pdf.setDrawColor(6,75,42);pdf.setLineWidth(.18);pdf.line(...mid,...to);ink.push([mid,to]);
      }
      writeLabel(value,point);placed=true;break;
     }
    }
    if(!placed)unplaced.push(value);
   }
   for(const l of unique){if(!measure(l.a,l.b,l.length,l.kind))unplaced.push((l.blocks||[]).map(i=>'B'+(i+1)).join('/')+' '+({edge:t('Edge','Borde'),ridge:t('Ridge','Cumbrera'),hip:t('Hip','Limatesa'),valley:t('Valley','Limahoya')}[l.kind]||'')+' · '+fmt(l.length)+' ft');}
   for(const m of markerLabels)for(const point of m.points){if(clear(box(m.text,point,0))){writeLabel(m.text,point);break;}}
   for(const value of unplaced){
    let placed=false;
    for(let y=limits[3]-2;y>=limits[1]+2&&!placed;y-=3.5)for(const x of [planX+planW/2,planX+planW*.28,planX+planW*.72]){
     const point=[x,y],rect=box(value,point,0,6);
     if(roofContains(point)||!clear(rect))continue;
     writeLabel(value,point,0,6);placed=true;break;
    }
   }
   if(!p.notes)p.sections.forEach((s,i)=>{const q=s.faces[0].map(at),center=q.reduce((a,v)=>[a[0]+v[0]/q.length,a[1]+v[1]/q.length],[0,0]),value=(p.mode==='layout'?'B':'F')+(i+1)+' · '+fmt(s.pitch)+'/12';if(clear(box(value,center,0)))writeLabel(value,center);});
  }else{
   const rowHeight=Math.min(8,(panelBottom-panelTop-12)/p.sections.length);
   for(const [i,s] of p.sections.entries()){
    const y=panelTop+9+i*rowHeight;pdf.setFont('helvetica','normal');pdf.setFontSize(Math.min(9,rowHeight*2.25));pdf.setTextColor(49,72,95);
    pdf.text('F'+(i+1)+' · '+fmt(s.w)+' × '+fmt(s.h)+' ft · '+fmt(s.pitch)+'/12 · '+fmt(s.area)+' ft²',planX,y);
   }
  }
  if(profiles.length){
   visibleProfiles.forEach((v,i)=>drawProfile(v,profileX,profileTop+i*(chartH+3),profileW,chartH));
   const remaining=profiles.slice(illustrated);
   if(remaining.length){
    const y=profileTop+illustrated*(chartH+3)+3,step=Math.min(5.5,(panelBottom-y-3)/remaining.length);
    pdf.setFont('helvetica','bold');pdf.setFontSize(7);pdf.setTextColor(27,56,82);pdf.text(t('Other sections · span / rise / pitch','Otros cortes · ancho / altura / pendiente'),profileX,y-2);
    remaining.forEach((v,i)=>{pdf.setFont('helvetica','normal');pdf.setFontSize(Math.min(7,step*2.3));pdf.text((p.mode==='manual'?'F':'B')+v.block+(v.role==='wing'?' · '+t('wing','ala'):'')+' · '+fmt(v.span)+' / '+fmt(v.rise)+' ft · '+fmt(v.pitch)+'/12',profileX,y+i*step+2);});
   }
  }else{
   pdf.setFont('helvetica','normal');pdf.setFontSize(9);pdf.setTextColor(49,72,95);
   pdf.text(pdf.splitTextToSize(t('A reliable side section requires the horizontal run and fall direction. Use the modeled roof to calculate the height.','Para calcular una altura fiable se necesita el recorrido horizontal y la dirección de caída. Utiliza el modelo del techo.'),profileW-4),profileX,panelTop+10);
  }
  if(p.roofView){
   const rv=p.roofView,points=[...rv.faces,...rv.objects].flatMap(f=>f.points),x0=Math.min(...points.map(v=>v[0])),x1=Math.max(...points.map(v=>v[0])),y0=Math.min(...points.map(v=>v[1])),y1=Math.max(...points.map(v=>v[1]));
   const hasDimensions=rv.dimensions?.length>0,viewTop=panelBottom+14,viewBottom=246,scale=Math.min((hasDimensions?155:175)/Math.max(x1-x0,.01),(viewBottom-viewTop-(hasDimensions?10:0))/Math.max(y1-y0,.01));
   pdf.setDrawColor(203,213,225);pdf.setLineWidth(.2);pdf.line(14,panelBottom+3,201,panelBottom+3);
   headingText(rv.mode==='perspective'?t('3D roof · perspective','Techo 3D · perspectiva'):t('3D roof · isometric','Techo 3D · isométrica'),14,panelBottom+10);
   const projected=([x,y])=>[107.5+(x-(x0+x1)/2)*scale,viewTop+(viewBottom-viewTop-(y1-y0)*scale)/2+(y-y0)*scale];
   for(const face of rv.faces){
    const q=face.points.map(projected),gray=Math.round(face.shade*2.55);
    pdf.setFillColor(Math.max(0,gray-22),gray,Math.min(255,gray+19));pdf.setDrawColor(43,63,84);pdf.setLineWidth(.22);
    pdf.lines(q.slice(1).map((v,i)=>[v[0]-q[i][0],v[1]-q[i][1]]),q[0][0],q[0][1],[1,1],'FD',true);
   }
   pdf.setDrawColor(205,102,28);pdf.setLineWidth(.45);for(const line of rv.valleys)pdf.line(...projected(line[0]),...projected(line[1]));
   for(const object of rv.objects){
    const points=object.points.map(projected);
    if(points.length===2){
     pdf.setDrawColor(object.color);pdf.setLineWidth(object.color==='#ff6247' ? .65 : .22);
     pdf.line(...points[0],...points[1]);
    }else{
     pdf.setFillColor(object.color);pdf.setDrawColor(43,63,84);pdf.setLineWidth(.15);
     pdf.lines(points.slice(1).map((p,i)=>[p[0]-points[i][0],p[1]-points[i][1]]),...points[0],[1,1],'FD',true);
    }
   }
   if(hasDimensions){
    const polygons=[...rv.faces,...rv.objects].map(face=>face.points.map(projected));
    const roofLines=polygons.flatMap(poly=>poly.map((a,i)=>[a,poly[(i+1)%poly.length]])),labels=[],dimLines=[];
    const distance=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
    function intersectsBox(a,b,box){
     let lo=0,hi=1;
     for(let i=0;i<2;i++){
      const d=b[i]-a[i];
      if(Math.abs(d)<1e-8){if(a[i]<box[i]||a[i]>box[i+2])return false;continue;}
      const p=(box[i]-a[i])/d,q=(box[i+2]-a[i])/d;
      lo=Math.max(lo,Math.min(p,q));hi=Math.min(hi,Math.max(p,q));if(lo>hi)return false;
     }
     return true;
    }
    const overlap=(a,b)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1];
    const inside=([x,y])=>polygons.some(poly=>{let hit=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])hit=!hit;}return hit;});
    pdf.setFont('helvetica','normal');pdf.setFontSize(7.5);pdf.setTextColor(49,72,95);pdf.text(t('Orange: perimeter · Green: internal (actual ft)','Naranja: perímetro · Verde: internas (ft reales)'),201,panelBottom+10,{align:'right'});
    const sorted=[...rv.dimensions].sort((a,b)=>Number(a.kind==='edge')-Number(b.kind==='edge')||b.length-a.length);
    for(const line of sorted){
     let a=projected(line.a),b=projected(line.b);if(b[0]<a[0])[a,b]=[b,a];
     const len=distance(a,b);if(len<5)continue;
     const d=[(b[0]-a[0])/len,(b[1]-a[1])/len],n=[d[1],-d[0]],middle=[(a[0]+b[0])/2,(a[1]+b[1])/2];
     const color=line.kind==='edge'?[170,81,16]:[6,75,42],value=fmt(line.length)+' ft';
     pdf.setFont('helvetica','normal');pdf.setFontSize(5.5);
     const half=pdf.getTextWidth(value)/2+.65,height=1.45;
     const shift=(p,s)=>[p[0]+n[0]*s,p[1]+n[1]*s];
     let chosen=null;
     const preferredSide=inside(shift(middle,.6))===inside(shift(middle,-.6))?0:inside(shift(middle,.6))?-1:1;
     const offsets=line.kind==='edge'&&preferredSide?[3,5,7,10,13,-3,-5,-7].map(n=>n*preferredSide):[3,-3,5,-5,7,-7,10,-10,13,-13];
     for(const offset of offsets){
      if(chosen)break;
      for(const along of [.5,.27,.73]){
       const point=shift([a[0]+(b[0]-a[0])*along,a[1]+(b[1]-a[1])*along],offset+Math.sign(offset)*2.4);
       const box=[point[0]-half,point[1]-height,point[0]+half,point[1]+height],first=shift(a,offset),last=shift(b,offset);
       if(box[0]<14||box[2]>201||box[1]<viewTop-2||box[3]>viewBottom+1||labels.some(label=>overlap(box,label))||[...roofLines,...dimLines].some(([u,v])=>intersectsBox(u,v,box))||labels.some(label=>intersectsBox(first,last,label)))continue;
       if(first[0]<14||last[0]>201||Math.min(first[1],last[1])<viewTop-2||Math.max(first[1],last[1])>viewBottom+1)continue;
       chosen={point,box,offset,first,last};break;
      }
     }
     if(!chosen)continue;
     const {point,box,offset,first,last}=chosen,side=Math.sign(offset);
     pdf.setDrawColor(...color);pdf.setLineWidth(.18);
     pdf.line(...shift(a,side*.4),...shift(a,offset+side*.7));pdf.line(...shift(b,side*.4),...shift(b,offset+side*.7));pdf.line(...first,...last);
     for(const endpoint of [first,last])pdf.line(endpoint[0]-.65*(d[0]+n[0]),endpoint[1]-.65*(d[1]+n[1]),endpoint[0]+.65*(d[0]+n[0]),endpoint[1]+.65*(d[1]+n[1]));
     // An opaque white label keeps dimensions legible on shaded roof surfaces.
     pdf.setFillColor(255,255,255);pdf.roundedRect(box[0],box[1],box[2]-box[0],box[3]-box[1],.5,.5,'F');
     pdf.setTextColor(...color);pdf.text(value,...point,{align:'center',baseline:'middle'});
     labels.push(box);dimLines.push([first,last]);
    }
   }
  }
  pdf.setFont('helvetica','bold');pdf.setFontSize(10);pdf.setTextColor(27,56,82);pdf.text(summary,14,253);
  pdf.setFont('helvetica','normal');pdf.setFontSize(8);pdf.text(p.mode==='manual'?t('Manual face measurements; site arrangement is not assumed.','Medidas manuales por faldón; no se presupone ubicación.'):p.notes?t('Plan: orange overall horizontal, green actual. Magenta arrows: fall. 3D: all lengths actual.','Planta: naranja horizontal, verde real. Flechas magenta: caída. 3D: longitudes reales.'):t('Green: plan dimensions. Magenta arrows: fall direction. Ratio: pitch. Orange: valleys.','Verde: cotas en planta. Flechas magenta: caída. Relación: pendiente. Naranja: limahoyas.'),14,260);
  return true;
 }
 function appendEstimatePlan(pdf,plan,lang,source,printedRoot){
  const img=printedRoot.querySelector('.estimate-company-banner img');
  let logo=null;
  if(img?.naturalWidth&&img.naturalHeight)try{
   const canvas=printedRoot.ownerDocument.createElement('canvas');
   canvas.width=Math.min(img.naturalWidth,480);canvas.height=Math.max(1,Math.round(canvas.width*img.naturalHeight/img.naturalWidth));
   canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);
   logo={data:canvas.toDataURL('image/png'),ratio:img.naturalWidth/img.naturalHeight};
  }catch{}
  const folio=source.querySelector('#inputEstNum')?.value||'';
  const contacts=[...source.querySelectorAll('.estimate-company-banner .pdf-contact-text')].map(el=>el.textContent.trim());
  const value=id=>source.querySelector('#'+id)?.value||'';
  const date=value('fechaActual');
  const client={name:value('inputClientName'),email:value('inputClientEmail'),phone:value('inputPhone'),date:date?date.split('-').reverse().join('/'):''};
  return appendPlan(pdf,plan,lang,value('inputAddress'),{logo,folio,contacts,client});
 }
 const api={project,renderPdf,details,cleanDetails,capturePlan,cleanPlan,sameLayoutGeometry,appendPlan,appendEstimatePlan};root.KN3XRoofClient=api;if(typeof module==='object')module.exports=api;
})(typeof window==='object'?window:globalThis);
