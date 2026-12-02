import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,encode,decode,advanceTime} from '../engine.js';
import {syncCitizens,invalidateAssignments,recoverCitizenCargo} from '../workforce.js';
import {advanceGenerations,birthFoodStatus,foodDemand,lifeStage} from '../demography.js';
import {inspireCitizen} from '../management.js';
test('new city has children and adults; children cannot work but can discover a future calling',()=>{const s=createGame({start:'established'}),kids=s.citizens.filter(c=>c.age<16);assert.ok(kids.length);for(const c of kids){assert.equal(c.work,null);assert.equal(c.site,null);const faith=s.resources.faith;assert.equal(inspireCitizen(s,c.id,'builder').ok,true);assert.equal(s.resources.faith,faith-1);assert.equal(c.work,null);}assert.ok(foodDemand(s)<s.population*.6);assert.ok(decode(encode(s)));});
test('birthday at sixteen enters workforce without changing identity',()=>{const s=createGame({start:'established'}),c=s.citizens.at(-1);s.buildings.push({type:'shrine',x:10,y:9,level:1},{type:'shrine',x:11,y:9,level:1},{type:'shrine',x:11,y:10,level:1});c.age=15.5;const id=c.id;c.parents=[0,1];s.resources.food=1000;advanceGenerations(s);invalidateAssignments(s);syncCitizens(s);assert.equal(c.age,16);assert.equal(c.id,id);assert.equal(lifeStage(c),'adult');assert.ok(c.work||c.site);assert.deepEqual(c.parents,[0,1]);});
test('births require food, a pair, a bed, and household cooldown; newborn keeps parent IDs',()=>{const s=createGame({start:'established'});s.citizens.forEach(c=>{c.age=24;c.partner=null;});s.resources.food=1000;s.demography.rngState=1;const before=s.population;for(let i=0;i<20&&s.population===before;i++)advanceGenerations(s);assert.ok(s.population>before);syncCitizens(s);const baby=s.citizens.find(c=>c.age===0);assert.ok(baby);assert.equal(baby.parents.length,2);assert.ok(baby.parents.every(id=>s.citizens.some(c=>c.id===id)));const count=s.population;advanceGenerations(s);assert.equal(s.population,count);assert.ok(decode(encode(s)));});
test('natural death removes only its ID, returns cargo, and leaves other workers running',()=>{const s=createGame({start:'established'}),dead=s.citizens[2],survivor=s.citizens[3],id=dead.id,old=s.resources.clay;dead.age=85;dead.cargo={clay:3};dead.phase='toStore';const report=advanceGenerations(s,id=>recoverCitizenCargo(s,id));invalidateAssignments(s);syncCitizens(s);assert.equal(report.deceased[0].id,id);assert.equal(s.resources.clay,old+3);assert.equal(s.citizens.includes(survivor),true);assert.equal(s.citizens.some(c=>c.id===id),false);assert.ok(s.citizens.some(c=>c.id>=s.population));assert.ok(decode(encode(s)));});
test('current save rejects broken age and reused next ID',()=>{const s=createGame({start:'established'});let copy=JSON.parse(encode(s));copy.citizens[0].age=-1;assert.equal(decode(JSON.stringify(copy)),null);copy=JSON.parse(encode(s));copy.demography.nextId=1;assert.equal(decode(JSON.stringify(copy)),null);});

