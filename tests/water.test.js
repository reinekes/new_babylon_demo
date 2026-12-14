import test from 'node:test';
import assert from 'node:assert/strict';
import {initializeWater,advanceWater,waterSummary,validateWater,recoverWater,resumeWaterAtHome} from '../water.js';
import {generateStreets} from '../city-life.js';
import {isDryPoint} from '../world.js';
const home={type:'house',x:8,y:8,level:1};
function city(buildings=[{...home}]){
 const s={buildings,citizens:[],simTime:0,buffs:{},world:{lakes:[]},resources:{},roads:[]};
 const p=generateStreets(buildings,s).ports.find(p=>p.building.type==='house');
 s.citizens=[{id:1,age:25,home:`${p.building.x},${p.building.y}`,x:p.x,y:p.y,health:100,mood:75,phase:'home',cargo:{},buildCargo:{},work:null}];initializeWater(s);return s;
}
function advance(s,seconds){for(let t=0;t<seconds;t+=.1){advanceWater(s,.1);s.simTime+=.1;}}
test('old households get a finite grace stock; empty homes remain dark and dry',()=>{const s=city([{...home},{type:'house',x:6,y:6}]);assert.equal(s.buildings[0].water,2);assert.equal(s.buildings[1].water,0);s.buildings[0].water=0;initializeWater(s);assert.equal(s.buildings[0].water,0);assert.ok(validateWater(s));});
test('a family physically reaches the river, fills a vessel and brings water home',()=>{const s=city();s.buildings[0].water=0;advanceWater(s,.1);const c=s.citizens[0];assert.equal(c.phase,'waterTrip');assert.equal(c.waterTrip.load,0);assert.equal(s.buildings[0].water,0);const points=c.waterTrip.route;assert.ok(points.length>3);assert.ok(points.every(p=>isDryPoint(s,p.x,p.y)));let sawCargo=false;for(let i=0;i<300;i++){advance(s,.1);sawCargo||=c.waterTrip?.load>0;}assert.ok(sawCargo);assert.ok(s.buildings[0].waterDelivered>2);assert.ok(s.buildings[0].water>1);assert.ok(validateWater(s));});
test('children never become family water couriers and shortages affect that household',()=>{const s=city();s.citizens[0].age=8;s.buildings[0].water=0;advance(s,60);assert.equal(s.citizens[0].waterTrip,undefined);assert.ok(s.citizens[0].thirst>30);assert.ok(s.citizens[0].health<100);assert.equal(waterSummary(s,s.buildings[0]).thirsty,1);});
test('only one trip supplies a home even when several adults are free',()=>{const s=city();s.citizens.push({...s.citizens[0],id:2});s.buildings[0].water=0;advanceWater(s,.1);assert.equal(s.citizens.filter(c=>c.waterTrip).length,1);});
test('a professional collects river water and delivers by road to another home',()=>{const station={type:'waterpoint',x:11,y:8,level:1},s=city([{...home},station]),c=s.citizens[0];const p=generateStreets(s.buildings,s).ports.find(p=>p.building===station);assert.ok(p);Object.assign(c,{work:'11,8',role:'watercarrier',phase:'working',x:p.x,y:p.y});s.buildings[0].water=0;advanceWater(s,.1);assert.equal(c.waterTrip.station,'11,8');advance(s,40);assert.ok(s.buildings[0].waterDelivered>2);assert.equal(c.phase,'working');assert.ok(Math.hypot(c.x-p.x,c.y-p.y)<.01);});
test('isolated banks cannot receive a professional shipment without a bridge',()=>{const station={type:'waterpoint',x:11,y:8,level:1},s=city([{type:'house',x:22,y:8,level:1},station]),c=s.citizens[0],p=generateStreets(s.buildings,s).ports.find(p=>p.building===station);Object.assign(c,{work:'11,8',role:'watercarrier',phase:'working',x:p.x,y:p.y});s.buildings[0].water=0;advanceWater(s,.1);assert.equal(c.waterTrip,undefined);});
test('a brickmaker must carry the water to the yard before it becomes available',()=>{const yard={type:'brickyard',x:9,y:8,level:1,brickmaking:{clay:4,reed:1,water:0,wet:0,drying:0,ready:0}},s=city([{...home},yard]),c=s.citizens[0],p=generateStreets(s.buildings,s).ports.find(p=>p.building===yard);Object.assign(c,{work:'9,8',phase:'working',x:p.x,y:p.y});advanceWater(s,.1);assert.equal(yard.brickmaking.water,0);assert.equal(c.waterTrip.target,'9,8');advance(s,30);assert.equal(yard.brickmaking.water,2);assert.ok(validateWater(s));});
test('death spills vessel water and forged water saves are rejected',()=>{const s=city();s.buildings[0].water=0;advanceWater(s,.1);const c=s.citizens[0];c.waterTrip.load=2;assert.ok(validateWater(s));const before=s.buildings[0].water;assert.equal(recoverWater(s,c),2);assert.equal(s.buildings[0].water,before);c.thirst=101;assert.equal(validateWater(s),false);});
test('a bridge enables real cross-bank water delivery and return',()=>{const station={type:'waterpoint',x:11,y:8,level:1},s=city([{type:'house',x:22,y:8,level:1},station,{type:'bridge',x:13,y:8,level:1}]),c=s.citizens[0],p=generateStreets(s.buildings,s).ports.find(p=>p.building===station);Object.assign(c,{work:'11,8',role:'watercarrier',phase:'working',x:p.x,y:p.y});s.buildings[0].water=0;advanceWater(s,.1);assert.ok(c.waterTrip);advance(s,50);assert.ok(s.buildings[0].waterDelivered>2);assert.ok(Math.hypot(c.x-p.x,c.y-p.y)<.01);});
test('a healthy neighbor supplies a home with children and comes back to their own home',()=>{const s=city([{...home},{type:'house',x:9,y:9,level:1}]),p=generateStreets(s.buildings,s).ports.find(p=>p.building.x===9);s.citizens.push({...s.citizens[0],id:2,age:8,home:'9,9',x:p.x,y:p.y});s.buildings[0].water=3;s.buildings[1].water=0;advanceWater(s,.1);assert.equal(s.citizens[0].waterTrip.target,'9,9');assert.equal(s.citizens[0].waterTrip.origin,'8,8');advance(s,40);assert.ok(s.buildings[1].water>0);assert.equal(s.citizens[1].waterTrip,undefined);});
test('after a city ceremony a loaded courier resumes from home along the bridge',()=>{const station={type:'waterpoint',x:11,y:8,level:1},s=city([{type:'house',x:22,y:8,level:1},station,{type:'bridge',x:13,y:8,level:1}]),c=s.citizens[0],net=generateStreets(s.buildings,s),p=net.ports.find(p=>p.building===station),h=net.ports.find(p=>p.building.type==='house');Object.assign(c,{work:'11,8',phase:'working',x:p.x,y:p.y});s.buildings[0].water=0;advanceWater(s,.1);for(let i=0;i<200&&!c.waterTrip.load;i++)advance(s,.1);assert.ok(c.waterTrip.load>0);Object.assign(c,{x:h.x,y:h.y});assert.ok(resumeWaterAtHome(s,c));assert.equal(c.waterTrip.phase,'deliver');advance(s,1);assert.ok(s.buildings[0].water>0);assert.ok(validateWater(s));});
test('real city water trips keep saves valid through several days',async()=>{const {createGame,advanceTime,encode,decode}=await import('../engine.js');const s=createGame({start:'established'});let carrying=false;for(let i=0;i<500;i++){s.event=null;advanceTime(s,.5);carrying||=s.citizens.some(c=>c.waterTrip?.load>0);assert.ok(decode(encode(s)),`save at ${i}`);}assert.ok(carrying);assert.ok(s.citizens.every(c=>c.thirst===0));});

