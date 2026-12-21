import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {validatePlanningSnapshot} from '../planning-snapshot-model.mjs';
import {planningBase} from '../planning-data.mjs';
import {schedule,monthly} from '../engine.mjs';
import {planBase} from '../mine-context.mjs';

const projects=[{id:'unificacion',name:'Unificación',sheet:'Proyecto Unificación'},{id:'santa-maria',name:'Santa María',sheet:'Proyecto Santa María'}];
const headers={OBRAS:['id','nombre','tipo','unidad','objetivo_total','alcance_programado','area','seccion','material','nivel','fila_origen','prioridad','grupo_recurso'],PRECEDENCIAS:['antecedente_id','dependiente_id','regla'],PLANES:['id','nombre','comentarios','inicio','creado','actualizado','revision','huella_ajuste'],PLAN_OBRAS:['plan_id','obra_id','alcance','inicio_minimo','prioridad','grupo_recurso'],RITMOS:['plan_id','obra_id','semana','ritmo_semanal'],PAUSAS:['plan_id','obra_id','desde','retoma'],CAPACIDAD:['plan_id','grupo_recurso','desde','capacidad_semanal','unidad'],SEGMENTOS:['plan_id','obra_id','inicio_tick','fin_tick','cantidad','ritmo','grupo','unidad']};
const blocks=['Precios','Nómina','COSTOS_COMUNES','Áreas y obras','LEYES','CONFIG'];
export function buildPublicPlanning(raw){
 if(!Number.isFinite(Date.parse(raw.sourceModifiedAt))||!Number.isFinite(Date.parse(raw.capturedAt)))throw Error('Faltan las fechas de lectura de la fuente.');
 const all=Object.fromEntries(Object.entries(raw.tables).map(([name,rows])=>[name,rows.map(r=>r.map(v=>v??''))]));
 for(const name of [...projects.map(p=>p.sheet),'Costos','Secciones','Equipos','Planes guardados','Valores y transporte'])if(!Array.isArray(all[name]))throw Error('Falta la fuente '+name);
 const rows=name=>all[name].slice(1).filter(r=>r[0]!==''&&r[0]!=null);
 const plans=rows('Planes guardados').map(row=>{
  const plan=JSON.parse(row.slice(8).join(''));if(plan.id!==row[0]||plan.mineId!==row[1])throw Error('Identidad inconsistente del escenario '+row[0]);
  return {...plan,name:row[2],comments:row[3]||'',start:row[4],createdAt:row[5]||'',updatedAt:row[6]||'',revision:Number(row[7])||0};
 });
 const data={schemaVersion:3,capabilities:{discreteBlasts:true,fullSavedPlans:true,economics:true,deletePlans:true,monthlyProduction:true},projects:projects.map(project=>{
  const tables=Object.fromEntries(Object.entries(headers).map(([name,h])=>[name,[h]])),works=rows(project.sheet),ids=new Set();
  for(const r of works){
   if(ids.has(r[0]))throw Error('Obra repetida: '+r[0]);ids.add(r[0]);tables.OBRAS.push(r.slice(0,13));
   for(const i of [0,1])if(r[14+i]){const mode=r[16+i];if(!['Proporcional','Semana siguiente'].includes(mode))throw Error('Regla inválida: '+r[0]);tables.PRECEDENCIAS.push([r[14+i],r[0],mode==='Semana siguiente'?'next-week':'proportional']);}
  }
  for(const name of blocks){const start=all.Costos.findIndex(r=>r[0]==='CATÁLOGO · '+name);if(start<0)throw Error('Falta catálogo '+name);
   let end=all.Costos.findIndex((r,i)=>i>start&&String(r[0]||'').startsWith('CATÁLOGO · '));if(end<0)end=all.Costos.length;
   const block=all.Costos.slice(start+1,end);while(block.length&&block.at(-1).every(v=>v===''||v==null))block.pop();tables[name]=block;
  }
  tables.Aux=all.Secciones;tables['Ciclos equipos']=all.Equipos;
  // Saved plans carry their full configuration, avoiding duplicate rate/segment tables.
  return {id:project.id,name:project.name,tables,savedPlans:plans.filter(p=>p.mineId===project.id),initial:works.map(r=>({id:r[0],rate:Number(r[13]),earliest:r[18]||''}))};
 }),loadedAt:raw.capturedAt};
 const economic=all['Valores y transporte'];
 const zones=economic.slice(1).filter(r=>r[0]&&projects.some(p=>p.id===r[1])).map(r=>({id:String(r[0]),mineId:String(r[1]),name:String(r[2]),valueUsd:r[3]===''||r[3]==null?null:Number(r[3])}));
 const settings={usdMxn:economic[1]?.[6],tripMxn:economic[2]?.[6],tripTons:economic[3]?.[6]},assignments=projects.flatMap(p=>rows(p.sheet).map(r=>({mineId:p.id,workId:String(r[0]),zoneId:r[19]||'',veinWidth:r[20]===''||r[20]==null?null:Number(r[20]),miningWidth:r[21]===''||r[21]==null?null:Number(r[21])})));
 data.economics={zones,settings,assignments,revision:createHash('sha256').update(JSON.stringify({zones,settings,assignments})).digest('hex')};
 const snapshot=validatePlanningSnapshot({schemaVersion:1,kind:'minecad-planning',generatedAt:raw.capturedAt,sourceModifiedAt:raw.sourceModifiedAt,data});
 for(const project of data.projects){const base=planningBase(data,project.id);for(const plan of base.plans)monthly(schedule(planBase(base,plan),plan));}
 return snapshot;
}
export async function preparePublicPlanning(input,repo){
 const raw=JSON.parse(await fs.readFile(input,'utf8')),snapshot=buildPublicPlanning(raw),directory=path.resolve(repo,'data/planning');
 let previous;try{previous=JSON.parse(await fs.readFile(path.join(directory,'latest.json'),'utf8'));}catch(e){if(e.code!=='ENOENT')throw e;}
 if(previous&&Date.parse(snapshot.sourceModifiedAt)<Date.parse(previous.sourceModifiedAt))throw Error('La fuente es anterior al corte público vigente.');
 const text=JSON.stringify(snapshot),sha256=createHash('sha256').update(text).digest('hex'),file='planning-'+sha256+'.json';
 const manifest={schemaVersion:1,generatedAt:snapshot.generatedAt,sourceModifiedAt:snapshot.sourceModifiedAt,sha256,file,bytes:Buffer.byteLength(text)};
 await fs.mkdir(directory,{recursive:true});await fs.writeFile(path.join(directory,file),text);await fs.writeFile(path.join(directory,'latest.json'),JSON.stringify(manifest)+'\n');
 return manifest;
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))console.log(JSON.stringify(await preparePublicPlanning(process.argv[2],process.argv[3]||'.')));
