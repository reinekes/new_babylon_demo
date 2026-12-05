import {motionRateFor} from './calendar.js';
import {worldWidth,worldHeight,isDryPoint,riverAxis,signedRiverDistance,onBridge} from './world.js';
import {networkFor,rerouteCitizens,residentWalkingSpeed} from './workforce.js';
import {footprintSize} from './footprints.js';
import {roadSegment} from './roads.js';
import {buildingKey} from './definitions.js';
const copy=p=>({x:p.x,y:p.y}),key=p=>`${p.x},${p.y}`,distance=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
const navigation=new WeakMap(),ritualLayouts=new WeakMap();
const parallelRite=f=>f.ritualVersion===4;
const hasBearers=f=>f.ritualVersion>=3;
const MAX_WAITING_MOURNERS=64,MAX_GATHERING_DISTANCE=16;
const riteSteps=[[-.5,0],[.5,0],[0,-.5],[0,.5],[-.5,-.5],[.5,-.5],[-.5,.5],[.5,.5]];
function navigator(s,gather,clearance=0,blockGather=false){
 const width=worldWidth(s),height=worldHeight(s),gridWidth=2*width+1;
 const buildings=s.buildings.filter(b=>!['field','garden','bridge'].includes(b.type)),bridges=s.buildings.filter(b=>b.type==='bridge');
 const cell=(x,y)=>y*(width+1)+x,blocked=new Set(buildings.filter(b=>distance(b,gather)>.01).map(b=>cell(b.x,b.y)));
 const solids=new Map();
 if(blockGather)for(const b of buildings){
  const size=footprintSize(b),bounds={left:b.x-.46,right:b.x+size-.54,top:b.y-.46,bottom:b.y+size-.54};
  for(let y=b.y;y<b.y+size;y++)for(let x=b.x;x<b.x+size;x++){
   const k=cell(x,y);if(!solids.has(k))solids.set(k,[]);solids.get(k).push(bounds);
  }
 }
 function baseFree(p){
  if(p.x<-.5||p.x>width-.5||p.y<-.5||p.y>height-.5||!isDryPoint(s,p.x,p.y)&&!onBridge(bridges,p.x,p.y,s))return false;
  const x=Math.round(p.x),y=Math.round(p.y),k=cell(x,y);
  if(Math.abs(p.x-x)<.38&&Math.abs(p.y-y)<.38&&blocked.has(k))return false;
  return !solids.get(k)?.some(b=>p.x>b.left&&p.x<b.right&&p.y>b.top&&p.y<b.bottom);
 }
 const free=p=>baseFree(p)&&(!clearance||[-clearance,clearance].every(dx=>[-clearance,clearance].every(dy=>baseFree({x:p.x+dx,y:p.y+dy}))));
 const clear=(a,b)=>{const n=Math.max(1,Math.ceil(distance(a,b)*8));for(let i=0;i<=n;i++)if(!free({x:a.x+(b.x-a.x)*i/n,y:a.y+(b.y-a.y)*i/n}))return false;return true;};
 const edgeClearance=new Uint8Array(gridWidth*(2*height+1)*riteSteps.length);
 function clearStep(p,q,step){
  const node=(p.y*2+1)*gridWidth+p.x*2+1,k=node*riteSteps.length+step;
  if(!edgeClearance[k])edgeClearance[k]=clear(p,q)?1:2;
  return edgeClearance[k]===1;
 }
 function nearest(p){for(let r=0;r<=8;r++)for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){if(Math.max(Math.abs(dx),Math.abs(dy))!==r)continue;const q={x:Math.round(p.x*2)/2+dx*.5,y:Math.round(p.y*2)/2+dy*.5};if(free(q)&&clear(p,q))return q;}return null;}
 const paths=new Map();
 function route(from,to){const a=nearest(from),b=nearest(to);if(!a||!b)return [];const id=`${key(a)}>${key(b)}`;let path=paths.get(id);
 if(!paths.has(id)){const open=[{...a,cost:0,score:distance(a,b)}],best=new Map([[key(a),0]]),previous=new Map(),points=new Map([[key(a),a]]);let end=null;
 while(open.length){open.sort((a,b)=>b.score-a.score);const p=open.pop(),pk=key(p);if(p.cost!==best.get(pk))continue;if(pk===key(b)){end=pk;break;}
 for(let i=0;i<riteSteps.length;i++){const [dx,dy]=riteSteps[i],q={x:p.x+dx,y:p.y+dy},qk=key(q),cost=p.cost+Math.hypot(dx,dy);if(cost>=(best.get(qk)??Infinity)||!clearStep(p,q,i))continue;best.set(qk,cost);previous.set(qk,pk);points.set(qk,q);open.push({...q,cost,score:cost+Math.hypot(q.x-b.x,q.y-b.y)});}}
 path=[];if(end){for(let k=end;k!==undefined;k=previous.get(k))path.push(copy(points.get(k)));path.reverse();}paths.set(id,path);}
 return path.length?[copy(from),...path.map(copy),copy(to)]:[];
 }
 return {free,clear,nearest,route,state:s};
}
// Family rites share the city with construction, but their saved and prepared
// paths must remain traversable until the ceremony releases them.
export function funeralPlacementReason(s,prospective){
 const f=s.funeral;
 if(f?.style!=='desert'||f.scope!=='family'||['field','garden','bridge'].includes(prospective.type))return '';
 const future={...s,buildings:[...s.buildings,{...prospective,construction:{kind:'new'}}]};
 const current=navigator(s,f.gather),planned=navigator(future,f.gather);
 const obstructs=(route,old=current,next=planned)=>route?.filter(Boolean).some((p,i,points)=>old.free(p)&&!next.free(p)||i>0&&old.clear(points[i-1],p)&&!next.clear(points[i-1],p));
 if(obstructs(f.procession)||f.actors.some(a=>obstructs(a.route)||obstructs(a.departure)))return 'Дождись завершения семейного прощания: здесь проходит обряд';
 for(const a of f.actors){
  const c=s.citizens.find(c=>c.id===a.id);
  if(c&&current.free(c)&&!planned.free(c))return 'Дождись, пока участники прощания освободят площадку';
 }
 if(hasBearers(f)){
  const layout=ritualLayout(s,f),next=navigator(future,f.gather,.19,true);
  for(let i=0;i<f.deceased.length;i++){
   ritualBierPoint(layout,f,i,0);
   if(obstructs(layout.routes.get(i),layout.nav,next)||obstructs([layout.gather[i]],layout.nav,next)||obstructs([layout.laid[i]],layout.nav,next))return 'Дождись завершения семейного прощания: здесь проходит обряд';
  }
 }
 // Upcoming gathering and homeward routes must see any allowed new site.
 // Keep the reserved bier layout, but rebuild city navigation lazily.
 navigation.delete(f);
 const layout=ritualLayouts.get(f);if(layout){delete layout.entryNav;delete layout.street;delete layout.buildings;}
 return '';
}
function move(s,entity,actor,dt){let remaining=dt*motionRateFor(s)*(actor.id===undefined?.85:.72+((actor.id*.61803398875)%1)*.22);while(remaining>1e-8){const target=actor.route[actor.routeIndex];if(!target)return true;const d=distance(entity,target);if(d<=remaining+1e-8){entity.x=target.x;entity.y=target.y;actor.routeIndex++;remaining-=d;}else{entity.x+=(target.x-entity.x)*remaining/d;entity.y+=(target.y-entity.y)*remaining/d;return false;}}return actor.routeIndex>=actor.route.length;}
function walkRiteRoute(s,f,entity,actor,dt,crew){
 if(!hasBearers(f))return move(s,entity,actor,dt);
 const layout=ritualLayout(s,f),buildings=layout.buildings??=new Map(s.buildings.map(b=>[buildingKey(b),b]));
 // Empty-handed relatives can walk briskly to meet the party and to get home.
 // The loaded bier and its procession retain the residents' ordinary road speeds.
 let remaining=dt*(parallelRite(f)&&f.stage!=='procession'?1.5:1);
 while(actor.routeIndex<actor.route.length&&remaining>1e-9){
  const next=actor.route[actor.routeIndex],length=Math.hypot(next.x-entity.x,next.y-entity.y);
  const road=roadSegment(s,entity,next),speed=crew?Math.min(...crew.map(c=>residentWalkingSpeed(s,c,buildings,road,entity))):residentWalkingSpeed(s,entity,buildings,road);
  const travel=length/speed;
  if(travel>remaining){const fraction=remaining/travel;entity.x+=(next.x-entity.x)*fraction;entity.y+=(next.y-entity.y)*fraction;return false;}
  entity.x=next.x;entity.y=next.y;actor.routeIndex++;remaining-=travel;
 }
 return actor.routeIndex>=actor.route.length;
}
function boundary(nav,gather,lane=0){const s=nav.state;const bank=signedRiverDistance(gather.x,gather.y,s)<0,left=riverAxis(s)==='x'?gather.x<worldWidth(s)/2:bank,x=left?0:worldWidth(s)-1;for(let r=0;r<worldHeight(s);r++)for(const sign of r?[1,-1]:[1]){const y=Math.max(0,Math.min(worldHeight(s)-1,Math.round((gather.y+lane+r*sign)*2)/2)),p={x,y};if((signedRiverDistance(p.x,p.y,s)<0)===bank&&nav.free(p)&&nav.route(gather,p).length)return p;}return copy(gather);}
function initializeDesertFuneral(s,deceased,{family=false,legacyRite=false}={}){
 if(s.funeral||!deceased?.length)return false;
 const host=['ziggurat','shrine','house','communalHouse'].map(type=>s.buildings.find(b=>b.type===type&&b.construction?.kind!=='new')).find(Boolean),gather=host?{x:host.x,y:host.y}:copy(deceased[0]),nav=navigator(s,gather);
 const dead=deceased.map((d,i)=>({id:d.id??i,name:String(d.name||`Житель ${1+(d.id??i)}`).slice(0,100),x:d.x,y:d.y}));
 const deadIds=new Set(dead.map(d=>d.id));
 const parents=new Set(deceased.flatMap(d=>d.parents||[]));
 const partners=new Set(deceased.map(d=>d.partner).filter(id=>id!=null));
 const participants=family?s.citizens.filter(c=>
  c.age>=16&&(parents.has(c.id)||partners.has(c.id)||deadIds.has(c.partner)||c.parents?.some(id=>deadIds.has(id)||parents.has(id)))&&
  c.clothingTarget===undefined&&!c.waterTrip&&!c.memorialMove&&!c.craftSite&&!c.seedField&&!c.pantryTrip&&
  !Object.values(c.cargo||{}).some(n=>n>0)&&!Object.values(c.buildCargo||{}).some(n=>n>0)&&
  (legacyRite||nav.route(c,gather).length)).slice(0,4):s.citizens;
 // The procession moves participants away from their fishing stance. Their
 // already-landed cargo stays with its owner until the usual delivery.
 for(const c of participants){delete c.fishingLanding;delete c.hangingFishElapsed;}
 s.funeral={...family?{scope:'family'}:{},style:'desert',stage:'gathering',deceased:dead,actors:participants.map(c=>({id:c.id,route:legacyRite?nav.route(c,gather):[],routeIndex:0,delay:0,departure:null,pending:false})),coffin:copy(gather),gather,boundary:copy(gather),procession:[copy(gather)],bierRouteIndex:0,timer:0};
 return true;
}
function advanceLegacyDesertFuneral(s,dt){const f=s.funeral;if(!f)return false;if(!Number.isFinite(dt)||dt<=0)return true;f.timer+=dt;
 let nav=navigation.get(f);if(!nav){nav=navigator(s,f.gather);navigation.set(f,nav);}
 const citizens=new Map(s.citizens.map(c=>[c.id,c]));
 if(f.stage==='gathering'||f.stage==='returning'){
 // Prepare only a few independent paths per simulation step, never one large crowd spike.
 let budget=1;const side=f.boundary.x<f.gather.x?-1:1;
 for(const [i,a]of f.actors.entries()){
  if(!budget)break;
  if(f.stage==='gathering'&&a.departure===null){budget--;a.departure=[];
   const lane=((i*.61803398875)%1-.5)*5,end=boundary(nav,f.gather,lane),middle={x:f.gather.x+side*Math.min(3,Math.abs(f.boundary.x-f.gather.x)/2),y:Math.max(.5,Math.min(worldHeight(s)-1.5,f.gather.y+lane))};
   if(nav.free(middle)){const first=nav.route(f.gather,middle),last=nav.route(middle,end);if(first.length&&last.length)a.departure=[...first,...last.slice(1)];}if(!a.departure.length)a.departure=nav.route(f.gather,end);
  }else if(f.stage==='returning'&&a.pending){budget--;const c=citizens.get(a.id),net=networkFor(s),home=c&&net.ports.find(p=>`${p.building.x},${p.building.y}`===c.home&&!p.building.siteKey);a.route=c&&home?nav.route(c,home):[];a.routeIndex=0;a.pending=false;}
 }
 let done=true;for(const a of f.actors){const c=citizens.get(a.id);if(a.pending||f.stage==='gathering'&&a.departure===null)done=false;if(c&&!a.pending&&!move(s,c,a,dt))done=false;}
 if(done&&f.timer>=1){if(f.stage==='returning'){s.funeral=null;if(f.scope==='family'){for(const a of f.actors){const c=citizens.get(a.id);if(c){c.phase='home';c.route=[];c.routeIndex=0;}}}else rerouteCitizens(s);}else{f.stage='procession';f.timer=0;for(const a of f.actors){const c=citizens.get(a.id);a.route=c&&distance(c,f.gather)<.01?a.departure:[];a.departure=null;a.routeIndex=0;a.delay=0;}}}
 }else if(f.stage==='procession'){
 const bier={route:f.procession,routeIndex:f.bierRouteIndex};let done=move(s,f.coffin,bier,dt);f.bierRouteIndex=bier.routeIndex;for(const a of f.actors){const c=citizens.get(a.id);if(c&&!move(s,c,a,dt))done=false;}if(done){f.stage='jackals';f.timer=0;}
 }else if(f.stage==='jackals'){
 const side=f.boundary.x<worldWidth(s)/2?-1:1,t=Math.max(0,Math.min(1,(f.timer-2)/4));f.coffin.x=f.boundary.x+side*3*t;f.coffin.y=f.boundary.y;
 if(f.timer>=6){f.stage='returning';f.timer=0;for(const a of f.actors){a.route=[];a.routeIndex=0;a.delay=0;a.pending=true;}}}
 return true;
}
function legacyDesertFuneralView(s){const f=s.funeral;if(!f)return null;const side=f.boundary.x<worldWidth(s)/2?-1:1,t=Math.min(1,f.timer/2);return {stage:f.stage,torches:true,gather:f.gather,coffin:f.stage==='returning'?null:{kind:'bier',...f.coffin,count:f.deceased.length},mourners:f.actors.filter(a=>{const c=s.citizens.find(c=>c.id===a.id);return c&&(f.stage!=='gathering'||distance(c,f.gather)>.05);}).map(a=>a.id),jackals:f.stage==='jackals'?[0,1,2].map(i=>({id:`funeral-jackal-${i}`,kind:'jackal',x:f.timer<2?f.boundary.x+side*(3*(1-t)+.4*i):f.coffin.x+side*.3*i,y:f.boundary.y+(i-1)*.18})):[]};}
function validateLegacyDesertFuneral(s){
 const f=s.funeral,exact=(o,keys)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).filter(k=>o!==f||k!=='scope').length===keys.length&&keys.every(k=>k in o),point=p=>exact(p,['x','y'])&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=-.5&&p.x<=worldWidth(s)-.5&&p.y>=-.5&&p.y<=worldHeight(s)-.5;
 if(!exact(f,['style','stage','deceased','actors','coffin','gather','boundary','procession','bierRouteIndex','timer'])||f.style!=='desert'||!['gathering','procession','jackals','returning'].includes(f.stage)||!point(f.gather)||!point(f.boundary)||!Array.isArray(f.deceased)||!f.deceased.length||f.deceased.length>1000||new Set(f.deceased.map(d=>d.id)).size!==f.deceased.length||f.deceased.some(d=>!exact(d,['id','name','x','y'])||!Number.isSafeInteger(d.id)||d.id<0||typeof d.name!=='string'||!d.name||d.name.length>100||!point({x:d.x,y:d.y}))||!Number.isFinite(f.timer)||f.timer<0||f.timer>1e6||!exact(f.coffin,['x','y'])||!Number.isFinite(f.coffin.x)||!Number.isFinite(f.coffin.y)||f.coffin.x< -3.5||f.coffin.x>worldWidth(s)+2.5||f.coffin.y<-.5||f.coffin.y>worldHeight(s)-.5||!Array.isArray(f.actors)||(f.scope==='family'?f.actors.length>4:f.actors.length!==s.citizens.length)||f.scope!==undefined&&f.scope!=='family')return false;
 const nav=navigator(s,f.gather),route=r=>Array.isArray(r)&&r.length<=worldWidth(s)*worldHeight(s)*4&&r.every((p,i)=>point(p)&&nav.free(p)&&(!i||nav.clear(r[i-1],p))),index=(v,r)=>Number.isSafeInteger(v)&&v>=0&&v<=r.length;
 if(!route(f.procession)||!f.procession.length||distance(f.procession[0],f.gather)>.001||distance(f.procession.at(-1),f.boundary)>.001||!index(f.bierRouteIndex,f.procession))return false;
 const ids=new Set();for(const a of f.actors){if(!exact(a,['id','route','routeIndex','delay','departure','pending'])||ids.has(a.id)||!s.citizens.some(c=>c.id===a.id)||!route(a.route)||!index(a.routeIndex,a.route)||a.delay!==0||typeof a.pending!=='boolean'||a.departure!==null&&!route(a.departure))return false;ids.add(a.id);}navigation.set(f,nav);return true;
}

