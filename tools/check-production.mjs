import assert from 'node:assert/strict';
import {limitMonthlyProduction,monthlyProductionTotals,productionPerUnit} from '../production.mjs';
import {tick,dateAt,levelCapacity,schedule} from '../engine.mjs';
import {planSignatureInputs} from '../plan-signature.mjs';
const cal={tick,dateAt},start='2026-11-02';
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} != ${b}`);
const base={works:[{id:'v',name:'Vaciado',type:'Vaciado',unit:'t',target:3000,recovery:.8},{id:'t',name:'Tumbe',type:'Tumbe',unit:'t',target:4000},{id:'d',name:'Desarrollo',type:'Desarrollo',material:'Min',unit:'m',target:6,sectionArea:4}],dependencies:[],fixed:{Aux:{M24:2.7,M64:.6}}};
const p={start,works:Object.fromEntries(base.works.map(w=>[w.id,{quantity:w.target,earliest:start,priority:1}])),rates:base.works.map(w=>({workId:w.id,week:start,rate:w.unit==='t'?6000:6})),pauses:[],capacities:[],productionCaps:[{from:'2026-11',to:'2026-12',maxTons:1500}],workModels:{v:{recovery:.8}}};
const adjusted={leveledSegments:[{workId:'d',unit:'m',start:tick(start),end:tick(start)+6,quantity:6}]};
for(const mode of ['balanced','priority']){
 const input={...p,productionAllocation:mode},result=limitMonthlyProduction(base,input,adjusted,cal);
 for(const w of base.works)near(result.leveledSegments.filter(s=>s.workId===w.id).reduce((n,s)=>n+s.quantity,0),w.target);
 const totals=monthlyProductionTotals(base,result.leveledSegments,cal);
 near(Object.values(totals).reduce((n,m)=>n+m.vaciado,0),2400);
 near(Object.values(totals).reduce((n,m)=>n+m.total,0),6400+6*4*2.7*.6);
 for(const month of ['2026-11','2026-12'])assert.ok(totals[month].total<=1500+1e-6);
 for(const s of result.leveledSegments.filter(s=>s.unit==='t'))assert.ok(s.rate<=6000+1e-6);
 assert.ok(totals['2027-01'].total>1500,'Months outside the capped period remain unlimited');
}
// A zero-recovery vaciado can move under a zero mineral cap and release its successor.
for(const mode of ['proportional','next-week']){
 const b=structuredClone(base);b.dependencies=[{predecessor:'v',successor:'t',mode}];b.works=b.works.filter(w=>w.unit==='t');b.works[0].recovery=0;
 const q=structuredClone(p);delete q.works.d;q.workModels.v.recovery=0;q.productionCaps=[{from:'2026-11',to:'2026-11',maxTons:0}];q.pauses=[{workId:'v',from:start,resume:'2026-11-09'}];
 const result=limitMonthlyProduction(b,q,{leveledSegments:[]},cal),v=result.leveledSegments.filter(s=>s.workId==='v'),t=result.leveledSegments.filter(s=>s.workId==='t');
 near(v.reduce((n,s)=>n+s.quantity,0),3000);assert.ok(v[0].start>=tick('2026-11-09'));assert.ok(t[0].start>=tick('2026-12-01'));assert.ok(t[0].start>=v.at(-1).end);
}
for(const recovery of [null,undefined,'',-.1,1.1,NaN])assert.throws(()=>productionPerUnit(base,base.works[0],{workModels:{v:{recovery}}}),/mineral producible/);
const signature=planSignatureInputs(base,p),changed=structuredClone(p);changed.workModels.v.recovery=.7;assert.notDeepEqual(planSignatureInputs(base,changed),signature);
changed.workModels.v.recovery=.8;changed.workModels.v.agEq=200;assert.deepEqual(planSignatureInputs(base,changed),signature);
// Tumbe-only plans continue using one produced tonne per physical tonne.
const unif={...base,works:[base.works[1]]};const result=limitMonthlyProduction(unif,p,{leveledSegments:[]},cal);near(result.leveledSegments.reduce((n,s)=>n+s.quantity,0),4000);
console.log('OK: topes mensuales con Tumbe, Desarrollo y Vaciado; recuperación, acarreo físico, prioridades, pausas, precedencias y regresión sin Vaciado.');