test('actual v6 active city preserves identities, all loads, jobs and trade through migration',async()=>{const {readFileSync}=await import('node:fs');const old=JSON.parse(readFileSync(new URL('./fixtures/legacy-v6-city.json',import.meta.url)));const s=decode(JSON.stringify(old));assert.ok(s);assert.equal(s.version,36);assert.deepEqual(s.citizens.map((c,i)=>Object.fromEntries(Object.keys(old.citizens[i]).map(k=>[k,c[k]]))),old.citizens);assert.deepEqual(Object.fromEntries(Object.keys(old.resources).map(k=>[k,s.resources[k]])),old.resources);assert.deepEqual({...s.trade,caravan:s.trade.caravan?{...s.trade.caravan,stock:Object.fromEntries(Object.keys(old.trade.caravan.stock).map(k=>[k,s.trade.caravan.stock[k]])),prices:Object.fromEntries(Object.keys(old.trade.caravan.prices).map(k=>[k,s.trade.caravan.prices[k]]))}:null},old.trade);assert.ok(s.citizens.every(c=>c.age>=16&&c.age<55));assert.deepEqual(decode(encode(s)),s);});
test('natural ceremony uses a few mourners, keeps the city working; every stage saves',()=>{
 const s=createGame({start:'established'});s.buildings.push({type:'shrine',x:10,y:9,level:1});s.citizens[0].age=85;s.resources.food=1000;advanceTime(s,45);
 assert.equal(s.funeral?.scope,'family');assert.ok(s.funeral.actors.length<=4);s.resources.clay=0;
 const deliveries=s.deliveries,clock=[s.simTime,s.seasonElapsed,s.year,s.season,s.tick],stages=new Set();
 const mourners=new Set(s.funeral.actors.map(a=>a.id)),others=s.citizens.filter(c=>!mourners.has(c.id)),unrelated=others.map(c=>[c.id,c.x,c.y,c.hunger,c.thirst]);
 for(let i=0;i<1800&&s.funeral;i++){
  advanceTime(s,.1);assert.ok(s.simTime>clock[0]);
  if(s.funeral){stages.add(s.funeral.stage);assert.ok(decode(encode(s)),s.funeral.stage);}
 }
 assert.equal(s.funeral,null);assert.ok(stages.size>0);assert.notDeepEqual(others.map(c=>[c.id,c.x,c.y,c.hunger,c.thirst]),unrelated);assert.ok(decode(encode(s)));
 for(let i=0;i<400&&s.deliveries===deliveries;i++)advanceTime(s,.1);
 assert.ok(s.simTime>clock[0]);assert.ok(s.deliveries>deliveries,'production and actual deliveries resume after the funeral');assert.ok(decode(encode(s)));
});
test('birth gates and cooldown prevent free population; RNG survives save and reload',()=>{for(const gate of ['food','happiness','capacity']){const s=createGame({start:'established'});s.citizens.forEach(c=>c.age=24);if(gate==='food')s.resources.food=0;if(gate==='happiness')s.happiness=64;if(gate==='capacity'){s.population=16;syncCitizens(s);}const n=s.population;for(let i=0;i<8;i++)advanceGenerations(s);assert.equal(s.population,n,gate);}const s=createGame({start:'established'}),loaded=decode(encode(s));for(let i=0;i<12;i++){advanceGenerations(s);advanceGenerations(loaded);syncCitizens(s);syncCitizens(loaded);}assert.deepEqual(s,loaded);});
test('young unrelated adults move together to a free house and can become a new generation',()=>{const s=createGame({start:'established'});s.buildings.push({type:'house',x:10,y:9,level:1});s.capacity=24;syncCitizens(s);s.resources.food=1000;advanceGenerations(s);syncCitizens(s);const moved=s.citizens.filter(c=>c.home==='10,9');assert.ok(moved.length>=2);assert.ok(moved.some(c=>c.partner!==null));assert.ok(decode(encode(s)));});
test('natural aging does not count as cruelty when divine names change',async()=>{const {registerLoss,registerMiracle}=await import('../divinity.js');const s=createGame({start:'established'});s.deaths=31;s.demography.naturalDeaths=30;registerLoss(s,1);assert.equal(s.name,'Слышащий плач');s.buildings.push({type:'shrine',x:10,y:9,level:1});s.citizens[0].age=85;s.resources.food=1000;advanceTime(s,45);registerMiracle(s,'life');assert.equal(s.name,'Хранитель памяти');assert.ok(decode(encode(s)));});

