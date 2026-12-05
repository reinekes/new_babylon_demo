import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../engine.js';
import {canDemolish,demolish} from '../management.js';
import {advanceWater,initializeWater} from '../water.js';
import {networkFor} from '../workforce.js';

function city({crossing=false,alternate=false}={}){
 const s=createGame({start:'established'});
 const house={type:'house',x:8,y:8,level:1},target=crossing?{type:'house',x:22,y:8,level:1}:house;
 const station={type:'waterpoint',x:10,y:8,level:1,waterReserve:12},bridge={type:'bridge',x:13,y:8,level:1};
 s.buildings=[house,...crossing?[target]:[],station,bridge,{type:'shrine',x:9,y:6,level:1},...alternate?[{type:'bridge',x:13,y:12,level:1}]:[]];
 s.roads=[];s.event=null;s.population=1;s.resources.food=0;
 const port=networkFor(s).ports.find(p=>p.building===station);
 const c={...s.citizens[0],age:25,home:'8,8',work:'10,8',role:'watercarrier',phase:'working',x:port.x,y:port.y,cargo:{},buildCargo:{}};
 s.citizens=[c];initializeWater(s);house.water=crossing?3:0;
 if(crossing){const port=networkFor(s).ports.find(p=>p.building===target);target.water=0;s.citizens.push({...c,id:99,age:8,home:'22,8',work:null,phase:'home',x:port.x,y:port.y});s.population=2;}
 advanceWater(s,.1);
 assert.equal(c.waterTrip?.phase,'deliver');
 assert.ok(c.waterTrip.load>0);
 return {s,c,bridge,target};
}

test('same-bank water delivery permits unused bridge demolition and completes without lost water',()=>{
 const {s,c,bridge,target}=city(),trip=structuredClone(c.waterTrip),id=c.id;
 assert.equal(canDemolish(s,bridge),'');
 assert.equal(demolish(s,bridge.x,bridge.y).ok,true);
 assert.equal(c.id,id);assert.deepEqual(c.waterTrip,trip);
 for(let i=0;i<600&&c.waterTrip;i++){advanceWater(s,.1);s.simTime+=.1;}
 assert.equal(c.waterTrip,undefined);assert.ok(target.waterDelivered>0);
});

test('a bridge remains protected while a loaded water delivery needs its crossing',()=>{
 const {s,c,bridge}=city({crossing:true}),before=structuredClone(c.waterTrip);
 assert.ok(canDemolish(s,bridge));assert.equal(demolish(s,bridge.x,bridge.y).ok,false);
 assert.deepEqual(c.waterTrip,before);assert.ok(s.buildings.includes(bridge));
});

test('an alternate bridge does not permit deleting a crossing still in the cached water route',()=>{
 const {s,c,bridge}=city({crossing:true,alternate:true});
 assert.ok(c.waterTrip.route.some(p=>p.x>13&&p.x<16));
 assert.ok(canDemolish(s,bridge));
});

test('a collecting courier protects a future delivery crossing before it enters the current route',()=>{
 const {s,c,bridge}=city({crossing:true});
 // Restart the real trip with no filled vessels at the station.
 delete c.waterTrip;c.phase='working';s.buildings.find(b=>b.type==='waterpoint').waterReserve=0;
 advanceWater(s,.1);
 assert.equal(c.waterTrip?.phase,'source');assert.equal(c.waterTrip.load,0);
 assert.ok(canDemolish(s,bridge));
});


test('a water carrier returning with empty vessels keeps its bridge until reaching the home bank',()=>{
 const {s,c,bridge}=city({crossing:true});
 for(let i=0;i<1000&&c.waterTrip?.phase!=='return';i++){advanceWater(s,.1);s.simTime+=.1;}
 assert.equal(c.waterTrip?.phase,'return');assert.equal(c.waterTrip.load,0);
 assert.ok(canDemolish(s,bridge));
 for(let i=0;i<1000&&c.waterTrip;i++){advanceWater(s,.1);s.simTime+=.1;}
 assert.equal(c.waterTrip,undefined);
 assert.equal(canDemolish(s,bridge),'');
});
