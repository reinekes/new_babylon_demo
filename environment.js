import {worldWidth,worldHeight,terrain,isShore} from './world.js';
import {seed} from './city-life.js';
const weatherPeriods=new WeakMap();
const weatherTypes=['sunny','cloudy','rain','wind'];

function periodWeather(worldSeed,index,start){
 const season=Math.floor(start/45)%4,n=seed(worldSeed+index*17,season+13);
 return n<.36?'sunny':n<.64?'cloudy':n<([.82,.73,.89,.84][season])?'rain':'wind';
}

export function weatherAt(s){
 const time=Math.max(0,s.simTime||0),worldSeed=s.world?.seed||73129;
 let period=weatherPeriods.get(s);
 // A loaded city or a clock rewind must recover the same seeded sequence.
 if(!period||period.worldSeed!==worldSeed||time<period.start){
  const first=periodWeather(worldSeed,0,0);
  period={worldSeed,start:0,index:0,duration:30+Math.floor(seed(worldSeed,0)*31),type:first,previous:first};
  weatherPeriods.set(s,period);
 }
 while(period.start+period.duration<=time){
  period.start+=period.duration;
  period.index++;
  period.duration=30+Math.floor(seed(worldSeed,period.index)*31);
  period.previous=period.type;
  period.type=periodWeather(worldSeed,period.index,period.start);
  if(period.type===period.previous){
   const offset=1+Math.floor(seed(period.index,worldSeed)*3);
   period.type=weatherTypes[(weatherTypes.indexOf(period.previous)+offset)%weatherTypes.length];
  }
 }
 const override=t=>s.rain>0||s.buffs?.rain?'rain':s.drought>0&&t==='rain'?'cloudy':t;
 return {type:override(period.type),previous:override(period.previous),blend:Math.min(1,(time-period.start)/3),start:period.start,duration:period.duration,index:period.index};
}
// Palm placement is a fixed property of a dry cell. Road traffic can bend
// around that trunk without changing its position or the surrounding grasses.
const palmCells=new Map();
export function naturalPalmCells(s){
 const width=worldWidth(s),height=worldHeight(s),key=width+','+height;
 if(!palmCells.has(key)){
  const cells=[];
  for(let y=0;y<height;y++)for(let x=0;x<width;x++)if(seed(x+731,y+29)<.035){
   cells.push({id:y*width+x,kind:'palm',cellX:x,cellY:y,x:x+(seed(x,y)-.5)*.36,y:y+(seed(y,x+2)-.5)*.36});
  }
  palmCells.set(key,cells);
 }
 return palmCells.get(key);
}
export function vegetationFor(s,network){
 const result=[],weather=weatherAt(s),vigor=s.drought>0?.25:weather.type==='rain'?1:(s.season===1?.65:.85);
 for(let y=0;y<worldHeight(s);y++)for(let x=0;x<worldWidth(s);x++){
  if(terrain(x,y,s)==='water'||s.buildings.some(b=>b.x===x&&b.y===y))continue;
  const n=seed(x+731,y+29);if(n>.24)continue;
  const px=x+(seed(x,y)-.5)*.36,py=y+(seed(y,x+2)-.5)*.36;
  if(network?.edges?.some(([a,b])=>{const t=Math.max(0,Math.min(1,((px-a.x)*(b.x-a.x)+(py-a.y)*(b.y-a.y))/((b.x-a.x)**2+(b.y-a.y)**2)));return Math.hypot(px-a.x-(b.x-a.x)*t,py-a.y-(b.y-a.y)*t)<.22;}))continue;
  result.push({id:y*worldWidth(s)+x,kind:isShore(s,x,y)?'reed':n<.035?'palm':n<.1?'shrub':'grass',x:px,y:py,vigor,growth:.65+.35*(.5-.5*Math.cos(Math.PI*2*((s.simTime||0)/360+seed(x,y))))});
 }
 return result;
}
