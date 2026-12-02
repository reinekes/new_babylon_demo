import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../engine.js';
import {advanceGenerations,COURTYARD_BIRTH_FOOD} from '../demography.js';
import {buildingKey} from '../definitions.js';
import {river} from '../world.js';
import {networkFor} from '../workforce.js';

const leftHome='8,8',rightHome='20,8';

function riversideCity(){
 const s=createGame({start:'established'});
 s.demography.birthFoodRule=COURTYARD_BIRTH_FOOD;
 s.happiness=64;
 s.buildings.push({type:'house',x:20,y:8,level:1});
 return s;
}

function residentAt(c,home){
 const [x,y]=home.split(',').map(Number);
 Object.assign(c,{home,x,y,age:24,partner:null});
 return c;
}

function homeComponent(s,home){
 const network=networkFor(s);
 const port=network.ports.find(p=>buildingKey(p.building)===home);
 const component=network.components.get(port?.key);
 assert.notEqual(component,undefined);
 return component;
}

test('unconnected banks form local families when the first candidate lives across the river',()=>{
 const s=riversideCity();
 const [leftMan,rightWoman,rightMan,leftWoman]=s.citizens.slice(0,4)
  .map((c,i)=>residentAt(c,[leftHome,rightHome,rightHome,leftHome][i]));
 assert.notEqual(homeComponent(s,leftHome),homeComponent(s,rightHome));

 advanceGenerations(s);

 assert.equal(leftMan.partner,leftWoman.id);
 assert.equal(leftWoman.partner,leftMan.id);
 assert.equal(rightMan.partner,rightWoman.id);
 assert.equal(rightWoman.partner,rightMan.id);
});

test('residents without a local partner can meet after a bridge joins the banks',()=>{
 const s=riversideCity();
 const left=residentAt(s.citizens[0],leftHome);
 const right=residentAt(s.citizens[1],rightHome);

 advanceGenerations(s);
 assert.equal(left.partner,null);
 assert.equal(right.partner,null);

 s.buildings.push({type:'bridge',x:Math.round(river(8,s)),y:8,level:1});
 assert.equal(homeComponent(s,leftHome),homeComponent(s,rightHome));
 advanceGenerations(s);
 assert.equal(left.partner,right.id);
 assert.equal(right.partner,left.id);
});

test('a broken connection preserves an existing marriage and household identities',()=>{
 const s=riversideCity();
 const left=s.citizens[0],right=s.citizens[1];
 residentAt(left,leftHome);
 residentAt(right,rightHome);
 left.partner=right.id;
 right.partner=left.id;
 const households=s.citizens.map(c=>[c.id,c.home,c.partner]);
 assert.notEqual(homeComponent(s,leftHome),homeComponent(s,rightHome));

 advanceGenerations(s);

 assert.deepEqual(s.citizens.map(c=>[c.id,c.home,c.partner]),households);
});

function mixedCourt(){
 const s=createGame({start:'established'});
 s.happiness=64;
 // An established couple, their child and one unrelated adult share the first house.
 const [father,mother,neighbor,child]=s.citizens.slice(0,4);
 s.citizens=[father,mother,neighbor,child];
 s.population=s.citizens.length;
 for(const c of s.citizens){residentAt(c,leftHome);c.parents=[];}
 father.partner=mother.id;mother.partner=father.id;
 neighbor.age=51;child.age=9;child.parents=[father.id,mother.id];
 return {s,father,mother,neighbor,child,spare:s.buildings.find(b=>buildingKey(b)==='9,9')};
}

test('an unrelated lodger takes a spare home and the original family keeps its courtyard',()=>{
 const {s,father,mother,neighbor,child}=mixedCourt();
 const position=[neighbor.x,neighbor.y];
 advanceGenerations(s);
 assert.deepEqual([father.home,mother.home,child.home],[leftHome,leftHome,leftHome]);
 assert.equal(neighbor.home,'9,9');
 assert.deepEqual([neighbor.x,neighbor.y],position);
 assert.deepEqual(child.parents,[father.id,mother.id]);
 advanceGenerations(s);
 assert.equal(neighbor.home,'9,9');
});

test('a single parent moves with the dependent child after their delivery is complete',()=>{
 const {s,father,mother,neighbor,child}=mixedCourt();
 child.parents=[neighbor.id,113];
 neighbor.districtJob=47;neighbor.cargo={food:2};
 advanceGenerations(s);
 assert.equal(neighbor.home,leftHome);
 assert.deepEqual(neighbor.cargo,{food:2});
 delete neighbor.districtJob;neighbor.cargo={};
 advanceGenerations(s);
 assert.equal(neighbor.home,child.home);
 assert.notEqual(neighbor.home,father.home);
 assert.equal(father.home,mother.home);
 assert.deepEqual(child.parents,[neighbor.id,113]);
});

test('a single housemate waits for a connected habitable home with unreserved beds',()=>{
 const {s,neighbor,spare}=mixedCourt();
 spare.starterHut=true;s.arrivalGroup={home:buildingKey(spare),count:4};
 s.buildings.push({type:'house',x:20,y:8,level:1});
 assert.notEqual(homeComponent(s,leftHome),homeComponent(s,rightHome));
 advanceGenerations(s);
 assert.equal(neighbor.home,leftHome);
 delete s.arrivalGroup;spare.floodDamage=true;
 advanceGenerations(s);
 assert.equal(neighbor.home,leftHome);
 delete spare.floodDamage;
 advanceGenerations(s);
 assert.equal(neighbor.home,buildingKey(spare));
});

test('a widowed parent can stay with an adult child and their family',()=>{
 const {s,father,neighbor}=mixedCourt();
 father.parents=[neighbor.id,114];
 advanceGenerations(s);
 assert.equal(neighbor.home,leftHome);
});

test('unrelated adults sharing a home can split without displacing a child',()=>{
 const {s,father,mother,neighbor,child}=mixedCourt();
 s.citizens=[father,neighbor,child];s.population=3;father.partner=null;
 child.parents=[father.id,mother.id];neighbor.age=56;
 advanceGenerations(s);
 assert.equal(father.home,child.home);
 assert.notEqual(neighbor.home,child.home);
});

test('a single parent who lives with an older relative can move their household away from strangers',()=>{
 const {s,father,mother,neighbor,child}=mixedCourt();
 const elder={...neighbor,id:100,age:56,parents:[],cargo:{},buildCargo:{}};
 neighbor.parents=[elder.id,117];child.parents=[neighbor.id,113];
 s.citizens.push(elder);s.population++;
 advanceGenerations(s);
 assert.equal(neighbor.home,child.home);
 assert.equal(elder.home,child.home);
 assert.equal(father.home,mother.home);
 assert.notEqual(father.home,child.home);
});
