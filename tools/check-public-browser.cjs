const {chromium}=require(process.env.MINECAD_PLAYWRIGHT_MODULE||'playwright'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const server=http.createServer((req,res)=>{const name=new URL(req.url,'http://localhost').pathname,file=path.resolve(root,'.'+decodeURIComponent(name==='/'?'/index.html':name));if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||fs.statSync(file).isDirectory()){res.writeHead(404);return res.end();}res.setHeader('Content-Type',({'.html':'text/html','.mjs':'text/javascript','.css':'text/css','.json':'application/json'})[path.extname(file)]||'application/octet-stream');res.end(fs.readFileSync(file));});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({headless:true,executablePath:process.env.MINECAD_CHROMIUM_EXECUTABLE});try{
 const context=await browser.newContext({viewport:{width:1440,height:900}}),page=await context.newPage(),errors=[],google=[],requests=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{requests.push(r.url());if(/google\.com|googleusercontent\.com/.test(r.url()))google.push(r.url());});
 await context.route(/google\.com|googleusercontent\.com/,r=>r.abort());
 const base='http://127.0.0.1:'+server.address().port;
 await page.goto(base+'/planeacion.html?mina=unificacion');await page.locator('#connection').filter({hasText:'Consulta pública'}).waitFor();
 assert.equal(await page.locator('#connectionTools').isVisible(),false);assert.equal(await page.locator('iframe').count(),0);
 assert.equal(await page.locator('#plans option').count(),4);
 for(const id of await page.locator('#plans option').evaluateAll(items=>items.map(e=>e.value))){await page.selectOption('#plans',id);await page.click('#load');assert.equal(await page.locator('#error').isVisible(),false);assert.ok((await page.locator('#content').innerText()).length>100);}
 await page.selectOption('#mine','santa-maria');assert.equal(await page.locator('#plans option').count(),1);assert.equal(await page.locator('#error').isVisible(),false);assert.ok((await page.locator('#content').innerText()).length>100);
 const snapshotsBefore=requests.filter(u=>/planning-[a-f0-9]+\.json/.test(u)).length;
 await page.click('#refresh');await page.waitForFunction(()=>!document.querySelector('#refresh').disabled);assert.equal(requests.filter(u=>/planning-[a-f0-9]+\.json/.test(u)).length,snapshotsBefore,'Cache reuse should avoid downloading the same snapshot');
 await page.route('**/data/planning/latest.json',r=>r.abort());await page.click('#refresh');await page.locator('#connection').filter({hasText:'Último corte guardado'}).waitFor();assert.equal(await page.locator('#error').isVisible(),false);
 await page.unroute('**/data/planning/latest.json');await page.goto(base+'/comparacion-planes.html?mina=unificacion');await page.locator('#connection').filter({hasText:'Consulta pública'}).waitFor();assert.ok(await page.locator('#compareResults table').count());assert.equal(await page.locator('#error').isVisible(),false);
 await page.setViewportSize({width:390,height:844});await page.goto(base+'/planeacion.html?mina=santa-maria');await page.locator('#connection').filter({hasText:'Consulta pública'}).waitFor();assert.equal(await page.locator('#plans option').count(),1);
 if(process.env.MINECAD_TEST_OUTPUT)await page.screenshot({path:process.env.MINECAD_TEST_OUTPUT,fullPage:true});
 assert.deepEqual(google,[],'Public browsing must never request a Google session');assert.deepEqual(errors,[]);console.log('PASS: anonymous desktop/mobile, both mines, five scenario renders, comparison, cache reuse and offline refresh; zero Google requests or JavaScript errors.');
}finally{await browser.close();server.close();}})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
