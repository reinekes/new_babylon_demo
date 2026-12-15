import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../engine.js';
import {cityDiagnostics,workplaceInsight} from '../city-diagnostics.js';
import {cityToolsHTML,renderCityTools} from '../ui-city-tools.js';
import {issueLayers,kinCard,workplaceCard} from '../ui-city-ledger.js';
import {buildingKey} from '../definitions.js';

test('city ledger and inspector agree without writing the save',()=>{
 const s=createGame({start:'established'});
 s.buildings.push({type:'pottery',x:6,y:8,level:1});
 const before=JSON.stringify(s),model=cityDiagnostics(s);
 for(const w of model.workshops){
  const b=s.buildings.find(b=>buildingKey(b)===w.key);
  if(b.construction)continue;
  const info=workplaceInsight(s,b);
  assert.deepEqual(info.why,w.reason);
  assert.equal(info.assigned,w.assigned.length);
  assert.equal(info.working,w.working);
  assert.ok(workplaceCard(s,b,w.inventory,x=>x).includes(w.reason.label));
 }
 const html=cityToolsHTML(s,{tab:'ledger',language:'en'});
 assert.match(html,/Problem map/);
 assert.doesNotMatch(html,/undefined|NaN|Infinity/);
 assert.match(kinCard(s,s.citizens[0],x=>x),/data-kin-memory/);
 assert.equal(JSON.stringify(s),before);
});

test('water in transit covers demand unless a resident is thirsty',()=>{
 const s={citizens:[{home:'a',thirst:0}]};
 const model={homes:[{key:'a',population:1,water:1,waterInTransit:1,waterDemand:2}],workshops:[]};
 assert.equal(issueLayers(s,model).water.length,0);
 s.citizens[0].thirst=35;
 assert.equal(issueLayers(s,model).water.length,1);
});

test('the selected map layer follows a household visit',()=>{
 const root={innerHTML:'',handlers:{},contains:()=>true,addEventListener(k,f){this.handlers[k]=f;}};
 let args;
 renderCityTools(root,createGame({start:'established'}),{tab:'ledger',onDistrictBuilding:(...a)=>args=a});
 const click=dataset=>root.handlers.click({target:{closest:()=>({dataset})}});
 click({ledgerLayer:'water'});
 assert.match(root.innerHTML,/class="city-ledger" data-layer="water"/);
 click({ledgerSite:'1,2',layer:'water'});
 assert.deepEqual(args,['1,2','water','ledger:water']);
});

test('an exhausted clay pit needs a new deposit, not another worker',()=>{
 const s=createGame({start:'established'});
 s.scenario={...s.scenario,history:'sumer-iii-v1'};
 const b={type:'clay',x:6,y:8,level:1};
 s.buildings.push(b);
 s.clayPits={'6,8':0};
 const model=cityDiagnostics(s),layers=issueLayers(s,model);
 assert.equal(workplaceInsight(s,b).why.code,'depleted');
 assert.ok(layers.blocked.some(w=>w.key===buildingKey(b)));
 assert.ok(!layers.labor.some(w=>w.key===buildingKey(b)));
});
