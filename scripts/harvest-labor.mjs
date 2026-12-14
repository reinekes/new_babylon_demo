import fs from 'node:fs';
import assert from 'node:assert/strict';
import {decode,encode,advanceFrame} from '../engine.js';
import {fieldCalendar} from '../crop-calendar.js';
import {buildingKey} from '../definitions.js';
import {isWorkday} from '../workforce.js';

const s=decode(fs.readFileSync(process.argv[2],'utf8'));
assert.equal(s.calendarDaysPerMonth,1);
const fields=s.buildings.filter(b=>b.type==='field');
const seasons={};
for(let step=0;step<3000;step++){
 const eligible=fields.filter(b=>fieldCalendar(s,b).harvest===s.season);
 const lastDay=s.seasonElapsed>=30;
 const r=seasons[s.year]??={samples:0,unassigned:0,phases:{},cut:0,threshed:0,repairs:0,lost:0};
 const snapshot=eligible.filter(b=>b.crop.remaining>1e-8).map(b=>[b,b.crop.harvested,b.crop.threshed,b.crop.spoiled,b.sickle?.edge]);
 if(lastDay&&isWorkday(s.simTime)){
  const crew=new Map(snapshot.map(([b])=>[buildingKey(b),[]]));
  for(const c of s.citizens)crew.get(c.work)?.push(c);
  for(const workers of crew.values()){
   r.samples++;
   if(!workers.length)r.unassigned++;
   for(const c of workers)r.phases[c.phase]=(r.phases[c.phase]||0)+1;
  }
 }
 advanceFrame(s,.1,4);
 if(lastDay)for(const [b,h,t,l,e] of snapshot){
  r.cut+=Math.max(0,b.crop.harvested-h);
  r.threshed+=b.crop.threshed-t;
  r.lost+=Math.max(0,b.crop.spoiled-l);
  if(b.sickle?.edge>e)r.repairs++;
 }
}
assert.equal(s.deaths,s.demography.naturalDeaths);
assert.equal(encode(decode(encode(s))),encode(s));
console.log(JSON.stringify(seasons,null,2));
