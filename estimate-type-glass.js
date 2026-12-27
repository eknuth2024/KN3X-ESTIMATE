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
   item.addEventListener('click',event=>{close(event.detail===0);if(select.value!==option.value){select.value=option.value;select.dispatchEvent(new Event('change',{bubbles:true}));}sync();});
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

(()=>{
 const menu=document.createElement('div');menu.id='universalGlassMenu';menu.className='no-print';menu.role='listbox';menu.hidden=true;document.body.append(menu);
 let active=null;
 const eligible=el=>el instanceof HTMLSelectElement&&
  (typeof menu.showPopover==='function'||!el.closest('dialog[open]'))&&!el.disabled&&!el.multiple&&el.size<=1&&!el.matches('.estimate-type-native,#savedLocalEstimates')&&el.getClientRects().length;
 function close(focus=false){
  const select=active;active=null;
  if(menu.hasAttribute('popover')){
   menu.hidePopover();
   menu.removeAttribute('popover');
   menu.style.removeProperty('inset');
   menu.style.removeProperty('margin');
   document.body.append(menu);
  }
  menu.hidden=true;
  if(select){select.removeAttribute('aria-expanded');if(focus&&select.isConnected)select.focus({preventScroll:true});}
 }
 document.addEventListener('close',event=>{if(active&&event.target.contains(active))close();},true);
 function position(){
  if(!active||!eligible(active)){close();return;}
  const r=active.getBoundingClientRect(),v=window.visualViewport,left=v?.offsetLeft||0,top=v?.offsetTop||0,w=v?.width||innerWidth,h=v?.height||innerHeight;
  if(r.bottom<top||r.top>top+h){close();return;}
  let width=Math.max(r.width,180);
  if(active.matches('#estimateContainer[data-estimate-mode="general"] #listaItems select.catalogo-select')&&matchMedia('(min-width:1024px) and ((orientation:landscape) or (min-width:1367px))').matches){
   const row=active.closest('tr').getBoundingClientRect();
   width=Math.max(width,row.right-r.left);
  }
  menu.style.width=Math.min(width,w-16)+'px';
  menu.style.left=Math.max(left+8,Math.min(r.left,left+w-menu.offsetWidth-8))+'px';
  const below=top+h-r.bottom-12,above=r.top-top-12;
  menu.style.maxHeight=Math.max(60,Math.max(above,below))+'px';
  menu.style.top=(below<menu.offsetHeight&&above>below?Math.max(top+8,r.top-menu.offsetHeight-6):Math.min(r.bottom+6,top+h-menu.offsetHeight-8))+'px';
 }
 function open(select){
  if(active===select){close();return;}close();active=select;
  const dialog=select.closest('dialog[open]');
  if(dialog){
   // A blurred dialog offsets and clips fixed descendants. Use the top
   // layer to keep viewport coordinates while the dialog owns focus.
   dialog.append(menu);
   menu.popover='manual';
   menu.style.inset='auto';
   menu.style.margin='0';
  }
  menu.replaceChildren();
  let group=null;
  for(const option of select.options){
   if(option.hidden||option.style.display==='none'||option.parentElement.hidden||option.parentElement.style.display==='none')continue;
   const parent=option.parentElement;
   if(parent.tagName==='OPTGROUP'&&parent!==group){group=parent;const heading=document.createElement('div');heading.className='glass-option-group';heading.textContent=group.label;heading.setAttribute('role','presentation');menu.append(heading);}
   const item=document.createElement('button');item.type='button';item.role='option';item.disabled=option.disabled||parent.disabled===true;item.setAttribute('aria-selected',String(option.index===select.selectedIndex));item.textContent=option.textContent;
   item.addEventListener('click',event=>{const index=option.index;close(event.detail===0);if(select.selectedIndex!==index){select.selectedIndex=index;select.dispatchEvent(new Event('input',{bubbles:true}));select.dispatchEvent(new Event('change',{bubbles:true}));}});
   menu.append(item);
  }
  menu.hidden=false;
  if(dialog)menu.showPopover();
  select.setAttribute('aria-expanded','true');position();(menu.querySelector('button[aria-selected=true]:not(:disabled)')||menu.querySelector('button:not(:disabled)'))?.focus({preventScroll:true});
 }
 // A native select can open on mouse-down or touch-end, before a click.
 // Keep the browser picker closed and use just one activation per gesture.
 document.addEventListener('pointerdown',ev=>{
  if(eligible(ev.target)&&ev.button===0)ev.preventDefault();
  else if(active&&!menu.contains(ev.target))close();
 },true);
 document.addEventListener('mousedown',ev=>{
  if(eligible(ev.target)&&ev.button===0)ev.preventDefault();
 },true);
 let touch=null;
 document.addEventListener('touchstart',ev=>{
  const point=ev.touches[0];
  touch=ev.touches.length===1&&eligible(ev.target)?{select:ev.target,x:point.clientX,y:point.clientY}:null;
 },{capture:true,passive:true});
 document.addEventListener('touchcancel',()=>{touch=null;},true);
 document.addEventListener('touchend',ev=>{
  const start=touch;touch=null;
  if(!start||start.select!==ev.target||!ev.cancelable||!eligible(ev.target))return;
  const point=ev.changedTouches[0];
  if(Math.hypot(point.clientX-start.x,point.clientY-start.y)>10)return;
  ev.preventDefault();
  open(start.select);
 },{capture:true,passive:false});
 document.addEventListener('click',ev=>{
  if(!eligible(ev.target))return;
  ev.preventDefault();
  open(ev.target);
 },true);
 document.addEventListener('keydown',ev=>{
  if(eligible(ev.target)&&['Enter',' ','ArrowDown','ArrowUp','F4'].includes(ev.key)){ev.preventDefault();if(!ev.repeat)open(ev.target);return;}
  if(!active||!menu.contains(ev.target))return;
  if(ev.key==='Escape'){ev.preventDefault();close(true);}
  else if(ev.key==='Tab'){close(true);}
  else if(['ArrowDown','ArrowUp','Home','End'].includes(ev.key)){ev.preventDefault();const items=[...menu.querySelectorAll('button:not(:disabled)')],i=items.indexOf(document.activeElement);items[ev.key==='Home'?0:ev.key==='End'?items.length-1:(i+(ev.key==='ArrowDown'?1:-1)+items.length)%items.length]?.focus();}
 },true);
 window.addEventListener('resize',position);window.addEventListener('scroll',ev=>{if(!menu.contains(ev.target))position();},true);window.visualViewport?.addEventListener('resize',position);window.visualViewport?.addEventListener('scroll',position);
})();