// v2 adds ceremony progress inside the existing v27 save envelope. Old desert
// payloads keep their original validator and progression, including road migration.
const riteStages=['gathering','procession','farewell','collecting','receding','jackals','returning'];
function transporters(s,f,entryNav){
 const roster=new Map(s.citizens.map(c=>[c.id,c])),crew=[];
 if(hasBearers(f)&&f.bearers)return f.bearers.map(id=>roster.get(id)).filter(Boolean);
 const cast=parallelRite(f)?[...f.actors].sort((a,b)=>distance(roster.get(a.id),f.gather)-distance(roster.get(b.id),f.gather)):f.actors;
 const limit=parallelRite(f)?4*f.deceased.length:4;
 for(const a of cast){
  const c=roster.get(a.id);
  if(!c||c.age<16||Object.values(c.cargo||{}).some(n=>n>0)||Object.values(c.buildCargo||{}).some(n=>n>0))continue;
  if(hasBearers(f)&&(c.waterTrip||c.pantryTrip||c.seedField||c.craftSite||c.clothingTarget!==undefined||c.districtJob||c.tradeJob||c.saleJob||parallelRite(f)&&distance(c,f.gather)>MAX_GATHERING_DISTANCE||!entryNav.route(c,f.gather).length))continue;
  crew.push(c);
  if(hasBearers(f)&&crew.length===limit)break;
 }
 return crew;
}
function capacity(s,f){if(parallelRite(f))return f.deceased.length;if(hasBearers(f))return 1;const n=transporters(s,f).length;return Math.max(1,Math.min(4,Math.floor(n/4)||1));}
function separateCrews(f,adults){
 const count=f.bierProgress.length;
 if(!count)return [];
 const size=Math.floor(adults.length/count),extras=adults.length%count;
 let start=0;
 return f.bierProgress.map((_,i)=>{const end=start+size+(i<extras?1:0),group=adults.slice(start,end);start=end;return group;});
}
function ritualDestination(nav,gather){
 const s=nav.state,w=worldWidth(s),h=worldHeight(s),bank=signedRiverDistance(gather.x,gather.y,s)<0;
 const buildings=s.buildings.filter(b=>!['road','bridge'].includes(b.type)).map(b=>{
  const size=footprintSize(b);return {left:b.x-.5,right:b.x+size-.5,top:b.y-.5,bottom:b.y+size-.5};
 });
 const points=[];
 for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
  const fromGather=Math.hypot(x-gather.x,y-gather.y);
  if(fromGather<3||Math.abs(signedRiverDistance(x,y,s))<2.5||(signedRiverDistance(x,y,s)<0)!==bank)continue;
  let clearance=Infinity;
  for(const b of buildings){
   clearance=Math.min(clearance,Math.hypot(Math.max(0,b.left-x,x-b.right),Math.max(0,b.top-y,y-b.bottom)));
   if(clearance<1)break;
  }
  if(clearance<1)continue;
  // Keep a buffer from the whole built area, and prefer the nearest point
  // beyond that buffer over an unnecessarily long walk across the map.
  points.push({x,y,clearance,score:fromGather+(Math.min(x,w-1-x)<2?2:0)});
 }
 for(const minClearance of [5,3,1]){
  const ranked=points.filter(p=>p.clearance>=minClearance).sort((a,b)=>a.score-b.score||b.clearance-a.clearance||a.y-b.y||a.x-b.x);
  for(const p of ranked.slice(0,12)){
   const end=copy(p);
   if(!nav.free(end))continue;
   const route=nav.route(gather,end);
   if(route.length)return {end,route};
  }
 }
 const edge=boundary(nav,gather),route=nav.route(gather,edge);
 return route.length?{end:edge,route}:{end:copy(gather),route:[copy(gather)]};
}
export function startDesertFuneral(s,deceased,options={}){
 if(!initializeDesertFuneral(s,deceased,options))return false;
 const f=s.funeral,nav=navigator(s,s.funeral.gather,.19);navigation.set(f,nav);f.ritualVersion=options.legacyRite?2:options.sequentialRite?3:4;f.batch=0;f.laid=0;
 const entryNav=hasBearers(f)?navigator(s,f.gather):null;
 if(entryNav)f.bearers=transporters(s,f,entryNav).map(c=>c.id);
 if(parallelRite(f))f.bierProgress=[];
 if(!entryNav||f.bearers.length){
  const destination=ritualDestination(nav,f.gather);f.boundary=destination.end;f.procession=destination.route;
  if(parallelRite(f)){
   const layout=ritualLayout(s,f);
   for(let i=0;i<Math.min(f.deceased.length,f.bearers.length);i++){
    ritualBierPoint(layout,f,i,0);
    if(!routeLength(layout.routes.get(i)))break;
    f.bierProgress.push(0);
   }
   f.bearers.length=Math.min(f.bearers.length,4*f.bierProgress.length);
  }
 }
 if(entryNav){
  if(!f.bearers.length){
   f.stage='farewell';f.boundary=copy(f.gather);f.procession=[copy(f.gather)];
   ritualLayouts.delete(f);
   return true;
  }
  ritualLayout(s,f).entryNav=entryNav;
  prepareTempleVisit(s,f);
 }
 return true;
}
// The temple party brings each bier to the same outdoor route that the crowd sees.
function prepareTempleVisit(s,f){
 const layout=ritualLayout(s,f),adults=transporters(s,f),citizens=new Map(s.citizens.map(c=>[c.id,c])),groups=parallelRite(f)?separateCrews(f,adults):[adults];
 const pickup=layout.gather[f.laid]||layout.gather[0]||f.gather;
 const entryNav=layout.entryNav??=navigator(s,f.gather);
 const waiting=f.laid?[]:[...layout.points].filter(p=>distance(p,pickup)>.7).sort((a,b)=>distance(a,pickup)-distance(b,pickup));
 const outside=layout.street??=navigator(s,f.gather,0,true);
 const holds=new Map();
 for(const [i,group] of groups.entries()){
  const litter=f.laid+i,origin=layout.gather[litter]||pickup,slot=ritualBierPoint(layout,f,litter,0);
  const exit=entryNav.route(f.gather,origin);
  group.forEach((c,k)=>holds.set(c.id,{exit,stand:bearerStand(slot,k,group.length)}));
 }
 const cast=parallelRite(f)?[...f.actors].sort((a,b)=>distance(citizens.get(a.id),pickup)-distance(citizens.get(b.id),pickup)):f.actors;
 let index=0;
 for(const a of cast){
  const c=citizens.get(a.id),hold=holds.get(a.id);
  if(hold){
   const entry=entryNav.route(c,f.gather);
   a.route=entry.length?[...entry,...hold.exit.slice(1),hold.stand]:[];
  }else{
   const station=(!parallelRite(f)||index<MAX_WAITING_MOURNERS&&distance(c,pickup)<=MAX_GATHERING_DISTANCE)?waiting[index++]:null;
   a.route=station?outside.route(c,station):[];
  }
  a.routeIndex=0;a.departure=parallelRite(f)&&(hold||!a.route.length)?[]:null;a.pending=false;
 }
}
const farewellInPlace=f=>hasBearers(f)&&!f.bearers.length&&f.stage==='farewell'&&f.procession.length===1&&distance(f.gather,f.boundary)===0;
const FAREWELL_SECONDS=3;
export const stationaryFarewellSecondsLeft=f=>farewellInPlace(f)?Math.max(0,FAREWELL_SECONDS-f.timer):Infinity;
function beginRiteStage(f,stage){f.stage=stage;f.timer=0;}
function finishRite(s,f){s.funeral=null;if(f.scope==='family'){for(const a of f.actors){const c=s.citizens.find(c=>c.id===a.id);if(c){c.phase='home';c.route=[];c.routeIndex=0;}}}else rerouteCitizens(s);}
// Small cohorts leave over the first few seconds of the same saved stage.
function dispersalDelay(index,count){
 const groups=Math.min(8,Math.ceil(count/3));
 return (index%groups)*.85+(Math.floor(index/groups)%3)*.16;
}
function clearForJackals(s,f,citizens){
 const layout=ritualLayout(s,f);
 if(!layout.farewellBounds){
  const places=[f.boundary,...layout.laid.slice(0,f.bierProgress.length)];
  layout.farewellBounds={
   left:Math.min(...places.map(p=>p.x))-1,right:Math.max(...places.map(p=>p.x))+1,
   top:Math.min(...places.map(p=>p.y))-1,bottom:Math.max(...places.map(p=>p.y))+1
  };
 }
 const {left,right,top,bottom}=layout.farewellBounds;
 return f.actors.every((actor,index)=>{
  if(!actor.route.length)return true;
  const c=citizens.get(actor.id);
  return !c||f.timer>=dispersalDelay(index,f.actors.length)&&(c.x<left||c.x>right||c.y<top||c.y>bottom);
 });
}
function prepareFarewell(s,f,nav,citizens){
 const stations=farewellStations(ritualLayout(s,f),f,f.batch*capacity(s,f),s);
 const bearers=parallelRite(f)?new Set(f.bearers):null;
 for(const [index,a] of f.actors.entries()){
  const c=citizens.get(a.id),station=stations[index];
  a.route=c&&station&&(!bearers||bearers.has(a.id)||a.route.length)?nav.route(c,station):[];
  a.routeIndex=0;
  // This existing route flag also lets a saved farewell resume the approach.
  a.pending=true;
 }
}
function prepareReturn(s,f,nav,toGather=false){
 const net=networkFor(s);
 const citizens=new Map(s.citizens.map(c=>[c.id,c])),homes=new Map(net.ports.filter(p=>!p.building.siteKey).map(p=>[`${p.building.x},${p.building.y}`,p]));
 const exits=new Map();
 function returnApproaches(home){
  if(!exits.has(home)){
   const candidates=[];
   for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){
    const point={x:home.x+dx*.5,y:home.y+dy*.5};
    if(nav.free(point))candidates.push(point);
   }
   exits.set(home,candidates.sort((a,b)=>distance(a,home)-distance(b,home)));
  }
  return exits.get(home);
 }
 for(const a of f.actors){
  if(parallelRite(f)&&!a.route.length)continue;
  const c=citizens.get(a.id);
  const home=c&&homes.get(c.home);
  const destination=toGather?f.gather:home||f.gather;
  a.route=c?nav.route(c,destination):[];
  if(c&&!a.route.length){
   for(const approach of returnApproaches(destination)){
    a.route=nav.route(c,approach);
    if(a.route.length)break;
   }
   if(!a.route.length)a.route=nav.route(c,f.gather);
  }
  a.routeIndex=0;a.pending=false;
 }
}
const jackalBierCount=f=>parallelRite(f)?f.bierProgress.length:f.deceased.length;
const jackalWaveSeconds=f=>parallelRite(f)?14:hasBearers(f)?7:7/Math.ceil(f.deceased.length/3);
function advanceParallelProcession(s,f,dt,citizens){
 const layout=ritualLayout(s,f),buildings=layout.buildings??=new Map(s.buildings.map(b=>[buildingKey(b),b]));
 const paths=layout.marchPaths??=new Map();
 const crews=separateCrews(f,f.bearers.map(id=>citizens.get(id))),active=new Set(f.bearers);
 let done=true;
 for(const [i,crew] of crews.entries()){
  const origin=ritualBierPoint(layout,f,i,f.bierProgress[i]);
  if(!paths.has(i))paths.set(i,processionPath(layout.routes.get(i)));
  const path=paths.get(i);
  if(f.bierProgress[i]<1){
   const next=path.at(f.bierProgress[i]*path.length+.1),road=roadSegment(s,origin,next);
   const speed=Math.min(...crew.map(c=>residentWalkingSpeed(s,c,buildings,road,origin)));
   f.bierProgress[i]=Math.min(1,f.bierProgress[i]+dt*speed/path.length);
  }
  if(f.bierProgress[i]<1)done=false;
  const slot=ritualBierPoint(layout,f,i,f.bierProgress[i]);
  crew.forEach((c,k)=>Object.assign(c,bearerStand(slot,k,crew.length)));
 }
 for(const a of f.actors){
  const c=citizens.get(a.id);
  if(c&&!active.has(a.id))walkRiteRoute(s,f,c,a,dt);
 }
 return done;
}
export function advanceDesertFuneral(s,dt,timerRate=1){
 const f=s.funeral;if(!f||![2,3,4].includes(f.ritualVersion))return advanceLegacyDesertFuneral(s,dt);if(!Number.isFinite(dt)||dt<=0)return true;
 f.timer+=dt*timerRate;
 if(farewellInPlace(f)){if(f.timer>=FAREWELL_SECONDS-1e-8)s.funeral=null;return true;}
 const walkingElapsed=f.timer*motionRateFor(s)/timerRate;
 let nav=navigation.get(f);if(!nav){nav=navigator(s,f.gather,.19);navigation.set(f,nav);}const citizens=new Map(s.citizens.map(c=>[c.id,c]));
 if(['gathering','collecting','receding','returning'].includes(f.stage)){
  const preparing=f.stage==='gathering'||hasBearers(f)&&f.stage==='collecting';
  let done=true,budget=1;
  for(const [i,a]of f.actors.entries()){
   const c=citizens.get(a.id);
   if(preparing&&a.departure===null&&budget){budget--;const lane=((i*.61803398875)%1-.5)*2,end=nav.nearest({x:f.boundary.x+(f.boundary.x<f.gather.x?.45:-.45),y:Math.max(.5,Math.min(worldHeight(s)-1.5,f.boundary.y+lane))});if(hasBearers(f)){
     const layout=ritualLayout(s,f),source=a.route.at(-1)||c,outside=layout.street??=navigator(s,f.gather,0,true);
     const place=farewellStations(layout,f,f.laid,s)[i]||end;
     a.departure=f.stage==='collecting'&&!a.route.length?[]:place&&source?outside.route(source,place):[];
    }else a.departure=end?nav.route(f.gather,end):[];}
   if(preparing&&a.departure===null)done=false;
   const delay=f.stage==='receding'?dispersalDelay(i,f.actors.length):0;
   if(c&&a.routeIndex<a.route.length){
    const time=Math.min(dt,Math.max(0,(f.timer-delay)/timerRate));
    if(!time||!walkRiteRoute(s,f,c,a,time))done=false;
   }
  }
  // A disconnected household must never hold the whole city indefinitely.
  const dispersed=!done&&parallelRite(f)&&f.stage==='receding'&&clearForJackals(s,f,citizens);
  if((done&&f.timer>=1)||dispersed||walkingElapsed>=160){
   if(f.stage==='returning'){finishRite(s,f);return true;}
   if(f.stage==='receding'){beginRiteStage(f,'jackals');return true;}
   if(f.stage==='collecting'){f.batch++;f.coffin=copy(f.gather);f.bierRouteIndex=0;}
   beginRiteStage(f,'procession');for(const a of f.actors){a.route=a.departure?.map(copy)||(hasBearers(f)?[]:f.procession.map(copy));a.routeIndex=0;a.delay=0;}
  }
 }else if(f.stage==='procession'){
  const travelTime=hasBearers(f)?Math.min(dt,Math.max(0,(f.timer-1.2)/timerRate)):dt;
  if(parallelRite(f)){
   if(advanceParallelProcession(s,f,travelTime,citizens)){
    f.coffin=copy(f.boundary);f.bierRouteIndex=f.procession.length;
    beginRiteStage(f,'farewell');prepareFarewell(s,f,nav,citizens);
   }
   return true;
  }
  const actor={route:f.procession,routeIndex:f.bierRouteIndex};
  const crew=f.ritualVersion===3?f.bearers.map(id=>citizens.get(id)):null;
  let scaledTime=travelTime;
  if(crew?.length){
   // Save-compatible progress follows the temple route. The visible litter follows its own clear path.
   const layout=ritualLayout(s,f);ritualBierPoint(layout,f,f.batch,0);
   const actual=routeLength(layout.routes.get(f.batch));
   if(actual>0)scaledTime*=routeLength(f.procession)/actual;
  }
  const done=walkRiteRoute(s,f,f.coffin,actor,scaledTime,crew?.length?crew:null);f.bierRouteIndex=actor.routeIndex;
  let carriedAt;
  if(crew?.length){
   const total=routeLength(f.procession),remaining=routeLength([f.coffin,...f.procession.slice(f.bierRouteIndex)]);
   carriedAt=ritualBierPoint(ritualLayout(s,f),f,f.batch,done||!total?1:clamp(1-remaining/total,0,1));
  }
  for(const a of f.actors){
   const c=citizens.get(a.id),hold=carriedAt?f.bearers.indexOf(a.id):-1;
   if(hold>=0)Object.assign(c,bearerStand(carriedAt,hold,crew.length));
   else if(c)walkRiteRoute(s,f,c,a,travelTime);
  }
  if(done||walkingElapsed>=160){
   f.coffin=copy(f.boundary);
   beginRiteStage(f,'farewell');prepareFarewell(s,f,nav,citizens);
  }
 }else if(f.stage==='farewell'){
  if(f.actors.some(a=>!a.pending))prepareFarewell(s,f,nav,citizens);
  let settled=true;
  for(const a of f.actors){const c=citizens.get(a.id);
   const hold=hasBearers(f)&&f.bearers.includes(a.id)?Math.min(dt,Math.max(0,(f.timer-1.2)/timerRate)):dt;
   if(c&&!walkRiteRoute(s,f,c,a,hold))settled=false;
  }
  if(f.timer>=FAREWELL_SECONDS&&(settled||walkingElapsed>=12)){f.laid=Math.min(f.deceased.length,(f.batch+1)*capacity(s,f));if(f.laid<f.deceased.length){beginRiteStage(f,'collecting');if(hasBearers(f))prepareTempleVisit(s,f);else prepareReturn(s,f,nav,true);}else{beginRiteStage(f,'receding');prepareReturn(s,f,nav);}}
 }else if(f.stage==='jackals'){
  if(parallelRite(f))for(const a of f.actors){
   const c=citizens.get(a.id);
   if(c&&a.routeIndex<a.route.length)walkRiteRoute(s,f,c,a,dt);
  }
  if(f.timer>=jackalWaveSeconds(f)*Math.ceil(jackalBierCount(f)/3))beginRiteStage(f,'returning');
 }
 return true;
}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function riteSlot(origin,index,s){const rows=Math.floor((worldHeight(s)-2)/.43),start=clamp(Math.round((origin.y-.5)/.43),0,rows-1),row=(start+index%rows)%rows,col=Math.floor(index/rows),inward=origin.x<worldWidth(s)/2?1:-1;return {x:clamp(origin.x+inward*col*.50,.5,worldWidth(s)-1.5),y:.5+row*.43};}
function ritualLayout(s,f){let result=ritualLayouts.get(f);if(result)return result;const nav=navigator(s,f.gather,.19,true),bank=signedRiverDistance(f.gather.x,f.gather.y,s)<0,points=[];
 for(let y=.5;y<worldHeight(s)-1;y+=.5)for(let x=.5;x<worldWidth(s)-1;x+=.5){const p={x,y};if((signedRiverDistance(x,y,s)<0)!==bank||!nav.free(p)||![-.22,.22].every(dx=>[-.22,.22].every(dy=>nav.free({x:x+dx,y:y+dy}))))continue;points.push(p);}
 const slots=origin=>[...points].sort((a,b)=>Math.hypot(a.x-origin.x,a.y-origin.y)-Math.hypot(b.x-origin.x,b.y-origin.y)||a.y-b.y||a.x-b.x).slice(0,f.deceased.length);
 const gather=slots(f.gather),laid=parallelRite(f)?parallelLaidSlots(f,gather,points):slots(f.boundary);
 result={gather,laid,routes:new Map(),crowds:new Map(),points,nav};ritualLayouts.set(f,result);return result;
}
// Preserve the order of nearby crews at both ends so routes run beside each
// other on clear ground instead of converging on the same single-file track.
function parallelLaidSlots(f,gather,points){
 const free=new Set(points),anchor=gather[0];
 return gather.map(start=>{
  const x=f.boundary.x+start.x-anchor.x,y=f.boundary.y+start.y-anchor.y;
  let best=null,score=Infinity;
  for(const point of free){
   const squared=(point.x-x)**2+(point.y-y)**2;
   if(squared<score){best=point;score=squared;if(!score)break;}
  }
  free.delete(best);return best;
 });
}
function routeLength(route){let n=0;for(let i=1;i<route.length;i++)n+=Math.hypot(route[i].x-route[i-1].x,route[i].y-route[i-1].y);return n;}
function ritualBierPoint(layout,f,index,progress){
 let route=layout.routes.get(index);
 if(!route){
  const start=layout.gather[index]||f.gather,end=layout.laid[index]||f.boundary;
  route=parallelRite(f)&&layout.nav.clear(start,end)?[start,end]:layout.nav.route(start,end);
  layout.routes.set(index,route);
 }
 if(!route.length)return {...(layout.gather[index]||f.gather),yaw:0};
 const point=routePoint(route,progress);
 if(hasBearers(f)){
  // A rigid litter turns continuously; rotating all four grips on one frame would move feet sideways.
  const radius=.38/Math.max(.38,routeLength(route)),before=routePoint(route,Math.max(0,progress-radius)),after=routePoint(route,Math.min(1,progress+radius));
  if(distance(before,after)>1e-8)point.yaw=Math.atan2(after.x-before.x,after.y-before.y);
 }
 return point;
}
function bearerStand(slot,k,count){
 const side=k%2?-1:1,along=count===1?.235:count===2?(k===0?.19:-.19):count===3?(k-1)*.13:(k<2?-.13:.13),across=count>=3?side*.09:0;
 const fx=Math.sin(slot.yaw),fy=Math.cos(slot.yaw);
 return {x:slot.x+fx*along+fy*across,y:slot.y+fy*along-fx*across};
}
function routePoint(route,progress){let remaining=routeLength(route)*progress;for(let i=1;i<route.length;i++){const a=route[i-1],b=route[i],length=Math.hypot(b.x-a.x,b.y-a.y);if(remaining<=length&&length>.00001)return {x:a.x+(b.x-a.x)*remaining/length,y:a.y+(b.y-a.y)*remaining/length,yaw:Math.atan2(b.x-a.x,b.y-a.y)};remaining-=length;}const end=route.at(-1),previous=[...route].reverse().find(p=>distance(p,end)>.001);return {...end,yaw:previous?Math.atan2(end.x-previous.x,end.y-previous.y):0};}
function processionPath(route){
 const segments=[];
 let length=0;
 for(let i=1;i<route.length;i++){
  const a=route[i-1],b=route[i],distance=Math.hypot(b.x-a.x,b.y-a.y);
  if(distance>1e-7){segments.push({a,b,distance,start:length});length+=distance;}
 }
 function at(offset){
  const segment=segments.find(p=>offset<p.start+p.distance)||segments.at(-1);
  if(!segment)return route[0];
  const f=clamp((offset-segment.start)/segment.distance,0,1);
  return {x:segment.a.x+(segment.b.x-segment.a.x)*f,y:segment.a.y+(segment.b.y-segment.a.y)*f};
 }
 return {at,length};
}
function processionCrowd(s,f,layout,assigned,biers){
 const path=layout.procession??=processionPath(f.procession);
 const travelled=clamp(path.length-routeLength([f.coffin,...f.procession.slice(f.bierRouteIndex)]),0,path.length);
 const activeBiers=biers.filter(b=>b.visible&&b.carriers.length),used=new Map(),positions=new Map();
 const key=(x,y)=>x+','+y;
 const reserved=p=>{
  if(activeBiers.some(b=>Math.hypot(p.x-b.x,p.y-b.y)<.30))return true;
  const x=Math.floor(p.x/.18),y=Math.floor(p.y/.18);
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)
   if(used.get(key(x+dx,y+dy))?.some(other=>Math.hypot(p.x-other.x,p.y-other.y)<.17))return true;
  return false;
 };
 const citizens=new Map(s.citizens.map(c=>[c.id,c]));
 let index=0;
 for(const actor of f.actors){
  const citizen=citizens.get(actor.id);
  if(!citizen||assigned.has(actor.id))continue;
  const sideIndex=index%5,row=Math.floor(index/5);
  const variation=(citizen.id*.61803398875)%1;
  const shift=(sideIndex-2)*.21+(variation-.5)*.13;
  const offset=travelled-(.47+row*.24+variation*.21);
  const center=path.at(Math.max(0,offset));
  const front=path.at(Math.max(.12,offset+.15)),back=path.at(Math.max(0,offset-.15));
  const yaw=Math.atan2(front.x-back.x,front.y-back.y);
  const axis={x:Math.sin(yaw),y:Math.cos(yaw)},side={x:Math.cos(yaw),y:-Math.sin(yaw)};
  const origin={x:center.x+axis.x*Math.min(0,offset),y:center.y+axis.y*Math.min(0,offset)};
  const nudge=(p,dx,dy)=>({x:p.x+side.x*dx+axis.x*dy,y:p.y+side.y*dx+axis.y*dy});
  const alternatives=[nudge(origin,shift,0),nudge(origin,shift*.60,-.16),nudge(origin,-shift,-.09),nudge(citizen,shift*.66,-.08),nudge(citizen,-shift*.66,.10)];
  const point=alternatives.find(p=>!reserved(p)&&layout.nav.clear(offset<0?citizen:center,p))||citizen;
  const id=key(Math.floor(point.x/.18),Math.floor(point.y/.18));
  if(!used.has(id))used.set(id,[]);
  used.get(id).push(point);
  positions.set(actor.id,{x:point.x,y:point.y,yaw});
  index++;
 }
 return positions;
}
function farewellStations(layout,f,first,s){
 const key=`${first}:${f.actors.length}`;if(layout.crowds.has(key))return layout.crowds.get(key);
 const base=layout.laid[first]||f.boundary,inward=f.boundary.x<f.gather.x?1:-1,occupied=layout.laid.slice(0,parallelRite(f)?f.bierProgress.length:Math.min(f.deceased.length,first+4));
 // A half-tile navigation grid is three metres wide in the 3D view. Use a
 // closer standing grid for the farewell, while retaining dry-ground and
 // building clearance checks and a clear space around every laid bier.
 let candidates=[];const bank=signedRiverDistance(f.gather.x,f.gather.y,s)<0,limit=Math.hypot(worldWidth(s),worldHeight(s));
 for(let reach=Math.max(1.2,Math.sqrt(f.actors.length)*.22);;reach=Math.min(limit,reach*2)){
  candidates=[];
  for(let y=Math.max(.5,base.y-reach);y<Math.min(worldHeight(s)-1,base.y+reach);y+=.18)for(let x=Math.max(.5,base.x-reach);x<Math.min(worldWidth(s)-1,base.x+reach);x+=.18){
   const p={x,y};if((signedRiverDistance(x,y,s)<0)!==bank||(p.x-base.x)*inward<.22||!layout.nav.free(p)||occupied.some(b=>Math.hypot(p.x-b.x,p.y-b.y)<.32))continue;
   candidates.push(p);
  }
  if(candidates.length>=f.actors.length||reach>=limit)break;
 }
 const stations=candidates.sort((a,b)=>Math.hypot(a.x-base.x,a.y-base.y)-Math.hypot(b.x-base.x,b.y-base.y)||a.y-b.y||a.x-b.x).slice(0,f.actors.length);
 layout.crowds.set(key,stations);return stations;
}
export function desertFuneralView(s){
 const f=s.funeral;if(!f)return null;if(![2,3,4].includes(f.ritualVersion))return legacyDesertFuneralView(s);
 if(farewellInPlace(f)){
  const layout=ritualLayout(s,f),biers=f.deceased.map((d,i)=>({id:`funeral-bier-${d.id}`,deceasedId:d.id,visible:i<24,...(layout.gather[i]||riteSlot(f.gather,i,s)),yaw:0,height:.0225,shroud:'#f4f0e5',carriers:[],laid:true,transport:'stationary'}));
  return {stage:f.stage,torches:false,gather:f.gather,coffin:null,biers,participants:[],mourners:[],jackals:[]};
 }
 const layout=ritualLayout(s,f),adults=transporters(s,f),size=capacity(s,f),first=f.batch*size,last=Math.min(f.deceased.length,first+size),moving=f.stage==='procession',farewell=f.stage==='farewell';
 const crews=parallelRite(f)?separateCrews(f,adults):null;
 const waveSize=3,waveSeconds=jackalWaveSeconds(f),waveCount=Math.ceil(jackalBierCount(f)/waveSize),wave=Math.min(waveCount-1,Math.floor(f.timer/waveSeconds));
 const dx=f.boundary.x-f.gather.x,dy=f.boundary.y-f.gather.y;let yaw=Math.atan2(dx,dy);
 if(moving){const target=f.procession[f.bierRouteIndex];if(target&&distance(target,f.coffin)>.001)yaw=Math.atan2(target.x-f.coffin.x,target.y-f.coffin.y);}else if(farewell){const end=f.procession.at(-1),previous=[...f.procession].reverse().find(p=>distance(p,end)>.001);if(previous)yaw=Math.atan2(end.x-previous.x,end.y-previous.y);}
 const biers=f.deceased.map((d,i)=>{
  const active=crews?i<crews.length:i>=first&&i<last,stationary=!!crews&&!active;
  const laid=i<f.laid||active&&farewell||stationary;
  const outskirts=laid&&!stationary,center=outskirts?f.boundary:f.gather;
  let slot=(outskirts?layout.laid:layout.gather)[i]||riteSlot(center,i,s),bierYaw=yaw;
  const visible=f.stage==='returning'?false:f.stage==='jackals'?!stationary&&i>=wave*waveSize&&i<Math.max((wave+1)*waveSize,Math.min(24,f.deceased.length)):f.deceased.length<=24||active||stationary&&i<24||!crews&&i>=Math.max(0,f.laid-8)&&i<Math.max(last+8,f.laid);
  if(active&&(moving||farewell||hasBearers(f)&&f.stage==='gathering')||outskirts&&visible){
   let progress=laid?1:0;
   if(moving){
    if(crews)progress=f.bierProgress[i];
    else{
     const total=routeLength(f.procession),remaining=routeLength([f.coffin,...f.procession.slice(f.bierRouteIndex)]);
     progress=total?clamp(1-remaining/total,0,1):1;
    }
   }
   const point=ritualBierPoint(layout,f,i,progress);
   slot={x:point.x,y:point.y};bierYaw=point.yaw;
  }
  const direction={x:Math.sin(bierYaw),y:Math.cos(bierYaw)},lateral={x:Math.cos(bierYaw),y:-Math.sin(bierYaw)};
  const crewSize=crews?(crews[i]?.length??0):adults.length;
  const restingHeight=hasBearers(f)&&crewSize<=2?.0225:.16;
  let height=restingHeight;
  if(active&&crewSize>=2&&(moving||farewell)){
   const lift=f.ritualVersion===2&&moving?1:clamp(f.timer/1.2,0,1);
   height=restingHeight+(1.12-restingHeight)*(farewell?1-lift:lift);
  }
  const group=active&&(moving||farewell&&f.timer<1.2)?crews?crews[i]:adults.slice((i-first)*(adults.length>=4?4:Math.max(1,adults.length)),(i-first+1)*(adults.length>=4?4:Math.max(1,adults.length))):[];
  const walking=moving&&(!hasBearers(f)||f.timer>1.2&&(!crews||f.bierProgress[i]<1));
  const carriers=group.map((c,k)=>{const side=k%2?-1:1,long=group.length>=4?(k<2?-.13:.13):hasBearers(f)&&group.length===3?(k-1)*.13:0,x=slot.x+lateral.x*side*.09+direction.x*long,y=slot.y+lateral.y*side*.09+direction.y*long,grip={x:slot.x+lateral.x*side*.063+direction.x*long,y:slot.y+lateral.y*side*.063+direction.y*long,height};
   if(hasBearers(f)&&group.length===2){
    const end=k===0?1:-1,stand={x:slot.x+direction.x*end*.19,y:slot.y+direction.y*end*.19};
    const grip={x:slot.x+direction.x*end*.18,y:slot.y+direction.y*end*.18,height:height+.133};
    return {id:c.id,...stand,yaw:bierYaw,walking,hands:{left:{...grip,x:grip.x-lateral.x*.063,y:grip.y-lateral.y*.063},right:{...grip,x:grip.x+lateral.x*.063,y:grip.y+lateral.y*.063}}};
   }
   if(group.length===1){const offset=hasBearers(f)?.235:.30,stand={x:slot.x+direction.x*offset,y:slot.y+direction.y*offset},handle={x:slot.x+direction.x*.22,y:slot.y+direction.y*.22,height:hasBearers(f)?.99:.90};return {id:c.id,...stand,yaw:bierYaw,walking,pullingSledge:hasBearers(f),hands:{left:{...handle,x:handle.x-lateral.x*.025,y:handle.y-lateral.y*.025},right:{...handle,x:handle.x+lateral.x*.025,y:handle.y+lateral.y*.025}}};}
   return {id:c.id,x,y,yaw:bierYaw,walking,hands:{left:{x:grip.x-direction.x*.025,y:grip.y-direction.y*.025,height},right:{x:grip.x+direction.x*.025,y:grip.y+direction.y*.025,height}}};});
  return {id:`funeral-bier-${d.id}`,deceasedId:d.id,visible,...slot,yaw:bierYaw,height,shroud:'#f4f0e5',carriers,laid,transport:stationary?'stationary':crewSize<2?'sledge':'carried'};
 });
 const stations=farewell?farewellStations(layout,f,first,s):null,laidBiers=biers.filter(b=>b.laid&&b.visible!==false);
 const assigned=new Map(biers.flatMap(b=>b.carriers.map(c=>[c.id,c]))),citizens=new Map(s.citizens.map(c=>[c.id,c]));
 const mourners=[];
 const crowd=moving&&f.ritualVersion===2?processionCrowd(s,f,layout,assigned,biers):null;
 let torchCount=0;
 const participants=f.actors.map((a,i)=>{
  const c=citizens.get(a.id);if(!c)return null;
  const carrier=assigned.get(a.id);
  if(carrier){mourners.push(a.id);return {...carrier,role:'carrier',bow:farewell?.25:0,torch:false};}
  const station=stations?.[i],approaching=farewell&&a.pending&&a.routeIndex<a.route.length;
  let position=crowd?.get(a.id)||(a.pending?c:station)||c;
  if(hasBearers(f)&&moving){
   if(!a.route.length)position=c;
  }
  const {x,y}=position;
  const nearest=station&&!approaching&&laidBiers.reduce((near,b)=>!near||Math.hypot(b.x-x,b.y-y)<Math.hypot(near.x-x,near.y-y)?b:near,null);
  const target=nearest||a.route[a.routeIndex];
  const heading=crowd?.get(a.id)?.yaw??(target&&Math.hypot(target.x-x,target.y-y)>.001?Math.atan2(target.x-x,target.y-y):yaw);
  const waiting=f.stage==='receding'&&f.timer<dispersalDelay(i,f.actors.length);
  const walking=moving&&(!hasBearers(f)||f.timer>1.2&&a.routeIndex<a.route.length)||approaching||!waiting&&(['gathering','collecting','receding','returning'].includes(f.stage)||parallelRite(f)&&f.stage==='jackals')&&a.routeIndex<a.route.length;
  const joined=!crews||a.route.length>0;
  if(joined)mourners.push(a.id);
  return {id:c.id,x,y,yaw:heading,role:'mourner',walking,bow:joined&&farewell&&!walking?.10+.05*Math.sin(clamp(f.timer/FAREWELL_SECONDS,0,1)*Math.PI):0,torch:joined&&c.age>=16&&torchCount++<8};
 }).filter(Boolean);
 const age=clamp(f.timer/waveSeconds-wave,0,1)*7;
 const jackals=f.stage==='jackals'?biers.slice(wave*3,Math.min(wave*3+3,jackalBierCount(f))).map((b,i)=>{
  // Approach the foot along the long axis. After the bite the animal steps
  // backwards with its muzzle still pointing along the resting shroud.
  const fx=Math.sin(b.yaw),fy=Math.cos(b.yaw),pull=clamp((age-4)/3,0,1);
  const fromFoot=.215+1.4*(1-clamp(age/3.65,0,1))+.62*pull;
  const x=b.x-fx*fromFoot,y=b.y-fy*fromFoot;
  b.drag={x:b.x-fx*.62*pull,y:b.y-fy*.62*pull,contact:clamp((age-3.65)/.35,0,1),pull};
  return {id:`funeral-jackal-${wave*3+i}`,kind:'jackal',x,y,yaw:b.yaw,faceX:x+fx,faceY:y+fy,behavior:age<3.65?'approaching':'pulling',walking:age<3.65||age>4,pulling:age>=3.65,bundleId:b.id};
 }):[];
 return {stage:f.stage,torches:true,gather:f.gather,coffin:null,biers,participants,mourners,jackals};
}
export function validateDesertFuneral(s){
 const f=s.funeral;if(![2,3,4].includes(f?.ritualVersion))return validateLegacyDesertFuneral(s);
 if(!Array.isArray(f.actors)||!Array.isArray(f.deceased)||!riteStages.includes(f.stage)||!Number.isSafeInteger(f.batch)||f.batch<0||f.batch>=f.deceased?.length||!Number.isSafeInteger(f.laid)||f.laid<0||f.laid>f.deceased.length)return false;
 if(hasBearers(f)&&(!Array.isArray(f.bearers)||f.bearers.length>(parallelRite(f)?4*f.deceased.length:4)||new Set(f.bearers).size!==f.bearers.length||f.bearers.some(id=>!f.actors.some(a=>a?.id===id)||!s.citizens.some(c=>c.id===id&&c.age>=16))))return false;
 if(parallelRite(f)){
  const progress=f.bierProgress,count=Array.isArray(progress)?progress.length:-1;
  if(count<0||count>f.deceased.length||count>f.bearers.length||f.bearers.length>4*count||f.stage==='collecting'||!count&&!farewellInPlace(f))return false;
  if(progress.some(value=>!Number.isFinite(value)||value<0||value>1||f.stage==='gathering'&&value!==0||!['gathering','procession'].includes(f.stage)&&value!==1))return false;
 }
 const size=capacity(s,f),expectedLaid=['receding','jackals','returning'].includes(f.stage)?f.deceased.length:Math.min(f.deceased.length,(f.batch+(f.stage==='collecting'?1:0))*size);if(f.batch>=Math.ceil(f.deceased.length/size)||f.laid!==expectedLaid)return false;
 const legacy={...f};delete legacy.ritualVersion;if(hasBearers(f))delete legacy.bearers;if(parallelRite(f))delete legacy.bierProgress;delete legacy.batch;delete legacy.laid;legacy.stage=['gathering','procession','jackals','returning'].includes(f.stage)?f.stage:'procession';
 // The legacy structural validator also checks every route and deceased identity.
 const valid=validateLegacyDesertFuneral({...s,funeral:legacy});if(valid)navigation.set(f,navigator(s,f.gather,.19));return valid;
}

