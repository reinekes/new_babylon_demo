import test from 'node:test';import assert from 'node:assert/strict';
import {createGame} from '../engine.js';import {irrigationFor,fieldWater} from '../irrigation.js';import {canalArm,WATER_HEIGHT} from '../game3d/water.js';import {canalNetworkGeometry,canalDistance,openCanalMouths} from '../game3d/canal-network.js';import {renderedShoreDistance} from '../game3d/shore-profile.js';
function world(){const s=createGame({start:'established'});s.world.lakes=[{id:'test',cells:[{x:3,y:3},{x:3,y:4}]}];s.buildings=s.buildings.filter(b=>b.type!=='field');for(const [x,y]of [[4,4],[5,4],[5,5],[5,6],[6,5]])s.buildings.push({type:'canal',x,y,level:1});return s;}
const plan=s=>{const n=irrigationFor(s);return [...n.cells].map(([id,b])=>({...b,wet:n.wet.has(id),progress:1,arms:n.arms.get(id)}));};
function covers(g,x,z){for(let j=0;j<g.indices.length;j+=3){const a=Array.from(g.indices.slice(j,j+3),i=>[g.positions[i*3],g.positions[i*3+2]]),cross=(p,q)=> (q[0]-p[0])*(z-p[1])-(q[1]-p[1])*(x-p[0]),c=a.map((p,i)=>cross(p,a[(i+1)%3]));if(c.every(v=>v>=-1e-7)||c.every(v=>v<=1e-7))return true;}return false;}
test('canal geometry reuses one derived result across unrelated construction and invalidates actual inputs',()=>{
 const s=world();s.buildings.push({type:'house',x:2,y:2,construction:{work:1}});const p=plan(s),before=JSON.stringify(s),first=canalNetworkGeometry(s,p);assert.equal(JSON.stringify(s),before);
 assert.ok(canalNetworkGeometry(s,structuredClone(p))===first);
 s.buildings.at(-1).construction.work=2;assert.ok(canalNetworkGeometry(s,p)===first);
 const changed=structuredClone(p);changed[0].progress=.5;const second=canalNetworkGeometry(s,changed);assert.notEqual(second,first);
 const dry=changed.map(c=>({...c,wet:false}));const third=canalNetworkGeometry(s,dry);assert.notEqual(third,second);assert.equal(third.water.indices.length,0);
 s.world.lakes[0].cells.push({x:2,y:4});assert.notEqual(canalNetworkGeometry(s,dry),third);
});
test('lake inlet enters the actual organic water contour at the same level',()=>{const s=world(),arm=canalArm(s,{x:4,y:4,wet:true,progress:1},-1,0);assert.equal(arm.mouth,true);assert.ok(renderedShoreDistance(arm.b.x,arm.b.y,s)<-.12);assert.equal(arm.startHeight,arm.endHeight);assert.ok(Math.abs(arm.endHeight-WATER_HEIGHT)<.01);assert.equal(fieldWater(s,{x:6,y:6}).canal,true);});
test('L/T junction is one closed continuous water footprint without arm caps or holes',()=>{const s=world(),before=JSON.stringify(s),g=canalNetworkGeometry(s,plan(s));for(const [x,z]of [[5*6,4*6],[5*6+.3,4*6+.3],[5*6,5*6],[5*6+.3,5*6-.3],[5*6,4.5*6]])assert.ok(covers(g.water,x,z),`${x},${z} has continuous water`);assert.ok(!covers(g.water,5*6+1.2,4*6+1.2));assert.ok(g.water.positions.every(Number.isFinite));assert.ok(g.water.positions.filter((_,i)=>i%3===1).every(y=>Math.abs(y-WATER_HEIGHT)<.01));assert.equal(JSON.stringify(s),before);});
test('unfinished disconnection has no water and decorative banks open at mouths only',()=>{const s=world();s.buildings.find(b=>b.type==='canal'&&b.x===4).construction={kind:'new'};const g=canalNetworkGeometry(s,plan(s));assert.equal(g.water.indices.length,0);const arm=canalArm(s,{x:4,y:4,wet:true,progress:1},-1,0),mesh={positions:[3.6*6,0,4*6,20*6,0,20*6],colors:[1,1,1,1,1,1,1,1]};openCanalMouths(mesh,[arm]);assert.ok(mesh.positions[1]<WATER_HEIGHT);assert.equal(mesh.positions[4],0);assert.equal(mesh.colors[3],0);assert.equal(mesh.colors[7],1);assert.equal(canalDistance(24,24,[arm]).distance,0);});

test('the inlet water fades inside the natural sheet while retaining opaque vertex colours for mesh export',()=>{
 const s=world(),water=canalNetworkGeometry(s,plan(s)).water;
 let openMouth=false,channel=false;
 for(let i=0;i<water.positions.length;i+=3){
  const j=i/3*4,d=renderedShoreDistance(water.positions[i]/6,water.positions[i+2]/6,s);
  assert.equal(water.colors[j+3],1);
  if(d<=-.16){assert.equal(water.colors[j+2],.125);openMouth=true;}
  if(d>=0){assert.equal(water.colors[j+2],1);channel=true;}
 }
 assert.ok(openMouth&&channel);
});

test('incremental canal excavation matches fresh geometry across tile boundaries',()=>{
 const s=world(),channels=plan(s);
 channels.push({x:15,y:12,arms:[[1,0],[0,1]],progress:0,wet:false});
 for(const progress of [0,.15,.46,.95,1]){
  const branch=channels.at(-1);
  branch.progress=progress;
  branch.wet=progress===1;
  const incremental=canalNetworkGeometry(s,channels);
  assert.deepEqual(incremental,canalNetworkGeometry(structuredClone(s),structuredClone(channels)));
 }
});

test('large canal grids retain junctions and rebuild when the network shrinks',()=>{
 const s=world(),channels=plan(s),first=canalNetworkGeometry(s,channels);
 const extras=Array.from({length:64},(_,i)=>({x:10+i%8,y:10+Math.floor(i/8),wet:false,progress:1,arms:[[1,0]]}));
 const g=canalNetworkGeometry(s,channels.concat(extras));
 for(const [x,z]of [[30,24],[30.3,24.3],[30,27],[30,30],[30.3,29.7]])assert.ok(covers(g.water,x,z));
 assert.ok(!covers(g.water,31.2,25.2));
 assert.deepEqual(canalNetworkGeometry(s,channels),first);
});
