import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../engine.js';
import {strictScenario} from '../scenario-profiles.js';
import {clayPolicy,workshopClay} from '../clay-policy.js';
import {availableExtractionSources} from '../extraction-stock.js';
import {takeClay,clayRemaining} from '../clay-stock.js';
import {initializeArtisans} from '../artisan.js';
import {syncDistrictJobs} from '../district-logistics.js';
import {takeStock} from '../inventory.js';

function setup(){
 const s=createGame({start:'established',mode:'mature',scenario:strictScenario()});
 s.calendarDaysPerMonth=1;
 const pit=s.buildings.find(b=>b.type==='clay');
 const [d]=availableExtractionSources(s,pit);
 takeClay(s,d.x,d.y,clayRemaining(s,d.x,d.y)-61);
 assert.equal(clayPolicy(s),null);
 takeClay(s,d.x,d.y,1);
 return {s,pit,d};
}

test('the last sixty units trigger a replacement reserve until construction',()=>{
 const {s,d}=setup();
 assert.equal(clayPolicy(s).remaining,60);
 assert.equal(workshopClay(s),s.resources.clay-10);
 takeClay(s,d.x,d.y,60);
 assert.equal(clayPolicy(s).remaining,0);
 s.buildings.push({type:'clay',construction:{kind:'new'}});
 assert.equal(clayPolicy(s),null);
 assert.equal(workshopClay(s),s.resources.clay);
});

test('blunt sickles trigger one direct load while ten clay stay available for the next pit',()=>{
 const {s,pit}=setup();
 s.buildings.find(b=>b.type==='field').sickle={edge:0,pottery:0};
 s.buildings.push({type:'pottery',x:10,y:9,level:1});
 initializeArtisans(s);
 takeStock(s,'9,8','clay',s.resources.clay-10);
 assert.equal(s.resources.clay,10);
 pit.workshopStock.output.clay=6;
 syncDistrictJobs(s);
 s.simTime++;
 syncDistrictJobs(s);
 const loads=s.district.jobs.filter(q=>q.resource==='clay'&&q.target==='10,9');
 assert.deepEqual(loads.map(q=>[q.source,q.remaining]),[['7,7',4]]);
 assert.equal(s.resources.clay,10);
 assert.equal(pit.workshopStock.output.clay,6);
});

test('no reserve is held once all clay on the map is exhausted',()=>{
 const {s}=setup();
 for(const d of s.world.deposits)if(d.kind==='clay')takeClay(s,d.x,d.y,1e6);
 assert.equal(clayPolicy(s).remaining,0);
 assert.equal(workshopClay(s),s.resources.clay);
});
