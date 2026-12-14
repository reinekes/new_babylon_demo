import {strictScenario} from '../scenario-profiles.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,decode,encode,advanceTime} from '../engine.js';
import {harvestForecast} from '../harvest-forecast.js';
import {productionReadout} from '../ui-production.js';
import {useOneDayCalendar} from '../calendar.js';
import {AUTUMN_CROPS} from '../crop-calendar.js';
import {buildingKey} from '../definitions.js';
import {assignWorkplace} from '../management.js';

function setup(){
 const s=useOneDayCalendar(createGame({start:'established'}));
 const b=s.buildings.find(b=>b.type==='field');
 Object.assign(s,{season:2,seasonElapsed:41.5,simTime:0});
 Object.assign(b.crop,{remaining:84,total:84,sown:1,growth:1});
 b.sickle={edge:0,pottery:0};
 s.citizens=[{id:1,work:buildingKey(b),phase:'working',mood:75,health:100}];
 return {s,b};
}

test('four cycles spend one on fitting a delivered replacement, never on a promise',()=>{
 const {s,b}=setup();
 assert.equal(harvestForecast(s,b).cut,14);
 s.district={jobs:[{id:1,target:buildingKey(b),resource:'pottery',remaining:1}]};
 assert.equal(harvestForecast(s,b).ordered,1);
 s.district.jobs[0].remaining=0;
 s.citizens.push({districtJob:1,cargo:{pottery:1}});
 assert.equal(harvestForecast(s,b).cargo,1);
 assert.equal(harvestForecast(s,b).cut,14);
 b.sickle.pottery=1;
 const before=JSON.stringify(s);
 assert.equal(harvestForecast(s,b).cut,21);
 assert.equal(harvestForecast(s,b).risk,63);
 assert.equal(JSON.stringify(s),before);
});

test('partial edge, tool wear, shift end and missing hands constrain the estimate',()=>{
 const {s,b}=setup();
 b.sickle.edge=2;
 assert.equal(harvestForecast(s,b).cut,12.5);
 b.sickle.edge=42;
 b.toolKit={edge:1};
 assert.equal(harvestForecast(s,b).cut,28);
 b.toolKit.edge=8;
 assert.equal(harvestForecast(s,b).cut,35);
 assert.equal(b.toolKit.edge,8);
 s.simTime=30;
 assert.equal(harvestForecast(s,b).cut,0);
 s.simTime=0;s.citizens=[];
 assert.equal(harvestForecast(s,b).risk,84);
});

test('forecast follows both calendars, growth, fertility and the locked yield',()=>{
 const {s,b}=setup();
 s.season=1;s.rain=1;s.seasonElapsed=22.5;
 b.crop.growth=.25;s.buffs.fertility=1;
 assert.ok(Math.abs(harvestForecast(s,b).crop-100.8)<1e-8);
 s.cropCalendar=AUTUMN_CROPS;
 assert.equal(harvestForecast(s,b),null);
 s.season=3;
 assert.match(productionReadout(s,b,'en'),/Harvest forecast/);
 s.season=0;
 assert.equal(harvestForecast(s,b).crop,84);
 assert.match(productionReadout(s,b),/Прогноз жатвы/);
 b.crop.remaining=0;
 assert.equal(harvestForecast(s,b),null);
});

test('reload during sickle fitting preserves elapsed work and charges one vessel',()=>{
 const s=useOneDayCalendar(createGame({start:'established',mode:'mature',scenario:strictScenario()}));
 const field=t=>t.buildings.find(b=>b.type==='field');
 const b=field(s);
 b.sickle={edge:0,pottery:1};
 Object.assign(b.crop,{sown:1,seedUsed:4});
 assert.ok(assignWorkplace(s,0,buildingKey(b)).ok);
 const fitting=t=>t.citizens.find(c=>c.work===buildingKey(b)&&c.phase==='working'&&c.workElapsed>0);
 for(let i=0;i<600&&!fitting(s);i++)advanceTime(s,.1);
 assert.ok(fitting(s));
 const loaded=decode(encode(s));
 assert.equal(fitting(loaded).workElapsed,fitting(s).workElapsed);
 for(const t of [s,loaded]){
  assert.equal(field(t).sickle.pottery,1);
  for(let i=0;i<100&&!field(t).sickle.edge;i++)advanceTime(t,.1);
  assert.deepEqual(field(t).sickle,{edge:42,pottery:0});
 }
 assert.equal(s.resources.pottery,loaded.resources.pottery);
});
