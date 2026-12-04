import {motionRateFor} from './calendar.js';
import {canDepartForWork,residentDepartureHour,workHourAt} from './work-schedule.js';
import {DAY_SECONDS} from './city-life.js';
import {isDryPoint,terrain} from './world.js';
import {footprintCells,footprintSize} from './footprints.js';
import {networkFor} from './workforce.js';
const plans=new WeakMap();
export function safeLoop(s,center,radius=.6,cellSafe=false){
 const solid=s.buildings.filter(b=>!['field','garden','bridge'].includes(b.type)).map(b=>{
  const size=footprintSize(b);
  return {left:b.x-.48,right:b.x+size-.52,top:b.y-.48,bottom:b.y+size-.52};
 });
 const occupied=cellSafe?new Set(s.buildings.flatMap(footprintCells).map(p=>p.x+','+p.y)):null;
 const clearance=[[0,0],[.06,0],[-.06,0],[0,.06],[0,-.06]];
 const free=p=>clearance.every(([dx,dy])=>isDryPoint(s,p.x+dx,p.y+dy))&&
  (!occupied||terrain(Math.round(p.x),Math.round(p.y),s)!=='water'&&!occupied.has(Math.round(p.x)+','+Math.round(p.y)))&&
  !solid.some(b=>p.x>b.left&&p.x<b.right&&p.y>b.top&&p.y<b.bottom);
 const clear=(a,b)=>{for(let i=0;i<=12;i++)if(!free({x:a.x+(b.x-a.x)*i/12,y:a.y+(b.y-a.y)*i/12}))return false;return true;};
 const route=[{x:center.x,y:center.y}];for(const [dx,dy]of [[radius,0],[radius,radius],[0,radius],[-radius,radius],[-radius,0],[0,-radius]]){const p={x:center.x+dx,y:center.y+dy};if(clear(route.at(-1),p)&&clear(p,center))route.push(p);}route.push({x:center.x,y:center.y});return route;
}
export function loopMotion(route,time,speed=.55,pause=1.2){
 let cycle=0;
 for(let i=1;i<route.length;i++)cycle+=Math.hypot(route[i].x-route[i-1].x,route[i].y-route[i-1].y)/speed+(route[i].pause===false?0:pause);
 if(!cycle)return {...route[0],walking:false,heading:1};
 let t=((time%cycle)+cycle)%cycle;
 for(let i=1;i<route.length;i++){
  const a=route[i-1],b=route[i],duration=Math.hypot(b.x-a.x,b.y-a.y)/speed;
  const heading=b.x-a.x-(b.y-a.y)>=0?1:-1;
  if(t<duration){
   const f=t/duration;
   return {x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f,walking:true,heading};
  }
  t-=duration;
  const stay=b.pause===false?0:pause;
  if(t<stay)return {...b,walking:false,heading};
  t-=stay;
 }
 return {...route[0],walking:false,heading:1};
}
export function childPlay(s,c){
 if(c.age<3||c.age>=16||c.phase!=='home'||!canDepartForWork(undefined,c.id,s.simTime,s)||s.funeral?.actors.some(a=>a.id===c.id))return null;
 let cache=plans.get(s);
 if(cache?.buildings!==s.buildings||cache?.count!==s.buildings.length){
  cache={buildings:s.buildings,count:s.buildings.length,homes:new Map(),ports:new Map(networkFor(s,{materializeRoads:false}).ports.map(p=>[`${p.building.x},${p.building.y}`,p]))};
  plans.set(s,cache);
 }
 if(!cache.homes.has(c.home)){
  const port=cache.ports.get(c.home)||c;cache.homes.set(c.home,safeLoop(s,port,.6));
 }
 const elapsed=(workHourAt(s.simTime)-residentDepartureHour(undefined,c.id,s))*DAY_SECONDS/24;
 // A child already outside when a saved city switches pace keeps their spot on the loop.
 const beforeChange=Math.max(0,Math.min(elapsed,(s.motionTimeOrigin??-Infinity)-(s.simTime-elapsed)));
 const playTime=beforeChange+(elapsed-beforeChange)*motionRateFor(s);
 const motion=loopMotion(cache.homes.get(c.home),playTime,.6+(c.id%3)*.06,1.3);
 return {...motion,playing:true,phase:'playing'};
}
