export function mineLabel(mine){return mine.id==='unificacion'?'Unificación / Hallazgo':mine.name;}
export function planLabel(mine,plan){return plan.name.startsWith(mine+' · ')?plan.name:mine+' · '+plan.name;}
export function plansForMine(plans,mineId){return plans.filter(p=>p.mineId===mineId).map(p=>structuredClone(p));}
export function planBase(base,plan){
 if(plan.mineId&&base.mineId&&plan.mineId!==base.mineId)throw Error('El plan pertenece a otra mina.');
 const zones=new Map((plan.mineSettings?.gradeCatalog||[]).filter(z=>z.mineId===plan.mineId).map(z=>[z.id,z]));
 return {...base,works:base.works.map(w=>{
  const model=plan.workModels?.[w.id]||{},zone=zones.get(model.gradeZoneId);
  const projectGrade=w.projectGrade||{block:w.block||'',agEq:w.agEq??null};
  const raw=zone?.agEq,value=raw==null||raw===''?NaN:Number(raw);
  const agEq=model.gradeZoneId?(zone&&Number.isFinite(value)&&value>=0?value:null):projectGrade.agEq;
  return {...w,projectGrade,recovery:model.recovery,
   block:model.gradeZoneId?(zone?.name||model.gradeZoneId):projectGrade.block,
   vein:zone?.vein||'',agEq:w.material==='Tepe'?null:agEq};
 })};
}
export function draftKeys(mineId){return {storage:'minecad.planning.v1.'+mineId,draft:'minecad.planning.draft.v1.'+mineId};}
