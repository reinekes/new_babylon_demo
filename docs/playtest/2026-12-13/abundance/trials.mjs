import fs from 'node:fs';
import * as E from '../../../../engine.js';
import * as M from '../../../../management.js';
import {setCopperProduct} from '../../../../artisan.js';
import {requestTransfer,cancelTransfer,createDistrictPass} from '../../../../district-logistics.js';
import {trade} from '../../../../trading.js';
import {workTool} from '../../../../axe-kit.js';
import {totalFood} from '../../../../households.js';
const raw=fs.readFileSync(new URL('./year-16.json',import.meta.url),'utf8');
import assert from 'node:assert/strict';
for(const tools of [false,true])for(const inspiration of [false,true]){
const s=E.decode(raw),key=b=>b.x+','+b.y;
let copper=0;

const delivered=()=>s.buildings.reduce((n,b)=>n+(b.pantryDelivered||0),0),initial=delivered();
const start=s.tick,meals=new Map(s.citizens.map(c=>[c.id,c.mealEvaluated]));
let active=new Set(),paid=0,wear=0,missed=0,boost=0,frames=0,days=0,workerSeconds=0;
while(s.tick<start+12&&!s.lost&&frames<2000){
 const i=frames++;
 if(s.event&&!E.resolveEvent(s,'accept').ok)E.resolveEvent(s,'skip');
 if(i%10===0){
 let smith=s.buildings.find(b=>b.type==='coppersmith');
 if(!smith)outer:for(let r=1;r<10;r++)for(let x=31-r;x<=31+r;x++)for(let y=30-r;y<=30+r;y++)if(!E.canPlace(s,'coppersmith',x,y)&&E.build(s,'coppersmith',x,y).ok)break outer;
 if(tools&&copper<4&&trade(s,'copper','buy',2).ok)copper+=2;
 if(smith&&!smith.construction){
 const clay=s.buildings.find(b=>b.type==='clay'&&!b.construction);
 if(clay&&smith.workshopStock.output.chisel>=1){
 const pass=createDistrictPass(s);
 for(const q of s.district.jobs)if(q.resource==='chisel'&&q.source===key(smith)&&q.automatic&&q.remaining&&!pass.owners.has(q.id)&&!q.targetKind)cancelTransfer(s,q.id);
 requestTransfer(s,key(smith),key(clay),'chisel',1,{targetKind:'input'});
 }
 if(smith.toolProduct!=='chisel')setCopperProduct(s,smith,'chisel');
 if(!s.citizens.some(c=>c.workplace===key(smith)))for(let c of s.citizens.filter(c=>c.role==='production'&&!c.selfCalling))if(M.assignWorkplace(s,c.id,key(smith)).ok)break;
 }

 }
 if(inspiration&&!s.buffs.inspiration&&E.miracle(s,'inspiration').ok)paid++;
 if(!s.buffs.haste)E.miracle(s,'haste');
 if(s.buffs.inspiration)boost++;
 const kits=s.buildings.filter(b=>workTool(b)?.edge>0);
 for(const b of kits)active.add(b.type);
 const edges=kits.map(b=>workTool(b).edge),time=s.simTime,workers=s.citizens.filter(c=>c.phase==='working').length;
 E.advanceFrame(s,.1,25);
 workerSeconds+=workers*(s.simTime-time);
 for(const c of s.citizens){
 if(meals.has(c.id)&&c.mealEvaluated>meals.get(c.id)){days++;if(c.missedMeals>0)missed++}
 meals.set(c.id,c.mealEvaluated);
 }
 kits.forEach((b,i)=>wear+=Math.max(0,edges[i]-workTool(b).edge));
}
const production={food:0,clay:0,reed:0,chisel:0};
for(const b of s.buildings)for(const r of b.productionAnnual?.rows||[])if(r.year>=16)for(const k in production)production[k]+=r.resources[k]||0;
const save=E.encode(s);fs.writeFileSync('/private/tmp/abundance-'+tools+'-'+inspiration+'.json',save);assert.equal(E.encode(E.decode(save)),save);
console.log(JSON.stringify({tools,inspiration,paid,copper,frames,boost,wear,active:[...active],ticks:s.tick-start,pop:s.population,deaths:s.deaths,natural:s.demography.naturalDeaths,missed,days,workerSeconds,food:totalFood(s),delivered:delivered()-initial,production}));
}
