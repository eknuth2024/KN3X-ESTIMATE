(()=>{
 const photo=document.getElementById('addEstimatePhotoButton'),terms=document.getElementById('estimateTermsPage');
 if(!photo||!terms)return;
 const row=photo.closest('tr');row.id='estimatePhotoActionsRow';terms.before(row);
})();