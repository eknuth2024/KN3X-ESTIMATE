(() => {
'use strict';
const root=document.documentElement;
const key='kn3x:desktop-theme';
const footer=document.querySelector('#sidebar > div:last-child');
if(!footer||document.getElementById('workspaceThemeSwitch'))return;
const control=document.createElement('div');
control.className='workspace-theme-control no-print';
control.innerHTML='<button id="workspaceThemeSwitch" class="workspace-theme-switch" type="button" role="switch" aria-checked="false"><span class="workspace-theme-symbol workspace-theme-sun" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path stroke-linecap="round" d="M12 1v2m0 18v2M1 12h2m18 0h2M4.2 4.2l1.4 1.4m12.8 12.8 1.4 1.4M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4"/></svg></span><span class="workspace-theme-symbol workspace-theme-moon" aria-hidden="true"><svg viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M20.8 14.1A9 9 0 0 1 9.9 3.2 9 9 0 1 0 20.8 14.1Z"/></svg></span><span class="workspace-theme-lens" aria-hidden="true"></span></button><span class="workspace-theme-caption" aria-live="polite"></span>';
footer.before(control);
const mobile=control.cloneNode(true);
mobile.id='mobileThemeControl';
mobile.querySelector('button').id='mobileThemeSwitch';
const language=document.getElementById('langBtn');
if(language)language.before(mobile);
const controls=[control,...(language?[mobile]:[])];
const button=control.querySelector('button'),caption=control.querySelector('.workspace-theme-caption');
function sync(){
 const night=root.dataset.workspaceTheme==='night',es=root.lang.startsWith('es');
 controls.forEach(item=>{const button=item.querySelector('button'),caption=item.querySelector('.workspace-theme-caption');
 button.setAttribute('aria-checked',String(night));
 button.setAttribute('aria-label',es?'Modo noche':'Night mode');
 button.title=es?'Cambiar entre modo día y noche':'Switch between day and night mode';
 caption.textContent=es?(night?'Modo noche':'Modo día'):(night?'Night mode':'Day mode');
 });
}
controls.forEach(item=>item.querySelector('button').addEventListener('click',()=>{
 const next=root.dataset.workspaceTheme==='night'?'day':'night';
 root.dataset.workspaceTheme=next;
 try{localStorage.setItem(key,next)}catch(_){}
 sync();
}));
new MutationObserver(sync).observe(root,{attributes:true,attributeFilter:['lang']});
window.addEventListener('storage',event=>{
 if(event.key===key){root.dataset.workspaceTheme=event.newValue==='night'?'night':'day';sync()}
});
sync();
})();