function cityEnclosure(){
 const walls=[];
 for(let y=4;y<=10;y++)for(let x=3;x<=8;x++)if(x===3||y===4||x===8||y===10)walls.push({type:'cityWall',x,y,level:1});
 return walls;
}

test('a closed wall prevents a new trip to the bank until a breach opens',()=>{
 const s=city([{type:'house',x:5,y:7,level:1},...cityEnclosure()]),c=s.citizens[0];
 s.buildings[0].water=0;
 advanceWater(s,.1);
 assert.equal(c.waterTrip,undefined);
 s.buildings=s.buildings.filter(b=>b.type!=='cityWall'||b.x!==8||b.y!==8);
 advanceWater(s,.1);
 assert.ok(c.waterTrip);
});

test('a wall that closes in front of a loaded courier holds the vessel until passage reopens',()=>{
 const s=city([{type:'house',x:5,y:7,level:1}]),c=s.citizens[0],h=s.buildings[0];
 h.water=0;
 advanceWater(s,.1);
 for(let i=0;i<350&&!c.waterTrip.load;i++)advance(s,.1);
 assert.ok(c.waterTrip.load>0);
 const load=c.waterTrip.load,delivered=h.waterDelivered;
 s.buildings.push(...cityEnclosure());
 advance(s,30);
 assert.equal(c.waterTrip?.load,load);
 assert.equal(h.waterDelivered,delivered);
 s.buildings=s.buildings.filter(b=>b.type!=='cityWall'||b.x!==8||b.y!==8);
 advance(s,35);
 assert.ok(h.waterDelivered>delivered);
 assert.ok(validateWater(s));
});

