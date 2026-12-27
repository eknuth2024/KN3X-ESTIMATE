(()=>{
 const header=document.getElementById('topHeader');
 const root=document.getElementById('estimateContainer');
 if(!header||!root)return;
 const sourceLogo=root.querySelector('.estimate-company-banner img');
 const brand=document.createElement('div');brand.id='mobileBrandBanner';brand.className='no-print';brand.setAttribute('aria-label','KN3X Project LLC');
 const logo=document.createElement('img');logo.src=sourceLogo?.getAttribute('src')||'logo.PNG';logo.alt=sourceLogo?.alt||'KN3X Project LLC';brand.append(logo);header.prepend(brand);
})();
