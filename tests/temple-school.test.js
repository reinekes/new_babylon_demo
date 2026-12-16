import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,advanceTime,encode,decode} from '../engine.js';
import {enableCareerRules,innateProfession} from '../professions.js';
import {strictScenario} from '../scenario-profiles.js';
import {toggleSchool} from '../temple-school.js';
import {workRate} from '../wellbeing.js';
import {visibleCitizens} from '../workforce.js';

function setup(){
 const s=createGame({start:'established',scenario:strictScenario(),seed:25});
 enableCareerRules(s);
 s.buildings.find(b=>b.type==='shrine').level=2;
 Object.assign(s.citizens[4],{calling:'priest',role:'production'});
 Object.assign(s.citizens[7],{calling:'farmer',role:'production',workplace:'12,8',work:'12,8'});
 assert.equal(innateProfession(s,s.citizens[11]),'farmer');
 assert.equal(toggleSchool(s).ok,false);
 s.mentor={priest:4,temple:'9,8',stage:'search',training:0,declined:[],next:100};
 assert.ok(toggleSchool(s).ok);
 advanceTime(s,.1);
 assert.equal(s.templeLesson?.pupil,11);
 return s;
}
function roundTrip(s){
 const raw=encode(s),copy=decode(raw);
 assert.ok(copy);
 assert.equal(encode(copy),raw);
 return copy;
}
test('a young pupil walks to a real master and retains one lesson through saves',()=>{
 let s=roundTrip(setup());
 assert.equal(s.templeLesson.teacher,7);
 for(let i=0;i<250&&!s.templeLesson?.progress;i++)advanceTime(s,.1);
 assert.ok(s.templeLesson?.progress);
 assert.equal(visibleCitizens(s).filter(c=>c.lessonPeer!=null).length,2);
 s=roundTrip(s);
 advanceTime(s,4);
 const c=s.citizens.find(a=>a.id===11);
 assert.equal(c.apprenticeship?.teacher,7);
 assert.equal(c.apprenticeship.craft,'farmer');
 assert.equal(c.calling,undefined);
 assert.equal(s.mentor.graduate,11);
 assert.equal(s.templeLesson,undefined);
 roundTrip(s);
});
test('school bonus applies once to adult production only and multiplies existing inspiration',()=>{
 const s=setup(),c=s.citizens[11],trained={...c,apprenticeship:{craft:'farmer',teacher:7,at:0}};
 assert.equal(workRate(trained,'field',null,s),workRate(c,'field',null,s));
 const adult={...trained,age:18,calling:'farmer',role:'production'},base={...adult,apprenticeship:undefined};
 assert.ok(Math.abs(workRate(adult,'field',null,s)/workRate(base,'field',null,s)-1.1)<1e-10);
 assert.equal(workRate(adult,'field'),workRate(base,'field'));
 assert.equal(workRate(adult,'clay',null,s),workRate(base,'clay',null,s));
});
test('closing the school frees both residents and never awards an unfinished lesson',()=>{
 const s=setup();
 toggleSchool(s);advanceTime(s,.1);
 assert.equal(s.templeLesson,undefined);
 assert.equal(s.citizens[11].apprenticeship,undefined);
 assert.ok(!s.citizens.some(c=>c.phase==='templeLesson'));
});
test('a fabricated aptitude or self-taught award fails save validation',()=>{
 const s=setup();
 s.templeLesson.craft='potter';
 assert.equal(decode(encode(s)),null);
 s.templeLesson.craft='farmer';
 advanceTime(s,18);
 const c=s.citizens.find(a=>a.id===11);
 assert.ok(c.apprenticeship);
 c.apprenticeship.teacher=c.id;
 assert.equal(decode(encode(s)),null);
});
