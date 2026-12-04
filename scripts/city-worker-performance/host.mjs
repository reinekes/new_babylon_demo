import http from 'node:http';
import fs from 'node:fs/promises';
import {createReadStream} from 'node:fs';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import path from 'node:path';
import os from 'node:os';
import {setTimeout as delay} from 'node:timers/promises';

const mime = {js:'text/javascript',mjs:'text/javascript',html:'text/html',css:'text/css',json:'application/json', webp:'image/webp',png:'image/png',svg:'image/svg+xml',woff2:'font/woff2'};
export const fixture = '/roadmap/evidence/2026-12-02/settlement/year202-pop1004.json';

export async function serveGame({root = process.cwd(), overlay, appendToApp = ''} = {}) {
  const server = http.createServer(async (req,res) => {
    try {
      const pathname = decodeURIComponent(new URL(req.url,'http://localhost').pathname);
      if (pathname === '/__prepare') { res.setHeader('content-type','text/html'); return res.end('<title>City QA setup</title>'); }
      const file = path.resolve(root,'.'+(pathname==='/' ? '/index.html' : pathname));
      const rel = path.relative(root,file);
      if (rel.startsWith('..'+path.sep)||rel==='..'||path.isAbsolute(rel)) throw Error('Invalid local path');
      let source=file;
      if (overlay && /\.(js|mjs|html)$/.test(rel)) {
        const candidate=path.join(overlay,rel);
        if ((await fs.stat(candidate).catch(()=>null))?.isFile()) source=candidate;
      }
      const info=await fs.stat(source);
      if (!info.isFile()) throw Error('Not a file');
      res.setHeader('content-type',mime[path.extname(source).slice(1)]||'application/octet-stream');
      if (rel==='app.js' && appendToApp) return res.end((await fs.readFile(source,'utf8'))+'\n'+appendToApp);
      res.setHeader('content-length',info.size);
      createReadStream(source).on('error',()=>res.destroy()).pipe(res);
    } catch {res.writeHead(404);res.end();}
  });
  server.listen(0,'127.0.0.1');await once(server,'listening');
  return {origin:'http://127.0.0.1:'+server.address().port,close(){server.closeAllConnections();server.close();}};
}

export async function openChrome() {
  const profile=await fs.mkdtemp(path.join(os.tmpdir(),'nb-worker-check-'));
  const child=spawn(process.env.CHROME_BIN || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',[
    '--headless=new','--use-gl=angle','--use-angle=metal','--window-size=1440,860','--force-device-scale-factor=1',
    '--disable-back-forward-cache','--disable-renderer-backgrounding','--disable-background-timer-throttling',
    '--ignore-gpu-blocklist','--no-first-run','--no-default-browser-check','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'
  ],{stdio:'ignore'});
  const stopped=once(child,'exit');stopped.catch(()=>{});
  let ws;
  async function close() {
    ws?.close();child.kill();await Promise.race([stopped,delay(2500)]);
    await fs.rm(profile,{recursive:true,force:true,maxRetries:4,retryDelay:200});
  }
  try {
    let tab;
    for (let i=0;i<100&&!tab;i++) {
      try {
        const [port]=(await fs.readFile(path.join(profile,'DevToolsActivePort'),'utf8')).split('\n');
        tab=(await (await fetch('http://127.0.0.1:'+port+'/json/list')).json()).find(x=>x.type==='page');
      } catch {}
      if (!tab) await delay(120);
    }
    if(!tab) throw Error('Chrome failed to start');
    ws=new WebSocket(tab.webSocketDebuggerUrl);await once(ws,'open');
    let seq=0;const pending=new Map(),errors=[];
    ws.onmessage=e=>{
      const msg=JSON.parse(e.data);
      if(msg.method==='Runtime.exceptionThrown') errors.push(msg.params.exceptionDetails.exception?.description||msg.params.exceptionDetails.text);
      const entry=pending.get(msg.id);
      if(entry){clearTimeout(entry.timeout);pending.delete(msg.id);if(msg.error)entry.reject(Error(msg.error.message));else entry.resolve(msg.result);}
    };
    function send(method,params={}) {
      return new Promise((resolve,reject)=>{
        const id=++seq,timeout=setTimeout(()=>{pending.delete(id);reject(Error('CDP timeout '+method));},240000);
        pending.set(id,{resolve,reject,timeout});ws.send(JSON.stringify({id,method,params}));
      });
    }
    async function evaluate(expression) {
      const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
      if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);
      return r.result.value;
    }
    async function waitFor(expression,seconds=120) {
      const deadline=Date.now()+seconds*1000;
      while(Date.now()<deadline) {if(await evaluate(expression))return; if(errors.length)throw Error(errors.join('\n'));await delay(200);}
      throw Error('Timed out waiting for '+expression);
    }
    await send('Runtime.enable');
    return {send,evaluate,waitFor,errors,close};
  } catch(e) {await close();throw e;}
}
export async function seedCity(browser,origin,savePath=fixture) {
  await browser.send('Page.navigate',{url:origin+'/__prepare'});await browser.waitFor('document.title==="City QA setup"');
  await browser.evaluate(`(async()=>{const raw=await(await fetch(${JSON.stringify(savePath)})).text();
    const {createSaveLibrary}=await import('/save-library.js');await createSaveLibrary().writeAutosave(raw);
    localStorage.setItem('new-babylon-v1','@indexeddb');})()`);
}
