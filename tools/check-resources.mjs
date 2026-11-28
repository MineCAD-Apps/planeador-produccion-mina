import assert from 'node:assert/strict';
import {mineMonth} from '../mine-production.mjs';
import {monthlyResources} from '../resources.mjs';
import {isRaise} from '../capacity.mjs';
import {resourcesDetailReport} from '../report-views.mjs';

// Representative shared sections; no operational plan data is required by this test.
const aux={M21:1.8,M22:.83,M23:1.494,M24:2.7,M25:2.5,M26:100,M27:450,
 M28:.11,M29:1,M30:.2032,M31:1.5,M32:0,M33:840,M34:1.5292188499572512,
 M35:1,M36:1,M37:.6,M39:.1,M40:42.7824,M50:.2,M51:0,M55:1,M57:1,M64:.6};
for(const [i,name,holes,loaded,cord,area,width,height] of [
 [3,'C/pozo',15,11,5,2.5446900494077327,1.5,1.7],
 [4,'2.5 x 2.5',29,25,8,6.25,2.5,2.5],
 [7,'3.5 x 3.0',38,34,11,10.5,3.5,3],
 [11,'Ancho 1.50',50,50,18,8.625,null,null]]){
 for(const [col,value] of Object.entries({B:name,C:holes,D:loaded,E:cord,F:area,J:width,K:height}))aux[col+i]=value;
}
const settings={raise:15,overbreak:1,support:7.2}, month='2027-01';
const works=[
 {id:'tumbe',name:'Rebaje',unit:'t',type:'Tumbe',material:'Min',section:'Ancho 1.50'},
 {id:'front',name:'Frente',unit:'m',type:'Desarrollo',material:'Min',section:'2.5 x 2.5'},
 {id:'prep',name:'Rampa',unit:'m',type:'Preparación',material:'Tepe',section:'3.5 x 3.0'},
 {id:'raise',name:'C/pozo',unit:'m',type:'Desarrollo',material:'Min',section:'C/pozo'}];
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);
function calculate(selected,quantities,blastQuantities){
 const distribution={[month]:quantities,...(blastQuantities?{blastQuantities:{[month]:blastQuantities}}:{})};
 const record=mineMonth({works:selected,fixed:{Aux:aux}},distribution,month);
 const resources=monthlyResources({month,works:selected,quantities,details:record.details,crewInputs:settings,isRaise});
 near(resources.totalHoles,record.holes);
 return {record,resources};
}
// Tumbe is converted from tonnes once, using the section and physical advance.
const tumbe=calculate([works[0]],{tumbe:400});
near(tumbe.record.holes,400/(8.625*1.494*2.7)*50);
near(tumbe.resources.drillingShifts,tumbe.record.holes/50);
assert.notEqual(tumbe.resources.totalHoles,400);
// Continuous advance uses 1.494 m; a discrete blast uses the full charged blast.
const front=calculate([works[1]],{front:10.5});
near(front.resources.totalHoles,10.5/1.494*29);
const discrete=calculate([works[1]],{front:1},{front:1.5});
near(discrete.resources.totalHoles,29);
// Both mines share these calculations; raises retain their own productivity.
const mixed=calculate(works,{tumbe:400,front:10.5,prep:6,raise:3});
const raiseHoles=mixed.record.details.get('raise').holes;
near(mixed.resources.raiseHoles,raiseHoles);
near(mixed.resources.drillingShifts,(mixed.record.holes-raiseHoles)/50+raiseHoles/15);
near(mixed.resources.reserveShifts,mixed.resources.drillingShifts*.01);
assert.match(resourcesDetailReport(mixed.record,mixed.resources),/mismos barrenos/);
assert.doesNotMatch(resourcesDetailReport(mixed.record,mixed.resources),/1 t\/barreno/);
// Missing geometry must remain pending, never be converted back from tonnes.
for(const holes of [null,undefined,NaN,Infinity,-1]){
 const resources=monthlyResources({month,works:[works[0]],quantities:{tumbe:400},
  details:new Map([['tumbe',{holes,supportArea:0}]]),crewInputs:settings});
 for(const key of ['totalHoles','drillingShifts','reserveShifts'])assert.equal(resources[key],null);
 assert.equal(resources.requirements.crews,null);
 assert.equal(resources.requirements.crewTotal,null);
 assert.ok(resources.issues.length>0);
}
const empty=calculate(works,{});
assert.equal(empty.resources.requirements.crews,0);
console.log('OK: barrenos de Insumos y Cuadrillas conciliados para Tumbe, avance, disparos completos, contrapozos y datos faltantes.');