// Older builds allowed a new site across a prepared family procession. Only
// replan a body route which has never begun; all recorded participants stay put.
export function recoverUnstartedFuneralRoute(s){
 const f=s.funeral;
 if(f?.style!=='desert'||f.scope!=='family'||f.ritualVersion!==4||f.stage!=='gathering'||
  f.bierRouteIndex!==0||f.batch!==0||f.laid!==0||!Array.isArray(f.bierProgress)||!f.bierProgress.length||
  f.bierProgress.some(p=>p!==0)||!f.coffin||!f.gather||f.coffin.x!==f.gather.x||f.coffin.y!==f.gather.y)return false;
 const beforeSites={...s,buildings:s.buildings.filter(b=>b.construction?.kind!=='new')};
 if(beforeSites.buildings.length===s.buildings.length||!validateDesertFuneral(beforeSites))return false;
 const entry=navigator(s,f.gather),clear=route=>route.every((p,i)=>entry.free(p)&&(!i||entry.clear(route[i-1],p)));
 // No actor position, approach, departure, or completed building may be repaired.
 if(f.actors.some(a=>{const c=s.citizens.find(c=>c.id===a.id);return !c||c.waterTrip||c.pantryFood>0||c.seedFood>0||c.clothingLoad>0||Object.values(c.cargo||{}).some(n=>n>0)||Object.values(c.buildCargo||{}).some(n=>n>0)||!entry.free(c)||!clear(a.route)||a.departure!==null&&!clear(a.departure);})||clear(f.procession))return false;
 const route=navigator(s,f.gather,.19).route(f.gather,f.boundary);
 const candidate={...f,procession:route};
 if(!route.length||!validateDesertFuneral({...s,funeral:candidate}))return false;
 f.procession=route;
 navigation.delete(f);ritualLayouts.delete(f);
 return true;
}
