/* Reviewed 2026-11-26: no conversion from screening values / custom points to money or personal lifespan. */
(function(root){'use strict';
 function monthsInYear(age,eventAge,duration){
  return age<eventAge?0:Math.max(0,Math.min(12,duration-(age-eventAge)*12));
 }
 function project(a,startAge,mode,event){
  let asset=a.assets,cumulativeMed=0,cumulativePT=0;const arr=[];
  const retirementYears=[];
  const cost=mode==='baseline'?0:mode==='changed'?a.changedCost+a.exerciseCost:a.cost;
  const loss=mode==='baseline'?0:mode==='changed'?a.changedLoss:a.loss;
  for(let age=startAge;age<=80;age++){
   arr.push(asset);if(age===80)break;
   const working=age<a.retire;
   const income=working?a.income:a.pension;
   const incomeLoss=working?income*loss:0;
   const regularMedical=a.medicalAtAge?.(age) ?? 0;
   const saving=working?income*a.saving-incomeLoss-cost:income-a.living-cost;
   // The first 12 months use the onset-year rate. Older monthly scenarios use one rate.
   const eventRate=event && (age>event.age ? event.laterCostPerMonth ?? event.costPerMonth : event.costPerMonth);
   const eventCost=event?eventRate*monthsInYear(age,event.age,event.costMonths):0;
   const eventLoss=event?event.lossPerMonth*monthsInYear(age,event.age,event.lossMonths):0;
   // A negative balance represents a funding shortfall; do not assume investments earn on debt.
   const investment=Math.max(0,asset)*a.rate;
   asset+=investment+saving-regularMedical-eventCost-eventLoss;
   if(!working)retirementYears.push({
    age,income:income-eventLoss,living:a.living,cost:cost+eventCost,investment,
    ...(a.medicalAtAge ? {regularMedical} : {})
   });
   cumulativeMed+=cost+eventCost;cumulativePT+=incomeLoss+eventLoss;
  }
  return {arr,retirementYears,cumulativeMed,cumulativePT,ptLossRate:loss,mMult:1};
 }
 function studyYears(gender){
  const female=gender==='female';
  return {mode:'observed-study-groups',loss:female?10.6:7.6,ci:female?'10.0〜11.3':'6.8〜8.4',
   maintainRemain:female?34.4:31.1,neglectRemain:female?23.7:23.5,
   highCI:female?'33.1〜35.5':'29.5〜32.5',lowCI:female?'22.6〜24.7':'22.3〜24.7',actions:[]};
 }
 const api={version:'2026-11-26.reviewed-financial-assumptions',project,studyYears};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.BPReviewed=api;
})(typeof window==='undefined'?globalThis:window);
