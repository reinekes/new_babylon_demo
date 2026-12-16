import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,advanceTime,encode,decode} from '../engine.js';
import {strictScenario} from '../scenario-profiles.js';
import {enableCareerRules,innateProfession,inspirationCost} from '../professions.js';
import {trainMentor,mentorDecision,validMentor} from '../temple-mentor.js';
import {visibleCitizens} from '../workforce.js';

function setup(){
 const s=createGame({start:'established',scenario:strictScenario(),seed:137});
 enableCareerRules(s);
 const b=s.buildings.find(b=>b.type==='shrine');
 Object.assign(s.citizens[4],{calling:'priest',role:'production'});
 assert.equal(trainMentor(s,b).ok,false);
 b.level=2;
 assert.ok(trainMentor(s,b).ok);
 assert.equal(trainMentor(s,b).ok,false);
 return s;
}
function until(s,stage){
 for(let i=0;i<350&&s.mentor?.stage!==stage;i++)advanceTime(s,.1);
 assert.equal(s.mentor?.stage,stage);
 return s;
}
test('training and escort retain real residents across saves',()=>{
 let s=setup();
 for(const stage of ['training','meet','escort','ready']){
  until(s,stage);
  const saved=encode(s);
  s=decode(saved);
  assert.ok(s,stage);
  assert.equal(encode(s),saved);
  if(stage==='escort')assert.equal(visibleCitizens(s).filter(c=>c.phase==='templeVisit').length,2);
 }
 const {candidate,profession}=s.mentor;
 const person=s.citizens.find(c=>c.id===candidate);
 assert.equal(innateProfession(s,person),profession);
 const faith=s.resources.faith,cost=inspirationCost(s,person);
 assert.ok(mentorDecision(s,candidate,'later').ok);
 assert.equal(s.resources.faith,faith);
 s=decode(encode(s));
 assert.ok(s.mentor.later);
 assert.ok(mentorDecision(s,candidate,'inspire').ok);
 assert.equal(mentorDecision(s,candidate,'inspire').ok,false);
 assert.equal(s.resources.faith,faith-cost);
 advanceTime(s,.1);
 assert.ok(s.citizens.every(c=>c.phase!=='templeVisit'));
});
test('refusal costs nothing and excludes a repeat invitation',()=>{
 const s=until(setup(),'ready'),id=s.mentor.candidate,faith=s.resources.faith;
 assert.ok(mentorDecision(s,id,'decline').ok);
 assert.equal(s.resources.faith,faith);
 advanceTime(s,.1);
 assert.ok(s.mentor.declined.includes(id));
 assert.ok(decode(encode(s)));
});
test('insufficient faith and stale or forged decisions do not spend faith',()=>{
 const s=until(setup(),'ready'),id=s.mentor.candidate;
 assert.equal(mentorDecision(s,id+1,'inspire').ok,false);
 s.resources.faith=0;
 assert.equal(mentorDecision(s,id,'inspire').ok,false);
 assert.equal(s.mentor.stage,'ready');
 s.mentor.profession='bogus';
 assert.equal(validMentor(s),false);
 assert.equal(decode(encode(s)),null);
});
test('a stopped visit releases both walkers',()=>{
 const s=until(setup(),'escort');
 s.mentor.stop=true;
 advanceTime(s,.1);
 assert.equal(s.mentor,undefined);
 assert.ok(s.citizens.every(c=>c.phase!=='templeVisit'));
});
test('a meal takes precedence over a meeting and no faith is withdrawn',async()=>{
 const s=until(setup(),'meet'),faith=s.resources.faith;
 const {advanceMentor}=await import('../temple-mentor.js');
 s.simTime=31;
 const ctx={buildings:new Map([['9,8',s.buildings.find(b=>b.type==='shrine')]])};
 advanceMentor(s,.1,ctx,()=>false,(_,c,key,phase)=>{assert.equal(key,c.home);c.phase=phase;});
 assert.equal(s.mentor.stage,'search');
 assert.ok(s.citizens.every(c=>c.phase!=='templeVisit'));
 assert.equal(s.resources.faith,faith);
});
test('a laden priest keeps the current trip and cargo before training',async()=>{
 const s=setup(),p=s.citizens[4];
 const {advanceMentor}=await import('../temple-mentor.js');
 const ctx={buildings:new Map([['9,8',s.buildings.find(b=>b.type==='shrine')]])};
 p.phase='toWork';p.cargo={food:2};
 const before=JSON.stringify(p);
 advanceMentor(s,.1,ctx,()=>false,()=>assert.fail('rerouted loaded priest'));
 assert.equal(JSON.stringify(p),before);
 assert.equal(s.mentor.training,4);
});
