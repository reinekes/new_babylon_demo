import test from 'node:test';
import assert from 'node:assert/strict';
import {chainFields,exampleField,grainChain} from '../grain-chain.js';

const lot=(amount,field='2,3')=>({amount,field,end:amount});
function fixture(){
 const field={type:'field',x:2,y:3,crop:{sheaves:8,remaining:12,threshed:120},workshopStock:{output:{food:6}}};
 const other={type:'field',x:8,y:4};
 const store={type:'granary',x:3,y:3,stock:{food:30},grainStock:[lot(3),lot(4,'8,4'),lot(2)]};
 const home={type:'house',x:4,y:3,pantry:7,grainPantry:[lot(2)],grainDinner:{day:1,fields:[lot(1)]}};
 const carrier={id:1,phase:'toDistrictStore',store:'3,3',cargo:{food:8},grainCargo:[lot(5)],districtJob:2};
 const neighbor={id:2,phase:'toPantryHome',home:'4,3',pantryOrigin:'3,3',pantryFood:3,grainPantry:[lot(2)]};
 return {simTime:110,season:2,buildings:[field,other,store,home],citizens:[carrier,neighbor],district:{jobs:[{id:2,source:'2,3',target:'3,3'}]}};
}
test('separates standing crops, sheaves, ready grain, mixed batches and dinner without changing the city',()=>{
 const s=fixture(),before=structuredClone(s),fields=chainFields(s);
 assert.equal(fields.length,2);
 const m=grainChain(s,exampleField(s,fields));
 assert.deepEqual([m.key,m.standing,m.sheaves,m.output],['2,3',12,8,6]);
 assert.deepEqual(m.stores.map(r=>r.amount),[5]);
 assert.deepEqual(m.homes.map(r=>r.amount),[2]);
 assert.deepEqual(m.meals.map(r=>r.amount),[1]);
 assert.deepEqual(m.trips.map(r=>[r.amount,r.source,r.target]),[[5,'2,3','3,3'],[2,'3,3','4,3']]);
 assert.equal(grainChain(s,fields[1]).stores[0].amount,4);
 assert.deepEqual(s,before);
});
test('unlabelled stores are not assigned to a field and old dinner evidence expires',()=>{
 const s=fixture();s.simTime=150;delete s.buildings[2].grainStock;
 const m=grainChain(s,s.buildings[0]);
 assert.deepEqual(m.meals,[]);assert.deepEqual(m.stores,[]);
 assert.equal(exampleField(s,[]),null);
});
test('zero room and full output stay distinct from unthreshed sheaves',()=>{
 const s=fixture();s.buildings[0].workshopStock.output.food=24;
 const m=grainChain(s,s.buildings[0]);
 assert.equal(m.room,0);assert.equal(m.output,24);assert.equal(m.sheaves,8);
});
