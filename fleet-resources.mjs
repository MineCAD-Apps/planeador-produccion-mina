const ceil=n=>n>0?Math.ceil(n-1e-9):0;
const valid=x=>x!==null&&x!==''&&x!==undefined&&Number.isFinite(+x)&&+x>=0;
export function fleetResources(base,plan,month,quantities,record){
 const availability=Object.fromEntries(['scoop','truck'].map(k=>[k,valid(plan.fleetAvailability?.[k])?+plan.fleetAvailability[k]:null]));
 const baseHours=Math.max(0,record.workdays-1)*18,issues=[...record.issues],hours={scoop:0,truck:0},missing={scoop:false,truck:false},routes=plan.mineSettings?.routes||{},eq=base.equipment||[];
 const fleet={scoop:eq.find(r=>r[0]===(plan.mineSettings?.scoopCycleReference||'ST-05')),truck:eq.find(r=>r[0]===(plan.mineSettings?.truckCycleReference||'CBP-11'))};
 const aux=base.fixed?.Aux||{},sections=new Map(Object.entries(aux).filter(([k])=>/^B\d+$/.test(k)).map(([k,v])=>[String(v).toLowerCase(),k.slice(1)]));
 for(const w of base.works){
  const q=quantities[w.id];if(!(q>1e-9)||w.unit==='d')continue;
  const row=sections.get(String(w.section).toLowerCase()),area=Number(aux['F'+row]),density=Number(aux[w.material==='Min'?'M24':'M25']);
  const tons=w.unit==='t'?q:area>0&&density>0?q*area*density:null;
  for(const group of ['scoop','truck']){
   const e=fleet[group],route=routes[w.id],dist=group==='scoop'?route?.scoopDistance??plan.mineSettings?.scoopDistance:route?.distance;
   if(tons==null||!e||!valid(dist)||![10,11,12,14,15].every(i=>valid(e[i]))||!(+e[14]>0&&+e[15]>0&&+e[1]>0)){
    missing[group]=true;issues.push(w.name+': falta '+(group==='scoop'?'distancia local o ciclo de Scoop.':'ruta o ciclo de Camión BP.'));continue;
   }
   // Capacities and cycle inputs are the existing editable catalog references.
   const cycle=+e[10]+ +e[11]+ +e[12]+(+dist/1000)*(1/+e[14]+1/+e[15]);
   const capacity=group==='truck'?Number(plan.mineSettings?.truckCapacityTons??10):Number(plan.mineSettings?.scoopYd3??2.5)*0.764554858*density*0.85;
   if(!(capacity>0)){missing[group]=true;continue;}hours[group]+=tons/capacity*cycle;
  }
 }
 issues.push('Ciclos de maniobra y velocidades: referencias provisionales del catálogo; camión de 10 t y scoop de 2.5 yd³ con llenado 85%.');const requirements={...record.requirements};
 for(const k of ['scoop','truck']){const h=missing[k]?null:hours[k],a=availability[k];requirements[k]=h===0?0:h==null||a==null||a===0?null:ceil(h/(baseHours*a/100));if(a===null)issues.push('Falta disponibilidad planeada de '+k+'.');}
 return {...record,issues:[...new Set(issues)],requirements,availability,baseHours,fleetHours:Object.fromEntries(['scoop','truck'].map(k=>[k,missing[k]?null:hours[k]])),knownFleetHours:hours};
}
