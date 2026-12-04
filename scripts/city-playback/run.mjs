import http from 'node:http';
import fs from 'node:fs/promises';
import {createReadStream} from 'node:fs';
import {spawn} from 'node:child_process';
import {EventEmitter, once} from 'node:events';
import path from 'node:path';
import {gzipSync} from 'node:zlib';
import os from 'node:os';
import {fileURLToPath} from 'node:url';
import {startCityTrace, stopCityTrace} from '../city-playback-trace.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const overrides = process.env.NB_GAME_MODULES;
async function gameFile(name) {
  if (overrides && (name.endsWith('.js') || name === 'index.html')) {
    const candidate = path.join(overrides, name);
    if ((await fs.stat(candidate).catch(() => null))?.isFile()) return candidate;
  }
  return path.join(root, name);
}
const [outArg,...labels] = process.argv.slice(2);
if (!outArg || !labels.length) throw Error('node scripts/city-playback/run.mjs DIRECTORY record live1 replay1 replay2 live2');
const out = path.resolve(outArg);
await fs.mkdir(out,{recursive:true});
const warm = Number(process.env.NB_WARM ?? 20), frames = Number(process.env.NB_FRAMES ?? 230);
const fixtureName = 'roadmap/evidence/2026-12-02/settlement/year202-pop1004.json';
const sample = JSON.parse(await fs.readFile(path.join(root,'roadmap/evidence/2026-12-04/performance/porter-assignments/browser.json'),'utf8')).samples[0];
const intervals = Array.from({length:warm+frames},(_,i)=>sample.intervals[(i-warm+sample.intervals.length)%sample.intervals.length]);
const tape = path.join(out,'tape.json.gz');
const mime = {'.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.html':'text/html','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.svg':'image/svg+xml','.woff2':'font/woff2'};
const source = await fs.readFile(await gameFile('app.js'),'utf8');
function replaceOnce(s,a,b) {
  if (s.split(a).length !== 2) throw Error('Unexpected game source: '+a);
  return s.replace(a,b);
}
let app = replaceOnce(source,'function frame(now){',`function frame(now){
 const bench = window.cityPlayback;
 if (bench?.finished) return;
 if (bench?.on) {now = bench.begin(now); if (now === null) return;}`);
