const {chromium}=require(process.env.MINECAD_PLAYWRIGHT_MODULE||'playwright'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const server=http.createServer((req,res)=>{const name=new URL(req.url,'http://localhost').pathname,file=path.resolve(root,'.'+decodeURIComponent(name==='/'?'/index.html':name));if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||fs.statSync(file).isDirectory()){res.writeHead(404);return res.end();}res.setHeader('Content-Type',({'.html':'text/html','.mjs':'text/javascript','.css':'text/css','.json':'application/json'})[path.extname(file)]||'application/octet-stream');res.end(fs.readFileSync(file));});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({headless:true,executablePath:process.env.MINECAD_CHROMIUM_EXECUTABLE});try{
const base='http://127.0.0.1:'+server.address().port;
// With JavaScript disabled, a hidden-after-load workaround cannot pass this check.
const context=await browser.newContext({javaScriptEnabled:false,viewport:{width:1440,height:900}}),page=await context.newPage();
for(const name of ['index.html','planeacion.html','comparacion-planes.html']){
 const html=fs.readFileSync(path.join(root,name),'utf8');assert(!/<header\b|<h1\b|id="heading"/.test(html),`${name}: no duplicate heading in source`);
 await page.goto(base+'/'+name);assert.equal(await page.locator('header,h1,#heading').count(),0);assert.equal(await page.locator('body').evaluate(e=>getComputedStyle(e).fontSize),'12px');
 for(const id of ['plannerLink','compareLink','connection','mineName'])assert.equal(await page.locator('#'+id).count(),1);
 assert(await page.getByRole('link',{name:'Base de datos ↗',exact:true}).isVisible());
}
if(process.env.MINECAD_TEST_OUTPUT){await page.goto(base+'/planeacion.html');await page.screenshot({path:process.env.MINECAD_TEST_OUTPUT,fullPage:true});}
await context.close();
const live=await browser.newPage(),errors=[];live.on('pageerror',e=>errors.push(e.message));
await live.route('**/api-client.mjs?*',r=>r.fulfill({contentType:'text/javascript',body:'export class PlanningClient{call(){return new Promise(()=>{});}authorizationUrl(){return new URL("https://script.google.com");}}'}));
for(const name of ['planeacion.html','comparacion-planes.html']){await live.goto(base+'/'+name);await live.locator('#mine').waitFor();assert.equal(await live.locator('header,h1,#heading').count(),0);assert.equal(await live.locator('.minecad-planner-actions').count(),1);}
assert.deepEqual(errors,[]);console.log('PASS: no duplicate header in all three HTML sources or with JavaScript disabled; compact CSS loads before rendering; navigation and pending-load state remain intact.');
}finally{await browser.close();server.close();}})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
