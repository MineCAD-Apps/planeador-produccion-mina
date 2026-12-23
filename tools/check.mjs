import assert from 'node:assert/strict';
import {readFileSync,readdirSync,existsSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {schedule,monthly,tick} from '../engine.mjs';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const manifest=JSON.parse(readFileSync(resolve(root,'docs/origen.json')));
const revisions=JSON.parse(readFileSync(resolve(root,'docs/revisiones.json')));
const files=readdirSync(root).filter(f=>/\.(mjs|html|css)$/.test(f));
for(const file of files){
 const text=readFileSync(resolve(root,file),'utf8');
 if(file.endsWith('.mjs'))execFileSync(process.execPath,['--check',resolve(root,file)]);
 const references=file.endsWith('.mjs')?/\b(?:from\s+|import\s*)["']([^"']+)["']/g:/(?:src|href)=["']([^"']+)["']/g;
 for(const match of text.matchAll(references)){
  const ref=match[1].split(/[?#]/)[0];
  if(!ref||/^(?:https?:|data:|#)/.test(ref))continue;
  assert.ok(existsSync(resolve(root,ref)),`${file}: referencia ausente ${ref}`);
 }
 if(manifest.files[file]&&!file.endsWith('.html'))assert.equal(createHash('sha256').update(readFileSync(resolve(root,file))).digest('hex'),revisions.files[file]||manifest.files[file],`${file}: cambió respecto de la revisión registrada`);
}
for(const file of ['index.html','planeacion.html','comparacion-planes.html']){
 const html=readFileSync(resolve(root,file),'utf8');
 assert.ok(!/<header\b|<h1\b|id="heading"/.test(html),`${file}: el encabezado pertenece a la navegación de MineCAD y no debe duplicarse`);
 for(const id of ['plannerLink','compareLink','connection','mineName','from','to','year','mine','plans'])assert.ok(html.includes(`id="${id}"`),`${file}: falta el control ${id}`);
 assert.ok(html.includes('plan-compact.css?v=sin-encabezados-1'),`${file}: el diseño compacto debe cargarse desde el HTML`);
}
const base={works:[{id:'a',name:'Acceso',unit:'m',type:'Desarrollo',target:12},{id:'b',name:'Preparación',unit:'m',type:'Preparación',target:6}],dependencies:[{predecessor:'a',successor:'b',mode:'next-week'}]};
const plan={id:'check',start:'2026-11-02',works:{a:{quantity:12,earliest:'2026-11-02'},b:{quantity:6,earliest:'2026-11-02'}},rates:[{workId:'a',week:'2026-11-02',rate:6},{workId:'b',week:'2026-11-02',rate:6}],pauses:[{workId:'a',from:'2026-11-09',resume:'2026-11-16'}],capacities:[]};
const result=schedule(base,plan);
assert.equal(result.rows.a.pending,0);
assert.equal(result.rows.a.end,tick('2026-11-23'));
assert.equal(result.rows.b.start,tick('2026-11-23'));
assert.equal(result.rows.b.end,tick('2026-11-30'));
assert.equal(result.segments.reduce((n,s)=>n+s.quantity,0),18);
assert.doesNotThrow(()=>monthly(result));
const cycle=structuredClone(base);cycle.dependencies.push({predecessor:'b',successor:'a',mode:'next-week'});
assert.throws(()=>schedule(cycle,plan),/Ciclo/);
await import('./check-resources.mjs');
await import('./check-mines.mjs');
await import('./check-grades.mjs');
await import('./check-production.mjs');
await import('./check-public-planning.mjs');
await import('./check-gantt.mjs');
await import('./check-gantt-dependencies.mjs');
console.log(`OK: sintaxis y referencias de ${files.length} archivos, integridad de módulos y programación con pausa/precedencia.`);

const durationBase={works:[{id:"wait",name:"Vaciado temporal",unit:"d",type:"Vaciado",target:10},{id:"next",name:"Frente",unit:"m",type:"Desarrollo",target:3}],dependencies:[{predecessor:"wait",successor:"next",mode:"proportional"}]};
const durationPlan={id:"duration-test",start:"2026-12-14",works:{wait:{quantity:10,earliest:"2026-12-15"},next:{quantity:3,earliest:"2026-12-15"}},rates:[{workId:"wait",week:"2026-12-14",rate:6},{workId:"next",week:"2026-12-14",rate:3}],pauses:[],capacities:[]};
const durationResult=schedule(durationBase,durationPlan);assert.equal(durationResult.rows.wait.end-durationResult.rows.wait.start,10);assert.ok(durationResult.rows.next.start>=durationResult.rows.wait.end);
console.log("OK: actividad de 10 días y sucesora conservadas sin generar toneladas.");
