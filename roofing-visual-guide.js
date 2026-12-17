/* Parametric roof sketches: geometric templates, not a survey or structural design. */
(function(){
 'use strict';
 const t=(en,es)=>document.documentElement.lang==='es'?es:en;
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const fmt=n=>Number(n).toLocaleString(document.documentElement.lang==='es'?'es-US':'en-US',{maximumFractionDigits:2});
 const defaults=()=>({kind:'gable',hipEnd:'right',basis:'house',length:'',width:'',pitch:'6',north:'0',south:'0',east:'0',west:'0',includeEdges:false,sequence:0});
 const colors=['#2286c8','#d97627','#24957d','#9567cb'];
 const shapes={gable:['Gable · 2 faces','Dos aguas · 2 caras'],three:['One hipped end · 3 faces','Tres aguas · 3 caras'],shed:['Shed · 1 face','Una agua · 1 cara'],hip:['Hip · 4 faces','Cuatro aguas · 4 caras'],flat:['Flat · 1 face','Plano · 1 cara']};
 function thumb(kind){
   const common='<rect x="12" y="14" width="76" height="48" rx="3" fill="#b5def5" stroke="#25658b" stroke-width="2"/>';
   const line=kind==='gable'?'<path d="M12 38H88"/>':kind==='hip'?'<path d="M12 14L36 38H64L88 14M12 62L36 38M64 38L88 62"/>':kind==='three'?'<path d="M12 38H64L88 14M64 38L88 62"/>':kind==='shed'?'<path d="M22 50L77 25M65 25H77V37"/>':'';
   return `<svg viewBox="0 0 100 76" aria-hidden="true">${common}<g fill="none" stroke="#25658b" stroke-width="3" stroke-linejoin="round">${line}</g></svg>`;
 }
 function render(host,state,callbacks){
   if(!host)return;
   state.visual={...defaults(),...(state.visual||{})};const b=state.visual;
   const field=(key,title)=>`<label>${title}<input type="number" inputmode="decimal" min="0" step="any" data-model-field="${key}" value="${esc(b[key])}"></label>`;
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
    <div class="roof-template-types">${Object.entries(shapes).map(([kind,name])=>`<button type="button" data-roof-model="${kind}" aria-pressed="${b.kind===kind}">${thumb(kind)}<span>${t(...name)}</span></button>`).join('')}</div>
    <div class="roof-grid"><label>${t('Where are these dimensions measured?','¿De dónde vienen estas medidas?')}<select data-model-field="basis"><option value="house">${t('House walls · add overhangs','Paredes de la casa · sumar aleros')}</option><option value="roof">${t('Outer roof edges · overhangs included','Bordes exteriores del techo · aleros incluidos')}</option></select></label><p>${t('All model dimensions are horizontal, in feet (ft).','Todas las dimensiones del modelo son horizontales, en pies (ft).')}</p>${field('length',t('House / roof length (ft)','Largo de casa / techo (ft)'))}${field('width',t('House / roof width (ft)','Ancho de casa / techo (ft)'))}</div>
    <div class="roof-overhangs" ${b.basis==='roof'?'hidden':''}><p>${t('Horizontal overhang on each side. Zero means no overhang. N/S extend width; E/W extend length.','Alero horizontal de cada lado. Cero significa sin alero. N/S amplían el ancho; E/O amplían el largo.')}</p><div class="roof-grid">${field('north',t('North / top overhang (ft)','Alero norte / arriba (ft)'))}${field('south',t('South / bottom overhang (ft)','Alero sur / abajo (ft)'))}${field('west',t('West / left overhang (ft)','Alero oeste / izquierda (ft)'))}${field('east',t('East / right overhang (ft)','Alero este / derecha (ft)'))}</div></div>
    <div class="roof-model-hip-end" ${b.kind==='three'?'':'hidden'}><label>${t('Hipped end in the top view','Lado del tercer faldón en la vista superior')}<select data-model-field="hipEnd"><option value="right">${t('Right','Derecha')}</option><option value="left">${t('Left','Izquierda')}</option></select></label></div>
    <div class="roof-model-pitch" ${b.kind==='flat'?'hidden':''}><div class="roof-grid">${field('pitch',t('Pitch — rise per 12','Pendiente — subida por cada 12'))}<label>${t('Adjust pitch visually','Ajustar pendiente visualmente')}<input type="range" min="0.5" max="18" step="0.5" value="${esc(b.pitch)}" data-model-range aria-label="${t('Visual roof pitch','Pendiente visual del techo')}"></label></div><p>${t('Gable: equal slopes and centered ridge. Hip: rectangular footprint, equal slopes; ridge follows the longer side. Shed: slope runs across the width.','Dos aguas: pendientes iguales y cumbrera centrada. Cuatro aguas: huella rectangular y pendientes iguales; cumbrera en el lado largo. Una agua: inclinación a través del ancho.')}</p></div>
    <h4>${t('Roof preview','Vista previa del techo')}</h4>
    <div class="roof-model-preview" aria-live="polite"></div>
    <label class="roof-check"><input type="checkbox" data-model-edges ${b.includeEdges?'checked':''}><span>${t('Also fill starter, drip edge and ridge/hip lengths for this block (replace those fields). Verify product requirements and shared edges.','Completar también arranque, goteo y cumbreras/limatesas de este bloque (reemplaza esos campos). Verifica el producto y los bordes compartidos.')}</span></label>
    <div class="roof-actions"><button type="button" data-model-apply="append">+ ${t('Add this roof block','Agregar este bloque de techo')}</button><button type="button" data-model-apply="replace">${t('Replace measurement faces with this model','Reemplazar secciones de medidas con este modelo')}</button></div>
    <p class="roof-model-message" role="status"></p><p>${t('Preview only until you apply. Prices and estimate items change only when you calculate and transfer them. A model is a measurement aid, not a construction plan.','La vista previa se usa al aplicar el modelo. Los precios y las partidas cambian al calcular y transferir. El modelo ayuda a medir; no es un plano constructivo.')}</p>
   </details>`;
   host.querySelector('[data-model-field=basis]').value=b.basis;
   host.querySelector('[data-model-field=hipEnd]').value=b.hipEnd;
   function preview(){
    const view=host.querySelector('.roof-model-preview');
    try{
     const m=KN3XRoofMath.createTemplate(b),scale=Math.min(260/m.length,150/m.width),x=50,y=40,w=m.length*scale,h=m.width*scale;
     const polygons=m.facets.map((f,i)=>{const cx=f.plan.reduce((n,p)=>n+p[0],0)/f.plan.length,cy=f.plan.reduce((n,p)=>n+p[1],0)/f.plan.length;return `<g tabindex="0" role="button" aria-label="${t('Inspect face','Ver cara')} F${i+1}" data-preview-face="${i}"><polygon points="${f.plan.map(p=>[x+p[0]*scale,y+p[1]*scale].join(',')).join(' ')}" fill="${colors[i%4]}" stroke="#eef6fc" stroke-width="2"/><text x="${x+cx*scale}" y="${y+cy*scale+4}" text-anchor="middle" fill="#fff" font-size="13">F${i+1}</text></g>`;}).join('');
     const run=m.kind==='shed'?m.width:m.width/2,rise=run*m.pitch/12,crossScale=Math.min(260/m.width,90/Math.max(rise,1)),cx=50,cy=155;
     const roofLine=m.kind==='flat'?`${cx},${cy} ${cx+m.width*crossScale},${cy}`:m.kind==='shed'?`${cx},${cy} ${cx+m.width*crossScale},${cy-rise*crossScale}`:`${cx},${cy} ${cx+run*crossScale},${cy-rise*crossScale} ${cx+m.width*crossScale},${cy}`;
     view.innerHTML=`<div class="roof-model-drawings"><figure><figcaption>${t('Top view · tap a face','Vista superior · toca una cara')}</figcaption><svg viewBox="0 0 360 240" role="group" aria-label="${t('Roof face plan','Planta de las caras del techo')}">${polygons}<path d="M${x} ${y+h+18}H${x+w}" stroke="currentColor"/><text x="${x+w/2}" y="${y+h+35}" text-anchor="middle" fill="currentColor" font-size="12">${fmt(m.length)} ft</text><text x="${x+w+8}" y="${y+h/2}" fill="currentColor" font-size="12">${fmt(m.width)} ft</text></svg></figure><figure><figcaption>${t('Cross-section · horizontal vs slope','Corte · horizontal vs inclinación')}</figcaption><svg viewBox="0 0 360 240" aria-label="${t('Roof pitch diagram','Diagrama de pendiente')}" role="img"><path d="M${cx} ${cy}H${cx+m.width*crossScale}" stroke="#e7832b" stroke-dasharray="5 4" stroke-width="2"/><polyline points="${roofLine}" fill="none" stroke="#2286c8" stroke-width="6" stroke-linejoin="round"/><text x="180" y="185" text-anchor="middle" fill="currentColor" font-size="12">${fmt(m.width)} ft · ${fmt(m.pitch)}/12</text><text x="180" y="210" text-anchor="middle" fill="currentColor" font-size="12">${t('Rise','Altura')}: ${fmt(m.rise)} ft</text></svg></figure></div><div class="roof-summary">${t('Horizontal','Horizontal')}: ${fmt(m.ground)} SqFt · ${t('Actual roof','Techo real')}: <strong>${fmt(m.area)} SqFt</strong> · ${fmt(m.area/100)} squares</div><p class="roof-model-face-info">${t('Tap a colored face to see its measurements.','Toca una cara de color para ver sus medidas.')}</p><p>${t('Eaves','Aleros')}: ${fmt(m.eaves)} ft · ${t('Rakes','Bordes inclinados')}: ${fmt(m.rakes)} ft · ${t('Ridge','Cumbrera')}: ${fmt(m.ridge)} ft · ${t('Hips','Limatesas')}: ${fmt(m.hips)} ft</p>`;
     view.querySelectorAll('[data-preview-face]').forEach(el=>{
      const show=()=>{const i=Number(el.dataset.previewFace),f=m.facets[i],a=KN3XRoofMath.measureFacets({facets:[f]})[0];view.querySelector('.roof-model-face-info').textContent=`F${i+1} · ${t('Horizontal','Horizontal')}: ${fmt(a.ground)} SqFt → ${t('Actual','Real')}: ${fmt(a.area)} SqFt · ${f.pitch}/12`;};
      el.addEventListener('click',show);el.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();show();}});
     });
    }catch(error){view.innerHTML=`<p>${error.message==='three-width'?t('For three faces, length must be greater than half the width.','Para tres aguas, el largo debe ser mayor que la mitad del ancho.'):t('Enter a positive length and width to draw your roof. Sloped templates also need a pitch above 0 and at most 36.','Introduce largo y ancho mayores que cero para dibujar tu techo. Los modelos inclinados requieren pendiente mayor que 0 y hasta 36.')}</p>`;}
   }
   host.addEventListener('input',onInput);host.addEventListener('change',onChange);host.addEventListener('click',onClick);
   function onInput(e){
    const el=e.target;if(el.dataset.modelField&&el.type!=='select-one'){b[el.dataset.modelField]=el.value;callbacks.draft();const slider=host.querySelector('[data-model-range]');if(el.dataset.modelField==='pitch'&&slider)slider.value=el.value;preview();}
    if(el.hasAttribute('data-model-range')){b.pitch=el.value;host.querySelector('[data-model-field=pitch]').value=el.value;callbacks.draft();preview();}
   }
   function onChange(e){
    if(e.target.dataset.modelField==='basis'){b.basis=e.target.value;callbacks.draft();host.querySelector('.roof-overhangs').hidden=b.basis==='roof';preview();}
    if(e.target.dataset.modelField==='hipEnd'){b.hipEnd=e.target.value;callbacks.draft();preview();}
    if(e.target.hasAttribute('data-model-edges'))b.includeEdges=e.target.checked;
   }
   function onClick(e){
    const button=e.target.closest('button');if(!button)return;
    if(button.dataset.roofModel){b.kind=button.dataset.roofModel;callbacks.draft();host.querySelectorAll('[data-roof-model]').forEach(el=>el.setAttribute('aria-pressed',String(el===button)));host.querySelector('.roof-model-pitch').hidden=b.kind==='flat';host.querySelector('.roof-model-hip-end').hidden=b.kind!=='three';preview();}
    if(button.dataset.modelApply){
      try{const model=KN3XRoofMath.createTemplate(b);if(callbacks.apply(model,button.dataset.modelApply,b.includeEdges)!==false)host.querySelector('.roof-model-message').textContent=t('Model applied to roof faces below. Review them, then calculate quantities.','Modelo aplicado a las secciones de abajo. Revísalas y calcula cantidades.');}
      catch{host.querySelector('.roof-model-message').textContent=t('Check dimensions, overhangs and pitch before applying.','Revisa medidas, aleros y pendiente antes de aplicar.');}
    }
   }
   // The host is replaced on language/import changes; remove previous handlers before rebinding.
   callbacks.cleanup?.();callbacks.setCleanup?.(()=>{host.removeEventListener('input',onInput);host.removeEventListener('change',onChange);host.removeEventListener('click',onClick);});
   preview();
 }
 window.KN3XRoofVisual={render,defaults};
})();
