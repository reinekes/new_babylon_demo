import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {startTerrainJob} from '../game3d/terrain-job.js';
import {terrainInput,terrainBuffers,setTerrainJob,takeTerrain,takeTerrainBanks,alluvialTerrainGeometry,alluvialSceneryGeometry,withTerrainElevationIndex} from '../district3d/terrain.js';
import {lakebankGeometry,riverbankGeometry} from '../game3d/nature.js';

const city=()=>({
 world:{seed:53,width:16,height:14,generationVersion:2,river:{axis:'x',offset:7,amplitude:1,slope:.12,frequency:.2,phase:0},lakes:[{cells:[{x:1,y:2},{x:2,y:2}]}]},
 buildings:[{x:5,y:2,type:'house',stock:{grain:99}},{x:12,y:10,type:'clay',footprint:2}],
 citizens:[{id:1}]
});

test('terrain bundle is current and transfers the same geometry as the synchronous renderer',async()=>{
 execFileSync(process.execPath,[fileURLToPath(new URL('../scripts/build-terrain-worker.mjs',import.meta.url)),'--check']);
 const s=city(),data=terrainInput(s);
 assert.ok(!('citizens' in data));
 assert.ok(!('stock' in data.buildings[0]));
 let message;
 const self={postMessage(value,transfer){message=structuredClone(value,{transfer});}};
 const {readFileSync}=await import('node:fs');
 const code=readFileSync(new URL('../game-worker/terrain-worker.js',import.meta.url),'utf8');
 new Function('self',code)(self);
 self.onmessage({data});
 const scene={},job={key:JSON.stringify(data),buffers:message.buffers,stats:{uses:0},cancel(){}};
 setTerrainJob(scene,job);
 const first=takeTerrain(scene,s,false);
 first.ground.positions[0]=9999;
 s.buildings[0].stock.grain--;
 const detailed=takeTerrain(scene,s,true);
 assert.equal(job.stats.uses,2);
 assert.ok(detailed.bed.indices.length>detailed.ground.indices.length);
 const banks=takeTerrainBanks(scene,s);
 withTerrainElevationIndex(s,()=>{
  assert.deepEqual(detailed.ground,alluvialTerrainGeometry(s));
  assert.deepEqual(detailed.background,alluvialSceneryGeometry(s));
  assert.deepEqual(banks.river,riverbankGeometry(s));
  assert.deepEqual(banks.lake,lakebankGeometry(s));
 });
 assert.equal(takeTerrain(scene,s,true),null);
 assert.equal(job.buffers,null);
});

test('changed footprints and worlds reject stale data before either view can use it',()=>{
 const s=city(),scene={},input=terrainInput(s);
 setTerrainJob(scene,{key:JSON.stringify(input),buffers:terrainBuffers(input),stats:{uses:0},cancel(){}});
 s.buildings[1].footprint=1;
 assert.equal(takeTerrain(scene,s,false),null);
 s.buildings[1].footprint=2;
 s.world.seed++;
 assert.equal(takeTerrain(scene,s,true),null);
 assert.equal(takeTerrainBanks(scene,s),null);
});

test('blocked, late and failed workers leave the local path available',()=>{
 const state=city();
 assert.equal(startTerrainJob(state,null),null);
 assert.equal(startTerrainJob(state,class{constructor(){throw Error('blocked');}}).stats.status,'failed');
 let worker,stopped=0;
 class Fake{
  constructor(){worker=this;}
  postMessage(){}
  terminate(){stopped++;}
 }
 const late=startTerrainJob(state,Fake);
 late.cancel();
 worker.onmessage({data:{buffers:{}}});
 assert.equal(late.buffers,undefined);
 const failure=startTerrainJob(state,Fake);
 worker.onerror({preventDefault(){}});
 assert.equal(failure.stats.status,'failed');
 assert.equal(stopped,2);
});
