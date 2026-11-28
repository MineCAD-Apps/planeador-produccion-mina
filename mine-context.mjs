export function mineLabel(mine){return mine.id==='unificacion'?'Unificación / Hallazgo':mine.name;}
export function planLabel(mine,plan){return plan.name.startsWith(mine+' · ')?plan.name:mine+' · '+plan.name;}
export function plansForMine(plans,mineId){return plans.filter(p=>p.mineId===mineId).map(p=>structuredClone(p));}
export function planBase(base,plan){
 if(plan.mineId&&base.mineId&&plan.mineId!==base.mineId)throw Error('El plan pertenece a otra mina.');
 return {...base,works:base.works.map(w=>({...w,recovery:plan.workModels?.[w.id]?.recovery}))};
}
export function draftKeys(mineId){return {storage:'minecad.planning.v1.'+mineId,draft:'minecad.planning.draft.v1.'+mineId};}
