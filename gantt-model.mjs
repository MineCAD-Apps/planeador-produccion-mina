import {day,iso,tick,dateAt,endDate,weekAt,schedule,monthly,levelCapacity,validate} from './engine.mjs?v=sm-duracion-20261213';
import {planBase} from './mine-context.mjs?v=sm-duracion-20261213';
import {planSignatureInputs,stableStringify,matchesSignature} from './plan-signature.mjs?v=sm-duracion-20261213';
import {mineMonth,sumProduction} from './mine-production.mjs?v=sm-duracion-20261213';
const EPS=1e-7;
export const calendarDay=t=>day(dateAt(t))+(t-Math.floor(t));
export function monthList(from,to){const out=[];for(let m=from;m<=to;){out.push(m);if(out.length>1200)throw Error('Reduce el periodo a 100 años.');const [y,n]=m.split('-').map(Number);m=n===12?`${y+1}-01`:`${y}-${String(n+1).padStart(2,'0')}`;}return out;}
export function nextMonth(m,delta=1){const [y,n]=m.split('-').map(Number);return new Date(Date.UTC(y,n-1+delta,1)).toISOString().slice(0,7);}
export function viewWindow(from,to,scale,focus){const all=monthList(from,to);let selected=all.includes(focus)?focus:from;let start=scale==='year'?from:scale==='quarter'?`${selected.slice(0,4)}-${String(Math.floor((Number(selected.slice(5))-1)/3)*3+1).padStart(2,'0')}`:selected;let end=scale==='year'?to:scale==='quarter'?nextMonth(start,2):start;start=start<from?from:start;end=end>to?to:end;return {from:start,to:end,start:day(start+'-01'),end:day(nextMonth(end)+'-01'),months:monthList(start,end)};}
export function mergedSegments(segments=[]){const out=[];for(const s of [...segments].sort((a,b)=>a.start-b.start)){const last=out.at(-1),density=s.quantity/(s.end-s.start);if(last&&Math.abs(last.end-s.start)<EPS&&Math.abs(last.quantity/(last.end-last.start)-density)<EPS){last.end=s.end;last.quantity+=s.quantity;}else out.push({...s});}return out;}
export function summarize(base,p,result,keys){const b=planBase(base,p),distribution=monthly(result),records=keys.map(m=>mineMonth(b,distribution,m));return {records,total:sumProduction(records)};}
export function effectiveRate(row){const duration=row.segments.reduce((n,s)=>n+s.end-s.start,0);return duration>0?row.segments.reduce((n,s)=>n+s.quantity,0)/duration*6:0;}
export function buildProposal(base,original,id,edit,keys){
 const work=base.works.find(w=>w.id===id);if(!work||!original.works[id])throw Error('La obra ya no pertenece al escenario.');
 const p=structuredClone(original),before=schedule(planBase(base,original),original),cfg=p.works[id];
 if(edit.quantity!==undefined){if(!Number.isFinite(edit.quantity)||edit.quantity<0||edit.quantity>work.target+EPS)throw Error('El alcance debe estar entre cero y el objetivo de la obra.');cfg.quantity=edit.quantity;}
 if(edit.earliest!==undefined){day(edit.earliest);cfg.earliest=dateAt(tick(edit.earliest));}
 if(edit.rate!==undefined&&(!Number.isFinite(edit.rate)||edit.rate<=0))throw Error('El ritmo debe ser mayor que cero; utiliza una pausa para detener una obra.');
 const fixed=!original.autoAdjust&&!!original.sourceSchedule&&original.leveledSegments&&matchesSignature(original.levelingSource,planSignatureInputs(planBase(base,original),original));
 if(fixed){
  // Keep the source schedule's durations and gaps. Do not turn fixed-date plans into
  // a rate-driven schedule merely by dragging one bar.
  const old=before.rows[id],source=old.segments,ratio=old.quantity?cfg.quantity/old.quantity:0;
  if(!source.length&&cfg.quantity>0)throw Error('Esta obra no tiene tramos de referencia. Define su programa en la tabla.');
  if((p.pauses||[]).some(s=>s.workId===id))throw Error('Esta obra tiene pausas explícitas. Ajusta sus fechas desde la tabla semanal.');
  const start=Math.max(tick(p.start),edit.earliest===undefined?(old.start??tick(cfg.earliest)):tick(cfg.earliest));let cursor=start,previousEnd=source[0]?.start??start;
  const changed=source.filter(()=>cfg.quantity>EPS).map(s=>{cursor+=s.start-previousEnd;const quantity=s.quantity*ratio,duration=edit.rate===undefined?(s.end-s.start)*ratio:quantity/edit.rate*6;const seg={...s,start:cursor,end:cursor+duration,quantity,rate:edit.rate??s.rate};cursor=seg.end;previousEnd=s.end;return seg;});
  p.leveledSegments=p.leveledSegments.filter(s=>s.workId!==id).concat(changed);
  // Reconcile successors in topological order, preserving every unaffected duration.
  const order=validate(planBase(base,p),p),touched=new Set([id]);
  for(const workId of order){if(!touched.has(workId))continue;const segs=p.leveledSegments.filter(s=>s.workId===workId);if(!segs.length)continue;const first=Math.min(...segs.map(s=>s.start));let required=Math.max(tick(p.start),tick(p.works[workId].earliest));for(const d of base.dependencies.filter(d=>d.successor===workId)){const upstream=p.leveledSegments.filter(s=>s.workId===d.predecessor);if(!upstream.length){if(p.works[d.predecessor]?.quantity>EPS)throw Error('La precedencia no tiene una fecha de término.');continue;}const finish=Math.max(...upstream.map(s=>s.end));required=Math.max(required,d.mode==='next-week'?Math.ceil((finish-EPS)/6)*6:finish);}if(required>first+EPS){const delta=required-first;for(const s of segs){s.start+=delta;s.end+=delta;}}const afterStart=Math.min(...segs.map(s=>s.start)),afterEnd=Math.max(...segs.map(s=>s.end));if(afterStart!==before.rows[workId].start||afterEnd!==before.rows[workId].end)for(const d of base.dependencies.filter(d=>d.predecessor===workId))touched.add(d.successor);}
  if(edit.rate!==undefined){const week=weekAt(start);p.rates=p.rates.filter(r=>r.workId!==id||r.week!==week);p.rates.push({planId:p.id,workId:id,week,rate:edit.rate,manual:true});}
  delete p.capacityAdjustment;delete p.productionAdjustment;p.autoAdjust=false;
  p.levelingSource=stableStringify(planSignatureInputs(planBase(base,p),p));
 }else{
  if(edit.rate!==undefined){const week=edit.week||weekAt(before.rows[id].start??tick(cfg.earliest));p.rates=p.rates.filter(r=>r.workId!==id||r.week!==week);p.rates.push({planId:p.id,workId:id,week,rate:edit.rate,manual:true});}
  for(const key of ['leveledSegments','levelingSource','leveledWeekly','capacityAdjustment','productionAdjustment'])delete p[key];
  if(p.capacities?.length&&(p.autoAdjust||original.capacityAdjustment?.version===1))Object.assign(p,levelCapacity(planBase(base,p),p));
 }
 const modeled=planBase(base,p);validate(modeled,p);const result=schedule(modeled,p),a=summarize(base,original,before,keys),b=summarize(base,p,result,keys);
 const affected=base.works.filter(w=>{const a=before.rows[w.id],b=result.rows[w.id];return a.start!==b.start||a.end!==b.end||a.quantity!==b.quantity||a.pending!==b.pending||JSON.stringify(a.weekly)!==JSON.stringify(b.weekly);}).map(w=>({id:w.id,name:w.name,before:before.rows[w.id],after:result.rows[w.id]}));
 return {plan:p,before,result,affected,months:keys.map((month,i)=>({month,before:a.records[i],after:b.records[i]})),beforeTotal:a.total,afterTotal:b.total,fixed,capacityKnown:base.works.filter(w=>result.rows[w.id].start!=null).every(w=>(p.capacities||[]).some(c=>c.group===(p.works[w.id].resourceGroup||w.resourceGroup)&&tick(c.from)<=result.rows[w.id].start))};
}
export function capacitySeries(plan,result,from,to,group){
 const caps=(plan.capacities||[]).filter(c=>c.group===group).sort((a,b)=>a.from.localeCompare(b.from)),segs=result.segments.filter(s=>s.group===group),units=new Set(segs.map(s=>s.unit));
 if(units.size>1)return {error:'El grupo mezcla unidades; revisa la configuración.',rows:[]};
 const rows=[],end=tick(nextMonth(to)+'-01');for(let a=tick(from+'-01');a<end;a+=6){const b=Math.min(a+6,end),events=[a,b,...caps.map(c=>tick(c.from)).filter(t=>t>a&&t<b)].sort((a,b)=>a-b);let capacity=0,known=true;for(let i=0;i<events.length-1;i++){const cap=caps.filter(c=>tick(c.from)<=events[i]).at(-1);if(!cap){known=false;continue;}capacity+=Number(cap.capacity)*(events[i+1]-events[i])/6;}const demand=segs.reduce((n,s)=>n+Math.max(0,Math.min(b,s.end)-Math.max(a,s.start))/(s.end-s.start)*(s.resourceQuantity??s.quantity),0);rows.push({date:dateAt(a),demand,capacity:known?capacity:null});}
 return {unit:units.values().next().value||caps[0]?.unit||'',rows};
}