test('the birth food threshold reports the same decision as the simulation at the boundary',()=>{
 const s=createGame({start:'established'});
 for(const c of s.citizens)Object.assign(c,{age:24,partner:null});
 for(const b of s.buildings)if(b.type==='house')b.pantry=0;
 s.demography.rngState=1;
 const needed=foodDemand(s)*2+.6;
 for(const delta of [-.01,0]){
  const copy=structuredClone(s);
  copy.resources.food=needed+delta;
  const food=birthFoodStatus(copy);
  assert.equal(food.available,needed+delta);
  assert.equal(food.needed,needed);
  assert.equal(food.enough,delta===0);
  assert.equal(advanceGenerations(copy).newborns.length>0,food.enough);
 }
});

test('births wait for beds occupied by families sheltering from a flood',()=>{
 const s=createGame({start:'established'});
 const home=s.citizens.at(-1).home;
 for(const c of s.citizens)Object.assign(c,{age:24,partner:null});
 const evacuees=s.citizens.filter(c=>c.home!==home).slice(0,4);
 for(const c of evacuees)c.floodShelter=home;
 s.resources.food=1000;
 s.demography.rngState=1;
 assert.equal(advanceGenerations(s).newborns.length,0);
 for(const c of evacuees)delete c.floodShelter;
 assert.equal(advanceGenerations(s).newborns[0]?.home,home);
});

test('population grants preserve the beds of flood evacuees and do not consume unused IDs',()=>{
 const s=createGame({start:'established'}),home=s.citizens.at(-1).home;
 const evacuees=s.citizens.filter(c=>c.home!==home).slice(0,4);
 for(const c of evacuees)c.floodShelter=home;
 const people=s.citizens.map(c=>[c.id,c.home]),nextId=s.demography.nextId;
 s.population++;
 syncCitizens(s);
 assert.equal(s.population,people.length);
 assert.equal(s.demography.nextId,nextId);
 assert.deepEqual(s.citizens.map(c=>[c.id,c.home]),people);
 for(const c of evacuees)delete c.floodShelter;
 s.population++;
 syncCitizens(s);
 assert.equal(s.population,people.length+1);
 assert.equal(s.citizens.at(-1).id,nextId);
 assert.equal(s.citizens.at(-1).home,home);
});

test('permanent family relocation waits until flood evacuation ends',()=>{
 const s=createGame({start:'established'});
 const destination='10,9';
 s.happiness=0;
 s.buildings.push({type:'house',x:10,y:9,level:1});
 const homes=s.citizens.map(c=>[c.id,c.home]);
 const evacuees=s.citizens.filter(c=>c.sex==='f');
 for(const c of evacuees)c.floodShelter=c.home==='8,8'?'9,9':'8,8';
 advanceGenerations(s);
 assert.deepEqual(s.citizens.map(c=>[c.id,c.home]),homes);
 for(const c of evacuees)delete c.floodShelter;
 advanceGenerations(s);
 assert.ok(s.citizens.some(c=>c.home===destination));
});

test('birth waits for either parent to return from flood shelter',()=>{
 for(const parentIndex of [0,1]){
  const s=createGame({start:'established'});
  const home='9,9',parents=s.citizens.filter(c=>c.home===home&&c.age>=16);
  assert.equal(parents.length,2);
  s.resources.food=1000;
  s.demography.rngState=1;
  parents[parentIndex].floodShelter='8,8';
  const nextId=s.demography.nextId;
  assert.equal(advanceGenerations(s).newborns.length,0);
  assert.equal(s.demography.nextId,nextId);
  delete parents[parentIndex].floodShelter;
  const [child]=advanceGenerations(s).newborns;
  assert.equal(child?.home,home);
  assert.deepEqual(new Set(child.parents),new Set(parents.map(c=>c.id)));
 }
});

