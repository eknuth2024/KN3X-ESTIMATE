// The public/static tool remains available until its private server is activated.
// Access controls are enforced by the server, never by this visibility check.
(async () => {
  const link = document.getElementById('workspace-account-link');
  if (!link) return;
  try {
    const response = await fetch('/api/session', { credentials:'same-origin', cache:'no-store' });
    if (!response.ok || !response.headers.get('content-type')?.includes('application/json')) return;
    const { user } = await response.json();
    if (!user) { location.replace('/login.html'); return; }
    if (user.mustChangePassword) { location.replace('/account.html'); return; }
    link.href = 'account.html';
    const sessionName=String(user.name||user.displayName||user.username||'').trim().slice(0,120);
    window.kn3xWorkspaceUser={name:sessionName};
    window.dispatchEvent(new CustomEvent('kn3x:accountuser',{detail:{name:sessionName}}));
    let userLabel=link.querySelector('[data-user-label]');
    if(!userLabel){userLabel=document.createElement('span');userLabel.dataset.userLabel='';Array.from(link.childNodes).filter(node=>node.nodeType===3).forEach(node=>node.remove());link.append(userLabel);}
    userLabel.textContent=document.documentElement.lang==='es'?'Usuario':'User';
    const mobileLink = document.getElementById('mobile-account-link');
    if (mobileLink) mobileLink.href = 'account.html';
    const label = document.getElementById('workspace-account-user');
    label.textContent = sessionName;
    label.hidden = false;
    // A browser may show a cached workspace on Back after logout; check again.
    window.addEventListener('pageshow', async event => {
      if (!event.persisted) return;
      try { const check = await fetch('/api/session', { cache:'no-store' }); const data = await check.json(); if (!data.user) location.replace('/login.html'); }
      catch { location.replace('/login.html'); }
    });
  } catch { /* A static host has no account API. */ }
})();

(()=>{
 const header=document.getElementById('topHeader'),viewTitle=document.getElementById('topBarTitle');
 if(!header||!viewTitle)return;
 const block=document.createElement('div');block.id='workspaceGreetingBlock';
 const title=document.createElement('h1');title.id='workspaceGreeting';
 const salutation=document.createElement('span'),name=document.createElement('span');salutation.className='workspace-greeting-time';name.className='workspace-greeting-name';
 title.append(salutation,document.createTextNode(' '),name);
 const context=document.createElement('span');context.id='workspaceGreetingContext';
 block.append(title,context);viewTitle.before(block);viewTitle.setAttribute('aria-hidden','true');
 function greetingFor(hour,es){
  if(hour>=6&&hour<12)return es?'Buenos días':'Good morning';
  if(hour>=12&&hour<18)return es?'Buenas tardes':'Good afternoon';
  return es?'Buenas noches':'Good evening';
 }
 function renderGreeting(){
  const es=document.documentElement.lang==='es',account=window.kn3xWorkspaceUser;
  const displayName=account?(account.name||(es?'Usuario':'User')):'Emilio Knuth';
  salutation.textContent=greetingFor(new Date().getHours(),es)+',';
  name.textContent=displayName;
  context.textContent=viewTitle.textContent.trim();
 }
 new MutationObserver(renderGreeting).observe(viewTitle,{childList:true,subtree:true,characterData:true});
 new MutationObserver(renderGreeting).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 window.addEventListener('kn3x:accountuser',renderGreeting);
 window.addEventListener('pageshow',renderGreeting);
 window.addEventListener('focus',renderGreeting);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)renderGreeting();});
 setInterval(renderGreeting,60000);renderGreeting();
})();
