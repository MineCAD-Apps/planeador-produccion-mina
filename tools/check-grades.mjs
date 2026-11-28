import assert from 'node:assert/strict';
import {planBase} from '../mine-context.mjs';
import {mineMonth,applyBlockGrades,sumProduction} from '../mine-production.mjs';
const base={mineId:'mine-a',fixed:{Aux:{}},works:[
 {id:'one',name:'Una',type:'Vaciado',unit:'t',material:'Min',block:'Original',agEq:50},
 {id:'two',name:'Otra',type:'Vaciado',unit:'t',material:'Min'},
 {id:'waste',name:'Tepe',type:'Preparación',unit:'m',material:'Tepe'}]};
const p={mineId:'mine-a',workModels:{one:{gradeZoneId:'low',recovery:1},two:{gradeZoneId:'high',recovery:.5},waste:{gradeZoneId:'high'}},mineSettings:{gradeCatalog:[
 {id:'low',mineId:'mine-a',name:'Zona inferior',vein:'Veta A',agEq:100},
 {id:'high',mineId:'mine-a',name:'Zona superior',vein:'Veta B',agEq:200},
 {id:'high',mineId:'another-mine',name:'Ajena',agEq:999}]}};
const modeled=planBase(base,p),r=mineMonth(modeled,{'2027-01':{one:100,two:600}},'2027-01');
assert.equal(r.tons,400);assert.equal(r.agEq,175);assert.equal(r.gradeCoverage,1);
assert.equal(modeled.works[0].block,'Zona inferior');assert.equal(modeled.works[1].vein,'Veta B');
assert.equal(modeled.works[2].agEq,null);
const reset=planBase(modeled,{mineId:'mine-a'});assert.equal(reset.works[0].agEq,50);assert.equal(reset.works[0].block,'Original');
for(const agEq of [null,undefined,'',-1,Infinity]){
 const changed=structuredClone(p);changed.mineSettings.gradeCatalog[1].agEq=agEq;
 const missing=mineMonth(planBase(base,changed),{'2027-01':{one:100,two:600}},'2027-01');
 assert.equal(missing.agEq,null);assert.equal(missing.gradeCoverage,.25);
}
const zero=structuredClone(p);zero.mineSettings.gradeCatalog[1].agEq=0;
assert.equal(planBase(base,zero).works[1].agEq,0);
const works=[{id:'x'}];applyBlockGrades(works,{zones:[{id:'z',mineId:'mine-a',name:'Zona',agEq:100}],assignments:[{mineId:'mine-a',workId:'x',zoneId:'z'}]},'mine-a');
assert.equal(works[0].agEq,100);
assert.equal(sumProduction([r,r]).agEq,175);
console.log('OK: AgEq por mina y zona; promedio ponderado por toneladas producibles; datos faltantes, cero y cambio de escenario.');
