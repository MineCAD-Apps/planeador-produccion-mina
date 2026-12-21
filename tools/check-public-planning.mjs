import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {webcrypto,createHash} from 'node:crypto';
import {PublicPlanningClient} from '../public-planning-client.mjs';
import {planningBase} from '../planning-data.mjs';
import {schedule,monthly} from '../engine.mjs';
import {planBase} from '../mine-context.mjs';

const manifest=JSON.parse(await fs.readFile(new URL('../data/planning/latest.json',import.meta.url)));
const text=await fs.readFile(new URL('../data/planning/'+manifest.file,import.meta.url),'utf8');
assert.equal(createHash('sha256').update(text).digest('hex'),manifest.sha256);
const snapshot=JSON.parse(text),requests=[],records=new Map();let offline=false,corrupt=false,opened=0,writes=0;
const caches={async open(){return {async match(key){return records.get(key)?.clone();},async put(key,value){records.set(key,value.clone());}};}};
const config={publicManifest:'./data/planning/latest.json'};
const env={baseUrl:'https://example.test/planner/index.html',crypto:webcrypto,caches,fetch:async(url,options)=>{
 requests.push({url,cache:options.cache});if(offline)throw Error('Sin red');
 return new Response(url.endsWith('/latest.json')?JSON.stringify(corrupt?{...manifest,sha256:'a'.repeat(64),file:'planning-'+ 'a'.repeat(64)+'.json'}:manifest):text);
},privateFactory:()=>{opened++;return {async call(method){writes++;if(method==='savePlanningPlan')return {id:'saved'};return {private:true};},authorizationUrl(){return 'https://script.google.com';},dispose(){}};}};
const client=new PublicPlanningClient(config,env),data=await client.call('loadPlanningData');
assert.equal(opened,0);assert.equal(data.projects.length,2);assert.equal(client.status.cached,false);
for(const project of data.projects){
 const base=planningBase(data,project.id);assert.ok(base.works.length);assert.equal(base.plans.length,project.savedPlans.length);
 for(const plan of base.plans){assert.equal(plan.mineId,project.id);const result=schedule(planBase(base,plan),plan);assert.ok(Object.keys(monthly(result)).length);}
}
assert.equal(data.projects.reduce((n,p)=>n+p.savedPlans.length,0),5);
const firstCount=requests.length;await client.load();assert.equal(requests.length,firstCount+1,'Reuse the verified snapshot for the same manifest');
assert.equal(requests[0].cache,'no-store');assert.equal(requests[1].cache,'force-cache');
offline=true;const returning=new PublicPlanningClient(config,env);assert.deepEqual(await returning.load(),data);assert.equal(returning.status.cached,true);assert.equal(opened,0);
offline=false;corrupt=true;assert.deepEqual(await returning.load(),data);assert.equal(returning.status.cached,true);assert.equal(opened,0);
assert.equal((await new PublicPlanningClient(config,{...env,caches}).cached()).record.manifest.sha256,manifest.sha256,'Corrupt updates never replace the valid cache');
await assert.rejects(new PublicPlanningClient(config,{...env,caches:null}).load(),/consulta pública/);
corrupt=false;await client.call('savePlanningPlan',{},1);assert.equal(opened,1);assert.equal(writes,1);assert.equal(client.status.mode,'private');
assert.deepEqual(await client.call('loadPlanningData'),{private:true});assert.equal(writes,2,'After a write, read the authorized current data');
assert.equal(snapshot.sourceModifiedAt,manifest.sourceModifiedAt);
console.log('PASS: public reads without a Google bridge; both mines and all five scenarios calculate; manifest refresh, verified cache, offline fallback, rejected corrupt updates and authenticated write routing.');
