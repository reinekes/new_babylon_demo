import {spawn} from 'node:child_process';
import fs from 'node:fs/promises';
import {once} from 'node:events';
import os from 'node:os';
import path from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import {fixture,serveGame} from '../city-worker-performance/host.mjs';

// A cold browser profile on an empty page isolates the module graph from WebGL asset traffic.
const [output,entry='/game-worker/city-simulation-worker.js']=process.argv.slice(2);
if(!output)throw Error('node scripts/city-worker-qa/startup.mjs OUTPUT_JSON');
const host=await serveGame(),profile=await fs.mkdtemp(path.join(os.tmpdir(),'nb-worker-cold-cdp-'));
const chrome=spawn(process.env.CHROME_BIN||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',[
  '--headless=new','--disable-gpu','--disable-webgl','--disable-background-networking','--no-default-browser-check','--no-first-run',
  '--user-data-dir='+profile,'--remote-debugging-port=0',host.origin+'/__prepare'
],{stdio:'ignore'});
const exited=once(chrome,'exit');
let ws;
try{
  let page;
  for(let n=0;n<100&&!page;n++){
    try{
      const [port]=(await fs.readFile(path.join(profile,'DevToolsActivePort'),'utf8')).split('\n');
      page=(await(await fetch('http://127.0.0.1:'+port+'/json/list')).json()).find(p=>p.type==='page');
    }catch{}
    if(!page)await delay(100);
  }
  if(!page)throw Error('Chrome did not start');
  ws=new WebSocket(page.webSocketDebuggerUrl);await once(ws,'open');
  let serial=0;
  const pending=new Map(),network=new Map(),errors=[];
  function send(method,params={},sessionId){
    const id=++serial;
    return new Promise((resolve,reject)=>{
      pending.set(id,{resolve,reject});
      ws.send(JSON.stringify({id,method,params,sessionId}));
    });
  }
  ws.onmessage=({data})=>{
    const m=JSON.parse(data),p=m.params||{},entry=pending.get(m.id);
    if(entry){pending.delete(m.id);m.error?entry.reject(Error(m.error.message)):entry.resolve(m.result);return;}
    if(m.method==='Target.attachedToTarget'){
      send('Network.enable',{},p.sessionId).then(()=>send('Runtime.enable',{},p.sessionId))
        .then(()=>send('Runtime.runIfWaitingForDebugger',{},p.sessionId)).catch(e=>errors.push(String(e)));
      return;
    }
    const key=(m.sessionId||'page')+':'+p.requestId;
    if(m.method==='Network.requestWillBeSent'&&p.request.url.startsWith(host.origin)){
      network.set(key,{url:new URL(p.request.url).pathname,worker:!!m.sessionId,start:p.timestamp});
    }else if(m.method==='Network.responseReceived'&&network.has(key)){
      Object.assign(network.get(key),{status:p.response.status,protocol:p.response.protocol});
    }else if(m.method==='Network.loadingFinished'&&network.has(key)){
      const r=network.get(key);r.ms=Math.round((p.timestamp-r.start)*1000);r.bytes=p.encodedDataLength;
    }else if(m.method==='Network.loadingFailed'&&network.has(key)){
      network.get(key).error=p.errorText;
    }else if(m.method==='Runtime.exceptionThrown'){
      errors.push(p.exceptionDetails.exception?.description||p.exceptionDetails.text);
    }
  };
  await send('Network.enable');await send('Runtime.enable');
  await send('Target.setAutoAttach',{autoAttach:true,waitForDebuggerOnStart:true,flatten:true});
  const result=await send('Runtime.evaluate',{awaitPromise:true,returnByValue:true,expression:`(async()=>{
    const raw=await(await fetch(${JSON.stringify(fixture)})).json();
    const start=performance.now(),w=new Worker(${JSON.stringify(entry)},{type:'module'});
    return new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>{w.terminate();reject(Error('90 s without first step'));},90000);
      let readyMs,posted;
      w.onerror=e=>reject(Error(e.message));
      w.onmessage=({data})=>{
        if(data.type==='ready'){readyMs=performance.now()-start;posted=performance.now();w.postMessage({type:'step',id:1,generation:1,state:raw,dt:0.1,speed:4});}
        if(data.type==='error')reject(Error(data.message));
        if(data.type==='step'){
          clearTimeout(timer);w.terminate();resolve({readyMs,stepMs:performance.now()-posted,edits:data.edits.length,population:raw.population,buildings:raw.buildings.length});
        }
      };
    });
  })()`});
  if(result.exceptionDetails)errors.push(result.exceptionDetails.exception?.description||result.exceptionDetails.text);
  const rows=[...network.values()].map(({start,...r})=>r),workerModules=rows.filter(r=>r.worker&&r.url.endsWith('.js'));
  const failed=rows.filter(r=>r.error||r.status>=400);
  const report={entry,setup:'empty page, fresh private Chrome, GPU and WebGL disabled, dedicated worker CDP Network',fixture,result:result.result.value,workerModules:workerModules.length,failed,errors,rows};
  await fs.mkdir(path.dirname(output),{recursive:true});await fs.writeFile(output,JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify({...report,rows:undefined}));
  if(failed.some(r=>r.worker||r.url!=='/favicon.ico')||errors.length||!report.result?.edits)process.exitCode=1;
}finally{
  ws?.close();chrome.kill();await Promise.race([exited,delay(2500)]);
  host.close();await fs.rm(profile,{recursive:true,force:true,maxRetries:4,retryDelay:200});
}
