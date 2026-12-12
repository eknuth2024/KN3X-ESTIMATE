(()=>{
 const photo=document.getElementById('addEstimatePhotoButton'),clear=document.getElementById('clearEstimateContentButton'),terms=document.getElementById('estimateTermsPage');
 if(!photo||!clear||!terms)return;
 const row=photo.closest('tr'),home=document.createComment('photo-actions-home');row.before(home);row.id='estimatePhotoActionsRow';
 const media=matchMedia('(max-width:1023px)');
 function place(){if(media.matches)terms.before(row);else home.after(row);}
 media.addEventListener('change',place);place();
})();