test('a closure during filling cannot credit a household from the river',()=>{
 const s=city([{type:'house',x:5,y:7,level:1}]),c=s.citizens[0],h=s.buildings[0];
 h.water=0;
 advanceWater(s,.1);
 for(let i=0;i<300&&c.waterTrip.phase!=='fill';i++)advance(s,.1);
 assert.equal(c.waterTrip.phase,'fill');
 const delivered=h.waterDelivered;
 s.buildings.push(...cityEnclosure());
 advance(s,6);
 assert.equal(h.waterDelivered,delivered);
 assert.ok(c.waterTrip.load>0);
 s.buildings=s.buildings.filter(b=>b.type!=='cityWall'||b.x!==8||b.y!==8);
 advance(s,30);
 assert.ok(h.waterDelivered>delivered);
});

test('a water carrier draws from the local reserve and delivers the same physical load',()=>{
 const station={type:'waterpoint',x:11,y:8,level:1,waterReserve:12};
 const s=city([{...home},station]),[house]=s.buildings,[c]=s.citizens;
 s.depthSupply={};
 const port=generateStreets(s.buildings,s).ports.find(p=>p.building===station);
 Object.assign(c,{work:'11,8',role:'watercarrier',phase:'working',x:port.x,y:port.y});
 house.water=0;
 advanceWater(s,.1);
 assert.equal(c.waterTrip.phase,'deliver');
 assert.equal(c.waterTrip.load,3);
 assert.equal(station.waterReserve,9);
 assert.equal(house.water,0);
 assert.ok(validateWater(s));
 advance(s,25);
 assert.equal(house.waterDelivered,5);
 assert.equal(station.waterReserve,9);
 station.waterReserve=13;
 assert.equal(validateWater(s),false);
});

test('a common waterpoint serves the original courtyard before closer shortages without duplicating a trip',()=>{
 const original={...home,waterEntityId:1};
 const near={type:'house',x:10,y:8,level:1};
 const project={home:'8,8',homeId:1,requesterId:1};
 const station={type:'waterpoint',x:11,y:8,level:1,humanWaterProject:project};
 const s=city([original,near,station]),[resident]=s.citizens;
 const port=generateStreets(s.buildings,s).ports.find(p=>p.building===station);
 const courier={...resident,id:2,home:'10,8',work:'11,8',role:'watercarrier',phase:'working',x:port.x,y:port.y};
 s.citizens.push(courier);
 original.water=near.water=0;
 advanceWater(s,.1);
 assert.equal(courier.waterTrip.target,'8,8');
 assert.equal(resident.waterTrip,undefined);
 advance(s,40);
 assert.ok(project.delivery);
 assert.ok(original.waterDelivered>0);
 assert.ok(near.waterDelivered>0);
});