app = replaceOnce(app,'advanceFrame(state,frameClock.next(elapsedMs/1000),','(bench?.on ? bench.step : advanceFrame)(state,frameClock.next(elapsedMs/1000),');
app = replaceOnce(app,' requestAnimationFrame(frame);',' if (bench?.on) bench.end();\n requestAnimationFrame(frame);');
app = 'import {createPlaybackProbe} from "/scripts/city-playback/browser.mjs";\n'+app+`
window.cityPlayback = createPlaybackProbe({state, renderer, advance:advanceFrame,
 start(now){setSpeed(4); paused=false; last=lastUI=lastSave=now; frameClock.reset();},
 pause(){paused=true;}});
`;
const server = http.createServer(async(req,res)=>{
  try {
    const name = decodeURIComponent(new URL(req.url,'http://localhost').pathname);
    if (name === '/__prepare') {res.setHeader('content-type','text/html'); return res.end('<title>City playback</title>');}
    if (name === '/__tape' && req.method === 'POST') {
      const buf = []; for await (const chunk of req) buf.push(chunk);
      await fs.writeFile(tape,gzipSync(Buffer.concat(buf),{level:1}));return res.end('ok');
    }
    if (name === '/app.js') {res.setHeader('content-type','text/javascript');return res.end(app);}
    const file = name === '/__tape' ? tape : path.resolve(root,'.'+(name==='/'?'/index.html':name));
    const relative = path.relative(root,file);
    if (file !== tape && (relative === '..' || relative.startsWith('..'+path.sep) || path.isAbsolute(relative))) throw Error('Invalid path');
    const servedFile = file === tape ? tape : await gameFile(relative);
    const info = await fs.stat(servedFile);
    if (name === '/__tape') {res.setHeader('content-encoding','gzip');res.setHeader('content-type','application/json');}
    else res.setHeader('content-type',mime[path.extname(file)] || 'application/octet-stream');
    res.setHeader('content-length',info.size);
    createReadStream(servedFile).on('error',()=>res.destroy()).pipe(res);
  } catch {res.writeHead(404);res.end();}
});
server.listen(0,'127.0.0.1');await once(server,'listening');
const origin = 'http://127.0.0.1:'+server.address().port;
const delay = ms => new Promise(resolve=>setTimeout(resolve,ms));
async function run(label) {
  const mode = label === 'record' ? 'record' : label.startsWith('replay') ? 'replay' : label.startsWith('live') ? 'live' : null;
  if (!mode) throw Error('Unsupported run: '+label);
  const trace = label.endsWith('-trace');
  const profile = await fs.mkdtemp(path.join(os.tmpdir(),'nb-playback-'));
  const chrome = spawn(process.env.CHROME_BIN || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    ['--headless=new','--use-gl=angle','--use-angle=metal','--user-data-dir='+profile,'--remote-debugging-port=0',
    '--window-size=1440,860','--force-device-scale-factor=1','--disable-back-forward-cache','--disable-renderer-backgrounding',
    '--disable-background-timer-throttling','--ignore-gpu-blocklist','--no-first-run','--no-default-browser-check','about:blank'],{stdio:'ignore'});
  let ws;
  const exited = once(chrome,'exit');
  try {
    let tab;
    for(let i=0;i<100&&!tab;i++) {
      try {
        const [port] = (await fs.readFile(path.join(profile,'DevToolsActivePort'),'utf8')).split('\n');
        tab = (await(await fetch('http://127.0.0.1:'+port+'/json/list')).json()).find(x=>x.type==='page');
      } catch {}
      if(!tab) await delay(200);
    }
    if (!tab) throw Error('Chrome failed to start');
    ws = new WebSocket(tab.webSocketDebuggerUrl);await new Promise((ok,no)=>{ws.onopen=ok;ws.onerror=no;});
    const client = new EventEmitter(), pending = new Map(), errors = [];
    let serial=0, fail;
    const failure = new Promise((_,no)=>{fail=no;});failure.catch(()=>{});
    ws.onmessage = event => {
      const m = JSON.parse(event.data);
      if (m.method) {
        client.emit(m.method,m.params);
        if (m.method === 'Runtime.exceptionThrown') {
          const message=m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text;
          errors.push(message); fail(Error(message));
        }
      } else if (pending.has(m.id)) {
        const {ok,no,timer}=pending.get(m.id);pending.delete(m.id);clearTimeout(timer);
        m.error?no(Error(m.error.message)):ok(m.result);
      }
    };
    client.send = (method,params={})=>new Promise((ok,no)=>{
      const id=++serial,timer=setTimeout(()=>no(Error('timeout '+method)),480000);
      timer.unref();pending.set(id,{ok,no,timer});ws.send(JSON.stringify({id,method,params}));
    });
    const evaluate=async expression=>{
      const r=await client.send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
      if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
      return r.result.value;
    };
    await client.send('Runtime.enable');
    await client.send('Page.navigate',{url:origin+'/__prepare'});
    let prepared = false;
    for (let i=0;i<100&&!prepared;i++) {prepared=await evaluate('document.title==="City playback"'); if (!prepared) await delay(100);}
    if (!prepared) throw Error('The local setup page timed out');
    await evaluate(`(async()=>{const raw=await(await fetch('/${fixtureName}')).text(); const {createSaveLibrary}=await import('/save-library.js');
      await createSaveLibrary().writeAutosave(raw);localStorage.setItem('new-babylon-v1','@indexeddb');})()`);
    await client.send('Page.navigate',{url:origin+'/'});
    let ready=false;
    for(let i=0;i<300&&!ready;i++){await delay(250);ready=await Promise.race([evaluate('!!window.cityPlayback'),failure]);}
    if (!ready) throw Error('Game did not start');
    if(trace) await startCityTrace(client);
    console.log(new Date().toISOString(),label,'assets then running');
    await Promise.race([evaluate('window.cityPlayback.prepare('+JSON.stringify({mode,trace,warm,intervals})+')'),failure]);
    const result = await Promise.race([evaluate('window.cityPlayback.result()'),failure]);
    if(trace) await stopCityTrace(client,path.join(out,label+'-raw.json.gz'));
    if(result.webgl!==2 || result.assetErrors.length || /swiftshader|llvmpipe|software renderer/i.test(result.gpu) ||
      (process.env.NB_EXPECT_GPU && !result.gpu.includes(process.env.NB_EXPECT_GPU)) || result.citizensMoved===0 ||
      result.viewport.join()!=='1440,773' || result.frames!==frames || errors.length) throw Error('Invalid window: '+JSON.stringify({...result,rows:undefined}));
    result.label=label;
    result.elapsedSource='porter-assignments/browser.json samples[0].intervals, with preceding tail used to warm';
    await fs.writeFile(path.join(out,label+'.json'),JSON.stringify(result));
    if(mode!=='record') {
      const shot=await client.send('Page.captureScreenshot',{format:'webp',quality:80});
      await fs.writeFile(path.join(out,label+'.webp'),Buffer.from(shot.data,'base64'));
    }
    console.log(new Date().toISOString(),label, result.fps,result.p95,result.hash,result.citizensMoved,'moved',result.simulated);
  } finally {
    ws?.close();chrome.kill();
    await Promise.race([exited,delay(3000)]);
    await fs.rm(profile,{recursive:true,force:true,maxRetries:5,retryDelay:200});
  }
}
try {for(const label of labels)await run(label);} finally {server.closeAllConnections();server.close();}
