(()=>{
'use strict';
function percent(value){const n=Number(value);return Number.isFinite(n)?Math.round(Math.min(100,Math.max(0,n))*100)/100:0;}
function calculate(items,discountPercent=0,commissionPercent=0){
 const subtotal=items.reduce((sum,item)=>sum+Math.round(Math.max(0,Number(item.quantity??item.qty)||0)*Math.max(0,Number(item.price)||0)*100),0);
 if(!Number.isSafeInteger(subtotal))throw Error('Amount exceeds supported range');
 const discountRate=percent(discountPercent),commissionRate=percent(commissionPercent);
 const discountAmount=Math.round(subtotal*discountRate/100),netSubtotal=subtotal-discountAmount,tax=Math.round(netSubtotal*.0825);
 return {subtotal,discountPercent:discountRate,discountAmount,netSubtotal,tax,total:netSubtotal+tax,commissionPercent:commissionRate,commissionAmount:Math.round(netSubtotal*commissionRate/100)};
}
window.kn3xEstimatePricing={percent,calculate};
})();