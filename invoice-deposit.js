/* Invoice installments and the start-of-project gate share the same integer-cent ledger. */
(function(root){
 'use strict';
 const plans={'same-day':[100],'50-50':[50,50],thirds:[33,33,34],milestones:[20,30,30,20]};
 function schedule(total,plan){
  if(!Number.isSafeInteger(total)||total<0||!Object.hasOwn(plans,plan))throw Error('Payment plan unavailable');
  let allocated=0;
  return plans[plan].map((percent,i,a)=>{
   const amount=i===a.length-1?total-allocated:Math.round(total*percent/100);
   allocated+=amount;return {percent,amount};
  });
 }
 function received(invoice,stage){
  return (invoice.payments||[]).filter(p=>p.status!=='void'&&(stage===undefined||p.stage===stage)).reduce((sum,p)=>sum+p.amount,0);
 }
 function deposit(invoice){
  const gated=invoice?.requireDepositForStart===true;
  if(!gated)return {gated:false,locked:false,due:0,received:0,remaining:0,reason:''};
  if(invoice.status==='void')return {gated:true,locked:true,due:0,received:0,remaining:0,reason:'void'};
  if(!Object.hasOwn(plans,invoice.paymentPlan))return {gated:true,locked:true,due:0,received:0,remaining:0,reason:'unavailable'};
  if(invoice.paymentPlan==='same-day')return {gated:false,locked:false,due:0,received:0,remaining:0,reason:''};
  const due=schedule(invoice.total,invoice.paymentPlan)[0].amount,paid=received(invoice,0),remaining=Math.max(0,due-paid);
  return {gated:true,locked:remaining>0,due,received:paid,remaining,reason:remaining>0?'pending':'paid'};
 }
 function validateDate(value){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(value||''))return false;
  const date=new Date(value+'T12:00:00Z');return !Number.isNaN(date.valueOf())&&date.toISOString().slice(0,10)===value;
 }
 function addReceipt(invoice,payment,plan){
  if(!invoice||invoice.status==='void')throw Error('Invoice unavailable');
  if(invoice.paymentPlan&&invoice.paymentPlan!==plan)throw Error('Payment plan changed');
  const stages=schedule(invoice.total,plan),stage=stages[payment.stage];
  const payments=invoice.payments||[],voided=invoice.voidedPayments||[];
  if(payments.some(p=>p.id===payment.id))return invoice;
  if(voided.some(p=>p.id===payment.id))throw Error('Receipt already voided');
  if(!payment.id||!stage||!Number.isSafeInteger(payment.amount)||payment.amount<=0||!validateDate(payment.date)||!String(payment.method||'').trim()||
     payment.amount>stage.amount-received(invoice,payment.stage)||payment.amount>invoice.total-received(invoice))throw Error('Invalid payment or amount exceeds remaining installment');
  const after=received(invoice)+payment.amount;
  const sequence=Math.max(0,...[...payments,...voided].map(p=>Number(String(p.number||'').match(/-(\d+)$/)?.[1])||0))+1;
  if(!Number.isSafeInteger(sequence))throw Error('Receipt sequence exhausted');
  const number=invoice.number.replace(/^(?:INV|I)-/,'REC-')+'-'+String(sequence).padStart(3,'0');
  return {...invoice,paymentPlan:plan,payments:[...payments,{...payment,number,paidToDate:after,balance:invoice.total-after}]};
 }
 function projectChangeAllowed(gate,existing,patch){
  if(!gate?.locked)return true;
  const before=Number(existing?.progress||0),after=Number(patch.progress??before);
  if(!Number.isFinite(after)||after>before)return false;
  const start=patch.startDate??existing?.startDate??'';
  if(start&&start!==String(existing?.startDate||''))return false;
  const status=patch.status??existing?.status??'pending';
  // Keep recorded progress and state intact if a receipt is later corrected or voided.
  return ['pending','planned','paused','cancelled'].includes(status)||status===existing?.status;
 }
 const api={plans,schedule,received,deposit,addReceipt,projectChangeAllowed};
 root.KN3XInvoiceDeposit=api;if(typeof module==='object')module.exports=api;
})(typeof window==='object'?window:globalThis);
