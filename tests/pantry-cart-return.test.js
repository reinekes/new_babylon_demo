import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,advanceTime,encode,decode} from '../engine.js';
import {useOneDayCalendar} from '../calendar.js';
import {syncInventory} from '../inventory.js';
import {validateHouseholds} from '../households.js';
import {strictScenario} from '../scenario-profiles.js';

test('an empty borrowed cart returns before starting the household food trip',()=>{
 const s=useOneDayCalendar(createGame({start:'established'}));
 s.buildings.push({type:'granary',x:5,y:8,level:1});syncInventory(s);
 const c=s.citizens.find(c=>c.age>=16),home=s.buildings.find(b=>`${b.x},${b.y}`===c.home);
 home.pantry=0;
 Object.assign(c,{phase:'resting',freightCart:'5,8',work:null,site:null,store:'9,8'});
 c.x=home.x+.5;c.y=home.y+.5;
 assert.ok(validateHouseholds(s));
 advanceTime(s,.1);
 assert.equal(c.freightCart,'5,8','the empty vehicle retains physical ownership until returned');
 assert.ok(validateHouseholds(s),'cart return must not leave a pantry marker in a different travel phase');
 assert.ok(decode(encode(s)),'the ordinary cart-return state must remain loadable');
 for(let i=0;i<600&&c.freightCart;i++){
  s.event=null;advanceTime(s,.1);
  assert.ok(validateHouseholds(s));
 }
 assert.equal(c.freightCart,undefined,'the vehicle is physically returned');
 assert.ok(decode(encode(s)));
 // The household still requests food through the ordinary mechanism; the
 // failed pre-return attempt must not lock its adult forever.
 home.pantry=0;
 let restarted=false;
 for(let i=0;i<600;i++){
  s.event=null;advanceTime(s,.1);
  assert.ok(validateHouseholds(s));
  if(c.pantryTrip||home.pantry>0){restarted=true;break;}
 }
 assert.ok(restarted);
 assert.ok(decode(encode(s)));
});

test('a hungry worker returns its empty cart without marking the diverted draft as a pantry trip',()=>{
 const s=useOneDayCalendar(createGame({start:'established',scenario:strictScenario()}));
 s.buildings.push({type:'granary',x:5,y:8,level:1});syncInventory(s);
 const c=s.citizens.find(c=>c.age>=16),home=s.buildings.find(b=>`${b.x},${b.y}`===c.home);
 const field=s.buildings.find(b=>b.type==='field');
 home.pantry=0;
 Object.assign(c,{phase:'working',freightCart:'5,8',work:`${field.x},${field.y}`,workplace:`${field.x},${field.y}`,role:'production',site:null,store:'9,8',hunger:80});
 assert.ok(validateHouseholds(s));
 advanceTime(s,.1);
 assert.equal(c.phase,'toReturnCart');
 assert.equal(c.pantryTrip,undefined);
 assert.equal(c.freightCart,'5,8');
 assert.ok(validateHouseholds(s));
 assert.ok(decode(encode(s)));
});

test('rerouting a loaded pantry bag preserves its food and origin before returning the cart',async()=>{
 const {rerouteCitizens}=await import('../workforce.js');
 const {takeStock,storeStock}=await import('../inventory.js');
 const s=useOneDayCalendar(createGame({start:'established'}));
 s.buildings.push({type:'granary',x:5,y:8,level:1});syncInventory(s);
 const c=s.citizens.find(c=>c.age>=16);
 takeStock(s,'9,8','food',2);
 Object.assign(c,{phase:'toPantryHome',freightCart:'5,8',work:null,site:null,store:'9,8',pantryTrip:true,pantryFood:2,pantryOrigin:'9,8',pantryRemainder:storeStock(s,'9,8','food')});
 const before=storeStock(s,'9,8','food');
 assert.ok(decode(encode(s)));
 rerouteCitizens(s);
 assert.equal(c.phase,'toPantryHome');
 assert.equal(c.pantryFood,2);assert.equal(c.pantryOrigin,'9,8');
 assert.equal(storeStock(s,'9,8','food'),before);
 assert.equal(c.freightCart,'5,8');
 assert.ok(decode(encode(s)));
});
