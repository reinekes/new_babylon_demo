import test from 'node:test';
import assert from 'node:assert/strict';
import * as world from '../world.js';
import {generateStreets} from '../city-life.js';
const fixture=()=>({buildings:[{type:'clay',x:7,y:7},{type:'shrine',x:9,y:8},{type:'reed',x:11,y:12}],roadAnchors:[],simTime:0,season:0});
test('lake migration preserves occupied city tiles and deterministic resource access',()=>{
 const s=fixture(),old=generateStreets(s.buildings);assert.equal(typeof world.initializeWorld,'function');world.initializeWorld(s);const t=fixture();world.initializeWorld(t);assert.deepEqual(s.world,t.world);assert.ok(s.world.lakes.length>=3&&s.world.lakes.length<=5);
 for(const b of s.buildings)assert.notEqual(world.terrain(b.x,b.y,s),'water');
 for(const [a,b] of old.edges)for(let u=0;u<=1;u+=.25)assert.ok(!s.world.lakes.some(l=>l.cells.some(c=>Math.abs(c.x-(a.x+(b.x-a.x)*u))<.51&&Math.abs(c.y-(a.y+(b.y-a.y)*u))<.51)));
 assert.equal(world.depositAt(s,7,7),'clay');assert.equal(world.depositAt(s,11,12),'reed');assert.equal(world.nearDeposit(s,'forest',6,10),true);
 for(const lake of s.world.lakes)for(const c of lake.cells)assert.equal(world.terrain(c.x,c.y,s),'water');
});
test('road routing avoids lake interiors and retains upgraded segments',()=>{const s=fixture();assert.equal(typeof world.initializeWorld,'function');world.initializeWorld(s);s.roads=[{id:'kept',a:{x:3.5,y:3.5,key:'4,4'},b:{x:4.5,y:3.5,key:'5,4'},level:3}];const n=generateStreets(s.buildings,s);assert.ok(n.edges.some(([a,b])=>a.key==='4,4'&&b.key==='5,4'));for(const [a,b]of n.edges)for(const l of s.world.lakes)for(const c of l.cells)assert.ok(Math.abs(c.x-(a.x+b.x)/2)>.49||Math.abs(c.y-(a.y+b.y)/2)>.49);});
test('weather uses simulation time and miracle overrides; vegetation avoids occupied tiles',async()=>{const {weatherAt,vegetationFor}=await import('../environment.js');const s=fixture();world.initializeWorld(s);const first=weatherAt(s);assert.deepEqual(first,weatherAt(JSON.parse(JSON.stringify(s))));assert.ok(first.duration>=30&&first.duration<=60);s.simTime=first.duration+1;assert.notEqual(weatherAt(s).start,first.start);s.drought=2;for(let i=0;i<20;i++){s.simTime=i*53;assert.notEqual(weatherAt(s).type,'rain');}s.rain=2;assert.equal(weatherAt(s).type,'rain');const plants=vegetationFor(s,generateStreets(s.buildings,s));assert.ok(plants.length>0);for(const p of plants){assert.notEqual(world.terrain(Math.round(p.x),Math.round(p.y),s),'water');assert.ok(!s.buildings.some(b=>Math.round(p.x)===b.x&&Math.round(p.y)===b.y));}});

