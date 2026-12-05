import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,advanceTime,encode,decode} from '../engine.js';
import {useOneDayCalendar} from '../calendar.js';
import {initializeBuildingInventory} from '../building-inventory.js';
import {initializeBricks} from '../bricks.js';
import {syncInventory,putStock} from '../inventory.js';
import {requestTransfer} from '../district-logistics.js';
import {totalFood} from '../households.js';
import {syncCitizens,invalidateAssignments} from '../workforce.js';

test('a dedicated depot porter delivers its own material stock while free porters serve urgent dinners',()=>{
 const s=useOneDayCalendar(createGame({start:'established'}));
 const depot={type:'depot',x:10,y:9,level:1,stockMinimum:{food:0}};
 const brick={type:'brickyard',x:10,y:10,level:1};s.buildings.push(depot,brick);
 initializeBricks(s);initializeBuildingInventory(s);syncInventory(s);putStock(s,'10,9','reed',2);
 const staff=s.citizens.find(c=>c.age>=16),home=s.buildings.find(b=>`${b.x},${b.y}`===staff.home);
 home.pantry=100;home.pantryDelivered=100;
 Object.assign(staff,{role:'carrier',workplace:'10,9',work:'10,9',phase:'working',site:null,store:'10,9'});
 const material=requestTransfer(s,'10,9','10,10','reed',1,{targetKind:'input'});
 const dinner=requestTransfer(s,'9,8','9,9','food',2,{targetKind:'input'});
 assert.ok(material.ok,material.reason);assert.ok(dinner.ok,dinner.reason);
 const foodBefore=totalFood(s),reedBefore=s.resources.reed;
 invalidateAssignments(s);syncCitizens(s);
 assert.equal(staff.districtJob,material.id,'a pinned depot porter can dispatch outgoing local stock');
 assert.equal(staff.workplace,'10,9');assert.equal(staff.role,'carrier');
 assert.ok(s.citizens.some(c=>c.id!==staff.id&&c.districtJob===dinner.id),'the free workforce retains dinner priority');
 assert.equal(totalFood(s),foodBefore,'dispatch reserves work without moving or creating food');
 assert.equal(s.resources.reed,reedBefore);
 assert.ok(decode(encode(s)));
 let pickedUp=false;
 for(let i=0;i<500&&s.district.jobs.find(q=>q.id===material.id).delivered<1;i++){
  s.event=null;advanceTime(s,.1);
  if(staff.cargo.reed>0){
   pickedUp=true;assert.equal(staff.phase,'toDistrictStore');
   const raw=encode(s),loaded=decode(raw);assert.ok(loaded);assert.equal(encode(loaded),raw);
  }
 }
 assert.ok(pickedUp,'the assigned porter physically picks up the reed');
 assert.equal(s.district.jobs.find(q=>q.id===material.id).delivered,1);
 assert.equal(brick.brickmaking.reed,1);
 assert.equal(s.resources.reed+s.citizens.reduce((n,c)=>n+(c.cargo.reed||0),0)+brick.brickmaking.reed,reedBefore);
 assert.ok(decode(encode(s)));
});


test('courtyards at both ends share the two porter route cap without assigning a resident twice',()=>{
 const s=useOneDayCalendar(createGame({start:'established'}));
 s.buildings.push({type:'depot',x:10,y:9,level:1,stockMinimum:{food:0}},{type:'depot',x:11,y:10,level:1,stockMinimum:{food:0}});
 initializeBuildingInventory(s);syncInventory(s);putStock(s,'10,9','wood',4);
 const staff=s.citizens.filter(c=>c.age>=16).slice(0,4);
 for(const [i,c]of staff.entries()){
  const workplace=i<2?'10,9':'11,10';
  Object.assign(c,{role:'carrier',workplace,work:workplace,phase:'working',site:null,store:workplace});
  const home=s.buildings.find(b=>`${b.x},${b.y}`===c.home);home.pantry=100;home.pantryDelivered=100;
 }
 const one=requestTransfer(s,'10,9','11,10','wood',1),two=requestTransfer(s,'10,9','11,10','wood',1);
 assert.ok(one.ok&&two.ok);
 invalidateAssignments(s);syncCitizens(s);
 const assigned=staff.filter(c=>[one.id,two.id].includes(c.districtJob));
 assert.equal(assigned.length,2,'both endpoints combined still dispatch at most two people on the route');
 assert.equal(new Set(assigned.map(c=>c.id)).size,2);
 assert.ok(assigned.every(c=>c.workplace==='11,10'),'receiving courtyard retains its existing priority');
 assert.ok(decode(encode(s)));
});