test('an exhausted household water supply interrupts strict-profile work without discarding cargo',()=>{
 const yard={type:'brickyard',x:9,y:8,level:1,brickmaking:{clay:4,reed:1,water:2,wet:0,drying:0,ready:0}};
 const s=city([{...home},yard]),c=s.citizens[0];
 s.scenario={version:1,history:'sumer-iii-v1',miracles:'classic-v1'};
 const port=generateStreets(s.buildings,s).ports.find(p=>p.building===yard);
 Object.assign(c,{work:'9,8',phase:'working',x:port.x,y:port.y,thirst:80,cargo:{clay:2}});
 s.buildings[0].water=0;
 advanceWater(s,.1);
 assert.equal(c.waterTrip,undefined);
 assert.equal(c.cargo.clay,2);
 c.cargo={};
 advanceWater(s,.1);
 assert.equal(c.phase,'waterTrip');
 assert.equal(c.waterTrip.target,'8,8');
 assert.equal(c.waterTrip.origin,'9,8');
 advance(s,30);
 assert.ok(s.buildings[0].waterDelivered>2);
 assert.ok(validateWater(s));
});

test('a departing empty courier no longer reserves the household supply',()=>{
 const station={type:'waterpoint',x:11,y:8,level:1};
 const s=city([{...home},station]),c=s.citizens[0];
 const p=generateStreets(s.buildings,s).ports.find(p=>p.building===station);
 const porter={...c,id:2,work:'11,8',phase:'working',role:'watercarrier',x:p.x,y:p.y};
 s.citizens.unshift(porter);s.buildings[0].water=0;
 for(let i=0;i<400&&porter.waterTrip?.phase!=='return';i++)advance(s,.1);
 assert.equal(porter.waterTrip?.phase,'return');
 s.buildings[0].water=0;
 advanceWater(s,.1);
 assert.equal(c.waterTrip?.target,c.home);
 assert.equal(porter.waterTrip.load,0);
});

test('in a short calendar an unstaffed home fetches its half-day reserve before running dry',()=>{
 const s=city();s.calendarDaysPerMonth=1;s.simTime=53.75; // 05:30, before regular departures
 s.buildings[0].water=.45;
 advanceWater(s,.1);
 assert.equal(s.citizens[0].waterTrip?.target,'8,8');
 assert.equal(s.citizens[0].waterTrip.load,0);
 assert.ok(s.buildings[0].water<.45);
});