test('new cities use delivered courtyard food for births and older towns use the city total',async()=>{
 const {createNewCity}=await import('../new-game.js');
 const {buildingKey}=await import('../definitions.js');
 const base=createNewCity({mode:'mature',seed:137});
 for(const c of base.citizens)Object.assign(c,{age:24,partner:null});
 const parent=base.citizens[0],partner=base.citizens.find(c=>c.home===parent.home&&c.sex!==parent.sex);
 parent.partner=partner.id;partner.partner=parent.id;
 for(const b of base.buildings)if(b.type==='house'){b.pantry=0;b.householdStock={...b.householdStock,milk:0};}
 base.resources.food=1000;
 base.demography.rngState=1;
 const encoded=encode(base);
 const empty=decode(encoded);
 assert.equal(encode(empty),encoded);
 assert.equal(advanceGenerations(empty).newborns.length,0);
 const supplied=decode(encoded);
 const houses=supplied.buildings.filter(b=>b.type==='house');
 for(const home of houses){
  const threshold=birthFoodStatus(supplied,home).needed;
  home.pantry=threshold;
  assert.equal(birthFoodStatus(supplied,home).enough,true);
  home.pantry=20;
 }
 const birth=advanceGenerations(supplied).newborns[0];
 assert.ok(birth);
 assert.ok(houses.some(home=>buildingKey(home)===birth.home));
 const old=decode(encoded);
 delete old.demography.birthFoodRule;
 assert.ok(advanceGenerations(old).newborns.length>0);
});

test('a prosperous private household can have another child after four seasons, including with hunger in another house',()=>{
 const make=()=>{
  const s=createGame({start:'established'}),home=s.buildings.find(b=>b.type==='house'&&b.x===9);
  s.demography.birthFoodRule='courtyard-v1';
  s.demography.rngState=500; // first draw is ~0.43
  s.demography.lastBirth['9,9']=0;s.tick=4;
  home.pantry=home.pantryDelivered=5;
  const father=s.citizens.find(c=>c.id===8);father.hunger=0;
  return {s,home,father};
 };
 const attempt=edit=>{const h=make();edit(h);return advanceGenerations(h.s).newborns;};
 assert.equal(attempt(()=>{}).length,1);
 assert.equal(attempt(({s})=>{s.tick=3;}).length,0);
 assert.equal(attempt(({s})=>{s.citizens[0].hunger=70;s.citizens[0].missedMeals=2;s.hungry=2;}).length,1);
 for(const edit of [
  ({s})=>{s.happiness=64;},({home})=>{home.pantry=0;},({father})=>{father.health=60;},
  ({father})=>{father.lastMealQuality=.5;},({father})=>{father.mood=60;},
  ({s})=>{s.citizens.find(c=>c.id===10).hunger=50;},
  ({s})=>{const other=s.citizens[2];other.home='9,9';other.partner=null;s.citizens[3].partner=null;other.age=60;},
 ])assert.equal(attempt(edit).length,0);
 const normal=make();normal.father.health=60;normal.s.tick=8;normal.s.demography.rngState=1;
 assert.equal(advanceGenerations(normal.s).newborns.length,1,'a household without the bonus still has the ordinary opportunity');
});

test('a mature town reunites split couples and dependent children in already occupied private homes',async()=>{
 const {createNewCity}=await import('../new-game.js');
 const s=createNewCity({mode:'mature',seed:137,centeredStart:true});
 // Earlier settlements placed founders in turn in each house before pairing them.
 const homes=s.buildings.filter(b=>b.type==='house');
 for(const [i,c] of s.citizens.entries()){
  const b=homes[i%homes.length];
  Object.assign(c,{home:b.x+','+b.y,x:b.x,y:b.y});
 }
 const pairs=s.citizens.filter(c=>c.sex==='f'&&c.partner!==null).map(c=>[c,s.citizens.find(p=>p.id===c.partner)]);
 assert.equal(pairs.length,5);assert.ok(pairs.every(([a,b])=>a.home!==b.home));
 for(const h of s.buildings.filter(b=>b.type==='house'))h.pantry=h.pantryDelivered=4;
 s.demography.rngState=500;
 const food=s.resources.food;const first=advanceGenerations(s);
 assert.ok(pairs.every(([a,b])=>a.home===b.home));assert.equal(new Set(pairs.map(([c])=>c.home)).size,5);
 assert.ok(s.citizens.filter(c=>c.age<16).every(c=>c.parents.every(id=>s.citizens.find(p=>p.id===id)?.home===c.home)));
 assert.ok(first.newborns.length);assert.equal(s.resources.food,food);
 syncCitizens(s);assert.deepEqual(decode(encode(s)),s);
});

