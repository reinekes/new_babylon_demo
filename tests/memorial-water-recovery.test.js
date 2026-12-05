import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,decode,encode,advanceTime} from '../engine.js';
import {strictScenario} from '../scenario-profiles.js';
import {recordLifeDeath,prepareMemorialMove,syncLifeAnalytics} from '../life-analytics.js';
import {networkFor,syncCitizens} from '../workforce.js';
import {startFuneral} from '../funerals.js';
import {advanceWater} from '../water.js';
import {stampBuildingCompletion} from '../building-chronology.js';

function movingMemorial(){
 const s=createGame({start:'established',mode:'mature',scenario:strictScenario()}),dead=s.citizens[0],c=s.citizens.find(c=>c.id===dead.partner);
 recordLifeDeath(s,dead,'oldAge');s.citizens=s.citizens.filter(p=>p!==dead);s.population--;s.deaths++;syncLifeAnalytics(s);
 const target={type:'house',x:6,y:8,level:1};s.buildings.push(target);stampBuildingCompletion(s,target);s.capacity+=8;
 const sourcePort=networkFor(s).ports.find(p=>`${p.building.x},${p.building.y}`===c.home);
 Object.assign(c,{phase:'home',x:sourcePort.x,y:sourcePort.y});
 assert.equal(prepareMemorialMove(s,c,target),true);
 c.home='6,8';c.rehousing=true;syncCitizens(s);
 assert.equal(c.phase,'toHome');
 return {s,c,dead,target};
}

test('a family rite does not interrupt a relative already carrying a memorial home',()=>{
 const {s,c}=movingMemorial();
 assert.equal(startFuneral(s,[{id:999,name:'Родственник',x:c.x,y:c.y,partner:c.id}],{family:true}),true);
 assert.ok(!s.funeral.actors.some(a=>a.id===c.id),'the memorial courier retains the physical relocation trip');
 for(let i=0;i<200&&c.memorialMove;i++){s.event=null;advanceTime(s,.1);}
 assert.equal(c.memorialMove,undefined);
 assert.ok(decode(encode(s)));
});

test('a memorial courier cannot start a second household water trip before finishing relocation',()=>{
 const {s,c,target}=movingMemorial();
 // The old family-rite completion left this state at the home entrance.
 const port=networkFor(s).ports.find(p=>p.building===target);
 Object.assign(c,{phase:'home',x:port.x,y:port.y});target.water=0;
 advanceWater(s,.1);
 assert.equal(c.waterTrip,undefined);
 assert.ok(c.memorialMove);
});

test('a legacy overlapping trip retains both memorial identity and physical water cargo while recovering',()=>{
 const fixture=movingMemorial(),courier=fixture.c,port=networkFor(fixture.s).ports.find(p=>p.building===fixture.target);
 const memorial=courier.memorialMove;delete courier.memorialMove;
 Object.assign(courier,{phase:'home',x:port.x,y:port.y,route:[],routeIndex:0});fixture.target.water=0;
 advanceWater(fixture.s,.1);assert.ok(courier.waterTrip);
 for(let i=0;i<500&&!(courier.waterTrip.load>0);i++){fixture.s.event=null;advanceTime(fixture.s,.1);}
 assert.ok(courier.waterTrip.load>0);courier.memorialMove=memorial;
 const raw=encode(fixture.s),original=JSON.parse(raw),saved=original.citizens.find(c=>c.id===courier.id);
 const s=decode(raw);assert.ok(s,'the recorded memorial/water overlap must load');
 for(const field of ['sourceId','targetId']){const bad=structuredClone(original);bad.citizens.find(c=>c.id===courier.id).memorialMove[field]++;assert.equal(decode(JSON.stringify(bad)),null,`reject changed ${field}`);}
 const unrelated=structuredClone(original);unrelated.citizens.find(c=>c.id===courier.id).waterTrip.origin=memorial.source;
 assert.equal(decode(JSON.stringify(unrelated)),null,'only a round trip to the same household can overlap');
 const c=s.citizens.find(c=>c.id===courier.id),m=structuredClone(c.memorialMove),water=structuredClone(c.waterTrip);
 assert.deepEqual(c.memorialMove,saved.memorialMove);assert.deepEqual(c.waterTrip,saved.waterTrip);
 assert.deepEqual(s.citizens.map(c=>c.id),original.citizens.map(c=>c.id));
 assert.deepEqual(s.citizens.map(c=>[c.cargo,c.buildCargo]),original.citizens.map(c=>[c.cargo,c.buildCargo]));
 assert.equal(s.lifeAnalytics.people.find(p=>p.id===m.id).memorial.home,m.source);
 for(let i=0;i<1500&&c.waterTrip;i++){advanceWater(s,.1);s.simTime+=.1;}
 assert.equal(c.waterTrip,undefined);assert.equal(c.memorialMove,undefined);
 assert.equal(s.lifeAnalytics.people.find(p=>p.id===m.id).memorial.home,m.target);
 assert.ok(s.buildings.find(b=>b.x===6&&b.y===8).waterDelivered>=water.load,'the vessel cargo is delivered');
 assert.ok(Math.hypot(c.x-port.x,c.y-port.y)<.01,'both loads finish at the destination home');
});
