(()=>{
 const root=document.getElementById('estimateContainer'),actions=root?.querySelector('.estimate-heading-actions');
 if(!root||!actions)return;
 const mobile=matchMedia('((max-width:1023px) or ((orientation:portrait) and (max-width:1366px)))');
 function measure(){if(!mobile.matches)return;const height=actions.getBoundingClientRect().height;if(height>0)root.style.setProperty('--mobile-command-overlay-height',(Math.ceil(height)+8)+'px');}
 new ResizeObserver(measure).observe(actions);mobile.addEventListener('change',measure);window.addEventListener('load',measure);measure();
})();
