(()=>{
 const main=document.getElementById('mainWrapper'),header=document.getElementById('topHeader');
 const root=document.getElementById('estimateContainer'),actions=document.getElementById('estimateTopActions'),input=document.getElementById('inputEstNum');
 if(!main||!header||!root||!actions||!input)return;
 const sourceLogo=root.querySelector('.estimate-company-banner img');
 const brand=document.createElement('div');brand.id='mobileBrandBanner';brand.className='no-print';brand.setAttribute('aria-label','KN3X Project LLC');
 const logo=document.createElement('img');logo.src=sourceLogo?.getAttribute('src')||'logo.PNG';logo.alt=sourceLogo?.alt||'KN3X Project LLC';brand.append(logo);header.prepend(brand);
 const number=document.createElement('div');number.className='mobile-estimate-number no-print';
 const prefix=document.createElement('span');prefix.className='mobile-estimate-prefix';
 const value=document.createElement('strong');value.className='est-display';number.append(prefix,value);actions.append(number);
 function sync(){
  const label=document.documentElement.lang==='es'?'Presupuesto:':'Estimate:';
  if(prefix.textContent!==label)prefix.textContent=label;
  const text=input.value||'';
  if(value.textContent!==text)value.textContent=text;
  number.setAttribute('aria-label',label+' '+text);number.title=label+' '+text;
 }
 const originalDisplay=Array.from(root.querySelectorAll('.est-display')).find(el=>el!==value);
 if(originalDisplay)new MutationObserver(sync).observe(originalDisplay,{childList:true,subtree:true,characterData:true});
 new MutationObserver(sync).observe(input,{attributes:true});
 new MutationObserver(sync).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 document.addEventListener('input',sync);document.addEventListener('change',sync);window.addEventListener('kn3x:viewchange',sync);window.addEventListener('load',sync);sync();
})();