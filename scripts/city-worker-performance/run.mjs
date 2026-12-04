import fs from 'node:fs/promises';
import path from 'node:path';
import {serveGame,openChrome,seedCity,fixture} from './host.mjs';
import {measure} from './measure.mjs';

const [directory,mode,label]=process.argv.slice(2);
if(!directory||!['main','worker'].includes(mode)||!label)throw Error('Usage: node scripts/city-worker-performance/run.mjs OUTPUT main|worker NAME');
await fs.mkdir(directory,{recursive:true});
const appendToApp=`import {simulationRate as benchmarkClockRate} from './calendar.js';
globalThis.cityPerf={renderer,baseClockRate:benchmarkClockRate(1),get state(){return state;},get paused(){return paused;},get speed(){return speed;},
workerStatus(){return typeof citySimulation==='undefined' ? null : citySimulation.status;}};`;
const server=await serveGame({overlay:process.env.NB_GAME_MODULES,appendToApp});
try {
  const browser=await openChrome();
  try {
    const savePath=process.env.NB_CITY_FIXTURE||fixture;
    const saved=JSON.parse(await fs.readFile(path.join(process.cwd(),savePath),'utf8'));
    const city=saved.state||saved;
    const options={population:city.citizens.length,buildings:city.buildings.length,orbit:process.env.NB_CAMERA==='orbit'};
    await seedCity(browser,server.origin,savePath);
    const query=process.env.NB_AUTO_SIMULATION==='1'?'':'simulation='+mode;
    await browser.send('Page.navigate',{url:server.origin+'/?'+query});
    await browser.waitFor('Boolean(globalThis.cityPerf)');
    const r=await browser.evaluate('('+measure.toString()+')('+Number(process.env.NB_SECONDS||60)+','+JSON.stringify(mode)+','+JSON.stringify(options)+')');
    if(browser.errors.length) throw Error(browser.errors.join('\n'));
    if(process.env.NB_EXPECT_GPU&&!r.gpu.includes(process.env.NB_EXPECT_GPU))throw Error('Incorrect GPU: '+r.gpu);
    r.label=label;
    await fs.writeFile(path.join(directory,label+'.json'),JSON.stringify(r)+'\n');
    const shot=await browser.send('Page.captureScreenshot',{format:'webp',quality:76});
    await fs.writeFile(path.join(directory,label+'.webp'),Buffer.from(shot.data,'base64'));
    console.log(label,r.fps,'FPS',r.p95Ms,'ms p95',r.actualSpeed,'clock',r.worker);
  } finally {await browser.close();}
} finally {server.close();}
