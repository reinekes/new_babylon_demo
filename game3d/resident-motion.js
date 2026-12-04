import {gatheringContact} from './gathering-contacts.js';
import {clinicProvider} from './clinic-contacts.js';
import {serviceWorkContact,canalWorkContact} from '../service-court.js';
import {footprintSize} from '../footprints.js';
import {workstationFor} from './workstations.js';
import {isDryPoint,onBridge} from '../world.js';

// Stable identity variation belongs to the view; it never enters a save or a route.
export function residentMotion(id){
 let hash=2166136261;for(const ch of String(id??0))hash=Math.imul(hash^ch.charCodeAt(0),16777619)>>>0;
 hash=Math.imul(hash^(hash>>>16),2246822507)>>>0;hash=Math.imul(hash^(hash>>>13),3266489909)>>>0;hash=(hash^(hash>>>16))>>>0;
 const unit=n=>((hash>>>n)&255)/255;
 return {width:.80+unit(0)*.40,height:.89+unit(8)*.22,gait:.83+unit(16)*.34,phase:unit(0)*Math.PI*2,stride:.012+unit(8)*.018};
}

// The shipped GLB contains two complete strides in 104 frames at 60 fps.
// Each planted foot travels about .62m backwards per stance: 4 * .62m per clip.
// Verified against foot_l/foot_r transform tracks, not the simulation clock.
// Modest pelvic narrowing only: never replace authored lower-limb rotations.
export const RESIDENT_STANCE=Object.freeze({hipWidthScale:.84});
export const RESIDENT_WALK={authoredMetres:2.48,frames:104,fps:60};
export function residentWalkPhase(phase,metres,forwardScale=1,authoredMetres=RESIDENT_WALK.authoredMetres){
 return (phase+Math.max(0,metres)/(authoredMetres*Math.max(.1,forwardScale)))%1;
}
export function residentIdentity(id){
 const m=residentMotion(id),n=Math.round(m.phase/(Math.PI*2)*255);
 return {hair:n%4,beard:Math.floor(n/4)%4,skin:Math.floor(n/16)%5,cloth:Math.floor(n/3)%7,
  headWidth:.88+(n%7)*.04,headHeight:.91+(Math.floor(n/7)%6)*.035};
}

