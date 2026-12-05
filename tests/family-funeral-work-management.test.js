import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,advanceTime,encode,decode} from '../engine.js';
import {startFuneral,validateFuneral} from '../funerals.js';
import {setCitizenRole,assignWorkplace,assignGuard,inspirationReason,callHarvestWorkers,canDemolish} from '../management.js';
import {buildingKey} from '../definitions.js';
import {strictScenario} from '../scenario-profiles.js';

function city(family=true){
 const s=createGame({start:'established',mode:'mature',scenario:strictScenario()}),relative=s.citizens.find(c=>c.age>=16);
 s.event=null;
 assert.equal(startFuneral(s,[{id:999,name:'Родственник',x:relative.x,y:relative.y,partner:relative.id}],{family}),true);
 assert.ok(s.funeral.actors.length);
 const actor=s.citizens.find(c=>c.id===s.funeral.actors[0].id),outside=s.citizens.find(c=>c.age>=16&&!s.funeral.actors.some(a=>a.id===c.id));
 return {s,actor,outside};
}

test('a family rite permits an outside worker to change duty and physically reach work',()=>{
 const {s,outside}=city(),resources=structuredClone(s.resources),field=s.buildings.find(b=>b.type==='field');
 assert.ok(outside);
 assert.equal(setCitizenRole(s,outside.id,'production').ok,true);
 assert.equal(assignWorkplace(s,outside.id,buildingKey(field)).ok,true);
 assert.equal(outside.workplace,buildingKey(field));
 assert.deepEqual(s.resources,resources);
 let working=false;
 for(let i=0;i<1200&&!working;i++){s.event=null;advanceTime(s,.1);working=outside.work===buildingKey(field)&&outside.phase==='working';}
 assert.ok(working,'the uninvolved worker walks to the assigned field');
 assert.ok(decode(encode(s)));
});

test('family mourners retain their rite while safe outside commands and a harvest call remain available',()=>{
 const {s,actor,outside}=city(),before=encode(s),actorBefore=structuredClone(actor);
 assert.equal(setCitizenRole(s,actor.id,'carrier').ok,false);
 assert.equal(assignWorkplace(s,actor.id,null).ok,false);
 assert.equal(assignGuard(s,actor.id,null).ok,false);
 assert.ok(inspirationReason(s,actor.id,'builder'));
 assert.equal(encode(s),before);
 const field=s.buildings.find(b=>b.type==='field');s.season=2;
 Object.assign(field.crop,{sown:true,sownYear:s.year,potential:40,remaining:40,harvested:0,sheaves:10,threshed:0,spoiled:0});
 assert.equal(inspirationReason(s,outside.id,'builder'),'');
 assert.equal(assignGuard(s,outside.id,null).ok,true);
 assert.equal(callHarvestWorkers(s).ok,true);
 assert.deepEqual(actor,actorBefore);
 assert.equal(validateFuneral(s),true);
 assert.ok(canDemolish(s,field),'demolition remains protected during family rites');
});

test('a citywide funeral still blocks workforce commands for everybody',()=>{
 const {s,actor}=city(false),before=encode(s);
 assert.equal(setCitizenRole(s,actor.id,'production').ok,false);
 assert.equal(assignWorkplace(s,actor.id,null).ok,false);
 assert.equal(assignGuard(s,actor.id,null).ok,false);
 assert.ok(inspirationReason(s,actor.id,'builder'));
 assert.equal(callHarvestWorkers(s).ok,false);
 assert.equal(encode(s),before);
});
