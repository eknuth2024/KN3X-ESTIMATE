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
  const name=labels[aliases[key]||key]||['Specified roofing work','Trabajo de roofing especificado'];
  const unit=key==='tearoff'?'square-layer':String(x.unit||(key==='labor'?'square':''));
  return [{description_en:name[0],description_es:name[1],...displayMeasure(String(x.qty),unit,key==='labor')}];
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
  row(es?'Reemplazo completo de techo - alcance detallado':'Complete roof replacement - detailed scope');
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
   const expected=layout.parts.flatMap(({model})=>model.facets);
   const applied=state.facets.filter(f=>f.layout);
   const same=!state.visual?.layoutDirty&&!layout.overlaps.size&&expected.length&&expected.length===applied.length&&expected.every((f,i)=>['shape','length','width','topWidth','pitch','basis'].every(k=>String(f[k])===String(applied[i][k]))&&JSON.stringify(f.modelPoints||[])===JSON.stringify(applied[i].modelPoints||[]));
   if(same){
    const sections=layout.parts.map(({model,point,w,h,x,y})=>({w,h,x,y,pitch:model.pitch,area:model.area,profiles:profilesFor(model),facePitches:model.facets.map(f=>Number(f.pitch)),...(model.branchPitch?{branchPitch:model.branchPitch}:{}),faces:model.facets.map(f=>f.plan.map(point)),...(model.valleys?{valleys:model.valleys.map(line=>line.map(point))}:{})}));
    const mode=state.visual?.viewMode==='perspective'?'perspective':'isometric',angle=Number.isFinite(Number(state.visual?.viewAngle))?Number(state.visual.viewAngle):45;
    const view=math.isometricRoof(layout,angle,mode,state.visual?.viewElevation),roofView=view?{mode,maxRise:view.maxRise,faces:view.faces.map(f=>({shade:f.shade,points:f.points.map(p=>p.slice(0,2))})),valleys:view.valleys.map(l=>l.map(p=>p.slice(0,2)))}:null;
    return {mode:'layout',area,sections,roofView,notes:math.planAnnotations?.(layout),marks:(state.visual.markers||[]).map(({kind,x,y,w,h,flip})=>({kind,x,y,w,h,...(kind==='valley'?{flip:flip===true}:{})}))};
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
   return faces.length?[{faces,pitch:s.pitch,area:s.area,...(profiles.length?{profiles}:{}),...(Array.isArray(s.facePitches)&&s.facePitches.length===faces.length&&s.facePitches.every(num)?{facePitches:s.facePitches}:{}),...(num(s.branchPitch)?{branchPitch:s.branchPitch}:{}),...(valleys.length?{valleys}:{}),...([s.x,s.y,s.w,s.h].every(num)?{x:s.x,y:s.y,w:s.w,h:s.h}:{})}]:[];
  });
  const marks=Array.isArray(p.marks)?p.marks.slice(0,30).flatMap(m=>m&&['duct','chimney','pipe','vent','decking','valley'].includes(m.kind)&&[m.x,m.y,m.w,m.h].every(num)&&(m.kind==='valley'?m.w>=0&&m.h>=0&&Math.hypot(m.w,m.h)>0:m.w>0&&m.h>0)?[{kind:m.kind,x:m.x,y:m.y,w:m.w,h:m.h,...(m.kind==='valley'?{flip:m.flip===true}:{})}]:[]):[];
  const rv=p.roofView,point=v=>Array.isArray(v)&&v.length===2&&v.every(num);
  const viewFaces=Array.isArray(rv?.faces)?rv.faces.slice(0,150).filter(f=>f&&num(f.shade)&&Array.isArray(f.points)&&f.points.length>=3&&f.points.length<=80&&f.points.every(point)).map(f=>({shade:Math.max(30,Math.min(75,f.shade)),points:f.points})):[];
  const roofView=viewFaces.length&&num(rv.maxRise)?{mode:rv.mode==='perspective'?'perspective':'isometric',maxRise:rv.maxRise,faces:viewFaces,valleys:Array.isArray(rv.valleys)?rv.valleys.slice(0,80).filter(l=>Array.isArray(l)&&l.length===2&&l.every(point)):[]}:null;
  const lines=Array.isArray(p.notes?.lines)?p.notes.lines.slice(0,1200).filter(l=>l&&point(l.a)&&point(l.b)&&num(l.length)&&l.length>0&&['edge','ridge','hip','valley'].includes(l.kind)&&Array.isArray(l.blocks)).map(l=>({a:l.a,b:l.b,length:l.length,kind:l.kind,blocks:l.blocks.filter(i=>Number.isInteger(i)&&i>=0&&i<sections.length)})):[];
  const slopes=Array.isArray(p.notes?.slopes)?p.notes.slopes.slice(0,150).filter(l=>l&&point(l.a)&&point(l.b)&&num(l.length)&&l.length>0&&num(l.pitch)&&Number.isInteger(l.block)&&l.block>=0&&l.block<sections.length&&Number.isInteger(l.face)&&l.face>=0).map(l=>({a:l.a,b:l.b,length:l.length,pitch:l.pitch,block:l.block,face:l.face})):[];
  const notes=lines.length?{lines,slopes}:null;
  return sections.length?{mode:p.mode,area:p.area,sections,marks,...(roofView?{roofView}:{}),...(notes?{notes}:{})}:null;
 }
 function sameLayoutGeometry(a,b){
  if(a?.mode!=='layout'||b?.mode!=='layout'||Math.abs(a.area-b.area)>1e-6||a.sections.length!==b.sections.length||JSON.stringify(a.marks)!==JSON.stringify(b.marks))return false;
  return a.sections.every((s,i)=>{
   const next=b.sections[i];
   return ['x','y','w','h','pitch','area'].every(k=>s[k]===next[k])&&JSON.stringify(s.faces)===JSON.stringify(next.faces)&&
     (!s.branchPitch||s.branchPitch===next.branchPitch)&&(!s.facePitches||JSON.stringify(s.facePitches)===JSON.stringify(next.facePitches));
  });
 }
 function appendPlan(pdf,saved,lang,site='',brand=null){
  const p=cleanPlan(saved);if(!p)return false;
  const es=lang==='es',t=(en,sp)=>es?sp:en,fmt=n=>n.toLocaleString(es?'es-US':'en-US',{maximumFractionDigits:2});
  const shift=brand?24:0;
  const heading=(title,note)=>{pdf.addPage();
   if(brand){
    pdf.setFont('helvetica','bold');pdf.setFontSize(9);pdf.setTextColor(80,94,111);pdf.text('KN3X PROJECT LLC',14,12);
    if(brand.folio)pdf.text(String(brand.folio).slice(0,35),201,12,{align:'right'});
    pdf.setDrawColor(174,183,195);pdf.setLineWidth(.25);pdf.line(14,15,201,15);
    if(brand.logo?.data&&brand.logo.ratio>0){const w=Math.min(43,14*brand.logo.ratio);pdf.addImage(brand.logo.data,'PNG',14,18,w,w/brand.logo.ratio);}
    pdf.setFont('helvetica','normal');pdf.setFontSize(8);
    const contacts=(brand.contacts||[]).slice(0,5).map(s=>String(s).trim()).filter(Boolean);
    for(let i=0;i<contacts.length;i+=3)pdf.text(contacts.slice(i,i+3).join('  |  '),65,23+i*2);
   }
   pdf.setFont('helvetica','bold');pdf.setFontSize(17);pdf.setTextColor(27,56,82);pdf.text(title,14,21+shift);pdf.setFont('helvetica','normal');pdf.setFontSize(9);pdf.text(note,14,28+shift);
   const address=String(site).trim().replace(/\s+/g,' ').slice(0,180);
   if(address)pdf.text(pdf.splitTextToSize(address,185).slice(0,2),14,33+shift);
  };
  const summary=t('Total measured roof surface: ','Superficie de techo medida: ')+fmt(p.area)+' ft²';
  const profiles=p.mode==='layout'?p.sections.flatMap((s,i)=>(s.profiles||[]).map(profile=>({...profile,block:i+1}))):[];
  function drawProfile(v,x,y,w,h){
   const title='B'+v.block+' · '+(v.role==='main'?t('Main roof','Techo principal'):v.role==='wing'?t('Wing','Ala'):t('Roof section','Corte del techo'));
   const angle=Math.atan(v.pitch/12)*180/Math.PI;
   pdf.setDrawColor(187,203,216);pdf.setFillColor(242,247,251);pdf.setLineWidth(.22);pdf.roundedRect(x,y,w,h,2,2,'FD');
   pdf.setTextColor(27,56,82);pdf.setFont('helvetica','bold');pdf.setFontSize(9);pdf.text(title,x+3,y+5);
   pdf.setFontSize(8);pdf.text(fmt(v.pitch)+'/12 · '+fmt(angle)+'°',x+w-3,y+5,{align:'right'});
   const chartWidth=w-32,baseY=y+h-13,chartTop=y+9,scale=Math.min(chartWidth/Math.max(v.span,.01),Math.max(1,baseY-chartTop)/Math.max(v.rise,.01));
   const left=x+4+(chartWidth-v.span*scale)/2,right=left+v.span*scale,peak=left+v.run*scale,top=baseY-v.rise*scale;
   pdf.setDrawColor(145,161,175);pdf.setLineWidth(.25);pdf.line(left,baseY,right,baseY);
   pdf.setDrawColor(44,129,184);pdf.setLineWidth(.75);
   if(v.kind==='flat')pdf.line(left,baseY,right,baseY);
   else{pdf.line(left,baseY,peak,top);if(v.kind==='gable')pdf.line(peak,top,right,baseY);}
   if(v.rise>0){pdf.setDrawColor(209,115,37);pdf.setLineWidth(.35);pdf.setLineDashPattern?.([1,1],0);pdf.line(peak,top,peak,baseY);pdf.setLineDashPattern?.([],0);}
   pdf.setDrawColor(209,115,37);pdf.setLineWidth(.25);pdf.line(left,baseY+2,peak,baseY+2);pdf.line(left,baseY, left,baseY+3);pdf.line(peak,baseY,peak,baseY+3);
   pdf.setTextColor(49,72,95);pdf.setFont('helvetica','normal');pdf.setFontSize(8);
   pdf.text(t('Run','Recorrido')+' '+fmt(v.run)+' ft',x+3,y+h-6);
   pdf.text(t('Span','Ancho')+' '+fmt(v.span)+' ft',x+w-3,y+h-6,{align:'right'});
   pdf.setFont('helvetica','bold');pdf.setTextColor(169,88,26);pdf.text(t('Rise','Altura')+' '+fmt(v.rise)+' ft',x+w/2,y+h-2.1,{align:'center'});
   const ratioW=Math.min(15,11/Math.max(v.pitch/12,.01)),ratioH=ratioW*v.pitch/12,rx=x+w-26,ry=baseY-2;
   pdf.setDrawColor(44,129,184);pdf.setLineWidth(.4);pdf.line(rx,ry,rx+ratioW,ry);pdf.line(rx+ratioW,ry,rx+ratioW,ry-ratioH);pdf.line(rx,ry,rx+ratioW,ry-ratioH);
   pdf.setTextColor(27,56,82);pdf.setFont('helvetica','normal');pdf.setFontSize(7);pdf.text('12 in',rx+ratioW/2,ry+3,{align:'center'});pdf.text(fmt(v.pitch)+' in',rx+ratioW+2,Math.max(y+11,ry-ratioH/2));
  }
  if(p.mode!=='manual'){
   heading(t('Roof measurement plan','Plano de medición del techo'),t('Top view. Dimensions shown in feet (ft).','Vista superior. Cotas en pies (ft).'));
   const pts=p.sections.flatMap(s=>s.faces.flat());
   const left=Math.min(...pts.map(q=>q[0])),right=Math.max(...pts.map(q=>q[0])),top=Math.min(...pts.map(q=>q[1])),bottom=Math.max(...pts.map(q=>q[1]));
   const compact=profiles.length>0&&p.roofView;
   const planLeft=compact?25:30,planTop=51+shift,planWidth=compact?82:153,maxHeight=p.roofView?88:132;
   const k=Math.min(planWidth/Math.max(right-left,.01),maxHeight/Math.max(bottom-top,.01));
   const at=([x,y])=>[planLeft+(x-left)*k,planTop+(y-top)*k];
   const dimension=(x1,y1,x2,y2,label)=>{
    pdf.setDrawColor(6,75,42);pdf.setLineWidth(.22);pdf.line(x1,y1,x2,y2);
    if(x1===x2){pdf.line(x1-1,y1,x1+4,y1);pdf.line(x2-1,y2,x2+4,y2);}else{pdf.line(x1,y1-1.5,x1,y1+9);pdf.line(x2,y2-1.5,x2,y2+9);}
    for(const [x,y] of [[x1,y1],[x2,y2]])pdf.line(x-1,y+1,x+1,y-1);
    pdf.setTextColor(6,75,42);pdf.setFontSize(9);
    if(x1===x2)pdf.text(label,x1-2,(y1+y2)/2,{align:'right'});else pdf.text(label,(x1+x2)/2,y1-2,{align:'center'});
   };
   const fills=[[219,237,247],[233,244,239],[246,234,218],[238,233,248]];
   p.sections.forEach((s,i)=>s.faces.forEach((f,j)=>{
    const q=f.map(at),rgb=fills[(i+j)%fills.length];pdf.setFillColor(...rgb);pdf.setDrawColor(53,90,120);pdf.setLineWidth(.28);
    pdf.lines(q.slice(1).map((v,n)=>[v[0]-q[n][0],v[1]-q[n][1]]),q[0][0],q[0][1],[1,1],'FD',true);
   }));
   p.sections.forEach(s=>{for(const valley of s.valleys||[]){const a=at(valley[0]),b=at(valley[1]);pdf.setDrawColor(205,102,28);pdf.setLineWidth(.65);pdf.line(...a,...b);}});
   p.sections.forEach((s,i)=>{
    const q=s.faces[0],c=at(s.w?[s.x+s.w/2,s.y+s.h/2]:q.reduce((a,v)=>[a[0]+v[0]/q.length,a[1]+v[1]/q.length],[0,0]));
    pdf.setTextColor(22,49,71);pdf.setFontSize(9);pdf.text((p.mode==='layout'?'B':'F')+(i+1),...c,{align:'center'});
   });
   p.marks.forEach((m,i)=>{if(m.x<left||m.y<top||m.x+m.w>right||m.y+m.h>bottom)return;const [x,y]=at([m.x,m.y]);pdf.setDrawColor(155,61,31);pdf.setFillColor(255,231,197);if(m.kind==='valley'){pdf.setLineWidth(.8);pdf.line(x,y+(m.flip?m.h*k:0),x+m.w*k,y+(m.flip?0:m.h*k));}else{if(m.kind==='decking')pdf.setFillColor(246,207,135);pdf.rect(x,y,m.w*k,m.h*k,'FD');}pdf.setTextColor(109,47,27);pdf.setFontSize(8);pdf.text('P'+(i+1),x+m.w*k+1,y-1);});
   dimension(planLeft,42+shift,planLeft+(right-left)*k,42+shift,fmt(right-left)+' ft');
   dimension(planLeft-4,planTop,planLeft-4,planTop+(bottom-top)*k,fmt(bottom-top)+' ft');
   if(compact)profiles.slice(0,2).forEach((v,i)=>drawProfile(v,112,44+shift+i*46,88,44));
   const planBottom=p.roofView?Math.max(planTop+(bottom-top)*k,compact?44+shift+Math.min(2,profiles.length)*46:0)+9:200+shift;
   pdf.setTextColor(31,54,74);pdf.setFontSize(11);pdf.text(summary,14,planBottom);
   pdf.setFontSize(9);pdf.text(t('Overall dimensions are projected horizontally. The detailed schedule follows.','Las cotas generales son horizontales. A continuación se detallan las medidas.'),14,planBottom+7);
   if(p.roofView){
    const rv=p.roofView,points=rv.faces.flatMap(f=>f.points),x0=Math.min(...points.map(p=>p[0])),x1=Math.max(...points.map(p=>p[0])),y0=Math.min(...points.map(p=>p[1])),y1=Math.max(...points.map(p=>p[1]));
    const topView=planBottom+19,available=Math.max(25,265-topView),scale=Math.min(172/Math.max(x1-x0,.01),available/Math.max(y1-y0,.01));
    pdf.setFont('helvetica','bold');pdf.setFontSize(11);pdf.setTextColor(31,54,74);pdf.text(rv.mode==='perspective'?t('3D roof · perspective','Techo 3D · perspectiva'):t('3D roof · isometric','Techo 3D · isométrica'),14,planBottom+15);
    const projected=([x,y])=>[105+(x-(x0+x1)/2)*scale,topView+(y-y0)*scale];
    for(const face of rv.faces){
     const p=face.points.map(projected),gray=Math.round(face.shade*2.55);
     pdf.setFillColor(Math.max(0,gray-22),gray,Math.min(255,gray+19));pdf.setDrawColor(43,63,84);pdf.setLineWidth(.22);
     pdf.lines(p.slice(1).map((v,i)=>[v[0]-p[i][0],v[1]-p[i][1]]),p[0][0],p[0][1],[1,1],'FD',true);
    }
    pdf.setDrawColor(205,102,28);pdf.setLineWidth(.45);for(const line of rv.valleys)pdf.line(...projected(line[0]),...projected(line[1]));
   }
  }
  if(p.mode==='layout'&&p.notes){
   heading(t('Dimensioned roof plan','Planta acotada del techo'),t('Green dimensions show actual measured lengths in ft. Dashed magenta arrows indicate roof fall.','Cotas verdes: longitudes reales en ft. Flechas magenta discontinuas: caída.'));
   const pts=p.sections.flatMap(s=>s.faces.flat()),x0=Math.min(...pts.map(p=>p[0])),x1=Math.max(...pts.map(p=>p[0])),y0=Math.min(...pts.map(p=>p[1])),y1=Math.max(...pts.map(p=>p[1]));
   const scale=Math.min(164/Math.max(x1-x0,.01),145/Math.max(y1-y0,.01));
   const at=([x,y])=>[105+(x-(x0+x1)/2)*scale,123+shift+(y-(y0+y1)/2)*scale];
   const fills=[[219,237,247],[233,244,239],[246,234,218],[238,233,248]];
   p.sections.forEach((s,i)=>s.faces.forEach((f,j)=>{
    const poly=f.map(at);pdf.setFillColor(...fills[(i+j)%fills.length]);pdf.setDrawColor(53,90,120);pdf.setLineWidth(.22);
    pdf.lines(poly.slice(1).map((v,n)=>[v[0]-poly[n][0],v[1]-poly[n][1]]),poly[0][0],poly[0][1],[1,1],'FD',true);
   }));
   const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t),label=(text,x,y,angle=0)=>{pdf.setTextColor(6,75,42);pdf.setFont('helvetica','normal');pdf.setFontSize(7);pdf.text(text,x,y,{align:'center',angle});};
   for(const l of p.notes.lines){
    const a=at(l.a),b=at(l.b),length=Math.hypot(b[0]-a[0],b[1]-a[1]);if(length<.01)continue;
    pdf.setDrawColor(...(l.kind==='valley'?[198,103,28]:[53,90,120]));pdf.setLineWidth(l.kind==='valley'?.45:.24);pdf.line(...a,...b);
    if(length>=5){
     let angle=Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI;if(angle>90)angle-=180;if(angle< -90)angle+=180;
     const rad=angle*Math.PI/180,d=[Math.cos(rad),Math.sin(rad)],n=[Math.sin(rad),-Math.cos(rad)],offset=2.8;
     const shift=(p,s)=>[p[0]+n[0]*s,p[1]+n[1]*s],first=shift(a,offset),last=shift(b,offset);
     pdf.setDrawColor(6,75,42);pdf.setLineWidth(.2);pdf.line(...shift(a,.5),...shift(a,offset+1));pdf.line(...shift(b,.5),...shift(b,offset+1));pdf.line(...first,...last);
     for(const p of [first,last])pdf.line(p[0]-d[0]*.8-n[0]*.8,p[1]-d[1]*.8-n[1]*.8,p[0]+d[0]*.8+n[0]*.8,p[1]+d[1]*.8+n[1]*.8);
     const pos=shift(mix(a,b,.5),offset+1);label(fmt(l.length)+' ft',pos[0],pos[1],-angle);
    }
   }
   for(const s of p.notes.slopes){
    const a=at(s.a),b=at(s.b),length=Math.hypot(b[0]-a[0],b[1]-a[1]);if(length<5)continue;
    const d=[(b[0]-a[0])/length,(b[1]-a[1])/length],n=[-d[1],d[0]],start=mix(a,b,.18),end=mix(a,b,.82),head=Math.min(2.6,length*.17);
    pdf.setDrawColor(197,0,137);pdf.setLineWidth(.45);pdf.setLineDashPattern?.([1.1,.8],0);pdf.line(...start,...end);pdf.setLineDashPattern?.([],0);
    pdf.line(end[0]-d[0]*head+n[0]*head*.45,end[1]-d[1]*head+n[1]*head*.45,...end);pdf.line(end[0]-d[0]*head-n[0]*head*.45,end[1]-d[1]*head-n[1]*head*.45,...end);
    const mid=mix(a,b,.5),sign=n[0]<0?-1:1,side=[mid[0]+n[0]*5*sign,mid[1]+n[1]*5*sign];
    label('B'+(s.block+1)+' F'+(s.face+1)+' · '+fmt(s.pitch)+'/12',side[0],side[1]);label(fmt(s.length)+' ft',side[0],side[1]+3.4);
   }
   pdf.setFontSize(9);pdf.setTextColor(27,56,82);pdf.text(summary,14,215+shift);pdf.text(t('Green: dimension lines. Magenta: fall direction. Orange: valleys.','Verde: cotas. Magenta: dirección de caída. Naranja: limahoyas.'),14,222+shift);
  }
  const remaining=profiles.slice(p.roofView?2:0);
  for(let i=0;i<remaining.length;i+=6){
   heading(t('Roof side views & pitch','Cortes laterales y pendientes'),t('Horizontal run, roof span and rise above the eaves.','Recorrido horizontal, ancho y altura sobre los aleros.'));
   remaining.slice(i,i+6).forEach((v,j)=>drawProfile(v,14+(j%2)*94,46+shift+Math.floor(j/2)*60,90,55));
  }
  const rows=[];
  p.sections.forEach((s,i)=>{
   const id=(p.mode==='layout'?'B':'F')+(i+1),measures=s.w!=null?` · ${fmt(s.w)} × ${fmt(s.h)} ft`:'';
   rows.push(`${id}${measures} · ${t('Pitch','Pendiente')} ${fmt(s.pitch)}/12${s.branchPitch?' + '+fmt(s.branchPitch)+'/12':''} · ${fmt(s.area)} ft²${s.surface?t(' · measured on slope',' · sobre pendiente'):''}`);
   if(s.shape==='trapezoid')rows.push('    '+t('Second parallel edge: ','Segundo borde paralelo: ')+fmt(s.top)+' ft');
   if(s.faces)s.faces.forEach((f,j)=>{
    const lengths=f.map((q,n)=>{const a=f[(n+1)%f.length];return fmt(Math.hypot(q[0]-a[0],q[1]-a[1]));});
    for(let n=0;n<lengths.length;n+=8)rows.push(`    ${p.mode==='layout'?'F'+(j+1)+(s.facePitches?' · '+fmt(s.facePitches[j])+'/12':'')+' · ':''}${t('Plan edges','Bordes en planta')} ${n+1}–${Math.min(n+8,lengths.length)}: ${lengths.slice(n,n+8).join(' / ')} ft`);
   });
  });
  if(p.notes){
   const kindNames={edge:t('Edge','Borde'),ridge:t('Ridge','Cumbrera'),hip:t('Hip','Limatesa'),valley:t('Valley','Limahoya')};
   for(const l of p.notes.lines)rows.push(l.blocks.map(i=>'B'+(i+1)).join(' / ')+' · '+kindNames[l.kind]+' · '+fmt(l.length)+' ft');
   for(const s of p.notes.slopes)rows.push('B'+(s.block+1)+' F'+(s.face+1)+' · '+t('Fall line','Línea de caída')+' · '+fmt(s.pitch)+'/12 · '+fmt(s.length)+' ft');
  }
  p.marks.forEach((m,i)=>rows.push('P'+(i+1)+' · '+({duct:t('Duct / roof vent','Ducto / ventilación'),chimney:t('Chimney','Chimenea'),pipe:t('Pipe boot','Sello de tubería'),vent:t('Roof vent','Ventilación'),decking:t('Decking repair','Reemplazo de base'),valley:t('Valley','Limahoya')}[m.kind])+' · '+fmt(m.w)+' × '+fmt(m.h)+' ft'));
  for(let i=0;i<rows.length;i+=28){
   heading(t('Roof measurement details','Detalle de medidas del techo'),p.mode==='manual'?t('Individual faces. No site arrangement is assumed.','Caras individuales. No se representa su ubicación.'):summary);
   pdf.setFontSize(9);pdf.setTextColor(27,56,82);
   rows.slice(i,i+28).forEach((row,j)=>pdf.text(row,14,41+shift+j*7));
  }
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
  return appendPlan(pdf,plan,lang,source.querySelector('#inputAddress')?.value||'',{logo,folio,contacts});
 }
 const api={project,renderPdf,details,cleanDetails,capturePlan,cleanPlan,sameLayoutGeometry,appendPlan,appendEstimatePlan};root.KN3XRoofClient=api;if(typeof module==='object')module.exports=api;
})(typeof window==='object'?window:globalThis);