// Resolve actual visible neighbours only, keeping route coordinates, cargo and IDs intact.
// A small spatial hash avoids an all-pairs pass in the large city.
export function residentViewPositions(state,citizens,previousLane){
 const cells=new Map(),result=new Map(),gap=.10,workSlots=new Map(),obstacles=new Map(),bridges=[];
 const tileKey=(x,y)=>`${x},${y}`;
 for(const b of state.buildings||[]){
  if(b.type==='bridge'){if(b.construction?.kind!=='new')bridges.push(b);continue;}
  if(['road','field','canal'].includes(b.type))continue;
  const size=footprintSize(b),bounds={b,x:b.x+(size-1)/2,y:b.y+(size-1)/2,half:size/2};
  for(let y=Math.round(b.y);y<=Math.round(b.y+size-1);y++)for(let x=Math.round(b.x);x<=Math.round(b.x+size-1);x++){
   const key=tileKey(x,y);
   if(!obstacles.has(key))obstacles.set(key,[]);
   obstacles.get(key).push(bounds);
  }
 }
 const solids=(x,y)=>obstacles.get(tileKey(Math.round(x),Math.round(y)));
 const fixed=c=>!c.walking&&['working','constructing','waiting','treatment'].includes(c.phase);
 // Allocate work aprons first so passing pedestrians cannot reshuffle colleagues.
 const order=[...citizens].sort((a,b)=>Number(fixed(b))-Number(fixed(a))||String(a.id).localeCompare(String(b.id)));
 function occupy(p){
  const y=Math.floor(p.y/gap),x=Math.floor(p.x/gap);
  let row=cells.get(y);
  if(!row)cells.set(y,row=new Map());
  let cell=row.get(x);
  if(!cell)row.set(x,cell=[]);
  cell.push(p);
 }
 function clear(x,y){
  const col=Math.floor(x/gap),row=Math.floor(y/gap);
  for(let dy=-1;dy<=1;dy++){
   const line=cells.get(row+dy);
   if(!line)continue;
   for(let dx=-1;dx<=1;dx++){
    const nearby=line.get(col+dx);
    if(nearby)for(const other of nearby)if(Math.hypot(other.x-x,other.y-y)<gap-.001)return false;
   }
  }
  return true;
 }
 for(const c of order){
  // Funeral rails and the solved palms share these exact presentation anchors.
  if(c.funeralContact||c.eventContact){const contact=c.funeralContact||c.eventContact;result.set(c.id,{x:contact.x,y:contact.y});continue;}
  if(c.activity?.stand&&['take-rod','hang-fish','dress-game'].includes(c.activity.task)&&Math.hypot(c.x-c.activity.stand.x,c.y-c.activity.stand.y)<(c.activity.task==='hang-fish'?.31:.22)){result.set(c.id,c.activity.stand);continue;}
  if(c.freightHandoff){result.set(c.id,{x:c.x,y:c.y});continue;}
  if(c.festivalContact){result.set(c.id,{x:c.festivalContact.x,y:c.festivalContact.y});continue;}
  let p={x:c.x,y:c.y};
  const target=c.activity?.target,workKey=target?.type?`${target.x},${target.y}`:c.activity?.kind==='healing'?`patient:${c.activity.patientId}`:null,slot=workKey?(workSlots.get(workKey)||0):0;
  let contact=null;
  if(c.clinicPlace){
   const q=c.clinicPlace;
   contact={kind:'patient',task:'recovery',building:target,stand:q.stand,target:q.target,via:q.via,seatHeight:q.seatHeight};
  }else if(c.activity?.kind==='healing'&&c.activity.stage==='working'&&!c.carrying&&!c.walking)contact=clinicProvider(c.activity.clinic,c.activity,c);
  else if(c.activity)contact=workKey?(serviceWorkContact(state,target,c,slot)||canalWorkContact(state,target,c)||workstationFor(target,c,slot)):gatheringContact(state,c);
  if(contact){workSlots.set(workKey,slot+1);const q=contact.stand;
   // Occupied hands/feet slots cannot be used even if their approach is dry.
   const clearApproach=clear(q.x,q.y)&&[0,.25,.5,.75,1].every(t=>{const x=c.x+(q.x-c.x)*t,y=c.y+(q.y-c.y)*t;return isDryPoint(state,x,y)&&!solids(x,y)?.some(o=>o.b!==contact.building&&!(contact.kind==='gathering-site'&&c.work===o.b.x+','+o.b.y)&&o.b!==target&&(o.b.x!==target.x||o.b.y!==target.y)&&Math.abs(x-o.b.x-(o.half-.5))<o.half-.04&&Math.abs(y-o.b.y-(o.half-.5))<o.half-.04);});
   if(clearApproach)p={x:q.x,y:q.y,contact};
  }
  const bridge=bridges.length>0&&onBridge(bridges,c.x,c.y,state);
  const safe=q=>{if(bridge)return onBridge(bridges,q.x,q.y,state)&&Math.abs(q.y-c.y)<.025;
   if(!isDryPoint(state,q.x,q.y))return false;
   return !solids(q.x,q.y)?.some(({x,y,half})=>{const edge=half-.035;return Math.abs(q.x-x)<edge&&Math.abs(q.y-y)<edge&&!(Math.abs(c.x-x)<edge&&Math.abs(c.y-y)<edge);});};
  // Between full samples a distant walker can keep the lateral offset on
  // the same route segment. The actual feet still move this frame. Keep the
  // ordinary solve for contacts, bridge crossings and occupied lanes.
  const cached=!bridge&&!c.activity&&!c.homeVisit&&!c.clinicPlace&&previousLane?.(c);
  if(cached){
   const q={x:c.x+cached.dx,y:c.y+cached.dy};
   if(clear(q.x,q.y)&&(!cached.dx&&!cached.dy||[.25,.5,.75,1].every(t=>safe({x:c.x+t*cached.dx,y:c.y+t*cached.dy})))){
    result.set(c.id,q);occupy(q);continue;
   }
  }
  const phase=residentMotion(c.id).phase;
  if(c.walking&&!c.followingFootpath&&!contact&&!bridge){
   const route=c.waterTrip?.route||c.route,next=route?.[c.waterTrip?.index??c.routeIndex],dx=(next?.x??c.x)-c.x,dy=(next?.y??c.y)-c.y,length=Math.hypot(dx,dy);
   if(length>1e-6){const lane=.065+.015*(phase/(Math.PI*2)),q={x:c.x+dy/length*lane,y:c.y-dx/length*lane};if([.25,.5,.75,1].every(t=>safe({x:c.x+(q.x-c.x)*t,y:c.y+(q.y-c.y)*t})))p=q;}
  }
  if(fixed(c)&&!clear(p.x,p.y)){
   const target=c.activity?.target;let dx=(target?.x??c.x)-c.x,dy=(target?.y??c.y-1)-c.y;if(Math.hypot(dx,dy)<1e-6)dy=-1;
   const length=Math.hypot(dx,dy),tangent={x:-dy/length,y:dx/length},away={x:-dx/length,y:-dy/length};
   // A deterministic line along the actual facade/field edge; a second row is
   // used only when the frontage is occupied. Never move into the work target.
   const slots=[1,-1,2,-2,3,-3];let placed=false;
   for(let row=0;row<3&&!placed;row++)for(const n of row===0?slots:[0,...slots]){
    const q={x:c.x+tangent.x*n*.115+away.x*row*.115,y:c.y+tangent.y*n*.115+away.y*row*.115};
    if(Math.hypot(q.x-c.x,q.y-c.y)<=.43&&clear(q.x,q.y)&&safe(q)){p=q;placed=true;break;}
   }
  }
  if(!fixed(c)&&!clear(p.x,p.y))for(let ring=1,done=false;ring<=4&&!done;ring++)for(let n=0;n<(ring+1)*6;n++){
   const radius=.10+(ring-1)*.06,angle=phase+n/((ring+1)*6)*Math.PI*2,q=bridge?{x:c.x+(n%2?1:-1)*radius,y:c.y}:{x:c.x+Math.cos(angle)*radius,y:c.y+Math.sin(angle)*radius};
   if(clear(q.x,q.y)&&safe(q)){p=q;done=true;break;}
  }
  result.set(c.id,p);occupy(p);
 }
 return result;
}
