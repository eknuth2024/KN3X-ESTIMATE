(()=>{
 function install(selectId,labelId,triggerId,menuId){
 const select=document.getElementById(selectId),label=document.getElementById(labelId);
 if(!select||!label)return;
 const trigger=document.createElement('button'),menu=document.createElement('div');
 trigger.type='button';trigger.id=triggerId;trigger.className='no-print';trigger.setAttribute('aria-haspopup','listbox');trigger.setAttribute('aria-expanded','false');
 trigger.setAttribute('aria-controls',menuId);trigger.setAttribute('aria-labelledby',label.id+' '+trigger.id);
 menu.id=menuId;menu.className='no-print';menu.setAttribute('role','listbox');menu.setAttribute('aria-labelledby',label.id);menu.hidden=true;
 select.after(trigger);document.body.append(menu);select.classList.add('estimate-type-native');select.tabIndex=-1;
 function sync(){
  trigger.textContent=select.selectedOptions[0]?.textContent||'';
  trigger.setAttribute('aria-invalid',String(select.getAttribute('aria-invalid')==='true'));
  const described=select.getAttribute('aria-describedby');if(described)trigger.setAttribute('aria-describedby',described);else trigger.removeAttribute('aria-describedby');
  trigger.disabled=select.disabled;
  if(!trigger.getClientRects().length)close();
 }
 function close(focus=false){menu.hidden=true;trigger.setAttribute('aria-expanded','false');if(focus)trigger.focus({preventScroll:true});}
 function position(){
  if(menu.hidden)return;
  const r=trigger.getBoundingClientRect(),v=window.visualViewport;
  const top=v?.offsetTop||0,left=v?.offsetLeft||0,width=v?.width||innerWidth,height=v?.height||innerHeight;
  if(r.bottom<top||r.top>top+height||!trigger.getClientRects().length){close();return;}
  menu.style.width=Math.min(r.width,width-16)+'px';menu.style.left=Math.max(left+8,Math.min(r.left,left+width-menu.offsetWidth-8))+'px';
  menu.style.maxHeight=Math.max(80,height-24)+'px';
  const below=top+height-r.bottom-8,above=r.top-top-8;
  menu.style.top=(below<menu.offsetHeight&&above>below?Math.max(top+8,r.top-menu.offsetHeight-6):Math.min(r.bottom+6,top+height-menu.offsetHeight-8))+'px';
 }
 function open(){
  if(trigger.disabled)return;menu.replaceChildren();
  for(const option of select.options){
   if(option.disabled)continue;
   const item=document.createElement('button');item.type='button';item.setAttribute('role','option');item.setAttribute('aria-selected',String(option.value===select.value));item.textContent=option.textContent;
   item.addEventListener('click',()=>{close(true);if(select.value!==option.value){select.value=option.value;select.dispatchEvent(new Event('change',{bubbles:true}));}sync();});
   menu.append(item);
  }
  menu.hidden=false;trigger.setAttribute('aria-expanded','true');position();(menu.querySelector('[aria-selected=true]')||menu.firstElementChild)?.focus({preventScroll:true});
 }
 trigger.addEventListener('click',()=>menu.hidden?open():close(true));
 trigger.addEventListener('keydown',e=>{if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();open();}});
 menu.addEventListener('keydown',e=>{
  const items=[...menu.children],i=items.indexOf(document.activeElement);
  if(e.key==='Escape'){e.preventDefault();close(true);}
  else if(e.key==='Tab'){close(true);}
  else if(['ArrowDown','ArrowUp','Home','End'].includes(e.key)){e.preventDefault();items[e.key==='Home'?0:e.key==='End'?items.length-1:(i+(e.key==='ArrowDown'?1:-1)+items.length)%items.length]?.focus();}
 });
 document.addEventListener('pointerdown',e=>{if(!menu.hidden&&!menu.contains(e.target)&&!trigger.contains(e.target))close();});
 label.addEventListener('click',e=>{e.preventDefault();trigger.focus();});
 select.addEventListener('focus',()=>trigger.focus({preventScroll:true}));
 select.addEventListener('change',sync);
 new MutationObserver(()=>{sync();if(!menu.hidden)close();}).observe(select,{attributes:true,subtree:true,childList:true,characterData:true});
 new MutationObserver(()=>{sync();if(!trigger.getClientRects().length)close();}).observe(document.getElementById('estimateContainer'),{attributes:true,attributeFilter:['class','data-estimate-mode']});
 window.addEventListener('resize',position);window.addEventListener('scroll',position,true);window.visualViewport?.addEventListener('resize',position);window.visualViewport?.addEventListener('scroll',position);
 sync();
 }
 install('estimateServiceMode','estimateServiceModeLabel','estimateTypeGlassTrigger','estimateTypeGlassMenu');
 install('estimateServiceCategory','estimateCategoryLabel','estimateCategoryGlassTrigger','estimateCategoryGlassMenu');
})();
