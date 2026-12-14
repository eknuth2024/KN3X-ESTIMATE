(()=>{
 const selector='input:not([type]),input[type="text"],input[type="email"],input[type="tel"],input[type="url"],textarea';
 const isLabel=el=>el?.matches('label,.service-field-label,[data-field-label]');
 function labelFor(field){
  const associated=field.labels?.[0];if(associated)return associated;
  const wrapped=field.closest('label');if(wrapped)return wrapped;
  let node=field;
  for(let depth=0;node&&depth<3;depth++,node=node.parentElement){
   const previous=node.previousElementSibling;if(isLabel(previous))return previous;
   if(node!==field&&node.querySelectorAll(selector).length>1)break;
  }
  return null;
 }
 function title(label){
  const copy=label.cloneNode(true);copy.querySelectorAll('input,textarea,select,button,svg,small,[role="status"],.admin-form-note,.service-help,.text-red-500,.admin-required').forEach(el=>el.remove());
  return copy.textContent.replace(/\*/g,'').replace(/\s+/g,' ').trim().replace(/[:：]\s*$/,'');
 }
 function sync(){
  document.querySelectorAll(selector).forEach(field=>{
   if(field.readOnly||field.closest('.pdf-export,[aria-hidden="true"]'))return;
   const label=labelFor(field);if(!label)return;const text=title(label);
   if(text&&text.length<=160&&field.getAttribute('placeholder')!==text)field.setAttribute('placeholder',text);
  });
 }
 let pending=false;function schedule(){if(pending)return;pending=true;requestAnimationFrame(()=>{pending=false;sync();});}
 new MutationObserver(schedule).observe(document.body,{subtree:true,childList:true,characterData:true});
 new MutationObserver(schedule).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 window.addEventListener('kn3x:viewchange',schedule);window.addEventListener('load',schedule);sync();
})();