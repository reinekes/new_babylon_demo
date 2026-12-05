import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../engine.js';
import {advanceGenerations} from '../demography.js';
import {startFuneral,validateFuneral} from '../funerals.js';

function city(family=true){
 const s=createGame({start:'established'});s.happiness=64;
 s.buildings.push({type:'house',x:10,y:9,level:1});
 const relative=s.citizens.find(c=>c.id===8);
 assert.equal(startFuneral(s,[{id:999,name:'Родственник',x:relative.x,y:relative.y,partner:relative.id}],{family}),true);
 assert.ok(s.funeral.actors.length);
 return s;
}

test('an unrelated couple moves into a completed vacant home during a family rite',()=>{
 const s=city(),couple=s.citizens.filter(c=>c.id===0||c.id===1),resources=structuredClone(s.resources);
 const ids=s.citizens.map(c=>c.id),cargo=s.citizens.map(c=>[c.id,structuredClone(c.cargo),structuredClone(c.buildCargo)]);
 const actors=s.funeral.actors.map(a=>[a.id,s.citizens.find(c=>c.id===a.id).home]);
 advanceGenerations(s);
 assert.deepEqual(couple.map(c=>c.home),['10,9','10,9']);
 assert.ok(couple.every(c=>c.rehousing));
 assert.deepEqual(s.citizens.map(c=>c.id),ids);assert.deepEqual(s.resources,resources);
 assert.deepEqual(s.citizens.map(c=>[c.id,c.cargo,c.buildCargo]),cargo);
 assert.deepEqual(s.funeral.actors.map(a=>[a.id,s.citizens.find(c=>c.id===a.id).home]),actors);
 assert.equal(validateFuneral(s),true);
});

test('an actor household and its split partner wait until their family rite ends',()=>{
 const s=city(),actor=s.citizens.find(c=>c.id===8),partner=s.citizens.find(c=>c.id===actor.partner);
 partner.home='8,8';
 const actorHome=actor.home,partnerHome=partner.home,rite=structuredClone(s.funeral);
 advanceGenerations(s);
 assert.equal(actor.home,actorHome);assert.equal(partner.home,partnerHome);
 assert.deepEqual(s.funeral,rite);
});

test('a citywide funeral still suspends household relocation',()=>{
 const s=city(false),homes=s.citizens.map(c=>[c.id,c.home]);
 advanceGenerations(s);
 assert.deepEqual(s.citizens.map(c=>[c.id,c.home]),homes);
});

test('an unrelated older lodger can leave a crowded courtyard during the rite',()=>{
 const s=city(),lodger=s.citizens.find(c=>c.id===2),actor=s.citizens.find(c=>c.id===8);
 s.citizens=s.citizens.filter(c=>[0,1,2,8].includes(c.id));s.population=4;
 lodger.partner=null;lodger.age=51;actor.partner=null;actor.age=60;
 s.funeral=null;assert.equal(startFuneral(s,[{id:999,name:'Родственник',x:actor.x,y:actor.y,partner:actor.id}],{family:true}),true);
 advanceGenerations(s);
 assert.equal(lodger.home,'10,9');
 assert.equal(actor.home,'9,9');
 assert.equal(s.citizens.find(c=>c.id===0).home,'8,8');
 assert.equal(s.citizens.find(c=>c.id===1).home,'8,8');
 assert.equal(validateFuneral(s),true);
});
