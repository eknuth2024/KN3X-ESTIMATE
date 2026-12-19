(()=>{
 const panel=document.getElementById('estimate-team-panel'),toggle=document.getElementById('estimate-team-toggle'),dock=document.querySelector('.estimate-mobile-dock');
 if(!panel||!toggle||!dock)return;
 const media=matchMedia('((max-width:1023px) or ((orientation:portrait) and (max-width:1366px)))'),shade=document.createElement('div');shade.id='adminBubbleBackdrop';shade.className='no-print';shade.hidden=true;shade.setAttribute('aria-hidden','true');document.body.append(shade);
 // Opening Admin only controls this menu; navigation belongs to its option buttons.
 toggle.addEventListener('click',event=>{
  if(!media.matches)return;
  event.preventDefault();event.stopImmediatePropagation();
  panel.hidden=!panel.hidden;toggle.setAttribute('aria-expanded',String(!panel.hidden));
  if(!panel.hidden&&event.detail===0)panel.querySelector('button')?.focus();
 },true);
 let opened=false,timer;
 function position(){const r=toggle.getBoundingClientRect(),d=dock.getBoundingClientRect(),w=innerWidth,width=Math.min(270,w-28);
  panel.style.setProperty('--admin-bubble-width',width+'px');panel.style.setProperty('--admin-bubble-right',Math.max(14,Math.min(w-r.right,w-width-14))+'px');
  panel.style.setProperty('--admin-bubble-bottom',Math.max(80,innerHeight-d.top+12)+'px');
 }
 function sync(){const show=media.matches&&!panel.hidden;
  if(show){clearTimeout(timer);panel.classList.remove('admin-bubble-closing');position();}
  else if(opened&&media.matches){panel.classList.add('admin-bubble-closing');clearTimeout(timer);timer=setTimeout(()=>panel.classList.remove('admin-bubble-closing'),240);}
  opened=show;shade.hidden=!show;document.body.classList.toggle('admin-bubble-open',show);
 }
 new MutationObserver(sync).observe(panel,{attributes:true,attributeFilter:['hidden']});
 window.addEventListener('resize',position,{passive:true});media.addEventListener('change',sync);
 shade.addEventListener('click',()=>{panel.hidden=true;toggle.setAttribute('aria-expanded','false');});
 sync();
})();