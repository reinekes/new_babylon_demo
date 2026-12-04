// CHROME_BIN=/path/to/chrome node scripts/benchmark-browser-city-worker.mjs > result.json
import {spawn} from 'node:child_process';
import {createReadStream} from 'node:fs';
import {mkdtemp, rm, stat} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import {createServer} from 'node:http';
import {tmpdir} from 'node:os';
import {join, resolve, sep} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('../',import.meta.url));
const profile = await mkdtemp(join(tmpdir(), 'nb-worker-cadence-'));
const ticket = randomUUID();
const fixture = '/roadmap/evidence/2026-12-02/settlement/year202-pop1004.json';
const html = `<!doctype html><meta charset="utf-8"><button>Select carrier</button><output></output>
<script type="module">
try {
  const {benchmark} = await import('/scripts/benchmarks/browser-city-worker.js');
  const result = await benchmark();
  await fetch('/results/${ticket}', {method:'POST', body:JSON.stringify(result)});
} catch(error) {
  await fetch('/results/${ticket}', {method:'POST', body:JSON.stringify({error:error.stack||String(error)})});
}</script>`;
let done, fail;
const completed = new Promise((ok, no) => {done = ok; fail = no;});
const server = createServer(async (req, res) => {
  try {
    const path = new URL(req.url,'http://localhost').pathname;
    if (path === '/'+ticket && req.method === 'GET') {
      res.writeHead(200, {'Content-Type':'text/html'}).end(html);
    } else if (path === '/results/'+ticket && req.method === 'POST') {
      let body = '';
      for await (const chunk of req) {
        body += chunk;
        if (body.length > 1000000) throw new Error('Result too large');
      }
      const result = JSON.parse(body);
      res.end('ok');
      if (result.error) fail(new Error(result.error)); else done(result);
    } else if (req.method === 'GET' && (path === fixture || path.endsWith('.js'))) {
      const file = resolve(root, '.'+path);
      if (!file.startsWith(resolve(root)+sep) || !(await stat(file)).isFile()) throw new Error('Not found');
      res.writeHead(200, {'Content-Type':path===fixture?'application/json':'application/javascript'});
      createReadStream(file).pipe(res);
    } else res.writeHead(404).end();
  } catch {res.writeHead(404).end();}
});
await new Promise(ok => server.listen(0,'127.0.0.1',ok));
const browser = process.env.CHROME_BIN || (process.platform === 'darwin'
  ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' : 'google-chrome');
const child = spawn(browser, [`--user-data-dir=${profile}`, '--headless=new', '--no-first-run',
  '--disable-default-apps','--disable-extensions','--disable-background-networking',
  `http://127.0.0.1:${server.address().port}/${ticket}`], {stdio:'ignore'});
const exited = new Promise(ok => child.once('close',ok));
child.once('error', fail);
child.once('exit', code => fail(new Error('Chrome exited: '+code)));
const timeout = setTimeout(() => fail(new Error('Chrome benchmark timed out')), 240000);
try {
  const result = await completed;
  console.log(JSON.stringify(result,null,2));
  if (!Object.values(result.parity).every(Boolean)) throw new Error('Compared runs diverged; see parity flags in JSON');
} finally {
  clearTimeout(timeout);
  child.kill();
  await exited;
  server.closeAllConnections();
  await new Promise(ok => server.close(ok));
  await rm(profile,{recursive:true,force:true,maxRetries:5,retryDelay:200});
}
