(()=>{
const header=document.getElementById('topHeader'),panel=document.getElementById('estimateCustomerPanel'),estimate=document.getElementById('estimateContainer');
if(!header||!panel||!estimate)return;
let frame=0;
function align(){frame=0;if(matchMedia('((max-width:1023px) or ((orientation:portrait) and (max-width:1366px)))').matches||estimate.classList.contains('hidden'))return;
 const box=panel.getBoundingClientRect(),head=header.getBoundingClientRect();
 if(!box.width)return;
 header.style.setProperty('--estimate-selector-left-gap',Math.max(0,box.left-head.left-(parseFloat(getComputedStyle(header).paddingLeft)||0))+'px');
 header.style.setProperty('--estimate-selector-column-width',box.width+'px');
}
function schedule(){if(!frame)frame=requestAnimationFrame(align);}
new ResizeObserver(schedule).observe(panel);
window.addEventListener('resize',schedule,{passive:true});window.addEventListener('kn3x:viewchange',schedule);window.addEventListener('load',schedule);schedule();
})();