test('reuniting a split couple respects a settled family, incoming beds and an unfinished delivery',()=>{
 const s=createGame({start:'established'}),[a,b,x,y]=s.citizens;
 s.citizens=[a,b,x,y];s.population=4;s.happiness=60;
 for(const c of s.citizens){c.age=24;c.parents=[];}
 a.home=x.home=y.home='8,8';b.home='9,9';
 s.arrivalGroup={home:b.home,count:7};
 advanceGenerations(s);
 assert.equal(a.home,'8,8');assert.equal(b.home,'9,9','does not move into the home of the second married couple');
 delete s.arrivalGroup;
 a.districtJob=7;a.cargo={wood:3};const route=a.route;
 advanceGenerations(s);
 assert.equal(a.home,'8,8');assert.equal(a.districtJob,7);assert.deepEqual(a.cargo,{wood:3});assert.equal(a.route,route);
 delete a.districtJob;a.cargo={};
 advanceGenerations(s);
 assert.equal(a.home,b.home);assert.equal(x.home,y.home);assert.notEqual(a.home,x.home);
});

test('a child of a previous union stays with their resident parent through remarriage',async()=>{
 const {householdMovingFamily}=await import('../household-initiative.js');
 function remarried(){
  const s=createGame({start:'established'}),wife=s.citizens[1],husband=s.citizens[8],child=s.citizens[10];
  s.citizens=[wife,husband,child];s.population=3;s.happiness=60;
  wife.partner=husband.id;husband.partner=wife.id;
  assert.deepEqual(child.parents,[husband.id,9]);assert.equal(child.home,husband.home);
  return {s,wife,husband,child};
 }
 const {s,wife,husband,child}=remarried(),destination=wife.home;
 assert.deepEqual(householdMovingFamily(s,wife,husband).map(c=>c.id),[1,8,10]);
 assert.deepEqual(householdMovingFamily(s,husband,wife).map(c=>c.id),[8,1,10]);
 const elsewhere={...child,id:11,parents:[husband.id,9],home:'10,9'};s.citizens.push(elsewhere);
 assert.ok(!householdMovingFamily(s,wife,husband).includes(elsewhere),'a stepchild living in another household stays there');
 s.citizens.pop();
 husband.districtJob=5;husband.cargo={reed:1.25};const route=husband.route;
 advanceGenerations(s);
 assert.notEqual(wife.home,husband.home);assert.equal(child.home,husband.home);
 assert.equal(husband.districtJob,5);assert.deepEqual(husband.cargo,{reed:1.25});assert.equal(husband.route,route);
 delete husband.districtJob;husband.cargo={};
 advanceGenerations(s);
 assert.deepEqual(s.citizens.map(c=>c.home),[destination,destination,destination]);
 assert.deepEqual(child.parents,[8,9]);
 const busy=remarried();
 busy.s.buildings.push({type:'house',level:1,x:10,y:9});
 busy.husband.districtJob=5; // Empty hands on the way to the pickup.
 advanceGenerations(busy.s);
 assert.notEqual(busy.wife.home,busy.husband.home);
 assert.equal(busy.child.home,busy.husband.home);assert.equal(busy.husband.districtJob,5);
 const tight=remarried(),fathersHouse=tight.husband.home;
 tight.s.arrivalGroup={home:tight.wife.home,count:6}; // Only one incoming bed; father and child need two.
 advanceGenerations(tight.s);
 assert.ok(tight.s.citizens.every(c=>c.home===fathersHouse));
});
