(function(){
  'use strict';
  const selector=[
    '#listaItems input.qty',
    '#materialsContainer input[data-key="qty"]',
    '#roofingEstimator input[type="number"]:is([data-model-field],[data-marker-width],[data-marker-height],[data-wing-rise],[data-eave-height],[data-facet-key],[data-roof-key],[data-takeoff-field],[data-roof-disposal-capacity],[data-roof-product],#roofScaleFeet)'
  ].join(',');
  function change(input,direction){
    if(input.disabled||input.readOnly)return;
    const min=input.min===''?0:Number(input.min);
    const max=input.max===''?Infinity:Number(input.max);
    const step=Number(input.step)||1;
    const value=Number(input.value)||0;
    const next=Math.max(min,Math.min(max,Number((value+step*direction).toFixed(8))));
    if(input.value!==''&&next===value)return;
    input.value=String(next);
    input.dispatchEvent(new Event('input',{bubbles:true}));
    input.dispatchEvent(new Event('change',{bubbles:true}));
  }
  function attach(input){
    if(input.parentElement?.classList.contains('quantity-stepper'))return;
    const wrap=document.createElement('span');
    wrap.className='quantity-stepper';
    const arrows=document.createElement('span');
    arrows.className='quantity-arrows no-print';
    arrows.style.cssText='display:grid;grid-template-rows:repeat(2,minmax(0,1fr));gap:1px;position:absolute;top:2px;bottom:2px;right:2px;width:var(--arrow-width);border-radius:0 999px 999px 0!important;overflow:hidden!important;clip-path:inset(0 round 0 999px 999px 0)!important;background:transparent!important;box-shadow:none!important;backdrop-filter:none!important;';
    const roofField=input.closest('#roofingEstimator');
    // The number field is the single tab stop. Decimal fields with step="any"
    // need an explicit keyboard increment to match the on-screen arrows.
    if(roofField&&input.step==='any'){
      input.addEventListener('keydown',event=>{
        if(event.altKey||event.ctrlKey||event.metaKey||event.shiftKey||event.defaultPrevented)return;
        if(event.key!=='ArrowUp'&&event.key!=='ArrowDown')return;
        event.preventDefault();
        change(input,event.key==='ArrowUp'?1:-1);
      });
    }
    for(const direction of [1,-1]){
      const button=document.createElement('button');
      button.type='button';
      if(roofField)button.tabIndex=-1;
      // Keep workspace button themes from stretching the two half-height targets.
      button.style.cssText='display:grid!important;place-items:center!important;position:relative!important;min-height:0!important;height:100%!important;min-width:0!important;width:100%!important;border-radius:0!important;padding:0!important;margin:0!important;background:#c8cbd0!important;color:#000000!important;box-shadow:none!important;transform:none!important;border:none!important;backdrop-filter:none!important;';
      button.dataset.direction=direction>0?'up':'down';
      button.addEventListener('click',()=>change(input,direction));
      arrows.append(button);
    }
    if(input.matches('.qty,[data-key="qty"]')){
      input.style.setProperty('padding-left','2px','important');
      input.style.setProperty('width','100%','important');
    }
    input.style.setProperty('padding-right','calc(var(--arrow-width, 0px) + 6px)','important');
    input.before(wrap);
    wrap.append(input,arrows);
    localize(wrap);
  }
  function localize(wrap){
    const es=document.documentElement.lang==='es';
    const input=wrap.querySelector('input');
    const field=input.getAttribute('aria-label')||input.closest('label')?.innerText.trim()||'';
    for(const button of wrap.querySelectorAll('button')){
      const up=button.dataset.direction==='up';
      const action=es?(up?'Aumentar':'Disminuir'):(up?'Increase':'Decrease');
      button.title=action;
      button.setAttribute('aria-label',field?action+' '+field:action);
    }
  }
  function scan(root){
    if(root.matches(selector))attach(root);
    root.querySelectorAll(selector).forEach(attach);
  }
  const observer=new MutationObserver(records=>{
    for(const record of records){
      if(record.type==='attributes'){
        document.querySelectorAll('.quantity-stepper').forEach(localize);
        continue;
      }
      for(const node of record.addedNodes){
        if(node.nodeType===1&&!node.closest('.quantity-stepper'))scan(node);
      }
    }
  });
  scan(document.body);
  observer.observe(document.body,{childList:true,subtree:true});
  observer.observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
})();
