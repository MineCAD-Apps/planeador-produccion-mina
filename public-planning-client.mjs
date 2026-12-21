import {PlanningClient} from './api-client.mjs?v=sm-duracion-20261213';
import {validatePlanningSnapshot} from './planning-snapshot-model.mjs?v=publico-1';

export class PublicPlanningClient {
 constructor(config,env={}){
  this.config=config;this.fetch=env.fetch||globalThis.fetch.bind(globalThis);this.crypto=env.crypto||globalThis.crypto;
  this.caches=env.caches===undefined?globalThis.caches:env.caches;
  this.manifestUrl=new URL(config.publicManifest,env.baseUrl||globalThis.location.href).href;
  this.privateFactory=env.privateFactory||(()=>new PlanningClient(config));this.privateClient=null;this.privateMode=false;this.status=null;
 }
 async request(url,cache){const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000);try{const response=await this.fetch(url,{cache,signal:controller.signal});if(!response.ok)throw Error('No se encontró el corte publicado.');return await response.text();}finally{clearTimeout(timer);}}
 async verify(record){
  const {manifest,text}=record||{};
  if(manifest?.schemaVersion!==1||!/^planning-[a-f0-9]{64}\.json$/.test(manifest.file)||manifest.file!==`planning-${manifest.sha256}.json`||!Number.isInteger(manifest.bytes)||manifest.bytes<=0||manifest.bytes>20000000||typeof text!=='string')throw Error('El índice público no es válido.');
  const bytes=new TextEncoder().encode(text),digest=Array.from(new Uint8Array(await this.crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
  if(bytes.length!==manifest.bytes||digest!==manifest.sha256)throw Error('El corte recibido está incompleto.');
  const snapshot=validatePlanningSnapshot(JSON.parse(text));
  if(snapshot.generatedAt!==manifest.generatedAt||snapshot.sourceModifiedAt!==manifest.sourceModifiedAt)throw Error('Las fechas del corte no coinciden.');
  return snapshot;
 }
 async cached(){try{const cache=await this.caches?.open('minecad-planning-public-v1'),response=await cache?.match(this.manifestUrl);if(response){const record=await response.json();return {record,snapshot:await this.verify(record)};}}catch{}return null;}
 async load(){
  const previous=await this.cached();
  try{
   const manifest=JSON.parse(await this.request(this.manifestUrl,'no-store'));
   // Validate the filename before resolving it: only snapshots in this folder are allowed.
   if(!/^planning-[a-f0-9]{64}\.json$/.test(manifest.file)||manifest.file!==`planning-${manifest.sha256}.json`)throw Error('El índice público no es válido.');
   const record=previous?.record.manifest.sha256===manifest.sha256?{manifest,text:previous.record.text}:{manifest,text:await this.request(new URL(manifest.file,this.manifestUrl).href,'force-cache')};
   const snapshot=await this.verify(record);
   if(previous&&Date.parse(snapshot.sourceModifiedAt)<Date.parse(previous.snapshot.sourceModifiedAt))throw Error('El corte recibido es anterior al guardado.');
   try{const cache=await this.caches?.open('minecad-planning-public-v1');await cache?.put(this.manifestUrl,new Response(JSON.stringify(record),{headers:{'Content-Type':'application/json'}}));}catch{}
   this.status={mode:'public',cached:false,generatedAt:snapshot.generatedAt,sourceModifiedAt:snapshot.sourceModifiedAt};return snapshot.data;
  }catch(error){
   if(previous){this.status={mode:'public',cached:true,generatedAt:previous.snapshot.generatedAt,sourceModifiedAt:previous.snapshot.sourceModifiedAt};return previous.snapshot.data;}
   throw Error('No se pudo cargar la consulta pública. Intenta «Actualizar base» cuando tengas internet. '+error.message);
  }
 }
 private(){return this.privateClient||(this.privateClient=this.privateFactory());}
 async call(method,...args){
  if(method==='loadPlanningData'&&!this.privateMode)return this.load();
  if(!['loadPlanningData','savePlanningPlan','savePlanningEconomics','deletePlanningPlan'].includes(method))throw Error('Operación no admitida');
  const result=await this.private().call(method,...args);
  this.privateMode=true;this.status={mode:'private'};return result;
 }
 authorizationUrl(){return this.private().authorizationUrl();}
 dispose(){this.privateClient?.dispose();}
}
