import assert from 'node:assert/strict';
import fs from 'node:fs';
import {buildProposal,viewWindow,mergedSegments,calendarDay,capacitySeries,monthList} from '../gantt-model.mjs';
import {planningBase} from '../planning-data.mjs';
import {planBase} from '../mine-context.mjs';
import {schedule,tick,day} from '../engine.mjs';
assert.deepEqual(viewWindow('2027-01','2027-12','quarter','2027-05').months,['2027-04','2027-05','2027-06']);
assert.deepEqual(viewWindow('2027-02','2027-05','quarter','2027-02').months,['2027-02','2027-03']);
assert.equal(calendarDay(tick('2027-01-04')),day('2027-01-04'));
assert.equal(mergedSegments([{start:0,end:6,quantity:6},{start:6,end:12,quantity:6},{start:18,end:24,quantity:6}]).length,2,'Real pauses remain separate');
const manifest=JSON.parse(fs.readFileSync(new URL('../data/planning/latest.json',import.meta.url))),data=JSON.parse(fs.readFileSync(new URL('../data/planning/'+manifest.file,import.meta.url))).data;
for(const mine of ['unificacion','santa-maria']){
 const base=planningBase(data,mine),plan=base.plans[0],old=JSON.stringify(plan),before=schedule(planBase(base,plan),plan),work=base.works.find(w=>before.rows[w.id].start!=null),keys=monthList('2026-01','2028-12');
 const move=buildProposal(base,plan,work.id,{earliest:'2027-03-01'},keys);
 assert.equal(JSON.stringify(plan),old,'Preview never mutates the source plan');assert.ok(move.affected.length);assert.equal(move.plan.id,plan.id);assert.equal(move.plan.revision,plan.revision);assert.ok(move.result.rows[work.id].start>=tick('2027-03-01'));
 for(const w of base.works)assert.equal(move.plan.works[w.id].quantity,plan.works[w.id].quantity);
 if(mine==='santa-maria'){
  assert.equal(move.fixed,true);assert.ok(move.plan.leveledSegments);assert.deepEqual(move.plan.sourceSchedule,plan.sourceSchedule,'Retain the original reference');
  for(const w of base.works){const a=before.rows[w.id],b=move.result.rows[w.id];const duration=r=>r.segments.reduce((n,s)=>n+s.end-s.start,0);assert.ok(Math.abs(duration(a)-duration(b))<1e-6,'Fixed-duration work must not be rescheduled from legacy rates');}
 }
 const quantity=plan.works[work.id].quantity*.5,reduced=buildProposal(base,plan,work.id,{quantity},keys);assert.equal(reduced.plan.works[work.id].quantity,quantity);assert.ok(Math.abs(reduced.result.rows[work.id].segments.reduce((n,s)=>n+s.quantity,0)-quantity)<1e-5);
 const rate=buildProposal(base,plan,work.id,{rate:20},keys);assert.ok(rate.affected.length);
 assert.throws(()=>buildProposal(base,plan,work.id,{quantity:work.target+1},keys),/alcance/);assert.throws(()=>buildProposal(base,plan,work.id,{rate:-1},keys),/ritmo/);
}
const capacity=capacitySeries({capacities:[{group:'m',from:'2027-01-04',capacity:12,unit:'m'}]},{segments:[{group:'m',unit:'m',start:tick('2027-01-04'),end:tick('2027-01-11'),quantity:18}]},'2027-01','2027-01','m');assert.ok(capacity.rows.some(r=>r.capacity===null),'Unconfigured days remain unknown');assert.ok(capacity.rows.some(r=>r.demand>0));
console.log('PASS: Gantt date scales, calendar, pause gaps, non-mutating previews, fixed-source durations, scope/rate edits, source revisions and incomplete capacity.');