test('lake migration keeps stored upgraded roads dry',()=>{const s=fixture();s.roads=[{a:{x:25.5,y:6.5},b:{x:26.5,y:6.5},level:3}];world.initializeWorld(s);assert.notEqual(world.terrain(26,7,s),'water');});
test('migration relocates blocked lakes and protects saved citizen routes',()=>{const s=fixture();for(const [x,y]of [[26,7],[31,22],[20,26],[4,23]])for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)s.buildings.push({type:'house',x:x+dx,y:y+dy});s.citizens=[{route:[{x:22,y:22},{x:27,y:22}]}];world.initializeWorld(s);assert.ok(s.world.lakes.length>=3);for(let x=22;x<=27;x+=.25)assert.equal(world.isDryPoint(s,x,22),true);assert.equal(world.depositAt(s,11,12),'reed');assert.equal(world.validateWorld(s),true);const bad=structuredClone(s);bad.world.lakes[0].cells[0].x=100;assert.equal(world.validateWorld(bad),false);});
test('weather period survives a season boundary and changes between adjacent periods',async()=>{const {weatherAt}=await import('../environment.js');const s=fixture();s.simTime=44.99;const a=weatherAt(s);s.simTime=45.01;s.season=1;const b=weatherAt(s);if(a.start===b.start)assert.equal(a.type,b.type);for(let i=0;i<10;i++){const current=weatherAt(s);s.simTime=current.start+current.duration+.01;assert.notEqual(weatherAt(s).type,current.type);}});
test('starter banks each have two usable clay reed and dates sites',()=>{const s=fixture();world.initializeWorld(s);assert.equal(s.world.resourceVersion,1);for(const left of [true,false])for(const kind of ['clay','reed','dates']){const sites=s.world.deposits.filter(d=>d.kind===kind&&(d.x<world.river(d.y))===left&&d.y>=4&&d.y<=14&&d.x>=5&&d.x<=24&&!s.buildings.some(b=>b.x===d.x&&b.y===d.y&&b.type!==({dates:'garden'}[kind]||kind)));assert.ok(sites.length>=2,`${left?'left':'right'} ${kind}`);for(const d of sites)assert.notEqual(world.terrain(d.x,d.y,s),'water');}const date=s.world.deposits.find(d=>d.kind==='dates');assert.equal(world.nearDeposit(s,'dates',date.x,date.y),true);assert.equal(world.nearDeposit(s,'dates',date.x+1,date.y+1),false);});
test('old busy worlds gain sites once while preserving lakes and existing resource sites',()=>{const s=fixture();world.initializeWorld(s);delete s.world.resourceVersion;s.world.deposits=s.world.deposits.filter(d=>d.kind!=='dates');s.buildings.push({type:'garden',x:8,y:6});for(let x=16;x<=22;x++)for(let y=4;y<=8;y++)if(world.terrain(x,y,s)!=='water')s.buildings.push({type:'house',x,y});const lakes=structuredClone(s.world.lakes),old=structuredClone(s.world.deposits);assert.equal(typeof world.ensureResourceSites,'function');world.ensureResourceSites(s);assert.deepEqual(s.world.lakes,lakes);for(const d of old)assert.ok(s.world.deposits.some(v=>v.kind===d.kind&&v.x===d.x&&v.y===d.y));assert.equal(world.depositAt(s,8,6),'dates');const once=JSON.stringify(s.world);world.initializeWorld(s);world.ensureResourceSites(s);assert.equal(JSON.stringify(s.world),once);assert.equal(world.validateWorld(s),true);s.world.resourceVersion=3;assert.equal(world.validateWorld(s),false);});

test('late weather retains its seeded period across reloads, rewinds and rain overrides',async()=>{
 const {weatherAt}=await import('../environment.js');
 const s={world:{seed:1524547168},simTime:127083};
 const late={type:'sunny',previous:'cloudy',blend:1,start:127070,duration:54,index:2848};
 assert.deepEqual(weatherAt(s),late);
 s.simTime=late.start+late.duration;
 const next=weatherAt(s);
 assert.equal(next.start,s.simTime);
 assert.equal(next.previous,late.type);
 assert.equal(next.blend,0);
 s.rain=2;
 assert.equal(weatherAt(s).type,'rain');
 s.rain=0;
 assert.deepEqual(weatherAt(s),next);
 s.simTime=121970;
 assert.deepEqual(weatherAt(s),{type:'sunny',previous:'wind',blend:1,start:121960,duration:60,index:2731});
 s.world.seed=137;
 assert.deepEqual(weatherAt(s),weatherAt(structuredClone(s)));
});