function reaperHome(){
 const s=city([{...home},{type:'field',x:10,y:8,level:1,crop:{remaining:42}}]);
 Object.assign(s,{season:2,calendarDaysPerMonth:1,simTime:52.5});
 const c=s.citizens[0];
 s.citizens.push({...c,id:2},{...c,id:3});
 c.work='10,8';
 s.buildings[0].water=3;
 return s;
}
test('a reaper household sends one other adult before the shift without creating water',()=>{
 const s=reaperHome(),b=s.buildings[0];
 advanceWater(s,.1);
 assert.equal(s.citizens[0].waterTrip,undefined);
 const couriers=s.citizens.filter(c=>c.waterTrip);
 assert.equal(couriers.length,1);
 assert.equal(couriers[0].waterTrip.load,0);
 assert.equal(couriers[0].waterTrip.target,'8,8');
 assert.ok(b.water<3);
 advance(s,1);
 assert.equal(s.citizens.filter(c=>c.waterTrip).length,1);
 const delivered=b.waterDelivered;
 for(let i=0;i<600&&b.waterDelivered===delivered;i++)advance(s,.1);
 assert.ok(b.waterDelivered>delivered);
});
test('early pickup respects the harvest calendar, existing reserves and occupied hands',()=>{
 for(const change of [
  s=>s.season=1,s=>s.simTime=45,s=>s.calendarDaysPerMonth=3,
  s=>s.buildings[1].crop.remaining=0,s=>s.buildings[0].water=5,
  s=>s.citizens.slice(1).forEach(c=>c.work='10,8'),
  s=>{s.citizens[1].age=12;s.citizens[2].cargo={clay:1};},
  s=>{s.citizens[1].guardPost='11,8';s.citizens[2].manualGathering={};}
 ]){
  const s=reaperHome();change(s);advanceWater(s,.1);
  assert.ok(!s.citizens.some(c=>c.waterTrip),String(change));
 }
});
test('autumn sowing uses the spring harvest window and skips legacy spring crops',async()=>{
 const {AUTUMN_CROPS}=await import('../crop-calendar.js');
 const s=reaperHome();
 s.cropCalendar=AUTUMN_CROPS;s.season=0;
 s.buildings[1].crop.springCycle=true;
 advanceWater(s,.1);
 assert.ok(!s.citizens.some(c=>c.waterTrip));
 delete s.buildings[1].crop.springCycle;
 advanceWater(s,.1);
 assert.equal(s.citizens[1].waterTrip?.target,'8,8');
});

test('a remote station leaves a shorter bank trip to the family but still serves children',()=>{
 function run(age,extra={},calendar=1){
  const station={type:'waterpoint',x:8,y:26,level:1};
  const s=city([{...home},station,{type:'house',x:7,y:25,level:1}]);
  s.calendarDaysPerMonth=1;
  const [resident]=s.citizens;
  const p=generateStreets(s.buildings,s).ports.find(p=>p.building===station);
  const carrier={...resident,id:2,home:'7,25',work:'8,26',phase:'working',role:'watercarrier',x:p.x,y:p.y};
  s.citizens.unshift(carrier);
  s.calendarDaysPerMonth=calendar;Object.assign(resident,{age},extra);s.buildings[0].water=0;s.buildings[2].water=3;
  advanceWater(s,.1);
  assert.equal(s.citizens.filter(c=>c.waterTrip).length,1);
  assert.equal(s.buildings[0].water,0);
  return s.citizens.find(c=>c.waterTrip).waterTrip;
 }
 assert.equal(run(30).origin,'8,8');
 assert.equal(run(12).origin,'8,26');
 assert.equal(run(30,{guardPost:'8,9'}).origin,'8,26');
 assert.equal(run(30,{clinic:'8,9'}).origin,'8,26');
 assert.equal(run(30,{},3).origin,'8,26');
});

function neighborCity(){
 const donor={type:'house',x:10,y:8,level:1};
 const s=city([{...home},donor,{type:'waterpoint',x:11,y:8,level:1}]);
 s.calendarDaysPerMonth=1;
 const resident=s.citizens[0];
 Object.assign(resident,{phase:'toDistrictSupply',districtJob:1,thirst:60});
 const p=generateStreets(s.buildings,s).ports.find(p=>p.building===donor);
 s.citizens.push({...resident,id:2,phase:'home',districtJob:undefined,home:'10,8',x:p.x,y:p.y,thirst:0});
 s.buildings[0].water=0;donor.water=3;
 return s;
}

