export function validatePlanningSnapshot(value){
 if(value?.schemaVersion!==1||value.kind!=='minecad-planning'||!Number.isFinite(Date.parse(value.generatedAt))||!Number.isFinite(Date.parse(value.sourceModifiedAt)))throw Error('Corte de planeación incompatible.');
 const data=value.data;
 if(data?.schemaVersion!==3||!Array.isArray(data.projects)||data.projects.length!==2)throw Error('La consulta no incluye las dos minas.');
 const ids=new Set();
 for(const project of data.projects){
  if(!['unificacion','santa-maria'].includes(project.id)||ids.has(project.id))throw Error('Mina de planeación inválida.');ids.add(project.id);
  for(const name of ['OBRAS','PRECEDENCIAS','PLANES','PLAN_OBRAS','RITMOS','PAUSAS','CAPACIDAD','Aux','Ciclos equipos'])if(!Array.isArray(project.tables?.[name])||!project.tables[name].length)throw Error('Falta la tabla '+name+'.');
  if(!Array.isArray(project.savedPlans)||!project.savedPlans.length)throw Error('Faltan los escenarios guardados de '+project.name+'.');
  const plans=new Set();
  for(const plan of project.savedPlans){if(plan.mineId!==project.id||typeof plan.id!=='string'||plans.has(plan.id)||!plan.works||!Array.isArray(plan.rates)||!Number.isInteger(plan.revision)||plan.revision<0)throw Error('Hay escenarios inconsistentes.');plans.add(plan.id);}
 }
 return value;
}
