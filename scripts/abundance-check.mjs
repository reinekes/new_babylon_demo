import {decode,encode,advanceFrame} from '../engine.js';
import {outputRoom} from '../building-inventory.js';
import {metrics} from './abundance-metrics.js';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const raw=fs.readFileSync(process.argv[2],'utf8'),s=decode(raw);
assert.ok(encode(s)===raw);
const yardCount=Number(process.env.YARDS||0);
const shifts=[];
if(yardCount){
 const {openYards}=await import('./yard-orders.mjs');
 const orders=openYards(s,yardCount,[false,true,'near','ready'][Number(process.env.LOCAL_YARDS||0)]);
 console.log(JSON.stringify({orders}));
 for(const {key,worker} of orders)shifts.push({key,worker,water:0,walk:0,work:0,other:0,absent:0});
 assert.equal(encode(decode(encode(s))),encode(s));
}
if(process.env.WATER_AID==='1'){
 const {setNeighborWaterAid}=await import('../management.js');
 assert.ok(setNeighborWaterAid(s,true).ok);
 assert.equal(decode(encode(s)).neighborWaterAid,true);
}
const reserve=process.env.FILL_WATER==='1',stations=s.buildings.filter(b=>b.type==='waterpoint');
if(reserve){
 const {setWaterReserveFilling}=await import('../management.js');
 assert.ok(setWaterReserveFilling(s,true).ok);
 assert.equal(decode(encode(s)).fillWaterReserves,true);
}
const previous=stations.map(b=>b.waterReserve||0);
let filled=0,drawn=0;
let repairs=0,steps=0,thirstSum=0,extreme=0,missedPeak=0;
const fields=s.buildings.filter(b=>b.sickle);
const first=metrics(s);
const diagnostics=process.argv[4];
const years=[];
// Count resident-steps and field-steps, not unique people or fields.
// Sample after each advance to match the aggregate severe thirst counter.
function observe(step,before){
 const y=Math.floor((step-1)/3000);
 const year=years[y]??={severe:{},fields:{},water:{}};
 const trips=new Map(),residents=new Map();
 for(const c of s.citizens){
  if(c.waterTrip&&c.waterTrip.phase!=='return')trips.set(c.waterTrip.target,c.waterTrip);
  if(!residents.has(c.home))residents.set(c.home,[]);
  residents.get(c.home).push(c);
 }
 for(const [home,family] of residents){
  const severe=family.filter(c=>c.thirst>=90).length;
  if(!severe)continue;
  const row=year.water[home]??={};
  const t=trips.get(home);
  const kind=t?(t.station?'station':'family')+':'+t.phase:'waiting';
  row[kind]=(row[kind]||0)+severe;
  for(const c of family)if(c.age>=16)row[c.phase]=(row[c.phase]||0)+1;
 }
 for(const c of s.citizens)if(c.thirst>=90)year.severe[c.home]=(year.severe[c.home]||0)+1;
 for(const [j,b] of fields.entries()){
  const k=b.x+','+b.y;
  const row=year.fields[k]??={backlog:0,full:0,initial:before[j][4],grainStart:before[j][5]};
  if(b.crop.sheaves>=1){
   row.backlog++;
   if(outputRoom(b,'food')<1)row.full++;
  }
  row.final=b.crop.sheaves;
  row.grain=b.crop.threshed-row.grainStart;
 }
}
let spoiled=0,sharpCut=0,bluntCut=0,ceramics=0,northPeak=0;
const log=()=>console.log(JSON.stringify({...metrics(s),...(reserve?{filled,drawn}:{}),...(yardCount?{shifts,yards:s.buildings.filter(b=>b.threshingYard).map(b=>({x:b.x,y:b.y,grain:b.productionAnnual?.rows.reduce((n,r)=>n+(r.resources.food||0),0)||0}))}:{}),repairs,steps,thirstSum,extreme,missedPeak,spoiled,sharpCut,bluntCut,ceramics,northPeak}));
log();
for(let i=1;i<=Number(process.argv[3]||3000);i++){
 const before=fields.map(b=>[b.sickle.edge,b.sickle.pottery,b.crop.harvested,b.crop.spoiled,b.crop.sheaves,b.crop.threshed]);
 if(s.event||s.lost)break;
 advanceFrame(s,.1,4);
 if(reserve)stations.forEach((b,j)=>{
  const current=b.waterReserve||0,delta=current-previous[j];
  filled+=Math.max(0,delta);drawn+=Math.max(0,-delta);previous[j]=current;
 });
 for(const row of shifts){
  const c=s.citizens.find(c=>c.id===row.worker);
  row[!c||c.workplace!==row.key?'absent':c.waterTrip?'water':c.work===row.key&&c.phase==='working'?'work':c.work===row.key&&['toWork','toHome','returnWork'].includes(c.phase)?'walk':'other']++;
 }
 if(diagnostics)observe(i,before);
 for(const [j,b] of fields.entries()){
  const [edge,vessel,harvested,loss]=before[j];
  if(b.sickle.edge>edge)repairs++;
  ceramics+=Math.max(0,vessel-b.sickle.pottery);
  const cut=Math.max(0,b.crop.harvested-harvested);
  if(edge>0)sharpCut+=cut;else bluntCut+=cut;
  spoiled+=Math.max(0,b.crop.spoiled-loss);
 }
 northPeak=Math.max(northPeak,s.citizens.filter(c=>c.thirst>=90&&['27,1','27,4','27,7'].includes(c.home)).length);
 const m=metrics(s);steps++;missedPeak=Math.max(missedPeak,m.missed);thirstSum+=m.thirst;extreme+=m.severe;
 if(i%250===0)log();
}
assert.equal(steps,Number(process.argv[3]||3000));
const last=metrics(s);
assert.ok(Math.abs((last.sheaves-first.sheaves)+(last.threshed-first.threshed)-sharpCut-bluntCut)<.05);
const out=encode(s);
assert.ok(encode(decode(out))===out);
assert.equal(s.deaths,s.demography.naturalDeaths);
assert.ok(!s.lifeAnalytics.people.some(p=>p.cause==='starvation'));
log();
if(diagnostics){
 assert.equal(years.reduce((sum,y)=>sum+Object.values(y.severe).reduce((a,b)=>a+b,0),0),extreme);
 fs.writeFileSync(diagnostics,JSON.stringify(years,null,2)+'\n',{flag:'wx'});
}