test('optional neighbor aid fills at the bank and finishes after the switch is off',async()=>{
 const {setNeighborWaterAid}=await import('../management.js');
 const s=neighborCity(),[recipient,helper]=s.citizens;
 const initial=s.buildings[0].waterDelivered;
 advanceWater(s,.1);
 assert.ok(!helper.waterTrip);
 assert.ok(setNeighborWaterAid(s,true).ok);
 advanceWater(s,.1);
 assert.equal(helper.waterTrip.target,'8,8');
 assert.equal(helper.waterTrip.load,0);
 assert.equal(recipient.districtJob,1);
 assert.equal(s.buildings[0].waterDelivered,initial);
 assert.ok(validateWater(s));
 for(let i=0;i<200&&!helper.waterTrip?.load;i++)advance(s,.1);
 assert.ok(helper.waterTrip.load>0);
 const load=helper.waterTrip.load;
 assert.ok(setNeighborWaterAid(s,false).ok);
 assert.equal(helper.waterTrip.load,load);
 advance(s,40);
 assert.ok(s.buildings[0].waterDelivered>initial);
 assert.ok(validateWater(s));
 s.neighborWaterAid=1;
 assert.equal(validateWater(s),false);
});

test('aid respects supplies, posts, cargo, existing reservations and calendars',()=>{
 for(const change of [
  s=>s.buildings[1].water=1.4,s=>s.citizens[1].workplace='11,8',
  s=>s.citizens[1].cargo={food:1},s=>s.calendarDaysPerMonth=3,
  s=>s.citizens[0].thirst=10,s=>s.buildings[0].water=.5,
  s=>Object.assign(s.citizens[0],{phase:'home',districtJob:undefined})
 ]){
  const s=neighborCity();
  s.neighborWaterAid=true;change(s);advanceWater(s,.1);
  assert.notEqual(s.citizens[1].waterTrip?.target,'8,8',String(change));
 }
});

test('idle waterpoint fills once, carries real stock and can finish after disabling',async()=>{
 const {setWaterReserveFilling}=await import('../management.js');
 const station={type:'waterpoint',x:11,y:8,level:1};
 const s=city([{...home},station]),[house]=s.buildings,[c]=s.citizens;
 s.calendarDaysPerMonth=1;
 const port=generateStreets(s.buildings,s).ports.find(p=>p.building===station);
 Object.assign(c,{work:'11,8',role:'watercarrier',phase:'working',x:port.x,y:port.y});
 const second={...c,id:2};
 s.citizens.push(second);
 house.water=6;
 const before=house.waterDelivered;
 advanceWater(s,.1);
 assert.ok(!c.waterTrip);
 assert.ok(setWaterReserveFilling(s,true).ok);
 advanceWater(s,.1);
 assert.equal(c.waterTrip.target,'11,8');
 assert.equal(c.waterTrip.load,0);
 assert.ok(!second.waterTrip);
 assert.ok(validateWater(s));
 for(let i=0;i<200&&!c.waterTrip.load;i++)advance(s,.1);
 assert.equal(c.waterTrip.load,12);
 assert.ok(!station.waterReserve);
 assert.ok(setWaterReserveFilling(s,false).ok);
 assert.ok(validateWater(s));
 advance(s,15);
 assert.equal(station.waterReserve,12);
 assert.equal(house.waterDelivered,before);
 assert.equal(station.waterDelivered,undefined);
 house.water=0;
 advanceWater(s,.1);
 assert.equal(c.waterTrip.target,'8,8');
 assert.equal(c.waterTrip.load,6);
 assert.equal(station.waterReserve,6);
 assert.ok(validateWater(s));
 s.fillWaterReserves=0;
 assert.equal(validateWater(s),false);
});

test('open household orders take precedence over water storage',()=>{
 const station={type:'waterpoint',x:11,y:8,level:1};
 const s=city([{...home},station]),[c]=s.citizens;
 s.calendarDaysPerMonth=1;s.fillWaterReserves=true;
 const port=generateStreets(s.buildings,s).ports.find(p=>p.building===station);
 Object.assign(c,{work:'11,8',phase:'working',x:port.x,y:port.y});
 s.buildings[0].water=0;
 advanceWater(s,.1);
 assert.equal(c.waterTrip.target,'8,8');
 c.waterTrip.target='11,8';c.waterTrip.origin='8,8';
 assert.equal(validateWater(s),false);
});
