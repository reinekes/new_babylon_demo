import test from 'node:test';
import assert from 'node:assert/strict';
import {supplyCells,cargoTrip} from '../supply-atlas.js';

const house=(x,changes={})=>({x,y:2,key:x+',2',residents:[{age:26,thirst:0},{age:9,thirst:0}],food:1,need:1,hungry:0,...changes});
const homes=[house(1),house(3,{food:.75}),house(5,{hungry:1})];
const sites=new Map([['1,2',{water:1.5}],['3,2',{water:1.49}]]);
const wards=[{focus:'1,1',homes:['1,2','3,2']},{focus:'5,1',homes:['5,2']}];

test('food, water and genuine distress have independent levels without modifying residents',()=>{
 const input=structuredClone(homes);
 input[2].residents[1].thirst=30;
 const original=structuredClone(input);
 const cells=supplyCells(wards,input,sites);
 assert.deepEqual(cells.map(c=>[c.food,c.water]),[[0,0],[1,1],[2,2]]);
 assert.deepEqual(input,original);
 assert.deepEqual(supplyCells([],[],sites),[]);
});

test('nearby households meet at the bisector and only different districts have an internal border',()=>{
 const [a,b,c]=supplyCells(wards,homes,sites);
 const edge=(cell,x)=>cell.border[cell.points.findIndex((p,i)=>Math.abs(p.x-x)<1e-8&&Math.abs(cell.points[(i+1)%cell.points.length].x-x)<1e-8)];
 assert.equal(Math.max(...a.points.map(p=>p.x)),2);
 assert.equal(Math.min(...b.points.map(p=>p.x)),2);
 assert.equal(edge(a,2),false);
 assert.equal(edge(b,2),false);
 assert.equal(edge(b,4),true);
 assert.equal(edge(c,4),true);
 assert.ok(Math.max(...c.points.map(p=>p.x))<7);
});

test('loaded trips use current waypoints and omit empty, outbound and unrelated carriers',()=>{
 const route=[{x:3,y:1},{x:4,y:1},{x:4,y:2}];
 const w={route,phase:'deliver',index:2,load:2,target:'4,2'};
 assert.deepEqual(cargoTrip({waterTrip:w}),{kind:'water',route,index:2,target:'4,2'});
 assert.equal(cargoTrip({waterTrip:{...w,load:0}}),undefined);
 assert.equal(cargoTrip({waterTrip:{...w,phase:'source'}}),undefined);
 const c={route,routeIndex:1,store:'4,2',phase:'toDistrictStore',cargo:{milk:1}};
 assert.deepEqual(cargoTrip(c),{kind:'food',route,index:1,target:'4,2'});
 assert.equal(cargoTrip({...c,cargo:{clay:2}}),undefined);
 assert.equal(cargoTrip({...c,phase:'toDistrictSupply'}),undefined);
 assert.equal(cargoTrip({...c,phase:'toPantryHome',home:'3,2',pantryTarget:'4,2',pantryFood:1}).target,'4,2');
});
