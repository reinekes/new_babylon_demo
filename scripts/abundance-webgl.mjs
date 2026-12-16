import {spawn} from 'node:child_process';
import {createServer} from 'node:http';
import {createReadStream} from 'node:fs';
import {readFile,mkdtemp,rm,stat} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {extname,resolve,sep,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {randomUUID} from 'node:crypto';
const root=fileURLToPath(new URL('../',import.meta.url));
const raw=await readFile(process.argv[2],'utf8'),key=randomUUID();
const duration=Number(process.argv[3]||60);
if(!Number.isFinite(duration)||duration<60||duration>1440)throw Error('Choose 60–1440 simulation seconds');
const profile=await mkdtemp(join(tmpdir(),'abundance-browser-'));
const setup=`<script type="module">
import {createSaveLibrary} from '/save-library.js';
await createSaveLibrary().writeAutosave(await(await fetch('/${key}/save')).text());
localStorage.setItem('new-babylon-v1','@indexeddb');location.replace('/');
</script>`;
const orders=JSON.parse(process.env.YARD_ORDERS||'{}').orders||[];
const landscapeProbe=process.env.MIRACLE_LANDSCAPE==='1'?await readFile(join(root,'scripts/miracle-landscape-probe.js'),'utf8'):'';
const probe=`
;(async()=>{
 const send=result=>fetch('/${key}/result',{method:'POST',body:JSON.stringify(result)});
 try{
 const {metrics}=await import('/scripts/abundance-metrics.js');
 const engine=await import('./engine.js');
 if(renderer.mode!=='3d'||state.population!==1006)throw Error('Unexpected game '+renderer.mode+' '+state.population);
 await renderer.detailsReady;await renderer.actors.residentDetailsReady?.();
 const gl=renderer.scene.getEngine()._gl;
 const gpu=gl.getExtension('WEBGL_debug_renderer_info');
 const raf=()=>new Promise(resolve=>requestAnimationFrame(resolve));
 for(let i=0;i<15;i++)await raf();
 if(dialog.open)throw Error('Open dialog '+modalKind);
 ${landscapeProbe?landscapeProbe+'return await verifyLandscape();':''}
 const {createDistrictPass}=await import('./district-logistics.js');
 const network=()=>{
  const {components,stores}=createDistrictPass(state);
  const component=components.get(stores[0].x+','+stores[0].y);
  const isolated=key=>component===undefined||components.get(key)!==component;
  return {homesOffNetwork:state.citizens.filter(c=>isolated(c.home)).length,storesOffNetwork:stores.filter(b=>isolated(b.x+','+b.y)).length,
   jobsOffNetwork:state.citizens.filter(c=>c.workplace&&isolated(c.workplace)).length};
 };
 const access=network();
 const north=()=>state.citizens.filter(c=>['27,1','27,4','27,7'].includes(c.home)&&c.thirst>=90).length;
 const samples=[];let repairs=0,frames=0,missedPeak=0;
 const start=metrics(state),fields=state.buildings.filter(b=>b.sickle);
 const inspectForecast=()=>{
  const field=state.buildings.find(b=>b.sickle&&(b.crop.remaining>0||b.crop.growth>0));
  if(!field)throw Error('Missing crop');
  inspected={x:field.x,y:field.y};detail('field',false,field);
  const card=document.querySelector('#building-controls [data-harvest-forecast]');
  if(!card||/NaN|undefined/.test(card.textContent))throw Error('Missing harvest forecast');
  const threshing=document.querySelector('#building-controls [data-threshing]');
  if(field.crop.sheaves>0&&!threshing)throw Error('Missing threshing panel');
  const text=[card.innerText,threshing?.innerText].filter(Boolean).join('\\n');
  document.querySelector('#tile-detail .detail-close').click();
  return text;
 };
 const harvestCard=inspectForecast();
 const streetView=${process.env.STREET_VIEW==='1'};
 if(streetView){
  renderer.focusOn(35,59);
  renderer.camera.radius=23;
  renderer.camera.beta=1.15;
  for(let i=0;i<10;i++)await raf();
 }
 const yardOrders=${JSON.stringify(orders)},yardCards=[];
 for(const {key,worker} of yardOrders){
  const yard=state.buildings.find(b=>buildingKey(b)===key);
  inspected={x:yard.x,y:yard.y};detail('granary',false,yard);
  document.querySelector('#building-controls [data-yard-toggle]').click();
  if(${process.env.TEST_YARD_HIRE==='1'}){
   const hire=document.querySelector('#building-controls [data-yard-hire]');
   if(Number(hire?.dataset.yardHire)!==worker)throw Error('Unexpected candidate '+key);
   hire.click();
  }else{
  const select=document.querySelector('#building-controls [data-pin-building]');
  select.value=String(worker);
  select.dispatchEvent(new Event('change',{bubbles:true}));
  }
  if(!yard.threshingYard||!state.citizens.some(c=>c.id===worker&&c.workplace===key))throw Error('Yard staffing failed '+key);
  yardCards.push(document.querySelector('[data-yard-panel]').innerText);
  document.querySelector('#tile-detail .detail-close').click();
 }
 const aid=${process.env.WATER_AID==='1'},helpers=new Set();
 if(aid){
  const station=state.buildings.find(b=>b.type==='waterpoint'&&!b.construction);
  inspected={x:station.x,y:station.y};detail('waterpoint',false,station);
  document.querySelector('[data-neighbor-water]').click();
  if(!state.neighborWaterAid)throw Error('Water aid switch failed');
  document.querySelector('#tile-detail .detail-close').click();
 }
 const filling=${process.env.FILL_WATER==='1'};
 const intakes=()=>state.buildings.filter(b=>b.type==='waterpoint');
 const reserve=()=>intakes().reduce((n,b)=>n+(b.waterReserve||0),0);
 let lastStock=reserve(),added=0,used=0;
 if(filling){
  const b=intakes().find(b=>!b.construction);
  inspected={x:b.x,y:b.y};detail('waterpoint',false,b);
  document.querySelector('[data-fill-water]').click();
  if(!state.fillWaterReserves)throw Error('Reserve switch failed');
  document.querySelector('#tile-detail .detail-close').click();
 }
 let edge=fields.map(b=>b.sickle.edge);
 setSpeed(4);paused=false;last=lastUI=lastSave=performance.now();frameClock.reset();
 const {simulationRate}=await import('./calendar.js');
 const profile={};
 for(const [object,key] of [[renderer.scene,'render'],[renderer.actors,'update'],[renderer.buildings,'sync'],[renderer,'draw'],[renderer,'drawOrbitFrame']]){
  const original=object[key],stat=profile[key]={calls:0,ms:0};
  object[key]=function(...args){
   const t=performance.now();
   try{return original.apply(this,args)}finally{stat.calls++;stat.ms+=performance.now()-t}
  };
 }
 const begin=await raf();let now=begin;
 while(state.simTime-start.time<${duration}&&now-begin<${duration*1800}){
  now=await raf();frames++;
  if(filling&&frames%10===0){
   const stock=reserve();
   added+=Math.max(0,stock-lastStock);used+=Math.max(0,lastStock-stock);lastStock=stock;
  }
  repairs+=fields.filter((b,j)=>b.sickle.edge>edge[j]).length;edge=fields.map(b=>b.sickle.edge);
  if(aid&&frames%20===0)for(const c of state.citizens){
   const t=c.waterTrip;
   if(t&&!t.station&&!t.fire&&t.origin===c.home&&t.target!==c.home)helpers.add(c.id);
  }
  if(frames%20===0)missedPeak=Math.max(missedPeak,state.citizens.filter(c=>c.missedMeals).length);
  if(state.simTime-start.time>=60*(samples.length+1))samples.push({...metrics(state),northSevere:north(),repairs,frames,seconds:(now-begin)/1000});
  if(speed!==4||paused||dialog.open||document.hidden||state.event)break;
 }
 const status=citySimulation.status,end=metrics(state),saved=engine.encode(state);
 const yards=state.buildings.filter(b=>b.threshingYard).map(b=>({key:buildingKey(b),food:b.productionAnnual?.rows.reduce((n,r)=>n+(r.resources.food||0),0)||0}));
 if(aid&&!engine.decode(saved).neighborWaterAid)throw Error("Lost water aid");
 if(filling&&!engine.decode(saved).fillWaterReserves)throw Error('Lost reserve switch');
 const result={streetView,filling,added,used,stock:reserve(),aid,neighborCouriers:helpers.size,yardOrders,yardCards,yards,harvestCard,start,end,access,finalAccess:network(),samples,missedPeak,repairs,speed,frames,seconds:(now-begin)/1000,rafHz:1000*frames/(now-begin),fps:1000*profile.render.calls/(now-begin),effectiveSpeed:1000*(end.time-start.time)/((now-begin)*simulationRate(1)),profile,status,
 webgl:gl.getParameter(gl.VERSION),gpu:gpu&&gl.getParameter(gpu.UNMASKED_RENDERER_WEBGL),
 size:[gl.drawingBufferWidth,gl.drawingBufferHeight],contextLost:gl.isContextLost(),dialog:dialog.open&&modalKind,
 reload:engine.encode(engine.decode(saved))===saved};
 paused=true;await send(result);
 }catch(e){await send({error:e.stack})}
})();`;
const app=await readFile(join(root,'app.js'),'utf8')+probe;
let done,fail;
const finished=new Promise((ok,no)=>{done=ok;fail=no});
const server=createServer(async(req,res)=>{
 try{
 const name=new URL(req.url,'http://localhost').pathname;
 if(name==='/'+key)return res.writeHead(200,{'Content-Type':'text/html'}).end(setup);
 if(name==='/'+key+'/save')return res.end(raw);
 if(name==='/'+key+'/result'&&req.method==='POST'){
  let data='';for await(const chunk of req){data+=chunk;if(data.length>100000)throw Error('Large response');}
  res.end();done(JSON.parse(data));return;
 }
 if(name==='/favicon.ico')return res.writeHead(204).end();
 if(name==='/app.js')return res.writeHead(200,{'Content-Type':'text/javascript'}).end(app);
 const file=resolve(root,'.'+(name==='/'?'/index.html':name));
 if(!file.startsWith(resolve(root)+sep)||!/^\/(?:[\w.-]+\.(?:js|html|css|svg|ico|webmanifest)|scripts\/abundance-metrics.js|(?:assets|district3d|courtyard|game3d|game-worker|vendor|fonts|audio)\/)/.test(name==='/'?'/index.html':name)||!(await stat(file)).isFile())throw Error();
 res.writeHead(200,{'Content-Type':({'.js':'text/javascript','.css':'text/css','.html':'text/html','.json':'application/json','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png'})[extname(file)]||'application/octet-stream'});
 createReadStream(file).pipe(res);
 }catch{console.error('404',req.url.slice(0,120));res.writeHead(404).end();}
});
await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
const browser=spawn(process.env.CHROME_BIN||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',['--headless=new','--use-gl=angle','--use-angle=metal','--no-first-run','--disable-extensions','--disable-background-networking','--window-size=1440,860','--user-data-dir='+profile,'http://127.0.0.1:'+server.address().port+'/'+key],{stdio:'ignore'});
const exited=new Promise(ok=>browser.once('close',ok));
browser.once('error',fail);browser.once('exit',code=>fail(Error('Exit '+code)));
const timer=setTimeout(()=>fail(Error('Timeout')),duration*1800+120000);
try{
 const r=await finished;console.log(JSON.stringify(r,null,2));
 if(r.error||!r.reload||r.contextLost||r.speed!==4||r.end.time-r.start.time<duration-.01||r.status.fallbacks||r.end.deaths!==r.end.natural)throw Error('WebGL verification failed');
}finally{
 clearTimeout(timer);browser.kill();await exited;server.closeAllConnections();server.close();
 await rm(profile,{recursive:true,force:true,maxRetries:5});
}
