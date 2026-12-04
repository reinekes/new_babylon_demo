import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {serveGame,openChrome,seedCity,fixture} from '../city-worker-performance/host.mjs';
import {makeDepthReader} from './shadow-depth.mjs';
import {compareFrames} from './visual-scene.mjs';

const [out,base,view,shadow]=process.argv.slice(2);
if(!shadow)throw Error('Usage: node scripts/city-worker-qa/visual.mjs OUTPUT BASE_MODULE_ROOT VIEW_MODULE_ROOT SHADOW_MODULE_ROOT');
await fs.mkdir(out,{recursive:true});
const temp=await fs.mkdtemp(path.join(os.tmpdir(),'nb-visual-switch-')),folder=path.join(temp,'game3d');
const sources={};await fs.mkdir(folder,{recursive:true});
for(const [name,from] of [['renderable-mesh-candidates',view],['shadow-casters',shadow]]){
  for(const [suffix,dir] of [['control',base],['candidate',from]]){
    const original=await fs.readFile(path.join(dir,'game3d',name+'.js'));
    sources[name+'-'+suffix]=createHash('sha256').update(original).digest('hex');
    await fs.writeFile(path.join(folder,name+'-'+suffix+'.js'),original);
  }
  if(sources[name+'-control']===sources[name+'-candidate'])throw Error('Identical control and candidate '+name);
}
await fs.writeFile(path.join(folder,'renderable-mesh-candidates.js'),`
import {createRenderableMeshCandidates as a} from './renderable-mesh-candidates-control.js';
import {createRenderableMeshCandidates as b} from './renderable-mesh-candidates-candidate.js';
export function createRenderableMeshCandidates(scene){const baseline=a(scene),candidate=b(scene);return ()=>{
  const result=(globalThis.visualCandidate?candidate:baseline)();globalThis.visualActiveCount=result.length;return result;
};}`);
await fs.writeFile(path.join(folder,'shadow-casters.js'),`
export {createActorShadowFilter,createOverviewShadowCadence} from './shadow-casters-control.js';
import {shadowCasterInside as a} from './shadow-casters-control.js';
import {shadowCasterInside as b} from './shadow-casters-candidate.js';
export function shadowCasterInside(mesh,planes){return (globalThis.visualCandidate?b:a)(mesh,planes);}`);
const host=await serveGame({overlay:temp,appendToApp:'globalThis.visualGame={renderer,state,paused};'});
let browser;
try{
  browser=await openChrome();await seedCity(browser,host.origin);
  await browser.send('Page.navigate',{url:host.origin+'/'});
  await browser.waitFor('globalThis.visualGame?.state.population===1004');
  const data=await browser.evaluate('('+compareFrames.toString()+')(('+makeDepthReader.toString()+'))');
  const {preview,...stats}=data;
  const report={fixture,sources,...stats,errors:browser.errors};
  await fs.writeFile(path.join(out,'visibility-parity.json'),JSON.stringify(report,null,2)+'\n');
  await fs.writeFile(path.join(out,'visibility-parity.webp'),Buffer.from(preview,'base64'));
  console.log(JSON.stringify({gpu:stats.gpu,colour:stats.color,shadow:stats.shadow,picks:stats.picks,checks:stats.checks}));
  if(Object.values(stats.checks).some(v=>!v)||browser.errors.length)process.exitCode=1;
}finally{await browser?.close();host.close();await fs.rm(temp,{recursive:true,force:true});}
