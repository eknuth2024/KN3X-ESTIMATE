/* Manual/calibrated roofing workspace. Measurements stay in the estimate document. */
(function(){
  'use strict';
  const $=id=>document.getElementById(id),es=()=>document.documentElement.lang==='es',t=(en,sp)=>es()?sp:en;
  const names={shingle:['Shingles — bundles','Shingles — paquetes'],metal:['Metal panels — material SqFt','Paneles metálicos — material SqFt'],underlay:['Underlayment — rolls','Membrana base — rollos'],labor:['Roof installation — squares','Instalación de techo — squares'],tearoff:['Tear-off — squares × layers','Retiro — squares × capas'],starter:['Starter strip — LinFt','Tira de arranque — LinFt'],drip:['Drip edge — LinFt','Borde de goteo — LinFt'],ridge:['Ridge / hip caps — LinFt','Cumbreras / limatesas — LinFt'],valley:['Valley treatment — LinFt','Tratamiento de valles — LinFt'],flashing:['Flashing — LinFt','Tapajuntas — LinFt'],barrier:['Ice / water barrier — LinFt','Barrera de agua — LinFt'],boots:['Pipe boots — each','Sellos de tubería — unidades'],vents:['Roof vents — each','Ventilaciones — unidades'],decking:['Decking replacement — SqFt','Reemplazo de base — SqFt'],disposal:['Disposal / hauling — loads','Escombros / transporte — cargas']};
  Object.assign(names,{starter_bundle:['Starter strip — bundles','Tira de arranque — paquetes'],ridge_bundle:['Ridge / hip caps — bundles','Cumbreras / limatesas — paquetes'],drip_piece:['Drip edge — pieces','Borde de goteo — piezas'],barrier_roll:['Water barrier — rolls','Barrera de agua — rollos'],valley_roll:['Valley lining — rolls','Revestimiento de valles — rollos'],decking_sheet:['Decking replacement — sheets','Reemplazo de base — láminas'],nails_box:['Shingle nails — boxes','Clavos de shingles — cajas'],screws_box:['Metal fasteners — boxes','Fijaciones de metal — cajas']});
  Object.assign(names,{decking_labor:['Decking replacement — labor per sheet','Cambio de base — mano de obra por lámina'],chimney:['Chimney flashing — supply & installation','Tapajuntas de chimenea — suministro e instalación'],ridge_vent:['Ridge vent — supply, 4 ft section','Ventilación de cumbrera — suministro, sección de 4 ft'],cap_nails:['Cap nails — supply, 2,000-count box','Clavos con tapa — suministro, caja de 2,000'],sealant:['Roof sealant — supply, 10.1 oz tube','Sellador de techo — suministro, tubo de 10.1 oz'],protection:['Property protection — job','Protección del inmueble — trabajo'],cleanup:['Final cleanup — job','Limpieza final — trabajo'],delivery:['Material delivery — trip','Entrega de materiales — viaje'],permit_allowance:['Permit allowance — verify actual fee','Provisión de permisos — verificar tarifa real'],extra_ton:['Disposal overage — extra ton','Sobrepeso de escombros — tonelada adicional']});
  names.decking=['Decking — material only, SqFt','Base — solo material, pies²'];names.decking_sheet=['Decking — material only, sheet','Base — solo material, lámina'];
  names.labor=['Roofing crew labor — installation / square','Cuadrilla de roofing — instalación / square'];
  names.tearoff=['Roofing crew labor — tear-off / square × layer','Cuadrilla de roofing — demolición / square × capa'];
  const supplyKeys=new Set(['shingle','metal','underlay','starter','drip','ridge','valley','flashing','barrier','boots','vents','decking','starter_bundle','ridge_bundle','drip_piece','barrier_roll','valley_roll','decking_sheet','nails_box','screws_box']);
  for(const key of supplyKeys)names[key]=[names[key][0]+' · supply only',names[key][1]+' · solo suministro'];
  names.complete=['Complete roof replacement — supply & installation','Reemplazo completo de techo — suministro e instalación'];
  const unitText=unit=>({sqft:'SqFt',linft:'LinFt',square:'square',bundle:t('bundles','paquetes'),roll:t('rolls','rollos'),sheet:t('sheets','láminas'),box:t('boxes','cajas'),each:t('units','unidades'),job:t('jobs','trabajos'),trip:t('trips','viajes'),ton:t('tons','toneladas')})[unit]||unit;
  const defaults=()=>({version:1,measurementSource:'template',clientScope:[],clientPlan:null,pricingVersion:'selling-25-v1',material:'shingle',waste:'10',coverage:'',underlay:'',layers:'1',disposalMode:'auto',facets:[],scale:{points:[],feet:''},image:'',imageWidth:0,imageHeight:0,rates:{},referenceAutoRates:{},manualRates:{},products:window.KN3XRoofProducts?.defaults()||{},visual:window.KN3XRoofVisual?.defaults()||{},...Object.fromEntries(['starter','drip','ridge','valley','flashing','barrier','boots','vents','decking','disposal'].map(k=>[k,'']))});
  let state=defaults(),drawing=null,pending=[],result=null,imageBusy=false,imageGeneration=0;
  const escape=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const panel=document.createElement('section');panel.id='roofingEstimator';panel.className='no-print';panel.hidden=true;
  $('estimateServicePanel').before(panel);
  const label=(title,control)=>`<label>${title}${control}</label>`;
  const measure=(title,key,basis,shape)=>window.KN3XRoofVisual?.caption(title,key,basis,shape)||title;
  function input(key,title,opts={}){
    const guide=window.KN3XRoofVisual?.accessoryGuide?.(key==='coverage'&&state.material==='metal'?'metalCoverage':key);
    const control=`<input data-roof-key="${key}" type="number" min="${opts.positive?'0.0001':'0'}" step="any" inputmode="decimal" value="${escape(state[key])}" ${guide?`aria-describedby="roof-guide-${key}"`:''} ${key==='disposal'&&state.disposalMode==='auto'?'readonly':''}>`;
    return guide?`<div class="roof-accessory-field"><label>${title}${control}</label><div id="roof-guide-${key}">${guide}</div></div>`:label(measure(title,key),control);
  }
  function render(){
    const active=document.activeElement?.dataset?.roofKey;
    const activeMaterialId=active==='material'?document.activeElement.id:null;
    const materialOptions=`<option value="shingle">Shingles</option><option value="metal">${t('Metal roofing · exposed fasteners','Techo metálico · fijación expuesta')}</option>`;
    panel.innerHTML=`<h3>${t('ROOFING · MEASUREMENTS & MATERIALS','ROOFING · MEDIDAS Y MATERIALES')}</h3>
      <h4>1. ${t('Choose how to measure','Elige cómo medir')}</h4>
      ${label(t('Source of measurements','Origen de las medidas'),`<select id="roofMeasurementSource"><option value="template">${t('Roof template: length, width and pitch','Plantilla de techo: largo, ancho y pendiente')}</option><option value="image">${t('Image or roof plan with a known scale','Imagen o plano con escala conocida')}</option><option value="manual">${t('Manual measurements by roof face','Medidas manuales por cada cara')}</option></select>`)}
      ${label(t('Roofing material type','Tipo de material del techo'),`<select id="roofMaterialType" data-roof-key="material">${materialOptions}</select>`)}
      <p>${t('Switch methods to add another face or block. Measurements already added stay below.','Cambia de método para agregar otra cara o bloque. Las medidas que ya agregaste se conservan abajo.')}</p>
      <h4>2. ${t('Enter and review measurements','Introduce y revisa las medidas')}</h4>
      <div id="roofVisualGuide"></div>
      <div id="roofImageMethod">
      ${label(t('Upload JPG, PNG or WebP · top-down view','Subir JPG, PNG o WebP · vista superior'),'<input type="file" id="roofImageFile" accept="image/jpeg,image/png,image/webp">')}
      <p>${t('Avoid angled photos. Calibrate a known horizontal distance; the image does not determine pitch. Tap vertices in order; do not overlap roof faces.','Evita fotos inclinadas. Calibra una distancia horizontal conocida; la imagen no determina la pendiente. Toca los vértices en orden y no superpongas secciones.')}</p>
      ${state.image?`<div class="roof-stage"><img id="roofImage" alt="${t('Uploaded roof measurement reference','Referencia del techo para medición')}" src="${state.image}"><svg id="roofOverlay" viewBox="0 0 ${state.imageWidth} ${state.imageHeight}" aria-label="${t('Tap to mark measurement points','Toca para marcar puntos de medición')}"></svg></div>
      <div class="roof-actions"><button type="button" data-action="scale">${t('Mark 2 scale points','Marcar 2 puntos de escala')}</button><button type="button" data-action="polygon">${t('Draw roof face','Dibujar sección')}</button><button type="button" data-action="undo">${t('Undo point','Deshacer punto')}</button><button type="button" data-action="finish">${t('Finish face','Cerrar sección')}</button><button type="button" data-action="cancel">${t('Cancel drawing','Cancelar dibujo')}</button></div>
      <div class="roof-grid">${label(measure(t('Real distance between scale points (ft)','Distancia real entre puntos de escala (ft)'),'image'),`<input id="roofScaleFeet" type="number" min="0.0001" step="any" inputmode="decimal" value="${escape(state.scale.feet)}">`)}<p id="roofScaleStatus"></p></div>`:''}
      <div id="roofDrawingStatus" role="status"></div>
      </div>
      <div id="roofFacesSection"><h5>${t('Faces added to the measurement worksheet','Secciones agregadas a la hoja de medidas')}</h5>
      <p>${t('Choose Horizontal or Measured on slope for each manual face. Image faces are horizontal projections. Pitch is rise per 12 inches (6 means 6/12; 0 means flat). Include overhangs once only.','Elige Horizontal o Medido sobre pendiente en cada sección manual. Las caras de imagen son proyecciones horizontales. Pendiente: subida por cada 12 pulgadas (6 significa 6/12; 0 es plano). Incluye los aleros una sola vez.')}</p>
      <div id="roofFacets"></div><button type="button" id="roofAddManualFace" data-action="facet">+ ${t('Add manual roof face','Agregar sección manual')}</button>
      </div>
      <h4>3. ${t('Product coverage & accessories','Cobertura del producto y accesorios')}</h4>
      <div class="roof-grid"><div class="roof-accessory-field">${label(t('Roofing material','Material del techo'),`<select id="roofMaterialDetails" data-roof-key="material" aria-describedby="roof-guide-material">${materialOptions}</select>`)}<div id="roof-guide-material">${window.KN3XRoofVisual?.accessoryGuide?.(state.material==='metal'?'metalMaterial':'shingleMaterial')||''}</div></div>${input('waste',t('Material waste (%) — adjustable','Desperdicio de material (%) — ajustable'))}</div>
      <div class="roof-grid">${input('coverage',state.material==='metal'?t('Metal panel effective width (in)','Ancho útil del panel metálico (in)'):t('Shingle bundle coverage (SqFt)','Cobertura por paquete de shingles (SqFt)'))}${input('underlay',t('Underlayment usable coverage / roll (SqFt)','Cobertura útil de membrana / rollo (SqFt)'))}${input('layers',t('Demolition: existing layers to remove (0 = new construction)','Demolición: capas existentes a retirar (0 = techo nuevo sin retiro)'))}</div>
      <h4>${t('Where to measure each roof accessory','Dónde medir cada accesorio del techo')}</h4>
      <p>${t('Orange marks the part described in each drawing. The applied drawing updates measured accessories. Place objects or trace valleys in the plan; review quantities and correct any manually if needed. Leave a field blank if it does not apply.','El naranja marca la pieza o el tramo de cada dibujo. El plano aplicado actualiza los accesorios. Coloca piezas o traza limahoyas en el plano; revisa las cantidades y corrige manualmente cuando haga falta. Si no aplica, deja el campo en blanco.')}</p>
      <div class="roof-grid">${['starter','drip','ridge','valley','flashing','barrier'].map(k=>input(k,names[k][es()?1:0])).join('')}</div>
      <h4>${t('Other items','Otros materiales y cantidades')}</h4>
      <div class="roof-grid">${['boots','vents','decking'].map(k=>input(k,names[k][es()?1:0])).join('')}</div>
      <h4>${t('Debris removal','Retiro de escombros')}</h4>
      <div class="roof-grid">
        ${label(t('Load calculation','Cálculo de cargas'),`<select data-roof-key="disposalMode"><option value="auto" ${state.disposalMode==='auto'?'selected':''}>${t('Automatic from roof measurements','Automático según medidas del techo')}</option><option value="manual" ${state.disposalMode==='manual'?'selected':''}>${t('Manual loads','Cargas manuales')}</option></select>`)}
        ${label(t('Capacity per load (SqFt of one layer)','Capacidad por carga (SqFt de una capa)'),`<input data-roof-disposal-capacity type="number" min="1" step="any" inputmode="decimal" value="${escape(state.visual.disposalCapacity)}" ${state.disposalMode==='manual'?'disabled':''}>`)}
        ${input('disposal',names.disposal[es()?1:0])}
      </div>
      <p>${t('Automatic loads = actual roof area × layers ÷ capacity, rounded up. Default: 2,000 SqFt per layer (~6,000 lb at 300 lb/square). Heavy roofing may require a smaller capacity. Confirm with the hauler before ordering.','Cargas automáticas = área real × capas ÷ capacidad, redondeado hacia arriba. Predeterminado: 2,000 SqFt por capa (~6,000 lb a 300 lb/square). Los techos pesados pueden requerir menor capacidad. Confirma con el transportista antes de contratar.')}</p>
      <div id="roofProductSettings"></div>
      <p>${t('Review calculated and manually entered accessory lengths. Use product coverage after overlaps. Metal is priced by material area; rectangular-face panel counts are layout references, not a fabrication cut list. Hidden decking damage is not inferred.','Revisa las longitudes calculadas y manuales de accesorios. Usa cobertura útil después de solapes. El metal se cotiza por área de material; los paneles de secciones rectangulares son orientativos, no una lista de corte. No se deducen daños ocultos de la base.')}</p>
      <h4>4. ${t('Review quantities & prices','Revisar cantidades y precios')}</h4>
      <div class="roof-actions"><button type="button" data-action="calculate">${t('Calculate quantities','Calcular cantidades')}</button><button type="button" data-action="reset">${t('Reset roofing measurements','Reiniciar medidas de roofing')}</button></div>
      <details class="roof-product-settings"><summary>${t('Selling rates & reference costs','Precios de venta y costos de referencia')}</summary>
      <div class="roof-reference-box"><h4>${t('Customer selling prices · commercial allowance included','Precios finales al cliente · recargo comercial incluido')}</h4><p>${t('New catalog rates include a 25% markup on material and crew reference costs (20% gross margin before overhead). Unit prices are selling prices: do not add the markup again. Tax is handled separately by the estimate. Actual profit depends on confirmed costs and scope.','Las tarifas nuevas incluyen 25% de recargo sobre referencias de materiales y cuadrilla (20% de margen bruto antes de gastos generales). Los precios unitarios son de venta: no sumes otra vez ese recargo. El presupuesto calcula impuestos aparte. La utilidad real depende de costos y alcance confirmados.')}</p><p>${state.pricingVersion==='selling-25-v1'?t('This breakdown is internal. The customer receives every scope item and one complete price, without material or installer rates.','Este desglose es interno. El cliente recibe todas las partidas detalladas del alcance y un único precio completo, sin tarifas de materiales o instaladores.'):t('This saved worksheet keeps its previous rates. Use the button below to update recognized reference costs to selling prices; custom prices are preserved. Existing estimate rows change only when you transfer.','Esta hoja guardada conserva las tarifas anteriores. El botón actualiza costos de referencia reconocidos a precios de venta; conserva precios personalizados. Las partidas existentes cambian solo al transferir.')}</p><button type="button" data-action="reference">${t('Apply customer selling rates','Aplicar precios finales al cliente')}</button><details><summary>${t('Internal price basis & sources','Base interna de precios y fuentes')}</summary><p>${t('Checked December 20, 2026. Austin architectural shingles approximately $450–$700 per actual square installed; scopes vary. Home Depot posted volume pricing is applied to unedited reference rates when the threshold is reached. Comparison only, not an additional charge. Product coverages and job allowances must be verified.','Consulta: 20 de diciembre de 2026. Shingles arquitectónicos en Austin aproximadamente $450–$700 por square real instalado; varía el alcance. Se aplican los precios públicos por volumen de Home Depot a las tarifas de referencia sin editar cuando se alcanza el mínimo. Solo comparación, no un cargo adicional. Verifica coberturas y provisiones del trabajo.')}</p>${Object.entries(window.KN3XRoofReferences?.entries||{}).map(([k,e])=>`<p><strong>${names[k][es()?1:0]} · ${t('Selling','Venta')} $${e.price.toFixed(2)}</strong><br>${t('Reference cost','Costo de referencia')}: $${e.cost.toFixed(2)} · ${escape(e.product)}${e.bulkPrice?' · '+t('Volume price','Venta por volumen')+' $'+e.bulkPrice.toFixed(2)+' ('+e.bulkMin+'+)':''} · <a href="${window.KN3XRoofReferences.sources[e.source]}" target="_blank" rel="noopener">${e.allowance?t('Planning allowance — verify','Provisión estimada — verificar'):t('Supplier reference','Referencia de proveedor')}</a></p>`).join('')}</details></div>
      </details>
      <div id="roofOutput" role="status"></div><div id="roofPurchaseList"></div><div id="roofClientPreview"></div><details class="roof-product-settings"><summary>${t('Internal calculation · not shown to the customer','Cálculo interno · no se muestra al cliente')}</summary><div id="roofPrices"></div></details>
      <p>${t('Internal rates include the commercial allowance. The customer sees every scope item and one complete job price; internal unit rates are hidden.','El cálculo interno incluye el recargo comercial. El cliente ve todas las partidas del alcance y un precio completo; las tarifas unitarias internas se ocultan.')}</p>
      <button type="button" class="roof-primary roof-step" data-action="transfer"><span class="roof-step-number">3</span><span>${t('Add / update roofing items in estimate','Agregar / actualizar partidas de roofing en el presupuesto')}</span></button>
      <p>${t('The image and measurement worksheet stay in the saved estimate; only transferred service items go into the customer PDF. Recalculate and update items after changing measurements.','La imagen y la hoja de medidas se guardan con el presupuesto; solo las partidas transferidas pasan al PDF del cliente. Recalcula y actualiza las partidas después de cambiar medidas.')}</p>`;
    $('roofMeasurementSource').value=state.measurementSource;
    panel.querySelectorAll('[data-roof-key=material]').forEach(select=>select.value=state.material);
    window.KN3XRoofProducts?.render($('roofProductSettings'),state);
    window.KN3XRoofVisual?.render($('roofVisualGuide'),state,{draft(){},applyLayout,applyAccessories,syncAccessories(values){return applyAccessories(values,false,true);},layoutChanged:changed});
    renderFacets();draw();changed();if(activeMaterialId)$(activeMaterialId)?.focus({preventScroll:true});else if(active)panel.querySelector(`[data-roof-key="${active}"]`)?.focus();
  }
  function applyLayout(layout,takeoff){
    if(layout.overlaps.size)return false;
    const other=state.facets.filter(f=>!f.layout);
    const multi=new Set(layout.parts.map(p=>p.block.level||'1')).size>1;
    const facets=layout.parts.flatMap(({model,block},i)=>model.facets.map(({plan,...f})=>({...f,layout:true,name:(multi?t('Level ','Nivel ')+block.level+' · ':'')+t('Block ','Bloque ')+(i+1)+' · '+f.name})));
    if(other.length+facets.length>100)throw new Error('facets');
    if(other.length&&facets.length&&!confirm(t('This drawing will be added to existing manual, image or older template faces. Keep them only if they represent separate roof areas. Continue?','El plano se sumará a las caras manuales, de imagen o de plantillas anteriores. Consérvalas solo si representan áreas distintas. ¿Continuar?')))return false;
    state.facets=[...other,...facets];
    state.visual.layoutDirty=false;
    if(facets.length)prepareFirstRoof();
    drawing=null;pending=[];
    const accessoriesApplied=facets.length&&!other.length&&takeoff?applyAccessories(takeoff,true):!facets.length?applyAccessories({},true):false;
    changed();renderFacets();draw();
    return {accessoriesApplied};
  }
  function applyAccessories(values,automatic=false,preserveManual=false){
    if(!automatic&&(state.visual.layoutDirty||!state.facets.some(f=>f.layout))){
      alert(t('Use the current drawing for quantities before filling the accessory fields.','Usa primero el plano actual para calcular cantidades; después llena los campos de accesorios.'));
      return false;
    }
    const {dripRuns,...lengths}=values;
    const updates=Object.fromEntries(Object.entries(lengths).map(([k,v])=>[k,String(Math.round(v*100)/100)]));
    if(Array.isArray(dripRuns))updates.dripRuns=dripRuns.map(n=>Number(n.toFixed(4))).filter(n=>n>0).join(', ');
    const previous=state.visual.generatedAccessories||{};
    const current=key=>key==='dripRuns'?String(state.products.dripRuns||''):String(state[key]??'');
    // Clear an old calculated value only if the user has kept it unchanged.
    for(const [key,value] of Object.entries(previous))if(key!=='disposal'&&!(key in updates)&&current(key)===value)updates[key]='';
    const conflicts=Object.entries(updates).filter(([key,value])=>current(key)!==''&&current(key)!==value&&current(key)!==previous[key]).map(([key])=>key);
    if(conflicts.length&&preserveManual){
      if(conflicts.includes('drip')||conflicts.includes('dripRuns'))conflicts.push('drip','dripRuns');
      for(const key of conflicts)delete updates[key];
    }else if(conflicts.length&&!confirm(t('Replace the existing manually entered accessory quantities with the calculated values?','¿Reemplazar las cantidades de accesorios ingresadas manualmente por las calculadas?')))return false;
    for(const [key,value] of Object.entries(updates)){
      if(key==='dripRuns'){state.products.dripRuns=value;const field=panel.querySelector('[data-roof-product=dripRuns]');if(field)field.value=value;}
      else{state[key]=value;panel.querySelector(`[data-roof-key="${key}"]`).value=value;}
    }
    state.visual.generatedAccessories=Object.fromEntries(Object.entries(updates).filter(([,value])=>value!==''));
    if(!automatic)changed();
    return true;
  }
  function syncMeasurementSource(){
    const source=state.measurementSource;
    $('roofVisualGuide').hidden=source!=='template';
    $('roofImageMethod').hidden=source!=='image';
    $('roofFacesSection').hidden=source!=='manual'&&!state.facets.length;
    $('roofAddManualFace').hidden=source!=='manual';
  }
  function renderFacets(){
    syncMeasurementSource();
    $('roofFacets').innerHTML=state.facets.map((f,i)=>`<div class="roof-facet" data-facet="${i}" style="--roof-face-color:${['#2286c8','#d97627','#24957d','#9567cb'][i%4]}"><div class="roof-facet-head"><span class="roof-face-index">F${i+1}</span><input data-facet-key="name" aria-label="${t('Roof face name','Nombre de sección')}" maxlength="80" value="${escape(f.name)}">${f.modelPoints?.length?'':`<button type="button" data-remove="${i}" aria-label="${t('Remove roof face','Eliminar sección')}">×</button>`}</div><div class="roof-grid">${f.modelPoints?.length?`<p>${t('Connected roof face · measured from the roof drawing. Edit the block to change geometry.','Cara conectada · calculada desde el plano. Edita el bloque para cambiar la geometría.')}</p>`:f.points?.length?`<p>${t('Drawn face · calibrated horizontal projection; outer roof edge includes overhangs.','Cara dibujada · proyección horizontal calibrada; el borde exterior ya incluye aleros.')}</p>`:
      label(t('Measurement basis','Tipo de medida'),`<select data-facet-key="basis"><option value="horizontal" ${f.basis!=='surface'?'selected':''}>${t('Horizontal · apply pitch','Horizontal · aplicar pendiente')}</option><option value="surface" ${f.basis==='surface'?'selected':''}>${t('Measured on slope · no extra factor','Medido sobre pendiente · sin factor adicional')}</option></select>`)+
      label(t('Face shape','Forma de la cara'),`<select data-facet-key="shape">${[['rectangle',t('Rectangle','Rectángulo')],['triangle',t('Triangle','Triángulo')],['trapezoid',t('Trapezoid','Trapecio')]].map(([key,name])=>`<option value="${key}" ${(f.shape||'rectangle')===key?'selected':''}>${name}</option>`).join('')}</select>`)+
      label(measure(f.shape&&f.shape!=='rectangle'?t('Perpendicular height (ft)','Altura perpendicular (ft)'):f.basis==='surface'?t('Length on slope (ft)','Largo sobre pendiente (ft)'):t('Horizontal run: eave to ridge (ft)','Recorrido horizontal: alero a cumbrera (ft)'),f.shape&&f.shape!=='rectangle'?'faceRun':f.basis==='surface'?'surface':'run',f.basis,f.shape),`<input data-facet-key="length" type="number" min="0" step="any" inputmode="decimal" value="${escape(f.length)}">`)+
      label(measure(f.shape&&f.shape!=='rectangle'?t('Base / first parallel side (ft)','Base / primer lado paralelo (ft)'):t('Width along eave (ft)','Ancho a lo largo del alero (ft)'),'faceWidth',f.basis,f.shape),`<input data-facet-key="width" type="number" min="0" step="any" inputmode="decimal" value="${escape(f.width)}">`)+
      (f.shape==='trapezoid'?label(measure(t('Second parallel side (ft)','Segundo lado paralelo (ft)'),'faceTop',f.basis,f.shape),`<input data-facet-key="topWidth" type="number" min="0" step="any" inputmode="decimal" value="${escape(f.topWidth)}">`):'')}
      ${label(measure(t('Pitch — rise / 12','Pendiente — subida / 12'),'pitch'),`<input data-facet-key="pitch" type="number" min="0" max="36" step="any" inputmode="decimal" placeholder="6 = 6/12" value="${escape(f.pitch)}" ${f.modelPoints?.length?'readonly':''}>`)}</div><p class="roof-face-area" data-face-area="${i}"></p></div>`).join('');
    updateFaceAreas();
  }
  function updateFaceAreas(){state.facets.forEach((f,i)=>{const el=panel.querySelector(`[data-face-area="${i}"]`);if(!el)return;try{const a=KN3XRoofMath.measureFacets({...state,facets:[f]})[0],fmt=n=>n.toLocaleString(es()?'es-US':'en-US',{maximumFractionDigits:2});el.textContent=t(`Horizontal: ${fmt(a.ground)} SqFt → actual: ${fmt(a.area)} SqFt${f.basis==='surface'?' · pitch already included':''}`,`Horizontal: ${fmt(a.ground)} SqFt → real: ${fmt(a.area)} SqFt${f.basis==='surface'?' · pendiente ya incluida':''}`);}catch{el.textContent=t('Complete the measurements to see this face area.','Completa las medidas para ver el área de esta cara.');}});}
  function prepareFirstRoof(){
    
    window.KN3XRoofReferences?.prepare(state);
    for(const key of ['coverage','underlay']){const el=panel.querySelector(`[data-roof-key="${key}"]`);if(el)el.value=state[key];}
    window.KN3XRoofProducts?.render($('roofProductSettings'),state);
  }
  function syncDisposalControl(){
    const automatic=state.disposalMode==='auto',field=panel.querySelector('[data-roof-key=disposal]'),capacity=panel.querySelector('[data-roof-disposal-capacity]');
    if(automatic)state.disposal=result?String(result.lines.find(line=>line.key==='disposal')?.qty||0):'';
    if(field){field.readOnly=automatic;if(automatic)field.value=state.disposal;}
    if(capacity)capacity.disabled=!automatic;
  }
  function changed(){
    result=null;syncDisposalControl();$('roofOutput').textContent=t('Complete the measurements and product coverage. Purchase quantities update automatically.','Completa medidas y coberturas. Las cantidades de compra se actualizan automáticamente.');$('roofPrices').replaceChildren();$('roofPurchaseList')?.replaceChildren();$('roofClientPreview')?.replaceChildren();
    if(state.visual.layoutDirty&&state.facets.some(f=>f.layout)){showError('layout-dirty');return;}
    if(!state.facets.length)return;
    try{KN3XRoofMath.calculate(state);}catch(err){if(['layers','disposalCapacity'].includes(err.message))showError(err.message);return;}
    calculate();
  }
  function draw(){
    const svg=$('roofOverlay');if(!svg)return;
    const pos=p=>`${p[0]*state.imageWidth},${p[1]*state.imageHeight}`;
    svg.innerHTML=state.facets.filter(f=>f.points?.length).map(f=>`<polygon points="${f.points.map(pos).join(' ')}"/>`).join('')+(state.scale.points.length?`<polyline points="${state.scale.points.map(pos).join(' ')}"/>`:'')+(pending.length?`<polyline points="${pending.map(pos).join(' ')}"/>`:'')+pending.map(p=>`<circle cx="${p[0]*state.imageWidth}" cy="${p[1]*state.imageHeight}" r="${state.imageWidth/90}"/>`).join('');
    $('roofScaleStatus').textContent=state.scale.points.length===2&&Number(state.scale.feet)>0?t('Scale calibrated.','Escala calibrada.'):t('Scale not calibrated yet.','Escala pendiente de calibración.');
    $('roofDrawingStatus').textContent=drawing==='scale'?t(`Scale: ${pending.length}/2 points. Tap the ends of a known distance.`,`Escala: ${pending.length}/2 puntos. Toca los extremos de una distancia conocida.`):drawing==='polygon'?t(`Face: ${pending.length} vertices. Finish after at least 3 points.`,`Sección: ${pending.length} vértices. Cierra después de al menos 3 puntos.`):'';
  }
  function showError(code){
    const errors={facets:['Add at least one roof face.','Agrega al menos una sección.'],pitch:['Enter the pitch for every face (0–36).','Introduce la pendiente de cada sección (0–36).'],dimensions:['Enter positive horizontal length and width.','Introduce largo y ancho horizontales mayores que cero.'],scale:['Mark two scale points and enter their real distance.','Marca dos puntos de escala e introduce su distancia real.'],polygon:['The face crosses itself or has no area. Draw it again.','La sección se cruza o no tiene área. Dibújala de nuevo.'],waste:['Waste must be between 0 and 100%.','El desperdicio debe estar entre 0 y 100%.'],coverage:['Enter positive product coverage / panel width.','Introduce una cobertura o ancho útil mayor que cero.'],underlay:['Enter usable underlayment coverage per roll.','Introduce la cobertura útil de membrana por rollo.']};
    errors.disposalCapacity=['Enter a positive capacity per debris load.','Introduce una capacidad positiva por carga de escombros.'];
    errors.layers=['Enter the whole number of existing roof layers (0, 1, 2…).','Introduce el número entero de capas existentes (0, 1, 2…).'];
    errors.products=['Check product coverage, paired fastener fields and overlap (less than piece length). Percentages must be 0–100.','Revisa coberturas, los dos campos de fijaciones y solape (menor que el largo de pieza). Los porcentajes deben estar entre 0 y 100.'];
    errors.dripRuns=['Drip runs must be positive lengths separated by commas, and total the measured drip edge.','Los tramos de goteo deben ser positivos, separados por comas, y sumar el goteo medido.'];
    errors['layout-dirty']=['Apply the updated roof drawing before calculating quantities.','Aplica el plano actualizado antes de calcular cantidades.'];
    $('roofOutput').textContent=(errors[code]||['Check quantities: use nonnegative numbers.','Revisa las cantidades: usa números no negativos.'])[es()?1:0];
  }
  function calculate(){
    if(state.visual.layoutDirty&&state.facets.some(f=>f.layout)){showError('layout-dirty');return false;}
    $('roofPurchaseList').replaceChildren();$('roofPrices').replaceChildren();
    try{result=KN3XRoofMath.calculate(state);window.KN3XRoofReferences?.quantityRates(state,result.lines);}catch(err){result=null;syncDisposalControl();showError(err.message);return false;}
    syncDisposalControl();
    const fmt=n=>Number(n).toLocaleString(es()?'es-US':'en-US',{maximumFractionDigits:2});
    const out=$('roofOutput');out.replaceChildren();const summary=document.createElement('div');summary.className='roof-summary';summary.textContent=t(`Horizontal footprint: ${fmt(result.facets.reduce((n,f)=>n+f.ground,0))} SqFt · Actual roof: ${fmt(result.area)} SqFt · ${fmt(result.squares)} squares · Material + waste: ${fmt(result.orderArea)} SqFt`,`Huella horizontal: ${fmt(result.facets.reduce((n,f)=>n+f.ground,0))} SqFt · Techo real: ${fmt(result.area)} SqFt · ${fmt(result.squares)} squares · Material + desperdicio: ${fmt(result.orderArea)} SqFt`);out.append(summary);
    result.facets.forEach(f=>{const p=document.createElement('p');p.textContent=`${f.name}: ${fmt(f.ground)} SqFt ${t('horizontal','horizontal')} → ${fmt(f.area)} SqFt ${t('actual','real')} · ${fmt(Number(f.pitch))}/12`;out.append(p);});
    result.panels.forEach(p=>{const el=document.createElement('p');el.textContent=t(`${p.name}: approximately ${p.count} panels × ${fmt(p.length)} ft long (before cuts / waste; verify layout).`,`${p.name}: aproximadamente ${p.count} paneles × ${fmt(p.length)} ft de largo (antes de cortes / desperdicio; verifica distribución).`);out.append(el);});
    if(state.material==='shingle'&&result.facets.some(f=>Number(f.pitch)<2)){const p=document.createElement('p');p.textContent=t('Shingles selected on a pitch below 2/12: choose an appropriate roof system before transferring.','Shingles con pendiente menor que 2/12: selecciona un sistema adecuado antes de transferir.');out.append(p);}
    const shopping=result.lines.filter(l=>l.required!=null);
    $('roofPurchaseList').innerHTML=`<div class="roof-purchase-heading"><h4>${t('Purchase quantities · review before ordering','Cantidades de compra · revisar antes de ordenar')}</h4><button type="button" data-action="print-purchases">${t('Print / PDF','Imprimir / PDF')}</button></div><div class="roof-purchase-cards">${shopping.map(l=>`<article><strong>${names[l.key][es()?1:0]}</strong><span>${t('Required','Necesario')}: ${fmt(l.required)} ${unitText(l.measureUnit)}</span><b>${t('Buy / quote','Comprar / cotizar')}: ${fmt(l.qty)} ${unitText(l.unit)}</b><small>${l.key==='drip_piece'?t(`${l.runCount} runs · ${fmt(l.coverage)} ft/piece · ${fmt(l.overlapIn)} in overlap. Check cuts.`,`${l.runCount} tramos · ${fmt(l.coverage)} ft/pieza · ${fmt(l.overlapIn)} in de solape. Revisa cortes.`):l.coverage===1&&l.unit===l.measureUnit?t('Measured quantity; enter package coverage to convert accessories.','Cantidad medida; introduce cobertura para convertir los accesorios a presentaciones.'):t(`Coverage / unit: ${fmt(l.coverage)} ${unitText(l.measureUnit)}`,`Cobertura / unidad: ${fmt(l.coverage)} ${unitText(l.measureUnit)}`)}</small></article>`).join('')}</div><h4>${t('Internal calculation rates','Tarifas internas de cálculo')}</h4>`;
    $('roofPrices').innerHTML=priceGroups.map(group=>{
      const lines=result.lines.filter(l=>priceGroup(l.key)===group.key);
      if(!lines.length)return '';
      return `<section class="roof-product-settings roof-price-group"><h4>${t(...group.name)} <span data-roof-group-total="${group.key}" class="roof-group-price"></span></h4>${lines.map(l=>`<div class="roof-price-line"><span>${names[l.key][es()?1:0]}<br><small>${fmt(l.qty)} ${unitText(l.unit)}${l.key==='labor'?' · '+fmt(result.area)+' SqFt':''}</small></span><strong data-roof-line-total="${l.key}">—</strong>${label('$ / '+unitText(l.unit),`<input data-roof-rate="${l.key}" type="number" min="0" step="0.01" inputmode="decimal" value="${escape(state.rates[l.key]??'')}">`)}</div>`).join('')}</section>`;
    }).join('');priceSummary();return true;
  }
  function printPurchaseSummary(){
    if(!calculate())return;
    const values=id=>$(id)?.value?.trim()||'';
    const title=t('Roofing · measurements & purchase quantities','Roofing · medidas y cantidades de compra');
    const project=[
      [t('Estimate','Presupuesto'),values('inputEstNum')],
      [t('Client / project','Cliente / proyecto'),values('inputClientName')],
      [t('Job site','Dirección de la obra'),values('inputAddress')],
      [t('Date','Fecha'),values('fechaActual')]
    ].filter(([,value])=>value);
    const summary=$('roofOutput').innerHTML;
    const cards=$('roofPurchaseList').querySelector('.roof-purchase-cards')?.outerHTML||'';
    const logo=escape(new URL('logo.PNG',document.baseURI).href);
    const report=window.open('','_blank');
    if(!report){alert(t('Allow pop-ups to open the printable summary.','Permite las ventanas emergentes para abrir el resumen imprimible.'));return;}
    report.document.write(`<!doctype html><html lang="${es()?'es':'en'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escape(title)} · ${escape(values('inputEstNum'))}</title><style>
      @page{size:letter;margin:12mm}
      *{box-sizing:border-box}
      body{font:12px/1.45 Arial,sans-serif;color:#24384e;margin:0;background:#fff}
      main{max-width:850px;margin:auto;padding:18px}
      header{display:flex;justify-content:space-between;align-items:center;gap:16px;border-bottom:2px solid #db791f;padding-bottom:10px;margin-bottom:12px}
      header img{width:138px;max-height:55px;object-fit:contain;object-position:left center}
      header h1{margin:0;font-size:17px;line-height:1.2;text-align:right;color:#20334b}
      .project-info{display:grid;grid-template-columns:1fr 1fr;gap:4px 18px;margin:0 0 14px}
      .project-info div{overflow-wrap:anywhere}.project-info b{font-weight:700}
      .roof-summary{background:#d5e6f1;border:1px solid #b6cbd9;border-radius:11px;padding:10px 12px;font-weight:700;margin-bottom:6px}
      #measurements p{margin:2px 0;font-size:11px;break-inside:avoid}
      h2{font-size:14px;margin:14px 0 8px;break-after:avoid}
      .roof-purchase-cards{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
      .roof-purchase-cards article{display:flex;flex-direction:column;gap:3px;border:1px solid #b6cbd9;background:#e4f0f7;border-radius:12px;padding:10px;break-inside:avoid;page-break-inside:avoid;overflow-wrap:anywhere;min-width:0}
      .roof-purchase-cards strong{font-size:12px}.roof-purchase-cards b{color:#0d6548}.roof-purchase-cards small{font-size:10px}
      .print-controls{display:flex;justify-content:flex-end;margin-bottom:12px}
      .print-controls button{background:#194c70;color:white;border:0;border-radius:20px;padding:10px 18px;font-weight:bold;cursor:pointer}
      @media screen and (max-width:500px){main{padding:12px}header img{width:105px}header h1{font-size:14px}.roof-purchase-cards{grid-template-columns:1fr}}
      @media print{body{print-color-adjust:exact;-webkit-print-color-adjust:exact}main{max-width:none;padding:0}.print-controls{display:none}}
    </style></head><body><main><div class="print-controls"><button type="button" onclick="window.print()">${t('Print / Save PDF','Imprimir / Guardar PDF')}</button></div><header><img src="${logo}" alt="KN3X Project LLC"><h1>${escape(title)}</h1></header><div class="project-info">${project.map(([label,value])=>`<div><b>${escape(label)}</b> · ${escape(value)}</div>`).join('')}</div><section id="measurements">${summary}</section><h2>${t('Purchase quantities · review before ordering','Cantidades de compra · revisar antes de ordenar')}</h2>${cards}</main></body></html>`);
    report.document.close();
    const images=[...report.document.images];
    Promise.all(images.map(img=>img.complete?Promise.resolve():new Promise(resolve=>{img.addEventListener('load',resolve,{once:true});img.addEventListener('error',resolve,{once:true});}))).then(()=>report.document.fonts?.ready).then(()=>{if(!report.closed){report.focus();report.print();}});
  }
  const priceGroups=[
    {key:'materials',name:['Materials · supply only','Materiales · solo suministro']},
    {key:'crew',name:['Roofing crew labor','Mano de obra · cuadrilla de roofing']},
    {key:'services',name:['Disposal & other services','Escombros y otros servicios']}
  ];
  const priceGroup=key=>['labor','tearoff','decking_labor'].includes(key)?'crew':['disposal','delivery','permit_allowance','extra_ton','protection','cleanup','chimney'].includes(key)?'services':'materials';
  function priceSummary(){
    if(!result)return;
    const money=n=>Number(n/100).toLocaleString('en-US',{style:'currency',currency:'USD'});
    const invalid=l=>state.rates[l.key]===''||state.rates[l.key]==null||!Number.isFinite(Number(state.rates[l.key]))||Number(state.rates[l.key])<0;
    const cents=l=>invalid(l)?0:Math.round(l.qty*Number(state.rates[l.key])*100);
    const missing=result.lines.filter(invalid),subtotal=result.lines.reduce((sum,l)=>sum+cents(l),0);
    for(const l of result.lines){const el=panel.querySelector(`[data-roof-line-total="${l.key}"]`);if(el)el.textContent=invalid(l)?'—':money(cents(l));}
    for(const group of priceGroups){const el=panel.querySelector(`[data-roof-group-total="${group.key}"]`);if(el)el.textContent=money(result.lines.filter(l=>priceGroup(l.key)===group.key).reduce((n,l)=>n+cents(l),0));}
    let el=$('roofPriceSummary');if(!el){el=document.createElement('div');el.id='roofPriceSummary';el.className='roof-summary';$('roofPrices').append(el);}
    const unitPrice=subtotal/result.area;
    el.innerHTML=`<strong>${t('Total before estimate tax','Total antes de impuestos del presupuesto')}: ${money(subtotal)}</strong><br>${t('Sale per actual roof SqFt','Venta por SqFt real de techo')}: ${money(unitPrice)} · ${t('per square (100 SqFt)','por square (100 SqFt)')}: ${money(unitPrice*100)}${missing.length?'<br>'+escape(t('Missing rates: ','Faltan precios: ')+missing.map(l=>names[l.key][es()?1:0]).join(', ')):''}`;
    if(state.material==='shingle'&&!missing.length&&Number(state.layers)>0){
      const market=document.createElement('p');
      market.textContent=t('Austin comparison: typical architectural roof replacement $4.50–$7.00 / actual SqFt before job-specific extras. '+(unitPrice>700?'Above the reference range; review dimensions, layers and rates.':''),'Comparación Austin: reemplazo arquitectónico típico $4.50–$7.00 / SqFt real antes de extras de obra. '+(unitPrice>700?'Por encima de la referencia; revisa dimensiones, capas y precios.':''));
      el.append(market);
    }
    clientPreview();
  }
  function clientPreview(){
    const host=$('roofClientPreview');if(!host||!result)return;
    const items=result.lines.map(l=>({serviceId:'roof_'+l.key,qty:l.qty,unit:l.unit,price:state.rates[l.key]}));
    const list=window.KN3XRoofClient.details(items);let price='';
    if(items.every(x=>x.price!==''&&x.price!=null&&Number.isFinite(Number(x.price))&&Number(x.price)>=0))price=window.KN3XRoofClient.project(items,es()?'es':'en')[0]?.price||'';
    const number=value=>Number(value).toLocaleString(es()?'es-US':'en-US',{maximumFractionDigits:2});
    const unit=value=>value==='square-layer'?t('sq × layers','sq × capas'):unitText(value);
    host.innerHTML=`<div class="roof-product-settings"><h4>${t('Customer view · detailed scope','Vista del cliente · alcance detallado')}</h4>
    <table style="width:100%;font-size:12px;line-height:1.5"><thead><tr><th scope="col" style="text-align:left">${t('Scope item','Partida')}</th><th scope="col" style="text-align:center">${t('Qty','Cant.')}</th><th scope="col" style="text-align:center">${t('Unit','Unidad')}</th></tr></thead>
    <tbody>${list.map(d=>`<tr><td>${escape(es()?d.description_es:d.description_en)}</td><td style="text-align:center;font-variant-numeric:tabular-nums">${d.qty?number(d.qty):''}</td><td style="text-align:center">${d.qty?escape(unit(d.unit)):''}</td></tr>`).join('')}</tbody></table>
    <strong>${t('Complete job price before tax','Precio completo antes de impuestos')}: ${price?'$'+Number(price).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2}):t('Complete internal rates','Completa las tarifas internas')}</strong></div>`;
  }
  function transfer(){
    if(imageBusy){alert(t('Wait for the image to finish loading.','Espera a que termine de cargar la imagen.'));return;}
    if(!calculate())return;
    if(state.material==='shingle'&&result.facets.some(f=>Number(f.pitch)<2)){alert(t('Shingles need a suitable roof system; review low-slope faces.','Revisa el sistema de cubierta de las secciones de baja pendiente.'));return;}
    const missing=result.lines.find(l=>state.rates[l.key]===''||state.rates[l.key]==null||!Number.isFinite(Number(state.rates[l.key]))||Number(state.rates[l.key])<0);
    if(missing){$('roofOutput').textContent=t('Enter a price for every item, including an explicit 0 if included in another item.','Introduce un precio para cada partida; usa 0 explícito si está incluida en otra.');return;}
    const clientLines=window.KN3XRoofClient.project(result.lines.map(l=>({serviceId:'roof_'+l.key,qty:l.qty,unit:l.unit,price:state.rates[l.key]})),es()?'es':'en').map(l=>({...l,key:'complete'}));
    const rows=[...document.querySelectorAll('#listaItems tr')];
    const previous=rows.filter(r=>r.querySelector('.catalogo-select')?.selectedOptions[0]?.dataset.id==='roof_complete');
    const extras=rows.filter(r=>!previous.includes(r)&&r.querySelector('.catalogo-select')?.selectedOptions[0]?.dataset.id?.startsWith('roof_'));
    if(extras.some(r=>catalogoPrecios.find(c=>c.id===r.querySelector('.catalogo-select').selectedOptions[0].dataset.id)?.system)){
      alert(t('A full installed system is already listed. Remove that line before adding the calculated job.','Ya hay un sistema completo instalado. Retira esa partida antes de agregar el trabajo calculado.'));return;
    }
    if(extras.length&&!confirm(t('Keep the manual lines as extras? Check that their work is not already included in the calculated job.','¿Conservar las partidas manuales como extras? Revisa que el cálculo del techo no incluya ya ese trabajo.')))return;
    if(!extras.length&&previous.some(r=>Number(r.querySelector('.qty')?.value)>0)&&!confirm(t('Update the calculated roofing job? Manual items stay.','¿Actualizar el trabajo calculado de roofing? Se conservan las partidas manuales.')))return;
    previous.forEach(row=>row.remove());state.clientScope=window.KN3XRoofClient.cleanDetails(clientLines[0]?.roofScope);
    state.clientPlan=window.KN3XRoofClient.capturePlan(state);

    for(const line of clientLines){
      const blank=[...document.querySelectorAll('#listaItems tr')].find(r=>!r.querySelector('.catalogo-select')?.selectedOptions[0]?.dataset.id&&!r.querySelector('.qty')?.value&&!r.querySelector('.nota-input')?.value&&!r.querySelector('.estimate-group-input')?.value);
      if(!blank)agregarFila();const row=blank||$('listaItems').lastElementChild,select=row.querySelector('.catalogo-select');
      $('listaItems').prepend(row);
      select.innerHTML=`<option value="0" disabled>${i18n[currentLang].select}</option>${generarOpcionesCatalogo('roof_'+line.key)}`;
      select.selectedIndex=[...select.options].find(o=>o.dataset.id==='roof_'+line.key).index;
      row.dataset.roofLine=line.key;row.querySelector('.qty').value=line.qty;row.querySelector('.price').value=Number(line.price).toFixed(2);syncRoofPriceField(row);
      row.querySelector('.estimate-group-input').value='Roofing';
      row.querySelector('.nota-input').value=line.nota;
      restoreEstimateUnit(row,{unit:line.unit});
    }
    calcularTotales();$('roofOutput').append(document.createTextNode(t(' Items added to estimate.',' Partidas agregadas al presupuesto.')));
  }
  panel.addEventListener('input',event=>{
    const el=event.target;
    if(el.hasAttribute('data-roof-disposal-capacity')){state.visual.disposalCapacity=el.value;$('roofVisualGuide')?.refreshRoofAccessories?.();changed();return;}
    if(el.dataset.roofProduct){state.products[el.dataset.roofProduct]=el.value;changed();return;}
    if(el.dataset.roofRate){state.rates[el.dataset.roofRate]=el.value;state.manualRates[el.dataset.roofRate]=true;delete state.referenceAutoRates[el.dataset.roofRate];priceSummary();return;}
    if(el.dataset.roofKey&&el.dataset.roofKey!=='material'){state[el.dataset.roofKey]=el.value;if(el.dataset.roofKey==='drip'){state.products.dripRuns='';const runs=panel.querySelector('[data-roof-product=dripRuns]');if(runs)runs.value='';}if(el.dataset.roofKey==='disposalMode'&&state.disposalMode==='auto'){if(state.layers===''){state.layers='1';panel.querySelector('[data-roof-key=layers]').value='1';}if(!(Number(state.visual.disposalCapacity)>0)){state.visual.disposalCapacity='2000';panel.querySelector('[data-roof-disposal-capacity]').value='2000';}}if(['layers','disposalMode','disposal'].includes(el.dataset.roofKey))$('roofVisualGuide')?.refreshRoofAccessories?.();changed();}
    if(el.dataset.facetKey){state.facets[Number(el.closest('[data-facet]').dataset.facet)][el.dataset.facetKey]=el.value;changed();updateFaceAreas();}
    if(el.id==='roofScaleFeet'){state.scale.feet=el.value;changed();draw();updateFaceAreas();}
  });
  panel.addEventListener('change',event=>{
    if(event.target.dataset.facetKey==='basis'||event.target.dataset.facetKey==='shape'){renderFacets();}
    if(event.target.dataset.roofKey==='material'){state.material=event.target.value;state.coverage='';window.KN3XRoofReferences?.prepare(state);render();changed();}
    if(event.target.id==='roofMeasurementSource'){
      state.measurementSource=event.target.value;drawing=null;pending=[];syncMeasurementSource();draw();
    }
    if(event.target.id==='roofImageFile')loadImage(event.target.files[0]);
  });
  panel.addEventListener('click',event=>{
    const el=event.target.closest('button');if(!el)return;
    if(el.dataset.remove!=null){state.facets.splice(Number(el.dataset.remove),1);changed();renderFacets();draw();return;}
    switch(el.dataset.action){
      case 'facet':prepareFirstRoof();state.facets.push({name:t('Roof face ','Sección ')+(state.facets.length+1),length:'',width:'',pitch:''});changed();renderFacets();break;
      case 'scale':drawing='scale';pending=[];draw();break;
      case 'polygon':drawing='polygon';pending=[];draw();break;
      case 'undo':pending.pop();draw();break;
      case 'cancel':drawing=null;pending=[];draw();break;
      case 'finish':if(drawing==='polygon'&&KN3XRoofMath.simplePolygon(pending)){state.facets.push({name:t('Roof face ','Sección ')+(state.facets.length+1),pitch:'',points:pending.slice()});drawing=null;pending=[];prepareFirstRoof();changed();renderFacets();draw();}else showError('polygon');break;
      case 'reference':window.KN3XRoofReferences?.upgrade(state);render();changed();if(!result)$('roofOutput').textContent=t('Selling rates applied. Custom prices preserved. Review coverage and scope; the commercial markup is already included.','Precios de venta aplicados. Se conservaron precios personalizados. Revisa coberturas y alcance; el recargo comercial ya está incluido.');break;
      case 'calculate':calculate();break;
      case 'print-purchases':printPurchaseSummary();break;
      case 'transfer':transfer();break;
      case 'reset':if(confirm(t('Clear the roofing worksheet? Estimate items are kept until you remove or update them.','¿Borrar la hoja de medidas? Las partidas se conservarán hasta que las elimines o actualices.'))){restore(null);}break;
    }
  });
  panel.addEventListener('click',event=>{
    if(event.target.closest('svg')?.id!=='roofOverlay'||!drawing)return;
    const rect=$('roofOverlay').getBoundingClientRect(),p=[(event.clientX-rect.left)/rect.width,(event.clientY-rect.top)/rect.height];
    if(pending.some(q=>Math.hypot(p[0]-q[0],p[1]-q[1])<.003))return;
    pending.push(p);if(drawing==='scale'&&pending.length===2){state.scale.points=pending.slice();pending=[];drawing=null;changed();}draw();
  });
  async function loadImage(file){
    if(!file)return;
    if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>20000000){alert(t('Use a JPG, PNG or WebP image under 20 MB.','Usa JPG, PNG o WebP de menos de 20 MB.'));return;}
    if(state.image&&!confirm(t('Replace image? Image-drawn faces and scale will be cleared; manual faces stay.','¿Reemplazar imagen? Se borrarán la escala y las secciones dibujadas; las manuales se conservarán.')))return;
    const generation=++imageGeneration;imageBusy=true;const url=URL.createObjectURL(file);
    try{const image=new Image();await new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=reject;image.src=url;});if(generation!==imageGeneration)return;const ratio=Math.min(1,1600/image.width,1600/image.height);const canvas=document.createElement('canvas');canvas.width=Math.round(image.width*ratio);canvas.height=Math.round(image.height*ratio);canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);state.image=canvas.toDataURL('image/jpeg',.85);state.imageWidth=canvas.width;state.imageHeight=canvas.height;state.scale={points:[],feet:''};state.facets=state.facets.filter(f=>!f.points?.length);drawing=null;pending=[];result=null;render();}catch{if(generation===imageGeneration)alert(t('The image could not be opened.','No se pudo abrir la imagen.'));}finally{URL.revokeObjectURL(url);if(generation===imageGeneration)imageBusy=false;}
  }
  function restore(value){
    imageGeneration++;imageBusy=false;
    const base=defaults();if(value&&value.version===1)base.pricingVersion=value.pricingVersion==='selling-25-v1'?'selling-25-v1':'legacy';
    if(value&&value.version===1){
      for(const k of Object.keys(base))if(['string','number'].includes(typeof value[k]))base[k]=value[k];
      base.layers=String(value.layers??'');
      base.disposalMode=['auto','manual'].includes(value.disposalMode)?value.disposalMode:(Number(value.visual?.disposalCapacity)>0&&value.visual?.generatedAccessories?.disposal!==undefined&&String(value.visual.generatedAccessories.disposal)===String(value.disposal??'')?'auto':'manual');
      base.material=value.material==='metal'?'metal':'shingle';
      base.image=typeof value.image==='string'&&value.image.length<2500000&&/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(value.image)?value.image:'';
      for(const key of ['imageWidth','imageHeight'])base[key]=Number.isFinite(Number(value[key]))&&Number(value[key])>0&&Number(value[key])<=1600?Number(value[key]):0;
      const validPoints=p=>Array.isArray(p)&&p.length<=1000&&p.every(q=>Array.isArray(q)&&q.length===2&&q.every(v=>Number.isFinite(v)&&v>=0&&v<=1));
      base.scale={feet:String(value.scale?.feet??''),points:validPoints(value.scale?.points)?value.scale.points:[]};
      base.facets=Array.isArray(value.facets)?value.facets.slice(0,100).map(f=>({name:String(f.name??'Roof').slice(0,80),length:String(f.length??''),width:String(f.width??''),topWidth:String(f.topWidth??''),shape:['triangle','trapezoid','polygon'].includes(f.shape)?f.shape:'rectangle',basis:f.basis==='surface'?'surface':'horizontal',pitch:String(f.pitch??''),...(f.layout===true?{layout:true}:{}),...(validPoints(f.points)&&f.points.length>=3?{points:f.points}:{}),...(f.layout===true&&Array.isArray(f.modelPoints)&&f.modelPoints.length>=3&&f.modelPoints.length<=20&&f.modelPoints.every(p=>Array.isArray(p)&&p.length===2&&p.every(n=>Number.isFinite(n)&&Math.abs(n)<=4000))&&KN3XRoofMath.simplePolygon(f.modelPoints)?{modelPoints:f.modelPoints}:{})})):[];
      if(value.visual&&typeof value.visual==='object'){
        base.visual=window.KN3XRoofVisual?.defaults()||{};
        for(const key of ['length','width','branchWidth','branchDepth','branchOffset','branchPitch','pitch','north','south','east','west'])base.visual[key]=String(value.visual[key]??base.visual[key]);
        base.visual.kind=['gable','shed','hip','three','flat','tee','cross'].includes(value.visual.kind)?value.visual.kind:'gable';base.visual.basis=value.visual.basis==='roof'||['tee','cross'].includes(base.visual.kind)?'roof':'house';base.visual.generatedAccessories=Object.fromEntries(Object.entries(value.visual.generatedAccessories||{}).filter(([key,length])=>['starter','drip','ridge','valley','barrier','flashing','boots','vents','decking','disposal','dripRuns'].includes(key)&&typeof length==='string'&&length.length<=12000));base.visual.sequence=Math.min(1000,Math.max(0,Number(value.visual.sequence)||0));
      }
      base.visual.hipEnd=value.visual?.hipEnd==='left'?'left':'right';
      base.visual.viewMode=value.visual?.viewMode==='perspective'?'perspective':'isometric';base.visual.viewAngle=Number.isFinite(Number(value.visual?.viewAngle))?(Number(value.visual.viewAngle)%360+360)%360:45;
      base.visual.viewElevation=value.visual?.viewElevation!=null&&Number.isFinite(Number(value.visual.viewElevation))?Math.max(4,Math.min(89,Number(value.visual.viewElevation))):35.264389682754654;
      base.visual.blocks=window.KN3XRoofVisual?.restoreBlocks(value.visual?.blocks)||[];
      base.visual.markers=window.KN3XRoofVisual?.restoreMarkers(value.visual?.markers)||[];
      base.visual.annotations=window.KN3XRoofVisual?.restoreAnnotations(value.visual?.annotations)||[];
      base.visual.level=value.visual?.level==='2'?'2':'1';
      base.visual.planLevel=['1','2'].includes(value.visual?.planLevel)?value.visual.planLevel:'both';
      base.visual.coverage=['full','exposed'].includes(value.visual?.coverage)?value.visual.coverage:'';
      for(const level of ['1','2']){
        const key='eave'+level,first=base.visual.blocks.find(p=>p.level===level);
        const raw=first?.eave??value.visual?.[key]??base.visual[key];
        if(raw!==''&&Number.isFinite(Number(raw))&&Number(raw)>=0&&Number(raw)<=500)base.visual[key]=String(raw);
        base.visual.blocks.filter(p=>p.level===level).forEach(p=>p.eave=Number(base.visual[key]));
      }
      for(const k of ['barrierCourses','barrierExtra','flashExtra','disposalCapacity'])base.visual[k]=String(value.visual?.[k]??base.visual[k]).slice(0,20);
      const linkedSettings=value.visual?.accessorySettingsVersion===2;
      if(!linkedSettings&&base.visual.barrierCourses==='0'&&!value.barrier)base.visual.barrierCourses='1';
      base.visual.accessorySettingsVersion=2;
      base.visual.flashMarkers=!linkedSettings||value.visual?.flashMarkers!==false;
      base.visual.valleyBarrier=value.visual?.valleyBarrier===true;
      base.visual.fullDecking=value.visual?.fullDecking===true;
      base.visual.layoutDirty=value.visual?.layoutDirty===true||(Array.isArray(value.visual?.blocks)&&value.visual.blocks.length!==base.visual.blocks.length);
      base.measurementSource=['template','image','manual'].includes(value.measurementSource)?value.measurementSource:(base.visual.blocks.length||base.visual.markers.length)?'template':base.image?'image':base.facets.length&&!base.visual.sequence?'manual':'template';
      base.clientScope=window.KN3XRoofClient?.cleanDetails(value.clientScope)||[];
      base.clientPlan=window.KN3XRoofClient?.cleanPlan(value.clientPlan)||null;
      base.rates=Object.fromEntries(Object.keys(names).map(k=>[k,String(value.rates?.[k]??'')]));
      base.referenceAutoRates=Object.fromEntries(Object.keys(names).filter(k=>typeof value.referenceAutoRates?.[k]==='string'&&value.referenceAutoRates[k]===base.rates[k]).map(k=>[k,value.referenceAutoRates[k]]));
      base.manualRates=Object.fromEntries(Object.keys(names).filter(k=>value.manualRates?.[k]===true).map(k=>[k,true]));
      base.products=window.KN3XRoofProducts?.defaults()||{};for(const key of Object.keys(base.products))base.products[key]=String(value.products?.[key]??'');
    }
    state=base;drawing=null;pending=[];result=null;render();
  }
  // Register ordinary estimate catalog items, so existing totals, PDF and invoice flows are reused.
  const unitOf=k=>k==='complete'?'job':k==='shingle'||k.endsWith('_bundle')?'bundle':k==='underlay'||k.endsWith('_roll')?'roll':(k.endsWith('_box')||k==='cap_nails')?'box':['decking_sheet','decking_labor'].includes(k)?'sheet':k==='delivery'?'trip':k==='extra_ton'?'ton':['protection','cleanup','permit_allowance'].includes(k)?'job':['labor','tearoff'].includes(k)?'square':['metal','decking'].includes(k)?'sqft':['boots','vents','disposal','drip_piece','chimney','ridge_vent','cap_nails','sealant','protection','cleanup','delivery','permit_allowance','extra_ton'].includes(k)?'each':'linft';
  const refs=window.KN3XRoofReferences;
  const manualUnits={square:['square','square'],job:['job','trabajo'],each:['each','unidad'],linft:['LinFt','pie lineal'],sqft:['SqFt','pie²'],sheet:['sheet','lámina'],bundle:['bundle','paquete'],box:['box','caja'],roll:['roll','rollo'],trip:['trip','viaje'],ton:['ton','tonelada']};
  const groups={
    supply:['Roofing · supplies only','Roofing · solo materiales'],
    shingle:['Asphalt · supplies only','Asfalto · solo materiales'],
    metal:['Metal · supplies only','Metal · solo materiales'],
    crew:['Crew & job services','Cuadrilla y servicios de obra'],
    complete:['Roofing · calculated job','Roofing · trabajo calculado']
  };
  const register=(key,description,group,unit,price,material,system=false)=>{
    const id='roof_'+key;
    const [en,es]=manualUnits[unit];
    const suffix=key==='complete'?'':' · $'+price.toFixed(2)+' / ';
    catalogoPrecios.push({id,cat_en:group[0],cat_es:group[1],nom_en:description[0]+(suffix?suffix+en:''),nom_es:description[1]+(suffix?suffix+es:''),
      precio:price,unit,material,system,roofDescription:description});
  };
  for(const [key,entry] of Object.entries(refs.manual)){
    register(key,entry.description,entry.group,entry.unit,entry.price,entry.material,entry.system);
  }
  for(const [key,description] of Object.entries(names)){
    const group=key==='complete'?'complete':['shingle','starter_bundle','ridge_bundle','nails_box'].includes(key)?'shingle':
      ['metal','screws_box'].includes(key)?'metal':supplyKeys.has(key)||['sealant','ridge_vent','cap_nails'].includes(key)?'supply':'crew';
    register(key,description,groups[group],unitOf(key),refs.entries[key]?.price??0,group==='supply'||group==='metal'||group==='shingle',key==='complete');
  }
  catalogoPrecios.push({id:'roof_custom',cat_en:'Other work',cat_es:'Otros trabajos',
    nom_en:'Installer add-on · enter scope and price',nom_es:'Extra del instalador · indicar trabajo y precio',
    roofDescription:['Additional roofing work','Trabajo adicional de techo'],unit:'job',precio:0,material:false,system:false});
  for(const u of [{id:'square',en:'Square',es:'Square',descriptionEn:'100 square feet',descriptionEs:'100 pies cuadrados'},{id:'bundle',en:'Bundle',es:'Paq.',descriptionEn:'Manufacturer bundle',descriptionEs:'Paquete del fabricante'},{id:'roll',en:'Roll',es:'Rollo',descriptionEn:'Roll with configured usable coverage',descriptionEs:'Rollo con cobertura útil configurada'}])if(!estimateUnits.some(x=>x.id===u.id))estimateUnits.push(u);
  for(const u of [{id:'sheet',en:'Sheet',es:'Lámina',descriptionEn:'Sheet with configured usable coverage',descriptionEs:'Lámina con cobertura útil configurada'},{id:'box',en:'Box',es:'Caja',descriptionEn:'Box with configured fastener count',descriptionEs:'Caja con cantidad de fijaciones configurada'}])if(!estimateUnits.some(x=>x.id===u.id))estimateUnits.push(u);
  for(const u of [{id:'job',en:'Job',es:'Trabajo'},{id:'trip',en:'Trip',es:'Viaje'},{id:'ton',en:'Ton',es:'Tonelada'}])if(!estimateUnits.some(x=>x.id===u.id))estimateUnits.push(u);
  window.KN3XRoofing={clientDetails(){return window.KN3XRoofClient?.cleanDetails(state.clientScope)||[];},clientPlan(){const api=window.KN3XRoofClient,saved=api?.cleanPlan(state.clientPlan);if(saved?.mode==='layout'){const fresh=api.cleanPlan(api.capturePlan(state));if(api.sameLayoutGeometry(saved,fresh)){state.clientPlan=fresh;return state.clientPlan;}}return saved||null;},completeQuote(){try{const r=KN3XRoofMath.calculate(state);if(r.lines.some(l=>state.rates[l.key]==null||state.rates[l.key]===''||!Number.isFinite(Number(state.rates[l.key]))||Number(state.rates[l.key])<0))return null;const q=window.KN3XRoofClient.project(r.lines.map(l=>({serviceId:'roof_'+l.key,qty:l.qty,unit:l.unit,price:state.rates[l.key]})),es()?'es':'en')[0];state.clientScope=window.KN3XRoofClient.cleanDetails(q?.roofScope);state.clientPlan=window.KN3XRoofClient.capturePlan(state);return q;}catch{return null;}},purchaseLines(){try{return KN3XRoofMath.calculate(state).lines.filter(l=>!['labor','tearoff','disposal'].includes(l.key)).map(l=>({...l,name:names[l.key][es()?1:0]}));}catch{return [];}},snapshot:()=>JSON.parse(JSON.stringify({...state,rates:Object.fromEntries(Object.keys(names).map(k=>[k,String(state.rates[k]??'')])),facets:state.facets.map(f=>({name:String(f.name??'Roof').slice(0,80),length:String(f.length??''),width:String(f.width??''),topWidth:String(f.topWidth??''),shape:['triangle','trapezoid','polygon'].includes(f.shape)?f.shape:'rectangle',basis:f.basis==='surface'?'surface':'horizontal',pitch:String(f.pitch??''),...(f.layout===true?{layout:true}:{}),...(f.points?.length?{points:f.points}:{}),...(f.modelPoints?.length?{modelPoints:f.modelPoints}:{})}))})),restore,reset:()=>restore(null),sync(){panel.hidden=estimateServiceMode!=='roofing';},ready:()=>!imageBusy};
  render();window.KN3XRoofing.sync();
  new MutationObserver(()=>{render();window.KN3XRoofing.sync();}).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
})();
