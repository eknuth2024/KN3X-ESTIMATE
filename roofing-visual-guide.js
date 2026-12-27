/* Parametric roof sketches: geometric templates, not a survey or structural design. */
(function(){
 'use strict';
 const t=(en,es)=>document.documentElement.lang==='es'?es:en;
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const fmt=n=>Number(n).toLocaleString(document.documentElement.lang==='es'?'es-US':'en-US',{maximumFractionDigits:2});
 const defaults=()=>({level:'1',eave1:'0',eave2:'',coverage:'',planLevel:'both',kind:'gable',hipEnd:'right',basis:'house',length:'',width:'',branchWidth:'',branchDepth:'',branchOffset:'',branchPitch:'6',teeEqualRidge:'1',autoJoin:'1',pitch:'6',viewMode:'isometric',viewAngle:45,viewElevation:35.264389682754654,north:'0',south:'0',east:'0',west:'0',generatedAccessories:{},sequence:0,blocks:[],markers:[],annotations:[],layoutDirty:false,accessorySettingsVersion:2,barrierCourses:'1',barrierExtra:'',flashMarkers:true,flashExtra:'',valleyBarrier:false,fullDecking:false,disposalCapacity:'2000'});
 const colors=['#2286c8','#d97627','#24957d','#9567cb'];
 const shapes={gable:['Gable · 2 faces','Dos aguas · 2 caras'],three:['One hipped end · 3 faces','Tres aguas · 3 caras'],shed:['Shed · 1 face','Una agua · 1 cara'],hip:['Hip · 4 faces','Cuatro aguas · 4 caras'],flat:['Flat · 1 face','Plano · 1 cara'],tee:['T-shaped · connected wing','En T · ala conectada'],cross:['Cross-gable · connected roofs','Dos aguas cruzadas · unión']};
 function thumb(kind){
   if(kind==='cross')return '<svg viewBox="0 0 100 86" aria-hidden="true"><path class="roof-tee-thumb" d="M7 8H93V44H68V78H32V44H7Z"/><path d="M7 26H93M50 26V78" fill="none" stroke="#25658b" stroke-width="2"/><path class="roof-tee-valleys" d="M32 44L50 26L68 44" fill="none" stroke="#be681f" stroke-width="3"/></svg>';
   if(kind==='tee')return '<svg viewBox="0 0 100 86" aria-hidden="true"><path class="roof-tee-thumb" d="M7 8H93V44H68V78H32V44H7Z" fill="#b5def5" stroke="#25658b" stroke-width="2"/><path d="M7 26H93M50 26V60M32 78L50 60L68 78" fill="none" stroke="#25658b" stroke-width="2"/><path class="roof-tee-valleys" d="M32 44L50 26L68 44" fill="none" stroke="#be681f" stroke-width="3"/></svg>';
   const common='<rect x="12" y="14" width="76" height="48" rx="3" fill="#b5def5" stroke="#25658b" stroke-width="2"/>';
   const line=kind==='gable'?'<path d="M12 38H88"/>':kind==='hip'?'<path d="M12 14L36 38H64L88 14M12 62L36 38M64 38L88 62"/>':kind==='three'?'<path d="M12 38H64L88 14M64 38L88 62"/>':kind==='shed'?'<path d="M22 50L77 25M65 25H77V37"/>':'';
   return `<svg viewBox="0 0 100 76" aria-hidden="true">${common}<g fill="none" stroke="#25658b" stroke-width="3" stroke-linejoin="round">${line}</g></svg>`;
 }
 function measurement(key,basis='house',shape='rectangle'){
   const lines={
     length:'M13 30H71',width:'M42 11V49',north:'M42 4V14',south:'M42 46V56',
     west:'M4 30H15',east:'M69 30H80',image:'M15 44L68 15',
     faceRun:'M42 12V47',faceWidth:'M12 47H72',faceTop:'M30 12H54',
     pitch:'M42 12V47H12',surface:'M12 47L42 12',run:'M12 47H42'
   };
   if(!lines[key])return '';
   const section='<path d="M12 47L42 12L72 47M12 47H72"/>';
   const base=['pitch','surface','run'].includes(key)?section:key==='image'?'<path d="M10 49V11H74V49Z M10 49L22 28L39 42L58 20L74 36"/>':key.startsWith('face')?(shape==='triangle'?'<path d="M42 12L12 47H72Z"/>':shape==='trapezoid'?'<path d="M30 12H54L72 47H12Z"/>':'<path d="M12 12H72V47H12Z"/>'):'<rect x="4" y="4" width="76" height="52" rx="2"/><path d="M15 14H69V46H15Z" stroke-dasharray="3 2"/>';
   const line=key==='length'?(basis==='roof'?'M4 30H80':'M15 30H69'):key==='width'?(basis==='roof'?'M42 4V56':'M42 14V46'):lines[key];
   const points=/^M(\d+) (\d+)(?:H(\d+)|V(\d+)|L(\d+) (\d+))$/.exec(line);
   const dots=points?`<circle cx="${points[1]}" cy="${points[2]}" r="2.4"/><circle cx="${points[3]||points[5]||points[1]}" cy="${points[4]||points[6]||points[2]}" r="2.4"/>`:'';
   return `<svg class="roof-measure-diagram" data-measure-diagram="${key}" viewBox="0 0 84 60" aria-hidden="true"><g class="roof-measure-outline">${base}</g><path class="roof-measure-line" d="${line}"/><g class="roof-measure-points">${dots}</g>${key==='pitch'?'<text x="26" y="57" text-anchor="middle">12</text>':''}</svg>`;
 }
 function caption(title,key,basis,shape){
   const branchLines={branchWidth:'M29 53H55',branchDepth:'M72 30V53',branchOffset:'M4 33H29'};
   if(branchLines[key])return `<span class="roof-measure-caption"><span>${title}</span><svg class="roof-measure-diagram" data-measure-diagram="${key}" viewBox="0 0 84 60" aria-hidden="true"><path class="roof-measure-outline" d="M4 4H80V30H55V53H29V30H4Z"/><path class="roof-measure-line" d="${branchLines[key]}"/></svg></span>`;
   const diagram=measurement(key,basis,shape);
   return diagram?`<span class="roof-measure-caption"><span>${title}</span>${diagram}</span>`:title;
 }
 const edgeView='<path class="roof-part-plane" d="M96 9H240L186 69H42Z"/><path class="roof-part-outline" d="M96 9H240L186 69H42ZM68 40H212M101 40L111 29M154 40L164 29M199 40L209 29M42 69V82H186V69L240 9"/>';
 const accessories={
   starter:{
     view:edgeView+'<path class="roof-part-band" d="M52 59H195L186 69H42Z M96 9H110L62 59H52Z"/>',
     note:['First strip under the shingles. Add the low edges (eaves) and any sloped outer edges (rakes) where it will go.','Primera tira debajo de las tejas. Suma los bordes bajos (aleros) y los bordes laterales inclinados donde vaya la tira.']
   },
   drip:{
     view:edgeView+'<path class="roof-part-band" d="M42 69H186V76H42Z M186 69L240 9V16L186 76Z"/>',
     note:['Metal trim that folds over the outer edge. Add the eaves and sloped outer edges that will get metal trim.','Perfil metálico que dobla sobre el borde exterior. Suma los aleros y los bordes laterales inclinados que llevarán ese perfil.']
   },
   ridge:{
     view:()=>`<path class="roof-part-item" d="M16 60H104V77H16Z M104 60L144 40V57L104 77Z"/><path class="roof-part-plane" d="M16 60L56 40L98 24L144 40L104 60Z"/><path class="roof-part-outline" d="M16 60L56 40L98 24L144 40L104 60Z M16 60L58 43L98 24M58 43L104 60"/><path class="roof-part-mark" d="M58 43L98 24"/><path class="roof-ridge-hip" d="M58 43L104 60"/>
     <text class="roof-part-caption" x="77" y="14" text-anchor="middle">${t('Perspective','Perspectiva')}</text>
     <path class="roof-part-item" d="M172 59H248V77H172Z"/><path class="roof-part-plane" d="M167 59L210 33L253 59Z"/><path class="roof-part-outline" d="M167 59L210 33L253 59Z"/><circle class="roof-ridge-point" cx="210" cy="33" r="4"/>
     <text class="roof-part-caption" x="210" y="14" text-anchor="middle">${t('End view','Vista de frente')}</text>`,
     note:['Orange: ridge, the long peak where two slopes meet. Viewed from the end, it is the orange dot. Blue: a hip, the raised seam that runs down to an outside corner. Add their lengths.','Naranja: la cumbrera, la línea más alta donde se juntan dos faldones. Vista de frente se ve como un punto. Azul: una limatesa, la unión elevada que baja hacia una esquina exterior. Suma sus largos.']
   },
   valley:{
     view:'<path class="roof-part-plane" d="M30 10H223V51H169V81H98V51H30Z"/><path class="roof-part-outline" d="M30 10H223V51H169V81H98V51H30Z M30 29H223M134 29V81"/><path class="roof-part-mark" d="M98 51L134 29L169 51"/>',
     note:['The inside seam where two roof planes funnel water together. Add only those channels (valleys).','Unión hundida donde dos faldones juntan el agua. Suma solo esos canales interiores (limahoyas).']
   },
   flashing:{
     view:'<path class="roof-part-plane" d="M37 77L86 31H222L173 77Z"/><path class="roof-part-outline" d="M37 77L86 31H222L173 77Z"/><path class="roof-part-band" d="M88 58L119 37H164L173 49L143 65H100Z"/><path class="roof-part-item" d="M101 54V20L126 7H160V40L136 54Z M101 20H136L160 7M136 20V54"/>',
     note:['Pieces that seal the joint between the roof and an obstruction, such as a chimney or wall. Measure along the joint included in the quote.','Piezas que sellan la unión del techo con una chimenea o pared. Mide a lo largo de la unión que vayas a cotizar.']
   },
   barrier:{
     view:edgeView+'<path class="roof-part-band" d="M60 49H204L186 69H42Z"/><path class="roof-part-outline" stroke-dasharray="3 4" d="M52 59H195"/>',
     note:['Waterproof membrane under the shingles. Add the lengths of the runs to be covered, such as eaves or valleys.','Membrana impermeable bajo las tejas. Suma el largo de los tramos que vas a cubrir, como aleros o limahoyas.']
   }
 };
 const symbols={
   bundle:'<path class="roof-part-plane" d="M20 45L61 23H124L88 45Z M20 45H88V57H20Z M88 45L124 23V35L88 57Z"/><path class="roof-part-outline" d="M20 45L61 23H124V35L88 57H20ZM88 45V57M20 45H88L124 23 M40 37H101M56 28H116"/><path class="roof-part-mark" d="M57 24L91 43"/>',
   roll:'<path class="roof-part-plane" d="M18 61L48 30H116L83 61Z"/><path class="roof-part-outline" d="M18 61L48 30H116L83 61Z M116 30V45Q116 52 105 52"/><ellipse class="roof-part-item" cx="106" cy="30" rx="10" ry="12"/><path class="roof-part-mark" d="M25 61H77"/>',
   metal:'<path class="roof-part-plane" d="M18 62L55 23H117L82 62Z"/><path class="roof-part-outline" d="M18 62L55 23H117L82 62Z M32 62L69 23M58 62L95 23M76 62L111 23"/><path class="roof-part-mark" d="M25 67H76"/>',
   scrap:'<path class="roof-part-plane" d="M21 24H112V61H21Z"/><path class="roof-part-outline" d="M21 24H112V61H21Z M48 24V61M85 24V61"/><path class="roof-part-band" d="M85 24H112V61H102V45H85Z"/>',
   layers:'<path class="roof-part-plane" d="M17 49L60 29L118 47L77 67Z M17 36L60 16L118 34L77 54Z"/><path class="roof-part-outline" d="M17 49L60 29L118 47L77 67Z M17 36L60 16L118 34L77 54Z"/><path class="roof-part-mark" d="M84 56L112 43M84 43L112 30"/>',
   boot:'<path class="roof-part-plane" d="M17 63L47 33H118L88 63Z"/><path class="roof-part-outline" d="M17 63L47 33H118L88 63Z"/><ellipse class="roof-part-band" cx="69" cy="49" rx="23" ry="8"/><path class="roof-part-item" d="M61 48V19H77V48Q69 55 61 48Z"/><ellipse class="roof-part-item" cx="69" cy="19" rx="8" ry="4"/>',
   vent:'<path class="roof-part-plane" d="M17 63L47 33H118L88 63Z"/><path class="roof-part-outline" d="M17 63L47 33H118L88 63Z"/><path class="roof-part-band" d="M42 51L61 30H94L77 51Z"/><path class="roof-part-outline" d="M49 46H77M54 41H82M59 36H86"/>',
   decking:'<path class="roof-part-plane" d="M17 63L47 26H118L88 63Z"/><path class="roof-part-outline" d="M17 63L47 26H118L88 63Z M31 46H103 M49 63L79 26"/><path class="roof-part-band" d="M17 63L31 46H63L49 63Z"/>',
   truck:'<path class="roof-part-band" d="M18 28H78V56H18Z"/><path class="roof-part-item" d="M78 38H97L111 50V57H78Z"/><circle class="roof-part-item" cx="37" cy="58" r="8"/><circle class="roof-part-item" cx="93" cy="58" r="8"/><path class="roof-part-outline" d="M24 37H70M24 45H70"/>',
   trim:'<path class="roof-part-plane" d="M17 52L54 27H118L82 52V59H17Z"/><path class="roof-part-outline" d="M17 52L54 27H118L82 52V59H17Z"/><path class="roof-part-mark" d="M22 63H78"/>',
   overlap:'<path class="roof-part-plane" d="M14 42H77V58H14Z M56 31H118V47H56Z"/><path class="roof-part-outline" d="M14 42H77V58H14Z M56 31H118V47H56Z"/><path class="roof-part-band" d="M56 42H77V47H56Z"/><path class="roof-part-mark" d="M56 65H77"/>',
   fasteners:'<path class="roof-part-plane" d="M20 31H114V61H20Z"/><path class="roof-part-outline" d="M20 31H114V61H20Z"/><path class="roof-part-mark" d="M39 37V53M34 37H44 M66 37V53M61 37H71 M93 37V53M88 37H98"/>',
   box:'<path class="roof-part-plane" d="M25 27H103V62H25Z"/><path class="roof-part-outline" d="M25 27L39 17H117L103 27V62L117 52V17M25 27H103V62H25Z"/><path class="roof-part-mark" d="M44 44H86"/>',
   runs:'<path class="roof-part-plane" d="M25 18H108V63H25Z"/><path class="roof-part-mark" stroke-dasharray="18 4" d="M25 18H108V63H25Z"/>'
 };
 const otherGuides={
   shingleMaterial:['bundle','Choose shingles for a roof covered with overlapping shingles.','Elige shingles para un techo cubierto con tejas asfálticas superpuestas.'],
   metalMaterial:['metal','Choose metal for a roof made with panels.','Elige metal para un techo de paneles.'],
   waste:['scrap','Enter the extra percentage to allow for cuts and leftover pieces. Example: enter 10 for 10%.','Indica el porcentaje extra por cortes y sobrantes. Ejemplo: escribe 10 para un 10%.'],
   coverage:['bundle','Enter how many square feet one bundle covers, as printed on the package.','Escribe los pies cuadrados que cubre un paquete, según la etiqueta.'],
   metalCoverage:['metal','Enter the effective width of one panel in inches, after allowing for the side overlap.','Escribe el ancho útil de un panel en pulgadas, descontando el solape lateral.'],
   underlay:['roll','Enter the usable square feet covered by one roll after overlaps.','Escribe los pies cuadrados útiles de un rollo, descontando los solapes.'],
   layers:['layers','Count how many layers of existing roof covering will be removed.','Cuenta cuántas capas de la cubierta existente se van a retirar.'],
   boots:['boot','Count one seal for each pipe that passes through the roof and needs a new seal.','Cuenta un sello por cada tubería que atraviese el techo y necesite un sello nuevo.'],
   vents:['vent','Count individual roof vents. Measure a continuous ridge vent separately.','Cuenta cada ventilación individual. Mide por separado la ventilación continua de cumbrera.'],
   decking:['decking','Enter the area of wood sheathing to replace in square feet. Example: 4 ft × 8 ft = 32 ft².','Escribe el área de la base de madera que cambiarás, en pies cuadrados. Ejemplo: 4 ft × 8 ft = 32 ft².'],
   disposal:['truck','Enter the number of loads planned to haul away debris.','Escribe cuántas cargas de escombros planeas sacar.'],
   underlayWaste:['scrap','Enter extra percentage for underlayment only; leave blank to use the general percentage.','Indica el extra solo de membrana base; si lo dejas vacío, se usa el porcentaje general.'],
   trimWaste:['scrap','Enter extra percentage for accessories and fasteners.','Indica el porcentaje extra de accesorios y fijaciones.'],
   starterCoverage:['bundle','Enter the linear feet covered by one starter bundle.','Indica los pies lineales que cubre un paquete de arranque.'],
   ridgeCoverage:['bundle','Enter the linear feet covered by one hip and ridge bundle.','Indica los pies lineales que cubre un paquete de cumbrera y limatesa.'],
   dripLength:['trim','Measure one full metal piece from end to end, in feet.','Mide una pieza metálica completa de extremo a extremo, en pies.'],
   dripOverlap:['overlap','Enter how many inches one piece overlaps the next, as specified for the product.','Indica cuántas pulgadas se montan entre las dos piezas, según el producto.'],
   barrierCoverage:['roll','Enter the usable linear feet per roll of water barrier.','Indica los pies lineales útiles por rollo de barrera de agua.'],
   valleyCoverage:['roll','Enter the usable linear feet per roll of valley lining.','Indica los pies lineales útiles por rollo de revestimiento de valle.'],
   sheetCoverage:['decking','Enter the usable square feet of one sheet.','Indica los pies cuadrados útiles de una lámina.'],
   nailsPerSquare:['fasteners','Enter the number of nails specified per 100 square feet of roof.','Indica cuántos clavos especifica el producto por cada 100 pies cuadrados de techo.'],
   nailsPerBox:['box','Read the nail count on the box.','Lee la cantidad de clavos que trae la caja.'],
   screwsPerSqft:['fasteners','Enter the number of fasteners specified per square foot of roof.','Indica cuántas fijaciones especifica el producto por pie cuadrado de techo.'],
   screwsPerBox:['box','Read the fastener count on the box.','Lee la cantidad de fijaciones que trae la caja.'],
   dripRuns:['runs','Enter each separate edge length in feet. Separate the lengths with commas.','Escribe en pies la longitud de cada tramo por separado. Separa los largos con comas.']
 };
 function accessoryGuide(key){
   const item=accessories[key];
   if(item)return `<span class="roof-part-guide"><svg viewBox="0 0 260 90" aria-hidden="true">${typeof item.view==='function'?item.view():item.view}</svg><span>${t(...item.note)}</span></span>`;
   const guide=otherGuides[key];
   return guide?`<span class="roof-part-guide roof-part-guide-small"><svg viewBox="12 7 110 64" aria-hidden="true">${symbols[guide[0]]}</svg><span>${t(guide[1],guide[2])}</span></span>`:'';
 }
 const modelKeys=['level','kind','basis','hipEnd','length','width','branchWidth','branchDepth','branchOffset','branchPitch','teeEqualRidge','autoJoin','pitch','north','south','east','west'];
 const draftModel=b=>Object.fromEntries(modelKeys.map(key=>[key,b[key]]));
 const coord=n=>Math.max(-50000,Math.min(50000,n));
 function restoreBlocks(blocks){
   if(!Array.isArray(blocks))return [];
   return blocks.slice(0,20).flatMap(block=>{
     if(!block||!Number.isFinite(block.x)||!Number.isFinite(block.y))return [];
     const model=Object.fromEntries(modelKeys.map(key=>[key,String(block[key]??'').slice(0,32)]));
     model.level=block.level==='2'?'2':'1';
     model.eave=Number.isFinite(Number(block.eave))&&Number(block.eave)>=0&&Number(block.eave)<=500?Number(block.eave):0;
     if(model.kind==='tee')model.teeEqualRidge=block.teeEqualRidge==='1'?'1':'0';
     try{const m=KN3XRoofMath.createTemplate(model);if(m.length>2000||m.width>2000)return [];}catch{return [];}
     return [{...model,label:String(block.label??"").slice(0,24),x:coord(block.x),y:coord(block.y),turn:[0,1,2,3].includes(block.turn)?block.turn:0}];
   });
 }
 const markerNames={wall:['Wall flashing','Tapajuntas de muro'],duct:['Duct / roof vent','Ducto / ventilación'],chimney:['Chimney','Chimenea'],pipe:['Pipe boot','Sello de tubería'],vent:['Roof vent','Ventilación'],decking:['Decking repair','Reemplazo de base'],valley:['Valley line','Limahoya']};
 const toolIcons={
   move:'M12 2v20M2 12h20M8 6l4-4 4 4M8 18l4 4 4-4M6 8l-4 4 4 4M18 8l4 4-4 4',
   rotate:'M4 12a8 8 0 1 1 8 8M4 12V5m0 7h7',
   edit:'M3 16 16 3l5 5L8 21H3zM13 6l5 5M6 13l2 2m1-5 2 2',
   text:'M4 7V4h16v3M12 4v16m-4 0h8',
   remove:'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
   duct:'M3 9l6-5h12v11l-6 5H3zM3 9h12l6-5M15 9v11M6 12h6m-6 3h6m-6 3h6',
   chimney:'M5 8h14v13H5zM3 4h18v4H3zM5 12h14M5 16h14M10 8v4m4 0v4m-4 0v5',
   pipe:'M9 5v11c0 2 6 2 6 0V5M9 5a3 1.6 0 1 0 6 0 3 1.6 0 1 0-6 0M9 14l-4 1-3 5h16l4-6h-7',
   vent:'M2 17l5-10h15l-5 10zM2 17v3h15l5-10V7M8 10h10M6 14h10',
   decking:'M2 19 7 5h15l-5 14zM4.5 12h15M14.5 5l-5 14M7 5l10 14',
   valley:'M2 6h20v8h-5v7H7v-7H2zM2 10h20M7 14l5-4 5 4M12 10v11',
   wall:'M3 17 8 9h4M3 17h13l5-8h-3M12 13V4h6v7l-6 2zM5 20h13l4-7'
 };
 const toolButton=(action,title,label=title)=>{
   const mirror=action==='rotate',key=action==='rotate-left'?'rotate':action;
   return `<button type="button" data-layout-action="${action}" style="font-size:clamp(10px,2.5cqi,11px)!important;line-height:1.2!important;white-space:nowrap!important;overflow-wrap:normal!important;padding:5px 2px!important" title="${title}" aria-label="${title}" ${action==='move'?'aria-expanded="false"':isLine(action)?'aria-pressed="false"':''}><svg viewBox="0 0 24 24" aria-hidden="true"><path ${mirror?'transform="translate(24 0) scale(-1 1)"':''} d="${toolIcons[key]}"/></svg>${Object.hasOwn(markerNames,action)?`<span style="color:inherit!important;-webkit-text-fill-color:currentColor!important;font-size:inherit!important;line-height:inherit!important">${label}</span>`:label}</button>`;
 };
 const markerLabel=(m,i)=>m.label||(m.kind==='duct'?t('Duct','Ducto'):t(...markerNames[m.kind]))+' '+(i+1);
 const markerDimension=n=>Number.isFinite(n)&&n>0&&n<=100;
 const isLine=kind=>kind==='valley'||kind==='wall';
 const validMarker=(kind,w,h)=>isLine(kind)?[w,h].every(n=>Number.isFinite(n)&&n>=0&&n<=2000)&&Math.hypot(w,h)>0:markerDimension(w)&&markerDimension(h);
 function restoreMarkers(items){
   if(!Array.isArray(items))return [];
   return items.slice(0,30).flatMap(m=>m&&Object.hasOwn(markerNames,m.kind)&&validMarker(m.kind,m.w,m.h)&&Number.isFinite(m.x)&&Number.isFinite(m.y)?[{kind:m.kind,label:String(m.label??"").slice(0,24),level:m.level==='2'?'2':'1',w:m.w,h:m.h,x:coord(m.x),y:coord(m.y),...(isLine(m.kind)?{flip:m.flip===true}:{})}]:[]);
 }
 function restoreAnnotations(items){
   if(!Array.isArray(items))return [];
   return items.slice(0,30).flatMap(note=>{
     if(!note||typeof note.text!=='string'||!Number.isFinite(note.x)||!Number.isFinite(note.y))return [];
     const text=note.text.trim().slice(0,100);
     return text?[{text,x:coord(note.x),y:coord(note.y),level:note.level==='2'?'2':'1'}]:[];
   });
 }
 function render(host,state,callbacks){
   if(!host)return;
   state.visual={...defaults(),...(state.visual||{})};const b=state.visual;if(['tee','cross'].includes(b.kind))b.basis='roof';
   const field=(key,title)=>`<label>${caption(title,key,b.basis)}<input type="number" inputmode="decimal" min="0" step="any" data-model-field="${key}" value="${esc(b[key])}"></label>`;
   host.innerHTML=`<details class="roof-visual-guide"><summary>${t('Visual guide · how roof area works','Guía visual · cómo calcular el área del techo')}</summary>
    <div class="roof-guide-steps">
     <article>${thumb('flat')}<strong>1. ${t('Horizontal footprint','Huella horizontal')}</strong><p>${t('From wall dimensions, add each overhang. From an aerial image, trace the outer roof edge: overhangs are already included.','Con medidas de paredes, suma cada alero. En una imagen aérea, dibuja el borde exterior del techo: los aleros ya están incluidos.')}</p></article>
     <article><svg viewBox="0 0 100 76" aria-hidden="true"><path d="M10 60L50 22L90 60" fill="#b5def5" stroke="#25658b" stroke-width="3"/><path d="M50 22V60H10" fill="none" stroke="#e7832b" stroke-width="2" stroke-dasharray="4 3"/><text x="54" y="48" fill="currentColor" font-size="12">6/12</text></svg><strong>2. ${t('Actual sloped surface','Superficie inclinada real')}</strong><p>${t('Horizontal area × √(1 + (pitch/12)²). Apply it to each face separately. Already measured along the slope? Use Surface measurements; no second pitch factor.','Área horizontal × √(1 + (pendiente/12)²). Calcula cada cara por separado. ¿Mediste sobre la inclinación? Usa Medidas sobre pendiente, sin aplicar el factor otra vez.')}</p></article>
     <article><svg viewBox="0 0 100 76" aria-hidden="true"><rect x="14" y="20" width="55" height="42" rx="3" fill="#b5def5" stroke="#25658b" stroke-width="2"/><path d="M69 20H88V62H69" fill="#f6c18c" stroke="#d97627" stroke-width="2"/><text x="27" y="46" fill="#24415b" font-size="16">+ %</text></svg><strong>3. ${t('Material to order','Material a comprar')}</strong><p>${t('Add your waste allowance to materials, then round up by product coverage. 1 square = 100 SqFt. Labor and tear-off use actual area.','Suma desperdicio al material y redondea según la cobertura del producto. 1 square = 100 SqFt. Mano de obra y retiro usan área real.')}</p></article>
    </div>
    <p class="roof-guide-example">${t('Example: house 50 × 40 ft + 1 ft overhang on every side → 52 × 42 = 2,184 SqFt horizontal. At 6/12 → 2,441.79 SqFt actual. With 12% waste → 2,734.80 SqFt; at 33.33 SqFt/bundle → 83 bundles.','Ejemplo: casa de 50 × 40 ft + aleros de 1 ft en cada lado → 52 × 42 = 2,184 SqFt horizontales. Con 6/12 → 2,441.79 SqFt reales. Con 12% de desperdicio → 2,734.80 SqFt; a 33.33 SqFt/paquete → 83 paquetes.')}</p>
   </details>
   <details class="roof-template-builder" open><summary>${t('Roof library · build a measured model','Biblioteca de techos · crear un modelo con medidas')}</summary>
    <p>${t('Choose a simple shape, enter actual dimensions and preview its faces. This library does not know the dimensions of your house. For an L-shaped roof, garage or porch, add separate blocks and verify shared edges.','Elige una forma simple, introduce medidas reales y revisa sus caras. Esta biblioteca no conoce las medidas de tu casa. Para una casa en L, garaje o porche, agrega bloques separados y revisa los bordes compartidos.')}</p>
    <div class="roof-template-types">${Object.entries(shapes).map(([kind,name])=>`<button type="button" data-roof-model="${kind}" aria-pressed="${b.kind===kind}">${thumb(kind)}${t(...name)}</button>`).join('')}</div>
    <div class="roof-grid"><label>${t('Where are these dimensions measured?','¿De dónde vienen estas medidas?')}<select data-model-field="basis" ${['tee','cross'].includes(b.kind)?'disabled':''}><option value="house">${t('House walls · add overhangs','Paredes de la casa · sumar aleros')}</option><option value="roof">${t('Outer roof edges · overhangs included','Bordes exteriores del techo · aleros incluidos')}</option></select></label><p>${t('All model dimensions are horizontal, in feet (ft).','Todas las dimensiones del modelo son horizontales, en pies (ft).')}</p>${field('length',t('House / roof length (ft)','Largo de casa / techo (ft)'))}${field('width',t('House / roof width (ft)','Ancho de casa / techo (ft)'))}</div>
    <div class="roof-model-tee" ${['tee','cross'].includes(b.kind)?'':'hidden'}><p class="roof-connection-intro">${b.kind==='cross'?t('Perpendicular gable roofs. Enter outer dimensions; the two ridges may have different heights, with eaves at the same elevation.','Techos de dos aguas perpendiculares. Introduce medidas exteriores; las cumbreras pueden tener alturas distintas, con aleros a la misma cota.'):t('Main gable + hipped wing. Enter exterior roof dimensions, including eaves. Both ridges and eaves share the same elevation. The wing pitch adjusts automatically to its width.','Techo principal a dos aguas + ala de tres aguas. Introduce medidas exteriores, con aleros incluidos. Las dos cumbreras y los aleros quedan a la misma altura. La pendiente del ala se ajusta automáticamente a su ancho.')}</p><div class="roof-grid">${field('branchWidth',t('Wing width (ft)','Ancho del ala (ft)'))}${field('branchDepth',t('Wing extension beyond main eave (ft)','Extensión del ala desde el alero principal (ft)'))}${field('branchOffset',t('Wing offset from left edge (ft) · blank = centered','Distancia del ala desde el borde izquierdo (ft) · vacío = centrada'))}<div class="roof-branch-pitch" ${b.kind==='cross'?'':'hidden'}>${field('branchPitch',t('Wing pitch · rise / 12','Pendiente del ala · subida / 12'))}<label>${t('Or enter wing ridge rise (ft)','O introduce la altura de la cumbrera del ala (ft)')}<input type="number" min="0.01" step="any" inputmode="decimal" data-wing-rise value="${Number(b.branchWidth)>0?esc(Number(b.branchWidth)*Number(b.branchPitch)/24):''}"></label></div></div><p class="roof-connection-rule">${b.kind==='cross'?t('The wing ridge must meet the main roof at or below its ridge. Leave eaves on both sides.','La cumbrera del ala debe encontrarse con el techo principal a la altura de su cumbrera o por debajo. Deja aleros a ambos lados.'):t('The wing must fit along the main roof length. Its extension must be at least half its width, leaving eaves on both sides.','El ala debe caber a lo largo del techo principal. Su extensión debe ser al menos la mitad de su ancho y debe dejar aleros a ambos lados.')}</p></div>
    <div class="roof-overhangs" ${b.basis==='roof'?'hidden':''}><p>${t('Horizontal overhang on each side. Zero means no overhang. N/S extend width; E/W extend length.','Alero horizontal de cada lado. Cero significa sin alero. N/S amplían el ancho; E/O amplían el largo.')}</p><div class="roof-grid">${field('north',t('North / top overhang (ft)','Alero norte / arriba (ft)'))}${field('south',t('South / bottom overhang (ft)','Alero sur / abajo (ft)'))}${field('west',t('West / left overhang (ft)','Alero oeste / izquierda (ft)'))}${field('east',t('East / right overhang (ft)','Alero este / derecha (ft)'))}</div></div>
    <div class="roof-model-hip-end" ${b.kind==='three'?'':'hidden'}><label>${t('Hipped end in the top view','Lado del tercer faldón en la vista superior')}<select data-model-field="hipEnd"><option value="right">${t('Right','Derecha')}</option><option value="left">${t('Left','Izquierda')}</option></select></label></div>
    <div class="roof-model-pitch" ${b.kind==='flat'?'hidden':''}><div class="roof-grid">${field('pitch',t('Pitch · rise in inches per 12 in horizontal','Pendiente · pulgadas de subida por cada 12 in horizontales'))}<label>${t('Adjust pitch visually (rise / 12)','Ajustar pendiente (subida / 12)')}<input type="range" min="0.5" max="18" step="0.5" value="${esc(b.pitch)}" data-model-range aria-label="${t('Visual roof pitch','Pendiente visual del techo')}"></label></div><p>${t('Gable: equal slopes and centered ridge. Hip: rectangular footprint, equal slopes; ridge follows the longer side. Shed: slope runs across the width.','Dos aguas: pendientes iguales y cumbrera centrada. Cuatro aguas: huella rectangular y pendientes iguales; cumbrera en el lado largo. Una agua: inclinación a través del ancho.')}</p></div>
    <h4>${t('Roof preview','Vista previa del techo')}</h4>
    <div class="roof-model-preview" aria-live="polite"></div>
    <div class="roof-grid roof-level-settings">
      <label>${t('Roof level','Nivel del techo')}<select data-model-field="level">
       <option value="1">${t('Level 1 · Garage and entrance','Nivel 1 · Garaje y entrada')}</option>
       <option value="2">${t('Level 2 · Second floor','Nivel 2 · Segundo piso')}</option>
      </select></label>
      <label>${t('Eave height from ground (ft)','Altura del alero desde el suelo (ft)')}<input type="number" min="0" max="500" step="any" inputmode="decimal" data-eave-height value="${esc(b['eave'+b.level])}"></label>
    </div>
    <p data-level-info></p>
    <div class="roof-actions"><div class="roof-step-row"><button type="button" class="roof-primary roof-step" data-layout-action="add"><span class="roof-step-number">1</span><span>${t('Add block to drawing','Agregar bloque al plano')}</span></button></div><button type="button" data-layout-action="save" hidden>${t('Save changes to this block','Guardar cambios de este bloque')}</button></div>
    <h4>${t('Build your roof · top view','Arma tu techo · vista superior')}</h4>
    <p>${t('Drag blocks to move them. Rotate a wing and bring its open end to a compatible eave to connect the roofs.','Arrastra los bloques para moverlos. Gira el ala y acerca su extremo abierto a un alero compatible para unir los techos.')}</p>
    <p data-shed-help hidden>${t('For a diagonal joint, rotate one shed roof 90° and overlap the two outer corners. Use the same level. The moving block adjusts its pitch to match the fixed roof rise.','Para una unión diagonal, gira un techo de una agua 90° y superpone las esquinas exteriores. Usa el mismo nivel. La pendiente del bloque que mueves se ajusta para igualar la altura del techo fijo.')}</p>
    <label>${t('Plan view','Vista de planta')}<select data-plan-level>
      <option value="both">${t('Both levels','Ambos niveles')}</option>
      <option value="1">${t('Level 1 · Lower roof','Nivel 1 · Techo inferior')}</option>
      <option value="2">${t('Level 2 · Upper roof','Nivel 2 · Techo superior')}</option>
    </select></label>
    <label class="roof-notes-toggle"><input type="checkbox" data-roof-plan-notes ${b.showPlanNotes!==false?'checked':''}> ${t('Show roof dimensions and fall arrows','Mostrar cotas y flechas de caída')}</label>
    <div class="roof-drawing-tools">
      <div class="roof-layout-controls" hidden>
        <label>${t('Selection','Selección')}<select data-layout-select></select></label>
      </div>
      <div class="roof-tool-row" role="group" aria-label="${t('Edit drawing','Editar dibujo')}">
        ${toolButton('move',t('Move selection','Mover selección'),t('Move','Mover'))}
        ${toolButton('rotate-left',t('Rotate 90° left','Girar 90° a la izquierda'),t('90° left','90° izq.'))}
        ${toolButton('rotate',t('Rotate 90° right','Girar 90° a la derecha'),t('90° right','90° der.'))}
        ${toolButton('edit',t('Edit dimensions','Editar medidas'),t('Dimensions','Medidas'))}
        ${toolButton('text',t('Place text on plan','Colocar texto en el plano'),t('Text','Texto'))}
        ${toolButton('remove',t('Remove selection','Quitar selección'),t('Remove','Quitar'))}
      </div>
      <div class="roof-move-pad" hidden>
        <span>${t('Drag the selection or move it 1 ft per step.','Arrastra la selección o muévela 1 pie por paso.')}</span>
        ${[['left','←','Left','Izquierda'],['up','↑','Up','Arriba'],['down','↓','Down','Abajo'],['right','→','Right','Derecha']].map(([id,arrow,en,es])=>`<button type="button" data-layout-action="${id}" aria-label="${t(en,es)} · 1 ft">${arrow}</button>`).join('')}
      </div>
      <div class="roof-label-editor" hidden>
        <label>${t('Plan text','Texto del plano')}<input type="text" maxlength="100" data-drawing-label placeholder="${t('Location or note','Ubicación o leyenda')}"></label>
        <button type="button" data-layout-action="place-text">${t('Place','Colocar')}</button>
        <button type="button" data-layout-action="new-text" hidden>${t("New text","Nuevo texto")}</button>
        <button type="button" data-layout-action="cancel-text">${t('Cancel','Cancelar')}</button>
      </div>
      <div class="roof-tool-row roof-insert-tools" role="group" aria-label="${t('Insert roof details','Insertar elementos')}">
        ${['duct','chimney','pipe','vent','decking','valley','wall'].map(kind=>toolButton(kind,t(...markerNames[kind]),t(...({
          duct:['Duct','Ducto'],chimney:['Chimney','Chimenea'],pipe:['Pipe boot','Sello tubo'],vent:['Vent','Ventilación'],decking:['Decking','Base'],valley:['Valley','Limahoya'],wall:['Flashing','Tapajuntas']
        })[kind]))).join('')}
      </div>
      <div class="roof-marker-sizes">
        <label>${t('Width (ft)','Ancho (ft)')}<input type="number" min="0.01" max="100" step="any" inputmode="decimal" data-marker-width value="2"></label>
        <label>${t('Length (ft)','Largo (ft)')}<input type="number" min="0.01" max="100" step="any" inputmode="decimal" data-marker-height value="2"></label>
        <button type="button" data-layout-action="resize" hidden>${t('Save dimensions','Guardar medidas')}</button>
      </div>
      <p class="roof-tool-message" role="status"></p>
    </div>
    <svg class="roof-layout-stage" role="img" aria-label="${t('Roof blocks drawn to scale','Plano de bloques del techo a escala')}"></svg>
    <p class="roof-layout-status" role="status"></p>
    <button type="button" data-layout-action="fit-shed" hidden></button>
    <details class="roof-product-settings roof-plan-measurements"><summary>${t('Actual measured lengths','Longitudes reales medidas')}</summary><div data-roof-plan-dimensions></div></details>
    <details class="roof-product-settings"><summary>${t('Drawing tools help','Ayuda de las herramientas')}</summary>
      <p>${t('For wall flashing, select the lower roof and mark the two ends of the wall joint.','Para tapajuntas de muro, selecciona el techo inferior y marca los dos extremos del encuentro con el muro.')}</p>
      <p>${t('Place each object on the roof. Ducts count as roof vents, pipe markers count as seals, and decking patches measure replacement area. To draw a valley, select its button and tap its two endpoints on the plan.','Coloca cada pieza sobre el techo. Los ductos cuentan como ventilaciones, las tuberías como sellos y las zonas de base calculan área de reemplazo. Para dibujar una limahoya, selecciona su botón y toca sus dos extremos en el plano.')}</p>
    </details>
    <div class="roof-join-controls" hidden><label>${t('Join perpendicular roofs','Unir techos perpendiculares')}<select data-roof-join-select></select></label><button type="button" data-layout-action="join">${t('Create joined roof','Crear unión de techos')}</button><p class="roof-join-message" role="status"></p></div>

    <section class="roof-isometric-panel" hidden><div class="roof-isometric-heading"><h4>${t('3D roof view','Vista 3D del techo')}</h4><div class="roof-isometric-controls"><button type="button" data-roof-view="isometric" aria-pressed="${b.viewMode!=='perspective'}">${t('Isometric','Isométrica')}</button><button type="button" data-roof-view="perspective" aria-pressed="${b.viewMode==='perspective'}">${t('Perspective','Perspectiva')}</button><button type="button" data-roof3d-turn="-45" aria-label="${t('Rotate 3D view left','Girar vista 3D a la izquierda')}">↶ 45°</button><button type="button" data-roof3d-turn="45" aria-label="${t('Rotate 3D view right','Girar vista 3D a la derecha')}">↷ 45°</button><button type="button" data-roof3d-turn="reset">${t('Reset view','Restablecer vista')}</button></div></div><svg class="roof-isometric-stage" viewBox="0 0 560 320" tabindex="0" style="touch-action:none;cursor:grab;user-select:none;-webkit-user-select:none" role="img" aria-label="${t('Interactive 3D roof. Drag or use arrow keys to orbit.','Techo 3D interactivo. Arrastra o usa las flechas para girar.')}"></svg><p class="roof-isometric-status" role="status"></p></section>
    <div class="roof-level-review" hidden>
      <label>${t('Lower roof coverage under the upper roof','Cubierta inferior bajo el techo superior')}<select data-coverage-choice>
       <option value="">${t('Confirm coverage before calculating','Confirma la cobertura antes de calcular')}</option>
       <option value="full">${t('Cover the entire lower roof','Cubrir todo el techo inferior')}</option>
       <option value="exposed">${t('Cover only the exposed part','Cubrir solo la parte expuesta')}</option>
      </select></label>
      <p data-coverage-info></p>
    </div>
    <div class="roof-step-row"><button type="button" class="roof-primary roof-step" data-layout-action="apply" disabled><span class="roof-step-number">2</span><span>${t('Use drawing for quantities','Usar plano para calcular cantidades')}</span></button></div>
    <p class="roof-model-message" role="status"></p>
    <details class="roof-product-settings" data-layout-accessories open>
      <summary>${t('Calculate linear feet from the drawing','Calcular pies lineales desde el plano')}</summary>
      <p>${t('Starter, drip edge and ridge/hip lengths are filled when you apply the drawing. Shared edges are excluded from the outer perimeter; review actual joints. One membrane row is initially selected; change it to the required number, or 0 if excluded.','El arranque, el goteo y las cumbreras/limatesas se completan al aplicar el plano. Se excluyen bordes compartidos del perímetro exterior; revisa las uniones reales. Se propone una hilera de membrana en los aleros exteriores; ajústala a la cantidad requerida o usa 0 si no se incluye.')}</p>
      <div class="roof-grid">
        <label>${t('Ice & water rows along exposed eaves','Hileras de ice & water en aleros exteriores')}<input data-takeoff-field="barrierCourses" type="number" min="0" max="10" step="1" inputmode="numeric" value="${esc(b.barrierCourses)}"></label>
        <label>${t('Additional ice & water runs (LinFt)','Otros tramos de ice & water (LinFt)')}<input data-takeoff-field="barrierExtra" type="number" min="0" step="any" inputmode="decimal" value="${esc(b.barrierExtra)}"></label>
        <label>${t('Other flashing, e.g. walls (LinFt)','Otros tapajuntas, p. ej. muros (LinFt)')}<input data-takeoff-field="flashExtra" type="number" min="0" step="any" inputmode="decimal" value="${esc(b.flashExtra)}"></label>
      </div>
      <label class="roof-check"><input data-takeoff-flash type="checkbox" ${b.flashMarkers?'checked':''}><span>${t('Include full flashing perimeter of ducts and chimneys','Incluir todo el perímetro de ductos y chimeneas en tapajuntas')}</span></label>
      <label class="roof-check"><input data-takeoff-check="valleyBarrier" type="checkbox" ${b.valleyBarrier?'checked':''}><span>${t('Include marked valleys in ice & water (if not counted separately)','Incluir limahoyas trazadas en ice & water (si no se cotizan por separado)')}</span></label>
      <label class="roof-check"><input data-takeoff-check="fullDecking" type="checkbox" ${b.fullDecking?'checked':''}><span>${t('Replace all roof decking','Reemplazar toda la base del techo')}</span></label>
      <p>${t('Debris loads follow the demolition and capacity settings below. Verify capacity for the actual debris and vehicle. Omit joint flashing if already quoted separately.','Las cargas siguen los ajustes de demolición y capacidad de abajo. Confirma la capacidad para esos escombros y vehículo. Omite tapajuntas si ya se cotizan por separado.')}</p>
      <div class="roof-layout-accessory-result" role="status"></div>
      <button type="button" data-layout-action="accessories">${t('Fill accessory fields with these lengths','Llenar campos de accesorios con estas medidas')}</button>
      <p class="roof-layout-accessory-message" role="status"></p>
    </details>
    <p>${t('Trace any additional valley lines not already calculated by the connected T model. Review roof junctions and cutouts against the actual roof before quoting.','Traza las limahoyas adicionales que no estén calculadas por el modelo conectado en T. Antes de cotizar, verifica las uniones y recortes con el techo real.')}</p>
   </details>`;
   host.querySelector('[data-model-field=basis]').value=b.basis;
   host.querySelector('[data-model-field=hipEnd]').value=b.hipEnd;
   function planNotesSvg(notes,at,font,includeBlocks=false,selected=-1,limits=null,reserved=[],overall=null){
     const occupied=[...reserved],mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
     function box(point,values,angle,anchor='middle'){
       const width=Math.max(...values.map(s=>s.length))*.57*font+font*.35,height=values.length*font*1.14+font*.2;
       const radians=angle*Math.PI/180,w=Math.abs(Math.cos(radians))*width+Math.abs(Math.sin(radians))*height,h=Math.abs(Math.sin(radians))*width+Math.abs(Math.cos(radians))*height;
       const x=point[0]+(anchor==='start'?width/2:anchor==='end'?-width/2:0),y=point[1];
       return [x-w/2,y-h/2,x+w/2,y+h/2];
     }
     function place(candidates,values,angle=0,style='',onPlaced=null){
       for(const candidate of candidates){
         const {point,anchor='middle'}=candidate;
         const bounds=box(point,values,angle,anchor);
         if(limits&&(bounds[0]<limits[0]||bounds[1]<limits[1]||bounds[2]>limits[2]||bounds[3]>limits[3]))continue;
         if(occupied.some(b=>bounds[0]<b[2]&&bounds[2]>b[0]&&bounds[1]<b[3]&&bounds[3]>b[1]))continue;
         occupied.push(bounds);
         onPlaced?.(candidate);
         return values.map((value,i)=>{
           const y=point[1]+(i-(values.length-1)/2)*font*1.1;
           return `<text class="roof-note-text ${style}" x="${point[0]}" y="${y}" transform="rotate(${angle} ${point[0]} ${y})" text-anchor="${anchor}" dominant-baseline="central" style="font-size:${font}px!important">${esc(value)}</text>`;
         }).join('');
       }
       return '';
     }
     const slopeMarks=notes.slopes.map(s=>{
       const a=at(s.a),b=at(s.b),length=Math.hypot(b[0]-a[0],b[1]-a[1]);
       if(length<font*1.15)return '';
       const d=[(b[0]-a[0])/length,(b[1]-a[1])/length],n=[-d[1],d[0]],start=mix(a,b,.16),end=mix(a,b,.84),head=Math.min(font*.68,length*.2);
       const left=[end[0]-d[0]*head+n[0]*head*.42,end[1]-d[1]*head+n[1]*head*.42],right=[end[0]-d[0]*head-n[0]*head*.42,end[1]-d[1]*head-n[1]*head*.42];
       const face=(includeBlocks?'B'+(s.block+1)+'/':'')+'F'+(s.face+1)+' · '+fmt(s.pitch)+'/12',values=[face],candidates=[];
       for(const offset of [1,-1,1.9,-1.9,3,-3])for(const along of [.5,.32,.68]){
         const mid=mix(a,b,along),nx=n[0]*Math.sign(offset),anchor=nx>.45?'start':nx<-.45?'end':'middle';
         candidates.push({point:[mid[0]+n[0]*font*offset,mid[1]+n[1]*font*offset],anchor});
       }
       const text=place(candidates,values,0,'slope-note')||place(candidates,[fmt(s.pitch)+'/12'],0,'slope-note');
       const shaft=`x1="${start[0]}" y1="${start[1]}" x2="${end[0]}" y2="${end[1]}" stroke-dasharray="${font*.42} ${font*.3}"`,tip=`d="M${left.join(' ')}L${end.join(' ')}L${right.join(' ')}"`;
       return `<g class="roof-fall-note"><title>${esc(face+' · '+fmt(s.length)+' ft')}</title><line ${shaft} class="roof-fall-halo"/><path ${tip} class="roof-fall-halo"/><line ${shaft} class="roof-fall-line"/><path ${tip} class="roof-fall-head"/>${text}</g>`;
     }).join('');
     const dimensionLines=[],axis=l=>Math.abs(l.a[1]-l.b[1])<.001?'x':Math.abs(l.a[0]-l.b[0])<.001?'y':null;
     const interval=(l,k)=>{const n=k==='x'?0:1;return [Math.min(l.a[n],l.b[n]),Math.max(l.a[n],l.b[n])];};
     const equal=(a,b)=>Math.abs(a[0]-b[0])<.001&&Math.abs(a[1]-b[1])<.001;
     const sorted=notes.lines.filter(l=>selected<0||l.blocks.includes(selected)).sort((a,b)=>Math.min(a.a[0],a.b[0])-Math.min(b.a[0],b.b[0])||Math.min(a.a[1],a.b[1])-Math.min(b.a[1],b.b[1]));
     for(const l of sorted){
       const direction=axis(l),range=direction?interval(l,direction):null;
       if(overall&&direction&&(l.kind==='edge'||l.kind==='ridge')&&equal(range,direction==='x'?[0,overall.length]:[0,overall.width])&&Math.abs(l.length-Math.hypot(l.b[0]-l.a[0],l.b[1]-l.a[1]))<.001)continue;
       if(l.kind==='edge'&&direction&&l.blocks?.length&&dimensionLines.some(v=>v.kind==='edge'&&axis(v)===direction&&JSON.stringify(v.blocks)===JSON.stringify(l.blocks)&&equal(interval(v,direction),range)&&Math.abs(v.length-l.length)<.001))continue;
       dimensionLines.push(l);
     }
     const dimensions=dimensionLines.sort((a,b)=>Number(a.kind==='edge')-Number(b.kind==='edge')||b.length-a.length).map(l=>{
       let a=at(l.a),b=at(l.b);if(b[0]<a[0]-1e-7||(Math.abs(b[0]-a[0])<=1e-7&&b[1]>a[1]))[a,b]=[b,a];const length=Math.hypot(b[0]-a[0],b[1]-a[1]);if(length<font*.45)return '';
       const angle=Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI;
       const radians=angle*Math.PI/180,candidates=[];
       for(const offset of [1.4,-1.4,2.2,-2.2,3.2,-3.2])for(const along of [.5,.27,.73]){
         const mid=mix(a,b,along);
         candidates.push({point:[mid[0]+Math.sin(radians)*font*offset,mid[1]-Math.cos(radians)*font*offset],offset});
       }
       const name={edge:t('Edge','Borde'),ridge:t('Ridge','Cumbrera'),hip:t('Hip','Limatesa'),valley:t('Valley','Limahoya')}[l.kind];
       let offset=0;
       const text=place(candidates,[fmt(l.length)+' ft'],angle,'edge-note',c=>{offset=c.offset;});
       let cotas='';
       if(text){
         const tangent=[Math.cos(radians),Math.sin(radians)],normal=[Math.sin(radians),-Math.cos(radians)],side=Math.sign(offset),distance=(offset-side*.62)*font,tick=font*.23;
         const shift=(p,n)=>[p[0]+normal[0]*n,p[1]+normal[1]*n];
         const first=shift(a,distance),last=shift(b,distance),extend=distance+side*font*.28;
         const mark=p=>`M${p[0]-tangent[0]*tick-normal[0]*tick} ${p[1]-tangent[1]*tick-normal[1]*tick}L${p[0]+tangent[0]*tick+normal[0]*tick} ${p[1]+tangent[1]*tick+normal[1]*tick}`;
         const path=`M${shift(a,side*font*.15).join(' ')}L${shift(a,extend).join(' ')}M${shift(b,side*font*.15).join(' ')}L${shift(b,extend).join(' ')}M${first.join(' ')}L${last.join(' ')}${mark(first)}${mark(last)}`;
         cotas=`<path class="roof-dimension-halo" d="${path}"/><path class="roof-dimension-line" d="${path}"/>`;
       }
       return `<g class="roof-dimension-note"><title>${esc(name+' · '+fmt(l.length)+' ft')}</title>${l.kind!=='edge'?`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" class="roof-measured-line ${l.kind}"/>`:''}${cotas}${text}</g>`;
     }).join('');
     return `<g class="roof-plan-notes" pointer-events="none">${dimensions}${slopeMarks}</g>`;
   }
   function noteRows(notes,includeBlocks=true){
     const kindName={edge:t('Edge','Borde'),ridge:t('Ridge','Cumbrera'),hip:t('Hip','Limatesa'),valley:t('Valley','Limahoya')};
     return notes.lines.map(l=>`<div class="roof-plan-measure-row"><span>${includeBlocks?l.blocks.map(n=>'B'+(n+1)).join(' / ')+' · ':''}${kindName[l.kind]}</span><b>${fmt(l.length)} ft</b></div>`).join('')+notes.slopes.map(s=>`<div class="roof-plan-measure-row"><span>${includeBlocks?'B'+(s.block+1)+' · ':''}F${s.face+1} · ${fmt(s.pitch)}/12 · ${t('Fall line','Línea de caída')}</span><b>${fmt(s.length)} ft</b></div>`).join('');
   }
   function preview(){
    const view=host.querySelector('.roof-model-preview');
    try{
     const m=KN3XRoofMath.createTemplate(b),scale=Math.min(250/m.length,208/m.width),w=m.length*scale,h=m.width*scale,x=(360-w)/2,y=(278-h)/2;
     const polygons=m.facets.map((f,i)=>{const cx=f.plan.reduce((n,p)=>n+p[0],0)/f.plan.length,cy=f.plan.reduce((n,p)=>n+p[1],0)/f.plan.length;return `<g tabindex="0" role="button" aria-label="${t('Inspect face','Ver cara')} F${i+1}" data-preview-face="${i}"><polygon points="${f.plan.map(p=>[x+p[0]*scale,y+p[1]*scale].join(',')).join(' ')}" fill="${colors[i%4]}" stroke="#eef6fc" stroke-width="2"/>${m.pitch===0?`<text x="${x+cx*scale}" y="${y+cy*scale+4}" text-anchor="middle" fill="#fff" font-size="13">F${i+1}</text>`:''}</g>`;}).join('');
     const sectionWidth=m.mainWidth||m.width,run=m.kind==='shed'||m.kind==='flat'?sectionWidth:sectionWidth/2,rise=run*m.pitch/12;
     const crossScale=Math.min(248/sectionWidth,96/Math.max(rise,1)),span=sectionWidth*crossScale,cx=(360-span)/2,cy=126,end=cx+span,peak=cx+run*crossScale,top=cy-rise*crossScale,riseX=end+14;
     const roofLine=m.kind==='flat'?`${cx},${cy} ${end},${cy}`:m.kind==='shed'?`${cx},${cy} ${peak},${top}`:`${cx},${cy} ${peak},${top} ${end},${cy}`;
     const angle=Math.atan(m.pitch/12)*180/Math.PI;
     const pitchWidth=100,pitchHeight=pitchWidth*m.pitch/12,pitchScale=Math.min(1,58/Math.max(pitchHeight,1)),pw=pitchWidth*pitchScale,ph=pitchHeight*pitchScale;
     const diagram=`<svg class="roof-pitch-detail" viewBox="0 0 360 310" aria-label="${t('Roof pitch and actual rise','Pendiente y altura real del techo')}" role="img"><path d="M${cx} ${cy}H${end}" stroke="#8298ac" stroke-width="1.5" stroke-dasharray="4 4"/><polyline points="${roofLine}" fill="none" stroke="#2286c8" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
       <path d="M${cx} ${cy+8}V${cy+19}H${peak}V${cy+8}" fill="none" stroke="#d97627" stroke-width="1.5"/><text x="${(cx+peak)/2}" y="${cy+35}" text-anchor="middle" fill="currentColor">${fmt(run)} ft · ${t('run','recorrido')}</text>
       ${rise>0?`<path d="M${peak} ${top}V${cy}M${peak} ${top}H${riseX+4}M${end} ${cy}H${riseX+4}" stroke="#d97627" stroke-width="1.25" stroke-dasharray="4 4"/><path d="M${riseX-4} ${top}H${riseX+4}M${riseX} ${top}V${cy}M${riseX-4} ${cy}H${riseX+4}" stroke="#d97627" stroke-width="1.5" fill="none"/><circle cx="${peak}" cy="${top}" r="3" fill="#d97627"/><text x="${riseX+12}" y="${(top+cy)/2}" transform="rotate(-90 ${riseX+12} ${(top+cy)/2})" text-anchor="middle" fill="currentColor" font-size="12">${fmt(rise)} ft · ${t('rise','altura')}</text>`:''}
       <path d="M${cx} ${cy+42}H${end}" stroke="#8298ac" stroke-width="1"/><text x="${(cx+end)/2}" y="${cy+58}" text-anchor="middle" fill="currentColor">${fmt(sectionWidth)} ft · ${t('total span','ancho total')}</text>
       <g transform="translate(${112-pw/2} 278)"><path d="M0 0H${pw}V${-ph}Z" fill="#b5def5" fill-opacity=".65" stroke="#26729f" stroke-width="2"/><text x="${pw/2}" y="14" text-anchor="middle" fill="currentColor">12 in</text><text x="${pw+7}" y="${-ph/2||-8}" fill="currentColor">${fmt(m.pitch)} in</text></g><text x="263" y="249" text-anchor="middle" fill="currentColor" font-weight="700">${fmt(m.pitch)}/12</text><text x="263" y="267" text-anchor="middle" fill="currentColor">${fmt(angle)}°</text></svg>`;
     const notes=KN3XRoofMath.planAnnotations({parts:[{model:m,block:b,point:p=>p}]});
     const planNotes=planNotesSvg(notes,p=>[x+p[0]*scale,y+p[1]*scale],9.5,false,-1,[3,3,357,307],[[x-5,y+h+13,x+w+5,y+h+43],[x+w+13,y-5,x+w+46,y+h+5]],{length:m.length,width:m.width});
     const valleyLines=(m.valleys||[]).map(([a,b])=>`<path d="M${x+a[0]*scale} ${y+a[1]*scale}L${x+b[0]*scale} ${y+b[1]*scale}" stroke="#e7832b" stroke-width="3" fill="none"/>`).join('');
     view.innerHTML=`<div class="roof-model-drawings"><figure><figcaption>${t('Top view · tap a face','Vista superior · toca una cara')}</figcaption><svg viewBox="0 0 360 310" role="group" aria-label="${t('Roof face plan','Planta de las caras del techo')}">${polygons}${valleyLines}${planNotes}<path class="roof-dimension-halo" d="M${x} ${y+h+3}V${y+h+23}M${x+w} ${y+h+3}V${y+h+23}M${x} ${y+h+18}H${x+w}M${x-3} ${y+h+21}l6 -6M${x+w-3} ${y+h+21}l6 -6M${x+w+3} ${y}H${x+w+23}M${x+w+3} ${y+h}H${x+w+23}M${x+w+18} ${y}V${y+h}M${x+w+15} ${y+3}l6 -6M${x+w+15} ${y+h+3}l6 -6"/><path class="roof-dimension-line" style="stroke:#aa5110" d="M${x} ${y+h+3}V${y+h+23}M${x+w} ${y+h+3}V${y+h+23}M${x} ${y+h+18}H${x+w}M${x-3} ${y+h+21}l6 -6M${x+w-3} ${y+h+21}l6 -6M${x+w+3} ${y}H${x+w+23}M${x+w+3} ${y+h}H${x+w+23}M${x+w+18} ${y}V${y+h}M${x+w+15} ${y+3}l6 -6M${x+w+15} ${y+h+3}l6 -6"/><text class="roof-note-text edge-note" style="fill:#aa5110!important" x="${x+w/2}" y="${y+h+35}" text-anchor="middle" font-size="12">${fmt(m.length)} ft</text><text class="roof-note-text edge-note" style="fill:#aa5110!important" x="${x+w+32}" y="${y+h/2}" transform="rotate(-90 ${x+w+32} ${y+h/2})" text-anchor="middle" font-size="12">${fmt(m.width)} ft</text></svg><details class="roof-product-settings"><summary>${t('Actual measured lengths','Longitudes reales medidas')}</summary>${noteRows(notes,false)}</details></figure><figure><figcaption>${t('Pitch · run and actual rise','Pendiente · recorrido y altura real')}${['tee','cross'].includes(m.kind)?' · '+t('main roof','techo principal'):''}</figcaption>${diagram}<p class="roof-pitch-explanation">${t('For every 12 horizontal inches, the roof rises','Por cada 12 pulgadas horizontales, el techo sube')} <strong>${fmt(m.pitch)} in</strong>. ${t('Actual rise','Altura real')}: <strong>${fmt(rise)} ft</strong>.${['tee','cross'].includes(m.kind)?' '+t('Wing ridge rise','Altura de la cumbrera del ala')+': '+fmt(m.branchRise??Number(b.branchWidth)/2*m.pitch/12)+' ft · '+t('Wing pitch','Pendiente del ala')+' '+fmt(m.branchPitch??m.pitch)+'/12.':''}</p></figure></div><div class="roof-summary">${t('Horizontal','Horizontal')}: ${fmt(m.ground)} SqFt · ${t('Actual roof','Techo real')}: <strong>${fmt(m.area)} SqFt</strong> · ${fmt(m.area/100)} squares</div><p class="roof-model-face-info">${t('Tap a face to see its area. Green edge dimensions show actual lengths; orange overall dimensions are horizontal. Dashed magenta arrows show fall direction and pitch.','Toca una cara para ver su área. Las cotas verdes de aristas muestran longitudes reales; las cotas generales naranja son horizontales. Las flechas magenta indican caída y pendiente.')}</p><p>${t('Eaves','Aleros')}: ${fmt(m.eaves)} ft · ${t('Rakes','Bordes inclinados')}: ${fmt(m.rakes)} ft · ${t('Ridge','Cumbrera')}: ${fmt(m.ridge)} ft · ${t('Hips','Limatesas')}: ${fmt(m.hips)} ft${m.valley?' · '+t('Valleys','Limahoyas')+': '+fmt(m.valley)+' ft (2 × '+fmt(m.valley/2)+' ft)':''}</p>${['tee','cross'].includes(m.kind)?`<p>${t('Main roof','Techo principal')}: ${fmt(m.length)} × ${fmt(m.mainWidth)} ft · ${t('Connected wing','Ala conectada')}: ${fmt(Number(b.branchWidth))} × ${fmt(Number(b.branchDepth))} ft</p>`:''}`;
     view.querySelectorAll('[data-preview-face]').forEach(el=>{
      const show=()=>{const i=Number(el.dataset.previewFace),f=m.facets[i],a=KN3XRoofMath.measureFacets({facets:[f]})[0];view.querySelector('.roof-model-face-info').textContent=`F${i+1} · ${t('Horizontal','Horizontal')}: ${fmt(a.ground)} SqFt → ${t('Actual','Real')}: ${fmt(a.area)} SqFt · ${f.pitch}/12`;};
      el.addEventListener('click',show);el.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();show();}});
     });
    }catch(error){view.innerHTML=`<p>${error.message==='ridge-crossing'?t('Wing ridge is higher than the main ridge; review its width or pitch.','La cumbrera del ala supera la principal; revisa su ancho o pendiente.'):error.message==='branch-pitch'?(b.kind==='tee'?t('The calculated wing pitch exceeds 36/12. Increase the wing width or reduce the main pitch.','La pendiente calculada del ala supera 36/12. Amplía el ala o reduce la pendiente principal.'):t('Enter a valid wing pitch (greater than 0, maximum 36).','Introduce una pendiente válida para el ala (mayor que 0, máximo 36).')):error.message==='tee-width'?t('The wing width must fit along the main roof length.','El ancho del ala debe caber a lo largo del techo principal.'):error.message==='tee-depth'?t('The wing extension must be at least half its width.','La extensión del ala debe ser al menos la mitad de su ancho.'):error.message==='tee-offset'?t('Leave eaves on both sides of the wing.','Deja aleros a ambos lados del ala.'):error.message==='three-width'?t('For three faces, length must be greater than half the width.','Para tres aguas, el largo debe ser mayor que la mitad del ancho.'):t('Enter a positive length and width to draw your roof. Sloped templates also need a pitch above 0 and at most 36.','Introduce largo y ancho mayores que cero para dibujar tu techo. Los modelos inclinados requieren pendiente mayor que 0 y hasta 36.')}</p>`;}
   }
   const stage=host.querySelector('.roof-layout-stage'),blockSelect=host.querySelector('[data-layout-select]'),status=host.querySelector('.roof-layout-status'),message=host.querySelector('.roof-model-message');
   const levelOf=KN3XRoofMath.levelOf,visible=block=>b.planLevel==='both'||levelOf(block)===b.planLevel;
   const levelLabel=block=>t('Level ','Nivel ')+levelOf(block);
   const activeLevel=()=>b.planLevel!=='both'?b.planLevel:levelOf(selection()||b);
   const layout=()=>KN3XRoofMath.layoutPlan(b.blocks);
   const quote=plan=>KN3XRoofMath.quoteLayout(plan,b.coverage);
   host.querySelector('[data-model-field=level]').value=b.level;
   host.querySelector('[data-plan-level]').value=b.planLevel;
   function syncHeight(){
     host.querySelector('[data-eave-height]').value=b['eave'+b.level];
     host.querySelector('[data-level-info]').textContent=t('Shared by all blocks on this level. Different levels stay separate.','La altura se comparte entre los bloques del mismo nivel. Los niveles se mantienen separados.');
   }
   syncHeight();
   let selectedNote=-1,placingText=null,selected=b.blocks.length?0:-1,selectedMarker=b.blocks.length||!b.markers.length?-1:0,editing=-1,drag=null,valleyMode=false,valleyStart=null;
   let takeoff=null,isometricAngle=Number.isFinite(Number(b.viewAngle))?Number(b.viewAngle)%360:45,isoElevation=Number.isFinite(Number(b.viewElevation))?Math.max(4,Math.min(89,Number(b.viewElevation))):35.264389682754654,isoMode=b.viewMode==='perspective'?'perspective':'isometric',joinCandidates=[];
   // Place names in screen pixels so they stay readable at every drawing scale.
   function drawMarkerLabels(svg,anchors){
     svg.querySelector('.roof-marker-labels')?.remove();
     const matrix=svg.getScreenCTM();
     if(!matrix?.a||!anchors.length)return;
     const bounds=svg.getBoundingClientRect(),scale=matrix.a;
     const toScreen=([x,y])=>[x*scale+matrix.e-bounds.left,y*scale+matrix.f-bounds.top];
     const boxes=anchors.map(({index,points,block})=>{
       const projected=points.map(toScreen),xs=projected.map(p=>p[0]),ys=projected.map(p=>p[1]);
       const x=(Math.min(...xs)+Math.max(...xs))/2,y=(Math.min(...ys)+Math.max(...ys))/2;
       const halfW=Math.max(8,(Math.max(...xs)-Math.min(...xs))/2),halfH=Math.max(8,(Math.max(...ys)-Math.min(...ys))/2);
       return {index,block,x,y,left:x-halfW,right:x+halfW,top:y-halfH,bottom:y+halfH};
     });
     const occupied=[...boxes],labels=[],lines=[];
     const overlaps=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;
     const context=drawMarkerLabels.context??=document.createElement('canvas').getContext('2d');
     context.font='bold 12px Arial';
     for(const {index,block,x,y,left:anchorLeft,top:anchorTop} of boxes){
       const name=block?block.label:markerLabel(b.markers[index],index);
       const width=Math.ceil(context.measureText(name).width)+14,height=22;
       let best=null,score=Infinity;
       for(let radius=0;radius<=Math.max(bounds.width,bounds.height);radius+=24){
         for(const [dx,dy] of [[1,-1],[-1,-1],[1,1],[-1,1],[0,-1],[0,1],[1,0],[-1,0]]){
           const left=Math.max(3,Math.min(bounds.width-width-3,x-width/2+dx*(width/2+Math.max(12,x-anchorLeft+4)+radius)));
           const top=Math.max(3,Math.min(bounds.height-height-3,y-height/2+dy*(height/2+Math.max(12,y-anchorTop+4)+radius)));
           const box={left,top,right:left+width,bottom:top+height};
           const penalty=occupied.filter(p=>overlaps(box,p)).length;
           if(penalty<score){best=box;score=penalty;}
           if(!score)break;
         }
         if(!score)break;
       }
       occupied.push(best);
       const px=Math.max(best.left,Math.min(best.right,x)),py=Math.max(best.top,Math.min(best.bottom,y));
       lines.push(`<line x1="${x}" y1="${y}" x2="${px}" y2="${py}"/>`);
       labels.push(`<g ${block?'data-layout-block':'data-roof-label'}="${index}" class="${index===(block?selected:selectedMarker)?'is-selected':''}" transform="translate(${best.left} ${best.top})"><rect width="${width}" height="${height}" rx="6"/><text x="${width/2}" y="15" text-anchor="middle">${esc(name)}</text></g>`);
     }
     const transform=`translate(${(bounds.left-matrix.e)/scale} ${(bounds.top-matrix.f)/scale}) scale(${1/scale})`;
     svg.insertAdjacentHTML('beforeend',`<g class="roof-marker-labels" transform="${transform}">${lines.join('')}${labels.join('')}</g>`);
   }
   function labelPlan(){
     const anchors=b.markers.map((m,index)=>({index,points:isLine(m.kind)?[[m.x+m.w/2,m.y+m.h/2]]:[[m.x,m.y],[m.x+m.w,m.y+m.h]]})).filter(({index})=>visible(b.markers[index]));
     if(b.blocks.some(p=>p.label)){
       layout().parts.forEach(({block,x,y,w,h},index)=>{
         if(block.label&&visible(block))anchors.push({index,block,points:[[x+w/2,y+h/2]]});
       });
     }
     drawMarkerLabels(stage,anchors);
     stage.querySelector('.roof-free-text')?.remove();
     const matrix=stage.getScreenCTM();
     if(!matrix?.a||!b.annotations.length)return;
     const bounds=stage.getBoundingClientRect(),scale=matrix.a;
     const context=drawMarkerLabels.context??=document.createElement('canvas').getContext('2d');
     context.font='bold 13px Arial';
     const labels=b.annotations.map((note,i)=>{
       if(!visible(note))return '';
       const maxWidth=Math.max(40,Math.min(270,bounds.width-24)),lines=[];
       let line='';
       for(const char of note.text){
         if(line&&context.measureText(line+char).width>maxWidth){
           const space=line.lastIndexOf(' ');
           lines.push(space>0?line.slice(0,space):line);
           line=space>0?line.slice(space+1):'';
         }
         line+=char;
       }
       lines.push(line);
       const w=Math.ceil(Math.max(...lines.map(s=>context.measureText(s).width)))+14,h=lines.length*16+9;
       const x=Math.max(2,Math.min(bounds.width-w-2,note.x*scale+matrix.e-bounds.left-w/2));
       const y=Math.max(2,Math.min(bounds.height-h-2,note.y*scale+matrix.f-bounds.top-h/2));
       return `<g data-layout-note="${i}" class="${i===selectedNote?'is-selected':''}" transform="translate(${x} ${y})"><rect width="${w}" height="${h}" rx="5"/>${lines.map((line,j)=>`<text x="${w/2}" y="${16+j*16}" text-anchor="middle">${esc(line)}</text>`).join('')}</g>`;
     }).join('');
     stage.insertAdjacentHTML('beforeend',`<g class="roof-free-text" transform="translate(${(bounds.left-matrix.e)/scale} ${(bounds.top-matrix.f)/scale}) scale(${1/scale})">${labels}</g>`);
   }
   function nearbyMarker(p){
     const scale=stage.getScreenCTM().a;
     let nearest=-1,best=12;
     b.markers.forEach((m,i)=>{
       if(!visible(m))return;
       let dx=Math.max(0,m.x-p.x,p.x-m.x-m.w),dy=Math.max(0,m.y-p.y,p.y-m.y-m.h);
       if(isLine(m.kind)){
         const y=m.y+(m.flip?m.h:0),h=m.flip?-m.h:m.h;
         const u=Math.max(0,Math.min(1,((p.x-m.x)*m.w+(p.y-y)*h)/(m.w*m.w+h*h)));
         dx=p.x-m.x-u*m.w;dy=p.y-y-u*h;
       }
       const distance=Math.hypot(dx,dy)*scale;
       if(distance<best){nearest=i;best=distance;}
     });
     return nearest;
   }
   function refreshIsometric(plan){
     const svg=host.querySelector('.roof-isometric-stage'),note=host.querySelector('.roof-isometric-status'),view=KN3XRoofMath.isometricRoof(plan,isometricAngle,isoMode,isoElevation,false,b.markers);
     host.querySelector('.roof-isometric-panel').hidden=!view;
     if(!view){svg.innerHTML='';note.textContent=t('Add a measured roof block to see its 3D form.','Agrega un bloque de techo con medidas para ver su forma en 3D.');return;}
     const {minX,maxX,minY,maxY}=view.bounds,scale=Math.min(510/Math.max(maxX-minX,.001),278/Math.max(maxY-minY,.001));
     const at=p=>[280+(p[0]-(minX+maxX)/2)*scale,160+(p[1]-(minY+maxY)/2)*scale];
     const joined=new Set(plan.connections.flatMap(({main,wing})=>[main,wing]));
     svg.innerHTML=view.faces.map(f=>`<polygon points="${f.points.map(p=>at(p).map(n=>n.toFixed(2)).join(',')).join(' ')}" fill="hsl(211 24% ${f.shade}%)" stroke="${joined.has(f.block)?'none':f.overlap?'#e04444':'#293e54'}" stroke-width="${f.overlap?2:1.25}" stroke-linejoin="round"/>`).join('')+view.valleys.map(line=>{const a=at(line[0]),b=at(line[1]);return `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="#eaa653" stroke-width="1.8" stroke-linecap="round"/>`;}).join('');
     svg.innerHTML+=(view.outlines||[]).map(line=>{
       const a=at(line[0]),b=at(line[1]);
       return `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="#293e54" stroke-width="1.25"/>`;
     }).join('');
     svg.innerHTML+=view.objects.map(({index,kind,color,points})=>{
       const coordinates=points.map(p=>at(p).map(n=>n.toFixed(2)).join(',')).join(' ');
       const shape=points.length===2
         ?`<polyline points="${coordinates}" stroke="${color}" stroke-width="${kind==='valley'?3:1}" fill="none" stroke-linecap="round"/>`
         :`<polygon points="${coordinates}" fill="${color}" stroke="#23394a" stroke-width=".75" stroke-linejoin="round"/>`;
       return `<g data-roof-3d-marker="${index}" class="${kind}">${shape}<title>${esc(markerLabel(b.markers[index],index))}</title></g>`;
     }).join('');
     const anchors=new Map();
     for(const object of view.objects){
       if(!anchors.has(object.index))anchors.set(object.index,[]);
       anchors.get(object.index).push(...object.points.map(at));
     }
     drawMarkerLabels(svg,[...anchors].map(([index,points])=>({index,points})));
     host.querySelectorAll('[data-roof-view]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.roofView===isoMode)));
     note.textContent=t('Maximum rise above eaves','Altura máxima sobre los aleros')+': '+fmt(view.maxRise)+' ft · '+t('Drag with a finger or mouse to rotate in any direction.','Arrastra con el dedo o el mouse para girar en cualquier dirección.')+(view.objects.length?' '+t('Fitting heights are illustrative.','Las alturas de las piezas son ilustrativas.'):'')+(plan.overlaps.size?' '+t('Overlapping blocks need review.','Revisa los bloques superpuestos.'):'');
     if(new Set(plan.parts.map(p=>levelOf(p.block))).size>1){
       note.textContent+=' · '+['1','2'].map(level=>{
         const group=plan.parts.filter(p=>levelOf(p.block)===level);
         const eave=Number(group[0].block.eave)||0;
         return levelLabel(group[0].block)+' · '+t('Eave','Alero')+' '+fmt(eave)+' ft · '+t('Top','Punto alto')+' '+fmt(eave+Math.max(...group.map(p=>p.model.rise)))+' ft';
       }).join(' | ');
     }
   }
   const orbitStage=host.querySelector('.roof-isometric-stage');
   let orbitDrag=null,orbitFrame=0,orbitPlan=null;
   function setOrbit(angle,elevation){
     isometricAngle=(angle%360+360)%360;
     isoElevation=Math.max(4,Math.min(89,elevation));
     b.viewAngle=isometricAngle;
     b.viewElevation=isoElevation;
   }
   function paintOrbit(){
     if(orbitFrame)return;
     orbitFrame=requestAnimationFrame(()=>{
       orbitFrame=0;
       if(orbitPlan)refreshIsometric(orbitPlan);
     });
   }
   orbitStage.addEventListener('pointerdown',event=>{
     if(!event.isPrimary||event.button!==0||orbitDrag)return;
     event.preventDefault();
     orbitPlan=layout();
     orbitDrag={marker:event.target.closest('[data-roof-label],[data-roof-3d-marker]'),id:event.pointerId,x:event.clientX,y:event.clientY,angle:isometricAngle,elevation:isoElevation};
     orbitStage.setPointerCapture(event.pointerId);
     orbitStage.style.cursor='grabbing';
   });
   orbitStage.addEventListener('pointermove',event=>{
     if(!orbitDrag||event.pointerId!==orbitDrag.id)return;
     if(orbitDrag.marker&&Math.hypot(event.clientX-orbitDrag.x,event.clientY-orbitDrag.y)<5)return;
     orbitDrag.marker=null;
     const sensitivity=180/Math.max(orbitStage.getBoundingClientRect().width,240);
     setOrbit(orbitDrag.angle-(event.clientX-orbitDrag.x)*sensitivity,orbitDrag.elevation+(event.clientY-orbitDrag.y)*sensitivity);
     paintOrbit();
   });
   function finishOrbit(event){
     if(!orbitDrag||event.pointerId!==orbitDrag.id)return;
     const picked=orbitDrag.marker;
     orbitDrag=null;
     orbitStage.style.cursor='grab';
     if(picked&&event.type==='pointerup'){
       selectMarker(Number(picked.dataset.roofLabel??picked.dataset.roof3dMarker));
       orbitPlan=null;refreshLayout();return;
     }
     if(orbitFrame){cancelAnimationFrame(orbitFrame);orbitFrame=0;}
     if(orbitPlan)refreshIsometric(orbitPlan);
     orbitPlan=null;
     callbacks.draft();
   }
   orbitStage.addEventListener('pointerup',finishOrbit);
   orbitStage.addEventListener('pointercancel',finishOrbit);
   orbitStage.addEventListener('lostpointercapture',finishOrbit);
   orbitStage.addEventListener('keydown',event=>{
     const step={ArrowLeft:[10,0],ArrowRight:[-10,0],ArrowUp:[0,10],ArrowDown:[0,-10]}[event.key];
     if(!step)return;
     event.preventDefault();
     setOrbit(isometricAngle+step[0],isoElevation+step[1]);
     refreshIsometric(layout());
     callbacks.draft();
   });
   function refreshAccessories(plan,sync=false){
     const result=host.querySelector('.roof-layout-accessory-result'),apply=host.querySelector('[data-layout-action=accessories]'),note=host.querySelector('.roof-layout-accessory-message');
     note.textContent='';
     plan=quote(plan);
     const a=KN3XRoofMath.layoutAccessories(plan,b.markers);
     const rows=Number(b.barrierCourses),extra=Number(b.barrierExtra),flashExtra=Number(b.flashExtra);
     const valid=Number.isInteger(rows)&&rows>=0&&rows<=10&&[extra,flashExtra].every(n=>Number.isFinite(n)&&n>=0&&n<=100000);
     takeoff=null;
     if(plan.heightConflict){result.textContent=t('Check the eave heights before calculating.','Revisa las alturas de los aleros antes de calcular.');apply.disabled=true;return;}
     if(plan.stacked?.length&&!b.coverage){
       result.textContent=t('Confirm the lower roof coverage before calculating materials.','Confirma la cobertura del techo inferior antes de calcular los materiales.');
       apply.disabled=true;return;
     }
     if(!a){result.textContent=t('Add roof blocks without overlaps to calculate quantities.','Agrega bloques sin cruces para calcular cantidades.');apply.disabled=true;return;}
     const line=(name,value,unit='LinFt')=>`<div><strong>${name}</strong><b>${fmt(value)} ${unit}</b></div>`;
     const barrier=a.eaves*rows+extra+(b.valleyBarrier?a.valley:0),flashing=(b.flashMarkers?a.flashing:0)+a.wall+flashExtra,decking=b.fullDecking?plan.area:a.decking;
     let disposal=null;try{disposal=KN3XRoofMath.disposalLoads(state,plan.area);}catch{}
     result.innerHTML=line(t('Starter strip','Tira de arranque'),state.material==='metal'?0:a.starter)+line(t('Drip edge','Borde de goteo'),a.drip)+line(t('Ridges / hips','Cumbreras / limatesas'),a.ridge+a.hips)+line(t('Valleys · model + traced','Limahoyas · modelo + trazado'),a.valley)+line(t('Exposed eaves','Aleros exteriores'),a.eaves)+
       (valid?line('Ice & water barrier',barrier)+line(t('Flashing','Tapajuntas'),flashing)+(a.wall?line(t('Included · wall flashing','Incluido · tapajuntas de muro'),a.wall):''):`<p>${t('Enter valid lengths and 0–10 whole membrane rows.','Introduce medidas válidas y 0–10 hileras enteras de membrana.')}</p>`)+
       line(t('Pipe boots','Sellos de tubería'),a.boots,t('each','unid.'))+line(t('Roof vents','Ventilaciones'),a.vents,t('each','unid.'))+line(t('Decking replacement','Reemplazo de base'),decking,'SqFt')+
       (disposal!==null?line(t('Debris disposal','Retiro de escombros'),disposal,t('loads','cargas')):`<p>${t('Disposal: specify the existing layers and usable capacity per load.','Escombros: indica las capas existentes y la capacidad útil por carga.')}</p>`)+
       (a.unplaced.length?`<p>${t('Markers outside the modeled roof (excluded)','Piezas fuera del techo modelado (excluidas)')}: ${a.unplaced.join(', ')}.</p>`:'')+
       (a.crosses.length?`<p>${t('Markers crossing roof faces — verify flashing or decking at the joint','Piezas que cruzan faldones — revisa tapajuntas o base en la unión')}: ${a.crosses.join(', ')}.</p>`:'')+
       (a.overlapping.length?`<p>${t('Overlapping objects are counted individually; verify they are distinct openings','Las piezas superpuestas se cuentan individualmente; confirma que sean aberturas distintas')}: ${a.overlapping.join(', ')}.</p>`:'');
     takeoff={starter:state.material==='metal'?0:a.starter,drip:a.drip,dripRuns:a.dripRuns,ridge:a.ridge+a.hips,valley:a.valley,...(valid?{barrier,flashing}:{}),boots:a.boots,vents:a.vents,decking};
     if(plan.touching&&!b.markers.some(m=>isLine(m.kind)))result.innerHTML+=`<p>${t('Shared joints: trace any actual valleys and verify ridges and hips.','Uniones compartidas: traza las limahoyas reales y revisa cumbreras y limatesas.')}</p>`;
     apply.disabled=!takeoff;
     if(sync&&takeoff&&!b.layoutDirty&&state.facets.length&&state.facets.every(f=>f.layout)){
       callbacks.syncAccessories?.(takeoff);
       note.textContent=t('Calculated fields updated from the drawing. Manual overrides are kept.','Campos calculados actualizados desde el plano. Se conservan las medidas manuales.');
     }
   }
   function selectNote(i){
     selectedNote=i;selected=selectedMarker=editing=-1;
   }
   function selectMarker(i){
     selectedNote=-1;selected=-1;selectedMarker=i;editing=-1;
     const marker=b.markers[i];for(const [field,value] of [['width',marker.w],['height',marker.h]]){const input=host.querySelector('[data-marker-'+field+']');input.min=isLine(marker.kind)?'0':'0.01';input.max=isLine(marker.kind)?'2000':'100';input.value=value;}
   }
   function refreshLayout(sync=false){
     const plan=layout(),{parts,overlaps,touching,area,connections,stacked}=plan;
     host.querySelector('[data-shed-help]').hidden=parts.filter(p=>p.model.kind==='shed').length<2;
     if(!drag){
       const items=[...parts.filter(p=>visible(p.block)),...b.markers.filter(visible)],xs=items.flatMap(p=>[p.x,p.x+p.w]),ys=items.flatMap(p=>[p.y,p.y+p.h]);
       const x=xs.length?Math.min(...xs):0,y=ys.length?Math.min(...ys):0;
       const w=Math.max(40,xs.length?Math.max(...xs)-x:0),h=Math.max(28,ys.length?Math.max(...ys)-y:0),pad=Math.max(w,h)*.12;
       // Keep the drawing steady when a note is placed in the existing margin.
       let left=x-pad,top=y-pad,right=x+w+pad,bottom=y+h+pad;
       const aspect=stage.clientWidth/Math.max(1,stage.clientHeight);
       if(aspect>0){
         const extraX=Math.max(0,((bottom-top)*aspect-(right-left))/2);
         const extraY=Math.max(0,((right-left)/aspect-(bottom-top))/2);
         for(const note of b.annotations.filter(visible)){
           if(note.x<left-extraX)left=note.x-pad;
           if(note.x>right+extraX)right=note.x+pad;
           if(note.y<top-extraY)top=note.y-pad;
           if(note.y>bottom+extraY)bottom=note.y+pad;
         }
       }
       stage.setAttribute('viewBox',`${left} ${top} ${right-left} ${bottom-top}`);
     }
     const showNotes=b.showPlanNotes!==false&&!drag;
     const multiple=new Set(parts.map(p=>levelOf(p.block))).size>1;
     const visibleParts=parts.filter(p=>visible(p.block));
     const drawingParts=visibleParts.slice().sort((a,b)=>levelOf(a.block)-levelOf(b.block));
     const joined=new Set(connections.flatMap(({main,wing})=>[main,wing]));
     const notes=parts.length&&(!drag||joined.size)?KN3XRoofMath.planAnnotations({parts}):null;
     stage.innerHTML=drawingParts.map(p=>{
       const i=parts.indexOf(p);
       const model=p.model,boundary=(model.boundary||[[0,0],[model.length,0],[model.length,model.width],[0,model.width]]).map(q=>p.point(q).join(',')).join(' ');
       const valleys=(model.valleys||[]).map(([a,b])=>{const first=p.point(a),last=p.point(b);return `<line x1="${first[0]}" y1="${first[1]}" x2="${last[0]}" y2="${last[1]}" stroke="#ffb35b" stroke-width="3" vector-effect="non-scaling-stroke" pointer-events="none"/>`;}).join('');
       return `<g data-roof-level="${levelOf(p.block)}" data-layout-block="${i}" class="${overlaps.has(i)?'has-overlap ':''}${i===selected?'is-selected':''}">${p.block.label?`<title>${esc(p.block.label)}</title>`:''}${model.facets.map((f,j)=>`<polygon points="${f.plan.map(q=>p.point(q).join(',')).join(' ')}" fill="${colors[(i+j)%colors.length]}"${joined.has(i)?' style="stroke:none"':''}/>`).join('')}${joined.has(i)?'':`<polygon class="roof-layout-boundary" points="${boundary}"/>${valleys}`}${!showNotes||model.pitch===0?`<text x="${p.x+p.w/2}" y="${p.y+p.h/2}" font-size="${Math.min(p.w,p.h)*.17}" text-anchor="middle" dominant-baseline="central">${i+1}</text>`:''}</g>`;
     }).join('');
     // Only draw physical edges, leaving coplanar faces continuous across the junction.
     if(joined.size)stage.innerHTML+=notes.lines.filter(l=>l.blocks.some(i=>joined.has(i)&&visible(parts[i].block))&&(!showNotes||l.kind==='edge'||(l.kind==='hip'&&l.blocks.length===2&&parts[l.blocks[0]].model.kind==='shed'))).map(l=>{
       const diagonal=l.kind==='hip'&&l.blocks.length===2&&parts[l.blocks[0]].model.kind==='shed';
       const stroke=l.kind==='valley'?'#ffb35b':l.kind==='edge'?'#223c58':'#fff';
       const width=diagonal?3:l.blocks.includes(selected)?2.5:1.5;
       return `<line x1="${l.a[0]}" y1="${l.a[1]}" x2="${l.b[0]}" y2="${l.b[1]}" stroke="${stroke}" stroke-width="${width}" vector-effect="non-scaling-stroke" pointer-events="none"/>`;
     }).join('');
     if(multiple&&b.planLevel==='both'){
       const upper=parts.filter(p=>levelOf(p.block)==='2');
       const clip=upper.flatMap(p=>p.footprints.map(r=>`<rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}"/>`)).join('');
       const hidden=parts.filter(p=>levelOf(p.block)==='1').flatMap(p=>p.model.facets.map(f=>`<polygon points="${f.plan.map(q=>p.point(q).join(',')).join(' ')}" style="fill:none;stroke:#fff;stroke-width:1.6;stroke-dasharray:5 4;vector-effect:non-scaling-stroke"/>`)).join('');
       stage.innerHTML+=`<defs><clipPath id="roof-upper-clip">${clip}</clipPath></defs><g clip-path="url(#roof-upper-clip)" pointer-events="none">${hidden}</g>`;
     }
     const measures=host.querySelector('[data-roof-plan-dimensions]');
     if(!drag){measures.innerHTML='';host.querySelector('.roof-plan-measurements').hidden=!parts.length;}
     if(!drag&&parts.length){
       const [vx,vy,vw,vh]=stage.getAttribute('viewBox').split(' ').map(Number),font=Math.max(.35,vw*.027);
       const showLine=l=>visible(parts[l.blocks[0]].block)&&!(stacked.length&&b.planLevel==='both'&&levelOf(parts[l.blocks[0]].block)==='1');
       const shown={lines:notes.lines.filter(showLine),slopes:notes.slopes.filter(s=>showLine({blocks:[s.block]}))};
       if(showNotes)stage.innerHTML+=planNotesSvg(shown,p=>p,font,parts.length>1,-1,[vx,vy,vx+vw,vy+vh]);
       measures.innerHTML=noteRows(notes);
     }
     stage.innerHTML+=b.markers.map((m,i)=>{
       if(!visible(m))return '';
       const title=esc(markerLabel(m,i)),selectedClass=i===selectedMarker?'is-selected':'';
       if(isLine(m.kind))return `<g data-layout-marker="${i}" class="${selectedClass} ${m.kind}"><line x1="${m.x}" y1="${m.y+(m.flip?m.h:0)}" x2="${m.x+m.w}" y2="${m.y+(m.flip?0:m.h)}" stroke="${m.kind==='wall'?'#ffce45':'#d63f2f'}" stroke-width="3" vector-effect="non-scaling-stroke"/><title>${title}</title></g>`;
       const detail=m.kind==='chimney'?'M0 .33H1M0 .67H1M.33 0V.33M.66 .33V.67M.33 .67V1':m.kind==='pipe'?'M.5 .1A.4 .4 0 1 1 .49 .1':m.kind==='decking'?'M0 .5H1M.5 0V1':'M.23 .3H.77M.23 .5H.77M.23 .7H.77';
       return `<g data-layout-marker="${i}" class="${selectedClass} ${m.kind}" transform="translate(${m.x} ${m.y}) scale(${m.w} ${m.h})"><rect width="1" height="1" class="roof-marker-fill"/><path d="${detail}"/><title>${title}</title></g>`;
     }).join('');
     labelPlan();
     if(valleyStart)stage.innerHTML+=`<circle cx="${valleyStart.x}" cy="${valleyStart.y}" r=".6" fill="#d63f2f" stroke="white" vector-effect="non-scaling-stroke"/>`;
     if(!drag){
       blockSelect.innerHTML=parts.map(({model},i)=>`<option value="${i}">${i+1} · ${parts[i].block.label?esc(parts[i].block.label)+' · ':''}${levelLabel(parts[i].block)} · ${t(...shapes[model.kind])} · ${fmt(model.length)} × ${fmt(model.width)} ft · ${fmt(model.pitch)}/12 · ${fmt(model.area)} SqFt</option>`).join('');
       blockSelect.innerHTML+=b.markers.map((m,i)=>`<option value="marker:${i}">${esc(markerLabel(m,i))} · ${levelLabel(m)} · ${fmt(m.w)} × ${fmt(m.h)} ft</option>`).join('');
       blockSelect.innerHTML+=b.annotations.map((n,i)=>`<option value="note:${i}">${t('Text','Texto')} · ${esc(n.text)} · ${levelLabel(n)}</option>`).join('');
       blockSelect.value=selectedNote>=0?'note:'+selectedNote:selectedMarker>=0?'marker:'+selectedMarker:String(selected);
       updateTools();
       host.querySelector('.roof-layout-controls').hidden=!parts.length&&!b.markers.length&&!b.annotations.length;
       if(!selection())blockSelect.insertAdjacentHTML('afterbegin',`<option value="" selected disabled>${t('Select a block, object or text','Selecciona un bloque, pieza o texto')}</option>`);
       host.querySelector('[data-layout-action=resize]').hidden=selectedMarker<0;
       host.querySelector('[data-layout-action=save]').hidden=editing<0;
     }
     updateJoinControls({parts,overlaps,touching,area,connections});
     const apply=host.querySelector('[data-layout-action=apply]');
     const hasApplied=state.facets.some(f=>f.layout);
     const review=host.querySelector('.roof-level-review');
     review.hidden=!stacked.length;
     host.querySelector('[data-coverage-choice]').value=b.coverage;
     if(stacked.length){
       const exposed=KN3XRoofMath.quoteLayout(plan,'exposed');
       host.querySelector('[data-coverage-info]').textContent=t('Lower roof below the upper footprint','Techo inferior bajo la proyección del superior')+': '+fmt(area-exposed.area)+' SqFt · '+t('Total with exposed areas only','Total solo con áreas expuestas')+': '+fmt(exposed.area)+' SqFt';
     }
     apply.disabled=(!parts.length&&!hasApplied)||!!overlaps.size||plan.heightConflict||!!(stacked.length&&!b.coverage);
     apply.lastElementChild.textContent=parts.length?t('Use drawing for quantities','Usar plano para calcular cantidades'):hasApplied?t('Remove drawing from quantities','Quitar plano de las cantidades'):t('Use drawing for quantities','Usar plano para calcular cantidades');
     status.classList.toggle('has-overlap',!!overlaps.size);
     status.textContent=overlaps.size?t('Blocks outlined in red overlap. Move them apart or measure the exposed faces manually.','Los bloques con borde rojo se superponen. Sepáralos o mide manualmente las caras expuestas.'):parts.length?t(`Actual roof surface: ${fmt(area)} SqFt · ${fmt(area/100)} squares · Horizontal footprint: ${fmt(parts.reduce((sum,p)=>sum+p.model.ground,0))} SqFt.${touching?' Blocks share an edge; verify the joint and trim lengths.':''}`,`Superficie real de techo: ${fmt(area)} SqFt · ${fmt(area/100)} squares · Huella horizontal: ${fmt(parts.reduce((sum,p)=>sum+p.model.ground,0))} SqFt.${touching?' Hay un borde compartido; revisa la unión y los largos de accesorios.':''}`):t('No blocks yet. Choose a shape and enter its dimensions above.','Todavía no hay bloques. Elige una forma y pon sus medidas arriba.');
     if(multiple&&!overlaps.size){
       const measured=quote(plan);
       status.textContent=['1','2'].map(level=>{
         const group=measured.parts.filter(p=>levelOf(p.block)===level);
         return levelLabel(group[0].block)+' · '+t('Eave','Alero')+' '+fmt(group[0].block.eave)+' ft · '+fmt(group.reduce((s,p)=>s+p.model.area,0))+' SqFt';
       }).join(' | ')+(stacked.length&&!b.coverage?' · '+t('Confirm lower coverage below.','Confirma la cobertura inferior abajo.'):' · '+t('Total','Total')+': '+fmt(measured.area)+' SqFt');
     }
     const fitButton=host.querySelector('[data-layout-action=fit-shed]');
     fitButton.hidden=true;
     if(plan.shedErrors.length){
       const issue=plan.shedErrors.find(c=>c.main===selected||c.wing===selected)||plan.shedErrors[0];
       const reason=issue.error;
       const moving=issue.main===selected?issue.main:issue.wing;
       const reference=issue.main===moving?issue.wing:issue.main;
       const fit=KN3XRoofMath.fitShed(b.blocks[moving],b.blocks[reference]);
       if(fit&&reason==='rise'){
         fitButton.hidden=false;
         fitButton.textContent=t('Fit block ','Ajustar bloque ')+(moving+1)+' · '+fmt(fit.pitch)+'/12';
       }
       status.textContent=reason==='rise'
         ?t('To join the two shed roofs, match their rise (width × pitch ÷ 12) and eave height.','Para unir los dos techos de una agua, iguala la altura de subida (ancho × pendiente ÷ 12) y la altura del alero.')
         :t('Align the two low corners for a hip or the two high corners for a valley. Rotate one block 180°.','Alinea las dos esquinas bajas para una limatesa o las dos altas para una limahoya. Gira un bloque 180°.');
     }
     for(const joint of connections.filter(c=>c.kind)){
       status.textContent+=' '+(joint.kind==='hip'?t('Diagonal hip','Limatesa diagonal'):t('Valley','Limahoya'))+': '+fmt(joint.length)+' ft. ';
       status.textContent+=[joint.main,joint.wing].map(i=>'B'+(i+1)+' · '+fmt(parts[i].model.pitch)+'/12').join(' · ')+'.';
     }
     if(plan.heightConflict)status.textContent+=' '+t('The roofs intersect vertically. Check the eave heights.','Los techos se cruzan en altura. Revisa las alturas de los aleros.');
     if(connections.length)status.textContent+=' '+t('Automatic roof connections: ','Uniones automáticas: ')+connections.length+'.';
     if(b.layoutDirty&&state.facets.some(f=>f.layout))status.textContent+=' '+t('Apply the drawing again to update the estimate quantities.','Vuelve a aplicar el dibujo para actualizar las cantidades.');

     if(!drag)refreshAccessories(plan,sync);
     refreshIsometric(plan);
   }
   function updateJoinControls(plan){
     const controls=host.querySelector('.roof-join-controls'),select=host.querySelector('[data-roof-join-select]'),last=select.value;
     joinCandidates=KN3XRoofMath.gableJunctions(plan,selected);
     controls.hidden=!joinCandidates.length;
     select.innerHTML=joinCandidates.map((j,i)=>`<option value="${i}">${t('Main','Principal')} ${j.main+1} · ${t('Wing','Ala')} ${j.wing+1} · ${j.block.pitch}/12 + ${j.block.branchPitch}/12</option>`).join('');
     if(joinCandidates[last])select.value=last;
     updateJoinMessage();
   }
   function updateJoinMessage(){
     const j=joinCandidates[Number(host.querySelector('[data-roof-join-select]').value)],button=host.querySelector('[data-layout-action=join]');
     button.disabled=!j||!!j.error;
     host.querySelector('.roof-join-message').textContent=!j?'':j.error==='ridge-crossing'?t('The wing ridge is above the main ridge. This connection requires a different geometry.','La cumbrera del ala supera la principal. Esta unión necesita otra geometría.'):j.error?t('Review the roof dimensions before joining.','Revisa las dimensiones antes de unir los techos.'):t('The two gables touch at perpendicular edges. Join them to calculate the valleys and shared roof surface. Eaves share the same elevation.','Los dos techos se tocan perpendicularmente. Únelos para calcular las limahoyas y la superficie común. Los aleros comparten la misma cota.');
   }
   function layoutChanged(){
     b.coverage='';
     if(state.facets.some(f=>f.layout)){b.layoutDirty=true;callbacks.layoutChanged?.();}
     callbacks.draft();refreshLayout();
   }
   const stagePoint=e=>new DOMPoint(e.clientX,e.clientY).matrixTransform(stage.getScreenCTM().inverse());
   function startDrag(e){
     if(placingText&&e.isPrimary&&e.button===0){
       e.preventDefault();
       const p=stagePoint(e);
       b.annotations.push({...placingText,x:coord(p.x),y:coord(p.y)});
       selectNote(b.annotations.length-1);closeTools();callbacks.draft();refreshLayout();
       toolMessage.textContent=t('Drag to move. Select Text to edit.','Arrastra para mover. Pulsa Texto para editar.');
       return;
     }
     if(valleyMode&&e.isPrimary&&e.button===0){e.preventDefault();const p=stagePoint(e);if(!valleyStart){valleyStart=p;refreshLayout();return;}const w=Math.abs(p.x-valleyStart.x),h=Math.abs(p.y-valleyStart.y);if(!validMarker(valleyMode,w,h))return;b.markers.push({kind:valleyMode,level:activeLevel(),x:Math.min(p.x,valleyStart.x),y:Math.min(p.y,valleyStart.y),w,h,flip:(p.x-valleyStart.x)*(p.y-valleyStart.y)<0});valleyMode=false;valleyStart=null;selectMarker(b.markers.length-1);callbacks.draft();refreshLayout(true);toolMessage.textContent=t('Line measured on the roof.','Línea medida sobre el techo.');return;}
     if(!e.isPrimary||e.button!==0)return;
     if(!labelEditor.hidden)closeTools();
     const note=e.target.closest('[data-layout-note]');
     if(note){
       selectNote(Number(note.dataset.layoutNote));
       const block=selection();
       drag={pointer:e.pointerId,block,note:true,anchor:stagePoint(e),x:block.x,y:block.y,moved:false};
       stage.setPointerCapture(e.pointerId);refreshLayout();return;
     }
     const group=e.target.closest('[data-layout-block],[data-layout-marker],[data-roof-label]'),p=stagePoint(e);
     const index=Number(group?.dataset.roofLabel??group?.dataset.layoutMarker??nearbyMarker(p));
     const marker=index>=0;
     if(marker){selectMarker(index);blockSelect.value='marker:'+index;}
     else if(group?.dataset.layoutBlock!==undefined){selected=Number(group.dataset.layoutBlock);selectedMarker=selectedNote=-1;blockSelect.value=String(selected);}
     else return;
     const block=marker?b.markers[selectedMarker]:b.blocks[selected];
     drag={pointer:e.pointerId,block,marker,anchor:p,x:block.x,y:block.y,moved:false};
     stage.setPointerCapture(e.pointerId);refreshLayout();
   }
   function moveDrag(e){
     if(!drag||drag.pointer!==e.pointerId)return;
     const p=stagePoint(e);
     if(!drag.moved&&Math.hypot(p.x-drag.anchor.x,p.y-drag.anchor.y)<.25)return;
     drag.moved=true;
     if(drag.note){
       drag.block.x=coord(drag.x+p.x-drag.anchor.x);drag.block.y=coord(drag.y+p.y-drag.anchor.y);
       labelPlan();return;
     }
     drag.block.x=coord(drag.x+Math.round((p.x-drag.anchor.x)*2)/2);drag.block.y=coord(drag.y+Math.round((p.y-drag.anchor.y)*2)/2);
     refreshLayout();
   }
   function snapShed(block,limit=2){
     const plan=layout(),moving=plan.parts[selected];
     if(!moving||block.kind!=='shed'||plan.connections.some(c=>c.main===selected||c.wing===selected))return;
     const candidates=[];
     for(const other of plan.parts){
       if(other===moving||other.model.kind!=='shed'||levelOf(other.block)!==levelOf(block)||(other.block.turn||0)%2===(block.turn||0)%2)continue;
       for(const x of [other.x,other.x+other.w-moving.w])for(const y of [other.y,other.y+other.h-moving.h]){
         const distance=Math.hypot(x-moving.x,y-moving.y);
         if(distance>Math.min(limit,Math.min(moving.w,moving.h)*.2))continue;
         candidates.push({x,y,distance,other:other.block});
       }
     }
     candidates.sort((a,b)=>a.distance-b.distance);
     const original={x:block.x,y:block.y,turn:block.turn,pitch:block.pitch};
     for(const {x,y,other} of candidates){
       block.x=x;block.y=y;
       let test=layout();
       if(test.shedErrors.some(c=>c.main===selected||c.wing===selected)){
         const fitted=KN3XRoofMath.fitShed(block,other);
         if(fitted){Object.assign(block,fitted);test=layout();}
       }
       if(!test.overlaps.size&&test.connections.some(c=>c.kind&&(c.main===selected||c.wing===selected))){
         if(Number(block.pitch)!==Number(original.pitch)){
           toolMessage.textContent=t('Block ','Bloque ')+(selected+1)+' · '+t('Pitch adjusted from ','Pendiente ajustada de ')+fmt(original.pitch)+'/12 '+t('to ','a ')+fmt(block.pitch)+'/12.';
         }
         return;
       }
       Object.assign(block,original);
     }
   }
   function endDrag(e){
     if(!drag||drag.pointer!==e.pointerId)return;
     const last=drag;drag=null;
     if(e.type==='pointercancel'){last.block.x=last.x;last.block.y=last.y;refreshLayout();}
     else if(last.moved&&last.note){callbacks.draft();refreshLayout();}
     else if(last.moved&&last.marker){callbacks.draft();refreshLayout(true);}
     else if(last.moved){
       const parts=layout().parts;
       const part=parts[selected];
       const snap=(value,span,edges)=>{
         const options=edges.flatMap(edge=>[edge,edge-span]).sort((a,b)=>Math.abs(value-a)-Math.abs(value-b));
         return options.length&&Math.abs(value-options[0])<=.75?options[0]:value;
       };
       const others=parts.filter(p=>p!==part&&levelOf(p.block)===levelOf(part.block));
       last.block.x=snap(part.x,part.w,others.flatMap(p=>p.footprints.flatMap(f=>[f.x,f.x+f.w])));
       last.block.y=snap(part.y,part.h,others.flatMap(p=>p.footprints.flatMap(f=>[f.y,f.y+f.h])));
       last.block.autoJoin='1';
       if(last.block.kind==='shed')snapShed(last.block);
       // Snap the open end of a wing back to the receiving eave.
       if(['gable','three'].includes(last.block.kind)){
         const original={x:last.block.x,y:last.block.y},current=layout();
         if(!current.connections.some(c=>c.wing===selected)){
           const candidates=[];
           for(const other of current.parts.filter(p=>p.block!==last.block&&levelOf(p.block)===levelOf(last.block))){
             const wing=current.parts[selected];
             if(other.model.kind!=='hip'&&(other.block.turn||0)%2===(wing.block.turn||0)%2)continue;
             for(const f of other.footprints){
               if(wing.block.turn%2){for(const y of [f.y-wing.h,f.y+f.h])candidates.push({x:wing.x,y});}
               else{for(const x of [f.x-wing.w,f.x+f.w])candidates.push({x,y:wing.y});}
             }
           }
           candidates.sort((a,b)=>Math.hypot(a.x-original.x,a.y-original.y)-Math.hypot(b.x-original.x,b.y-original.y));
           for(const candidate of candidates){
             if(Math.hypot(candidate.x-original.x,candidate.y-original.y)>Math.min(8,current.parts[selected].model.length/2))break;
             Object.assign(last.block,candidate);
             const test=layout();
             if(!test.overlaps.size&&test.connections.some(c=>c.wing===selected))break;
             Object.assign(last.block,original);
           }
         }
       }
       layoutChanged();
     }else refreshLayout();
   }
   function syncEditor(){
     host.querySelectorAll('[data-roof-model]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.roofModel===b.kind)));
     host.querySelector('.roof-model-pitch').hidden=b.kind==='flat';host.querySelector('.roof-model-hip-end').hidden=b.kind!=='three';host.querySelector('.roof-model-tee').hidden=!['tee','cross'].includes(b.kind);host.querySelector('.roof-branch-pitch').hidden=b.kind!=='cross';const cross=b.kind==='cross';host.querySelector('.roof-connection-intro').textContent=cross?t('Perpendicular gable roofs. Enter outer dimensions; the ridges may have different heights, with eaves at the same elevation.','Techos de dos aguas perpendiculares. Introduce medidas exteriores; las cumbreras pueden tener alturas distintas, con aleros a la misma cota.'):t('Main gable + hipped wing. Enter exterior roof dimensions including eaves. Both ridges and eaves share the same elevation. The wing pitch adjusts automatically to its width.','Techo principal a dos aguas + ala de tres aguas. Introduce medidas exteriores con aleros incluidos. Las dos cumbreras y los aleros quedan a la misma altura. La pendiente del ala se ajusta automáticamente a su ancho.');host.querySelector('.roof-connection-rule').textContent=cross?t('The wing ridge must meet the main roof at or below its ridge. Leave eaves on both sides.','La cumbrera del ala debe encontrarse con el techo principal a la altura de su cumbrera o por debajo. Deja aleros a ambos lados.'):t('The wing must fit along the main roof length; extension at least half its width.','El ala debe caber a lo largo del techo principal; extensión mínima de la mitad de su ancho.');host.querySelector('[data-model-field=basis]').disabled=['tee','cross'].includes(b.kind);
     host.querySelector('.roof-overhangs').hidden=b.basis==='roof';
     host.querySelectorAll('[data-model-field]').forEach(el=>{el.value=b[el.dataset.modelField];});
     for(const key of ['length','width'])host.querySelector(`[data-measure-diagram="${key}"]`).outerHTML=measurement(key,b.basis);
     host.querySelector('[data-model-range]').value=b.pitch;syncHeight();syncWingRise();preview();
   }
   const tools=host.querySelector('.roof-drawing-tools'),toolMessage=tools.querySelector('.roof-tool-message');
   const movePad=tools.querySelector('.roof-move-pad'),moveButton=tools.querySelector('[data-layout-action=move]');
   const labelEditor=tools.querySelector('.roof-label-editor'),labelField=tools.querySelector('[data-drawing-label]');
   const selection=()=>b.annotations[selectedNote]||b.markers[selectedMarker]||b.blocks[selected];
   let lastSelection;
   function closeTools(){
     movePad.hidden=labelEditor.hidden=true;
     moveButton.setAttribute('aria-expanded','false');
     valleyMode=false;valleyStart=null;placingText=null;
     stage.classList.remove('is-placing-text');
     toolMessage.textContent='';
   }
   function updateTools(){
     const item=selection();
     if(lastSelection!==item){closeTools();lastSelection=item;}
     tools.querySelectorAll('.roof-tool-row button').forEach(button=>{
       const action=button.dataset.layoutAction;
       button.disabled=button.closest('.roof-insert-tools')?!b.blocks.some(visible):!item;
       if(action==='text'){
         button.disabled=false;
         button.setAttribute('aria-pressed',String(!labelEditor.hidden||!!placingText));
       }
       if(selectedNote>=0&&['edit','rotate','rotate-left'].includes(action))button.disabled=true;
       if(isLine(action))button.setAttribute('aria-pressed',String(action===valleyMode));
     });
     if(valleyMode)toolMessage.textContent=valleyStart?t('Tap the other end of the line.','Toca el otro extremo de la línea.'):t('Tap the first end of the line on the plan.','Toca el primer extremo de la línea en el plano.');
   }
   function onToolKey(event){
     if(event.key==='Escape'&&(!movePad.hidden||!labelEditor.hidden||valleyMode||placingText)){
       closeTools();refreshLayout();moveButton.focus();return;
     }
     if(event.target===labelField&&event.key==='Enter'){
       event.preventDefault();layoutAction('place-text');return;
     }
     const direction={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down'}[event.key];
     if(direction&&!movePad.hidden&&event.target.closest('button')){
       event.preventDefault();layoutAction(direction);
     }
   }
   function layoutAction(action){
     message.textContent='';
     toolMessage.textContent='';
     const moving=action==='move'&&movePad.hidden;
     const editingLabel=action==='text'&&labelEditor.hidden&&!placingText;
     const cancelLine=valleyMode===action;
     if(!['up','down','left','right'].includes(action))closeTools();
     if(action==='move'){
       movePad.hidden=!moving;moveButton.setAttribute('aria-expanded',String(moving));refreshLayout();return;
     }
     if(action==='new-text'){
       selectedNote=-1;selected=b.blocks.findIndex(visible);refreshLayout();
     }
     if(action==='text'||action==='new-text'){
       labelEditor.hidden=action==='text'&&!editingLabel;
       if(!labelEditor.hidden){
         labelEditor.querySelector('[data-layout-action=new-text]').hidden=selectedNote<0;
         labelField.value=b.annotations[selectedNote]?.text||'';
         labelEditor.querySelector('[data-layout-action=place-text]').textContent=selectedNote>=0?t('Save','Guardar'):t('Place','Colocar');
         labelField.focus();labelField.select();
       }
       refreshLayout();return;
     }
     if(action==='cancel-text'){refreshLayout();return;}
     if(action==='place-text'){
       const text=labelField.value.trim();
       if(!text){labelEditor.hidden=false;labelField.focus();toolMessage.textContent=t('Enter a note.','Escribe una leyenda.');return;}
       if(selectedNote>=0){
         b.annotations[selectedNote].text=text;callbacks.draft();refreshLayout();return;
       }
       if(b.annotations.length>=30){toolMessage.textContent=t('Maximum of 30 notes.','Máximo de 30 leyendas.');return;}
       placingText={text,level:activeLevel()};
       stage.classList.add('is-placing-text');
       toolMessage.textContent=t('Tap anywhere on the plan to place the text.','Toca cualquier punto del plano para colocar el texto.');
       refreshLayout();return;
     }
     if(selectedNote>=0&&(action==='remove'||['left','right','up','down'].includes(action))){
       const note=b.annotations[selectedNote];
       if(action==='remove'){
         b.annotations.splice(selectedNote,1);selectedNote=-1;selected=b.blocks.findIndex(visible);
       }else{
         note.x=coord(note.x+(action==='right'?1:action==='left'?-1:0));
         note.y=coord(note.y+(action==='down'?1:action==='up'?-1:0));
       }
       callbacks.draft();refreshLayout();return;
     }
     if(action==='fit-shed'){
       const errors=layout().shedErrors;
       const issue=errors.find(c=>c.main===selected||c.wing===selected)||errors[0];
       if(!issue)return;
       const moving=issue.main===selected?issue.main:issue.wing;
       const reference=issue.main===moving?issue.wing:issue.main;
       const fit=KN3XRoofMath.fitShed(b.blocks[moving],b.blocks[reference]);
       if(!fit)return;
       Object.assign(b.blocks[moving],fit);
       selected=moving;selectedMarker=selectedNote=editing=-1;
       layoutChanged();return;
     }
     if(action==='join'){
       const j=joinCandidates[Number(host.querySelector('[data-roof-join-select]').value)];if(!j||j.error)return;
       const insert=Math.min(j.main,j.wing);b.blocks=b.blocks.filter((_,i)=>i!==j.main&&i!==j.wing);b.blocks.splice(insert,0,j.block);selected=insert;selectedMarker=selectedNote=-1;editing=-1;layoutChanged();message.textContent=t('Roofs joined. Apply the drawing to update quantities.','Techos unidos. Aplica el plano para actualizar las cantidades.');return;
     }
     if(action==='accessories'){
       const note=host.querySelector('.roof-layout-accessory-message');
       if(takeoff&&callbacks.applyAccessories?.(takeoff)!==false)note.textContent=t('Fields updated. Open the purchase list to review packages and rolls.','Campos actualizados. Revisa los paquetes y rollos en la lista de compra.');
       return;
     }
     const marker=b.markers[selectedMarker];
     const rotation=action==='rotate-left'?-1:action==='rotate'?1:0;
     const nudge={left:[-1,0],right:[1,0],up:[0,-1],down:[0,1]}[action];
     if(isLine(action)){
       if(b.markers.length>=30){toolMessage.textContent=t('Up to 30 roof markers can be added.','Puedes agregar hasta 30 piezas al techo.');return;}
       valleyMode=cancelLine?false:action;refreshLayout();return;
     }
     if(Object.hasOwn(markerNames,action)||action==='resize'){
       const w=Number(host.querySelector('[data-marker-width]').value),h=Number(host.querySelector('[data-marker-height]').value);
       if(!validMarker(action==='resize'?marker?.kind:action,w,h)){toolMessage.textContent=t('Enter a width and length between 0 and 100 ft.','Pon un ancho y largo mayores que 0 y de hasta 100 pies.');return;}
       if(action==='resize'&&marker){marker.w=w;marker.h=h;toolMessage.textContent=t('Dimensions saved.','Medidas guardadas.');}
       else if(action!=='resize'){
         if(b.markers.length>=30){toolMessage.textContent=t('Up to 30 roof markers can be added.','Puedes agregar hasta 30 piezas al techo.');return;}
         const plan=layout(),parts=plan.parts,p=parts.find((p,i)=>i===selected&&visible(p.block))||parts.find(p=>levelOf(p.block)===activeLevel());
         if(!p){toolMessage.textContent=t('Add a roof block first.','Agrega primero un bloque de techo.');return;}
         const candidate=(x,y)=>({kind:action,level:levelOf(p.block),w,h,x:x-w/2,y:y-h/2});
         const candidates=[...p.model.facets.map(f=>{const center=f.plan.reduce((sum,point)=>[sum[0]+point[0]/f.plan.length,sum[1]+point[1]/f.plan.length],[0,0]);return candidate(...p.point(center));}),...Array.from({length:25},(_,i)=>candidate(p.x+(i%5+1)*p.w/6,p.y+(Math.floor(i/5)+1)*p.h/6))];
         const placed=candidates.find(m=>{const r=KN3XRoofMath.layoutAccessories(plan,[...b.markers,m]),n=b.markers.length+1;return r&&!r.unplaced.includes(n)&&!r.overlapping.includes(n)&&!r.crosses.includes(n);})||candidates.find(m=>{const r=KN3XRoofMath.layoutAccessories(plan,[...b.markers,m]),n=b.markers.length+1;return r&&!r.unplaced.includes(n)&&!r.overlapping.includes(n);});
         b.markers.push(placed||candidate(p.x+p.w/2,p.y+p.h/2));
         selectMarker(b.markers.length-1);
       }
       callbacks.draft();refreshLayout(true);return;
     }
     if(marker&&(rotation||nudge||action==='edit'||action==='remove')){
       if(action==='edit'){host.querySelector('[data-marker-width]').focus();return;}
       if(rotation){const offset=(marker.w-marker.h)/2;marker.x=coord(marker.x+offset);marker.y=coord(marker.y-offset);[marker.w,marker.h]=[marker.h,marker.w];if(isLine(marker.kind))marker.flip=!marker.flip;selectMarker(selectedMarker);}
       if(nudge){marker.x=coord(marker.x+nudge[0]);marker.y=coord(marker.y+nudge[1]);}
       if(action==='remove'){b.markers.splice(selectedMarker,1);selectedMarker=-1;selected=b.blocks.findIndex(visible);if(selected<0){const next=b.markers.findIndex(visible);if(next>=0)selectMarker(next);}}
       callbacks.draft();refreshLayout(true);return;
     }
     const block=b.blocks[selected];
     if(action==='add'||action==='save'){
       const model=KN3XRoofMath.createTemplate(b);
       if(model.length>2000||model.width>2000)throw new Error('size');
       const raw=b['eave'+b.level],eave=Number(raw);
       if(raw===''||!Number.isFinite(eave)||eave<0||eave>500||(b.level==='2'&&eave<=Number(b.eave1))||(b.level==='1'&&b.blocks.some(p=>levelOf(p)==='2')&&eave>=Number(b.eave2))){
         message.textContent=t('Enter the eave height in feet. Level 2 must be higher than level 1.','Ingresa la altura del alero en pies. El nivel 2 debe estar por encima del nivel 1.');
         host.querySelector('[data-eave-height]').focus();return;
       }
       const data={...draftModel(b),eave,autoJoin:'1'};
       if(b.planLevel!=='both')b.planLevel=b.level;
       host.querySelector('[data-plan-level]').value=b.planLevel;
       if(action==='save'&&b.blocks[editing]){
         const before=layout(),current=b.blocks[editing];
         const joint=before.connections.find(c=>c.kind&&(c.main===editing||c.wing===editing));
         if(joint&&data.kind==='shed'&&levelOf(current)===data.level){
           const resized=KN3XRoofMath.resizeShed(before,editing,data);
           const fitted=resized?.[editing];
           if(!fitted){
             message.textContent=t('These dimensions cannot keep the connected corners. Check the lengths, overlaps, eave heights and required pitch (up to 36/12).','Estas medidas no permiten conservar las uniones. Revisa los largos, las superposiciones, las alturas de los aleros y la pendiente necesaria (máximo 36/12).');
             return;
           }
           if(Number(data.pitch)!==Number(current.pitch)&&Math.abs(Number(data.pitch)-Number(fitted.pitch))>1e-6){
             message.textContent=t('The shared corner requires a pitch of ','La esquina compartida requiere una pendiente de ')+fmt(fitted.pitch)+'/12. '+t('Use the matching pitch to save.','Usa la pendiente correspondiente para guardar.');
             host.querySelector('[data-model-field=pitch]').focus();return;
           }
           resized.forEach((block,i)=>Object.assign(b.blocks[i],block));
           Object.assign(data,fitted);
           b.pitch=data.pitch;
           host.querySelector('[data-model-field=pitch]').value=b.pitch;
           host.querySelector('[data-model-range]').value=b.pitch;
           preview();
         }
         Object.assign(current,data);selected=editing;editing=-1;
       }
       else {
         if(b.blocks.length>=20){message.textContent=t('The drawing supports up to 20 blocks.','El dibujo admite hasta 20 bloques.');return;}
         const parts=layout().parts;
         const edge=parts.length?Math.max(...parts.map(p=>p.x+p.w)):0;
         b.blocks.push({...data,x:edge,y:parts[selected]?.y??0,turn:0});selected=b.blocks.length-1;editing=-1;
       }
       selectedMarker=selectedNote=-1;layoutChanged();return;
     }
     if(action==='apply'){
       const plan=layout();
       if(plan.overlaps.size||plan.heightConflict||(plan.stacked.length&&!b.coverage)||(!plan.parts.length&&!state.facets.some(f=>f.layout)))return;
       if(plan.touching&&!confirm(t('Use these areas only if each block represents an exposed roof surface. Shared trim and valley lengths must be reviewed separately. Use this drawing?','Usa estas áreas solo si cada bloque representa una superficie expuesta. Revisa por separado los accesorios compartidos y las limahoyas. ¿Usar este plano?')))return;
       const applied=callbacks.applyLayout(quote(plan),takeoff);
       if(applied!==false){
         refreshLayout();
         message.textContent=plan.parts.length?(applied.accessoriesApplied?t('Drawing applied. Calculated accessory fields updated. Review the remaining manual lengths.','Plano aplicado. Se actualizaron los accesorios calculados. Revisa las medidas manuales restantes.'):t('Drawing applied. Review and fill accessory fields separately.','Plano aplicado. Revisa y completa los accesorios por separado.')):t('Drawing removed from the measurement worksheet.','Plano retirado de la hoja de medidas.');
       }
       return;
     }
     if(!block)return;
     if(action==='edit'){
       editing=selected;Object.assign(b,draftModel(block));if(b.kind==='tee')b.teeEqualRidge='1';syncEditor();refreshLayout();host.querySelector('[data-model-field=length]').focus();return;
     }
     if(action==='remove'){b.blocks.splice(selected,1);selected=b.blocks.findIndex(visible);editing=-1;if(selected<0){const next=b.markers.findIndex(visible);if(next>=0)selectMarker(next);}}
     if(rotation){block.turn=(block.turn+rotation+4)%4;block.autoJoin='1';}
     if(nudge){block.x=coord(block.x+nudge[0]);block.y=coord(block.y+nudge[1]);block.autoJoin='1';if(block.kind==='shed')snapShed(block,0);}
     layoutChanged();
   }
   stage.addEventListener('pointerdown',startDrag);stage.addEventListener('pointermove',moveDrag);
   stage.addEventListener('pointerup',endDrag);stage.addEventListener('pointercancel',endDrag);
   tools.addEventListener('keydown',onToolKey);host.addEventListener('input',onInput);host.addEventListener('change',onChange);host.addEventListener('click',onClick);
   function syncWingRise(){const input=host.querySelector('[data-wing-rise]');if(input&&document.activeElement!==input)input.value=Number(b.branchWidth)>0?String(Math.round(Number(b.branchWidth)*Number(b.branchPitch)/24*1000)/1000):'';}
   function onInput(e){
    const el=e.target;if(el.hasAttribute('data-wing-rise')){const value=Number(el.value),width=Number(b.branchWidth);if(value>0&&width>0){b.branchPitch=String(value*24/width);host.querySelector('[data-model-field=branchPitch]').value=b.branchPitch;callbacks.draft();preview();}return;}if(el.dataset.modelField&&el.type!=='select-one'){b[el.dataset.modelField]=el.value;callbacks.draft();const slider=host.querySelector('[data-model-range]');if(el.dataset.modelField==='pitch'&&slider)slider.value=el.value;syncWingRise();preview();}
    if(el.dataset.takeoffField){b[el.dataset.takeoffField]=el.value;host.querySelector('.roof-layout-accessory-message').textContent='';callbacks.draft();refreshAccessories(layout(),true);}
    if(el.hasAttribute('data-model-range')){b.pitch=el.value;host.querySelector('[data-model-field=pitch]').value=el.value;callbacks.draft();preview();}
   }
   function onChange(e){
    const el=e.target;
    if(el.dataset.modelField==='level'){
      b.level=el.value;syncHeight();callbacks.draft();return;
    }
    if(el.hasAttribute('data-eave-height')){
      const value=Number(el.value),other=b.level==='1'?'2':'1';
      const valid=el.value!==''&&Number.isFinite(value)&&value>=0&&value<=500&&(b.level==='2'?value>Number(b.eave1):!b.blocks.some(p=>levelOf(p)===other)||value<Number(b.eave2));
      if(!valid){
        el.value=b['eave'+b.level];
        host.querySelector('[data-level-info]').textContent=t('Enter a valid height. Level 2 must be higher than level 1.','Ingresa una altura válida. El nivel 2 debe estar por encima del nivel 1.');
        return;
      }
      b['eave'+b.level]=el.value;syncHeight();
      const affected=b.blocks.filter(p=>levelOf(p)===b.level);
      if(affected.some(p=>p.eave!==value)){
        affected.forEach(p=>p.eave=value);layoutChanged();
      }else callbacks.draft();
      return;
    }
    if(el.hasAttribute('data-plan-level')){
      b.planLevel=el.value;closeTools();
      if(!visible(selection()||b)){
        selected=b.blocks.findIndex(p=>visible(p));selectedMarker=selectedNote=-1;
      }
      callbacks.draft();refreshLayout();return;
    }
    if(el.hasAttribute('data-coverage-choice')){
      b.coverage=el.value;
      if(state.facets.some(f=>f.layout)){b.layoutDirty=true;callbacks.layoutChanged?.();}
      callbacks.draft();refreshLayout();return;
    }
    if(e.target.hasAttribute('data-roof-plan-notes')){b.showPlanNotes=e.target.checked;callbacks.draft();refreshLayout();return;}
    if(e.target.dataset.modelField==='basis'){b.basis=e.target.value;callbacks.draft();host.querySelector('.roof-overhangs').hidden=b.basis==='roof';for(const key of ['length','width'])host.querySelector(`[data-measure-diagram="${key}"]`).outerHTML=measurement(key,b.basis);preview();}
    if(e.target.dataset.modelField==='hipEnd'){b.hipEnd=e.target.value;callbacks.draft();preview();}
    if(e.target.hasAttribute('data-takeoff-flash')){b.flashMarkers=e.target.checked;host.querySelector('.roof-layout-accessory-message').textContent='';callbacks.draft();refreshAccessories(layout(),true);}
    if(e.target.dataset.takeoffCheck){b[e.target.dataset.takeoffCheck]=e.target.checked;callbacks.draft();refreshAccessories(layout(),true);}
    if(e.target.hasAttribute('data-roof-join-select'))updateJoinMessage();
    if(e.target===blockSelect){closeTools();const value=blockSelect.value;if(value.startsWith('note:'))selectNote(Number(value.slice(5)));else if(value.startsWith('marker:'))selectMarker(Number(value.slice(7)));else{selected=Number(value);selectedMarker=selectedNote=-1;}if(!visible(selection()||b)){b.planLevel='both';host.querySelector('[data-plan-level]').value='both';}refreshLayout();}
   }
   function onClick(e){
    const button=e.target.closest('button');if(!button)return;
    if(button.dataset.roofView){isoMode=button.dataset.roofView;b.viewMode=isoMode;callbacks.draft();refreshIsometric(layout());return;}
    if(button.dataset.roof3dTurn){if(button.dataset.roof3dTurn==='reset')setOrbit(45,35.264389682754654);else setOrbit(isometricAngle+Number(button.dataset.roof3dTurn),isoElevation);callbacks.draft();refreshIsometric(layout());return;}
    if(button.dataset.roofModel){b.kind=button.dataset.roofModel;if(b.kind==='tee')b.teeEqualRidge='1';if(['tee','cross'].includes(b.kind))b.basis='roof';if(b.kind==='cross'&&!(Number(b.branchPitch)>0))b.branchPitch=b.pitch;callbacks.draft();syncEditor();}
    if(button.dataset.layoutAction){
      try{layoutAction(button.dataset.layoutAction);}
      catch(error){message.textContent=error.message==='facets'?t('The worksheet supports a maximum of 100 faces.','La hoja de medidas admite hasta 100 caras.'):t('Check dimensions, overhangs and pitch before adding the block.','Revisa medidas, aleros y pendiente antes de agregar el bloque.');}
    }
   }
   // The host is replaced on language/import changes; remove previous handlers before rebinding.
   const labelResize=new ResizeObserver(()=>{labelPlan();refreshIsometric(layout());});
   labelResize.observe(stage);
   callbacks.cleanup?.();callbacks.setCleanup?.(()=>{labelResize.disconnect();tools.removeEventListener('keydown',onToolKey);host.removeEventListener('input',onInput);host.removeEventListener('change',onChange);host.removeEventListener('click',onClick);});
   host.refreshRoofAccessories=()=>refreshAccessories(layout(),true);
   preview();refreshLayout(true);
 }
 window.KN3XRoofVisual={render,defaults,caption,accessoryGuide,restoreBlocks,restoreMarkers,restoreAnnotations};
})();
