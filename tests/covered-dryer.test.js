import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,advanceTime,encode,decode,orderDryer} from '../engine.js';
import {strictScenario} from '../scenario-profiles.js';
import {syncCitizens} from '../workforce.js';
import {cancelConstruction} from '../management.js';
import {advanceArtisans,initializeArtisans,potteryDryingRate} from '../artisan.js';
import {weatherAt} from '../environment.js';
import {productionReport} from '../production-map.js';

function setup(){
 const s=createGame({start:'established',scenario:strictScenario()});
 const b={type:'pottery',x:10,y:9,level:1};
 s.buildings.push(b);initializeArtisans(s);syncCitizens(s);
 return {s,b};
}

test('paid shelter survives construction, completion and reload without changing the level',()=>{
 const {s,b}=setup();
 const wood=s.resources.wood,reed=s.resources.reed;
 assert.ok(orderDryer(s,b).ok);
 assert.equal(s.resources.wood,wood-4);
 assert.equal(s.resources.reed,reed-8);
 assert.equal(b.coveredDryer,undefined);
 assert.ok(!orderDryer(s,b).ok);
 const saved=encode(s),city=decode(saved);
 assert.ok(city);assert.equal(encode(city),saved);
 const yard=city.buildings.find(a=>a.type==='pottery');
 for(let i=0;i<1500&&yard.construction;i++)advanceTime(city,.25);
 assert.equal(yard.coveredDryer,true);
 assert.equal(yard.level,1);
 assert.ok(!orderDryer(city,yard).ok);
 const completed=encode(city);assert.equal(encode(decode(completed)),completed);
});

test('cancellation restores material and invalid shelter states are rejected',()=>{
 const {s,b}=setup(),before={...s.resources};
 assert.ok(orderDryer(s,b).ok);
 b.coveredDryer=true;assert.equal(decode(encode(s)),null);delete b.coveredDryer;
 assert.ok(cancelConstruction(s,b.x,b.y).ok);
 assert.deepEqual(s.resources,before);
 assert.ok(s.buildings.includes(b));
 s.buildings[0].coveredDryer=true;
 assert.equal(decode(encode(s)),null);
});

test('rain only pauses open yards and the covered cycle retains its firing and cooling times',()=>{
 const {s,b}=setup();
 for(let i=0;i<5000&&weatherAt(s).type!=='rain';i++)s.simTime+=10;
 assert.equal(weatherAt(s).type,'rain');
 b.artisan.stage='drying';advanceArtisans(s,12);
 assert.equal(b.artisan.elapsed,0);
 b.coveredDryer=true;
 advanceArtisans(s,12);
 assert.equal(b.artisan.elapsed,6);
 assert.equal(productionReport(s,0)[1].rows[0].active,true);
 advanceArtisans(s,12);assert.equal(b.artisan.stage,'firing');
 advanceArtisans(s,12);assert.equal(b.artisan.stage,'cooling');
 advanceArtisans(s,6);assert.equal(b.artisan.ready,2);
 for(const weather of ['cloudy','sunny','wind'])assert.equal(potteryDryingRate(b,weather),potteryDryingRate({},weather));
});
