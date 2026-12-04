import {roadsideNature,sceneryObstacleKey,solidIndex,solidClearance} from './street-obstacles.js';
import {isDryPoint,onBridge,worldWidth,worldHeight} from './world.js';
import {navigationSegmentClear,obstacleIndex} from './navigation.js';
import {floodFootprint,floodPhase,floodProtectionRevision,floodedSegment} from './river-flood.js';

const EPSILON=1e-6;
const MAX_WEAR=32;
const DECAY_SECONDS=36;
const MAX_CART_WEAR=6;
const CART_DECAY_SECONDS=90;
const LEVEL_THRESHOLD=[1.6,2.8,4.4,6.2];
const cache=new WeakMap(),terrainCache=new WeakMap();
const residentEdges=new WeakMap();

export function footpathId(a,b){
 const key=p=>`${p.x+.5},${p.y+.5}`;
 const from=key(a),to=key(b);
 return `road:${from<to?`${from}|${to}`:`${to}|${from}`}`;
}
function wearAt(path,time){return Math.max(0,path.wear-Math.max(0,time-path.at)/DECAY_SECONDS);}
function cartWearAt(path,time){return path.cartWear?Math.max(0,path.cartWear-Math.max(0,time-path.cartAt)/CART_DECAY_SECONDS):0;}
// Distance is accumulated in full-edge traversals. The displayed width is
// continuous; planning uses eight bands so a single footstep cannot churn
// every cached trip in the city.
const routeBand=wear=>Math.min(8,Math.floor((wear+1.5)/4));
const trafficSnapshots=new WeakMap();
// External replication can add an edge or alter a wear band in this array
// without going through recordFootsteps on this thread.
export function invalidateFootpathIndexes(s){
 cache.delete(s);
 trafficSnapshots.delete(s);
}

export function routingTraffic(s){
 const time=s.simTime||0,paths=s.footpaths;
 if(!paths?.length)return null;
 const previous=trafficSnapshots.get(s);
 if(previous?.paths===paths&&time>=previous.time&&time<=previous.until)return previous.bands.size?previous:null;
 const bands=new Map();let until=Infinity,maxBand=0;
 let same=previous?.paths===paths&&time>=previous.time;
 for(const path of paths){
  const wear=wearAt(path,time),band=routeBand(wear);
  if(!band)continue;
  const a=`${path.a.x+.5},${path.a.y+.5}`,b=`${path.b.x+.5},${path.b.y+.5}`;
  const edge=a+'>'+b;
  bands.set(edge,band);bands.set(b+'>'+a,band);
  if(same&&previous.bands.get(edge)!==band)same=false;
  maxBand=Math.max(maxBand,band);
  until=Math.min(until,time+(wear-(band*4-1.5))*DECAY_SECONDS);
 }
 // Another passage may postpone the predicted decay without changing a band.
 // Preserve both route caches when every routing weight is still identical.
 if(same&&bands.size===previous.bands.size){
  previous.time=time;previous.until=until;return bands.size?previous:null;
 }
 const snapshot={paths,time,until,bands,maxBand};trafficSnapshots.set(s,snapshot);
 return bands.size?snapshot:null;
}
function routeStart(from,to){
 if(Math.abs(to.x+.5-Math.round(to.x+.5))>EPSILON||Math.abs(to.y+.5-Math.round(to.y+.5))>EPSILON)return null;
 const dx=to.x-from.x,dy=to.y-from.y,absX=Math.abs(dx),absY=Math.abs(dy);
 if(absX>1+EPSILON||absY>1+EPSILON||Math.max(absX,absY)<EPSILON)return null;
 if(absX>EPSILON&&absY>EPSILON&&Math.abs(absX-absY)>EPSILON)return null;
 return {x:to.x-(absX>EPSILON?Math.sign(dx):0),y:to.y-(absY>EPSILON?Math.sign(dy):0)};
}
function terrainAccess(s){
 const flood=floodPhase(s)==='active'?s.riverFlood:null;
 const buildings=s.buildings||[],key=buildings.map(b=>`${b.type}:${b.x},${b.y}:${b.footprint||1}:${b.construction?.kind||''}:${b.type==='cityGate'?b.rotation||0:''}`).join('|')+(flood?`/flood:${flood.along}:${flood.bank}:${floodProtectionRevision(s)}`:'');
 const natureKey=sceneryObstacleKey(s);
 let view=terrainCache.get(s);
 if(view?.natureKey!==natureKey||view?.key!==key||view.river!==s.world?.river||view.lakes!==s.world?.lakes||view.lakeCount!==s.world?.lakes?.length){
  view={key,natureKey,river:s.world?.river,lakes:s.world?.lakes,lakeCount:s.world?.lakes?.length,obstacles:obstacleIndex(buildings),flooded:flood&&floodFootprint(s,flood),controls:new Map(),edgeSolids:new Map(),offsets:new Map(),bridges:buildings.filter(b=>b.type==='bridge')};
  terrainCache.set(s,view);
 }
 return view;
}
function footpathAccess(s,navigation){
 const passability=new Map();
 return (id,a,b)=>{
  if(passability.has(id))return passability.get(id);
  const x=(a.x+b.x)/2,y=(a.y+b.y)/2;
  // Walking uses its existing obstacle and terrain rules. Bridges have their
  // own surface and must never acquire a dirt overlay.
  const dry=!(navigation.flooded&&floodedSegment(navigation.flooded,a,b))&&!onBridge(navigation.bridges||s.buildings||[],x,y,s)&&navigationSegmentClear(s,a,b,navigation.obstacles);
  passability.set(id,dry);
  return dry;
 };
}
const accessByTopology=new WeakMap();
function cachedFootpathAccess(s,navigation=terrainAccess(s)){
 let access=accessByTopology.get(navigation);
 if(!access){access=footpathAccess(s,navigation);accessByTopology.set(navigation,access);}
 return access;
}
function pathIndex(s,time){
 let index=cache.get(s);
 if(index?.paths!==s.footpaths||!index){
  const paths=s.footpaths??=[];
  index={paths,byId:new Map(paths.map(path=>[footpathId(path.a,path.b),path])),nextCleanup:Math.floor(time/DECAY_SECONDS)*DECAY_SECONDS};
  cache.set(s,index);
 }
 if(time>=index.nextCleanup){
  const cleanupAt=Math.floor(time/DECAY_SECONDS)*DECAY_SECONDS;
  index.nextCleanup=cleanupAt+DECAY_SECONDS;
  for(let i=index.paths.length-1;i>=0;i--){
   const path=index.paths[i];
   if(wearAt(path,cleanupAt)>0||cartWearAt(path,cleanupAt)>0)continue;
   index.byId.delete(footpathId(path.a,path.b));
   index.paths.splice(i,1);
  }
 }
 return index;
}

// A complete diagonal and a complete cardinal passage each contribute one
// unit. Earth tracks form without spending materials or creating paving orders.
export function recordFootsteps(s,from,to,distance,navigation,wheeled=false){
 if(distance<=EPSILON)return;
 const origin=routeStart(from,to);
 if(!origin)return;
 const time=s.simTime||0,id=footpathId(origin,to);
 if(!cachedFootpathAccess(s,navigation)(id,origin,to))return;
 const index=pathIndex(s,time);
 let path=index.byId.get(id);
 if(!path){
  const end={x:to.x,y:to.y};
  const [a,b]=origin.x<end.x||origin.x===end.x&&origin.y<end.y?[origin,end]:[end,origin];
  path={a,b,wear:0,at:time};
  index.byId.set(id,path);
  index.paths.push(path);
 }
 const before=wearAt(path,time),length=Math.hypot(to.x-origin.x,to.y-origin.y);
 if(wheeled){
  path.cartWear=Math.min(MAX_CART_WEAR,cartWearAt(path,time)+distance/length);
  path.cartAt=time;
 }
 path.wear=Math.min(MAX_WEAR,before+distance/length);
 if(routeBand(before)!==routeBand(path.wear))trafficSnapshots.delete(s);
 path.at=time;
}

export function visibleFootpaths(s,finishedIds=null){
 const result=[];
 if(!s.footpaths?.length)return result;
 const view=terrainAccess(s),access=cachedFootpathAccess(s,view);
 for(const path of s.footpaths||[]){
  const time=s.simTime||0,wear=wearAt(path,time),cartWear=cartWearAt(path,time);
  if(wear<LEVEL_THRESHOLD[0]&&cartWear<.35)continue;
  const id=footpathId(path.a,path.b);
  if(finishedIds?.has(id)||!access(id,path.a,path.b))continue;
  const level=Math.max(1,LEVEL_THRESHOLD.filter(threshold=>wear>=threshold).length);
  result.push({id,a:path.a,b:path.b,level,traffic:wear/MAX_WEAR,cartTraffic:Math.sqrt(cartWear/MAX_CART_WEAR),control:footpathControl(s,view,id,path.a,path.b)});
 }
 return result;
}

// All streets crossing a point share a ground offset. Coordinates vary over
// several plots, so a long street keeps its sweep through grid junctions.
function nearbySolids(s,view,a,b){
 view.solids??=solidIndex(roadsideNature(s).solids);
 return view.solids(a,b);
}
const walkerMargin=.13;
function placeJunction(s,view,p,offset){
 const near=nearbySolids(s,view,p);
 const clear=q=>near.every(o=>solidClearance(o,q,q)>=walkerMargin+.025);
 const start={x:p.x+offset.x,y:p.y+offset.y};if(clear(start))return offset;
 // A tree can stand on a saved node. Every incident edge must use the same
 // adjusted junction regardless of its own orientation or traversal order.
 for(let step=1;step<=12;step++)for(let i=0;i<16;i++){
  const angle=(i+.5)*Math.PI/8,distance=step*.055;
  const q={x:start.x+Math.cos(angle)*distance,y:start.y+Math.sin(angle)*distance};
  if(clear(q)&&isDryPoint(s,q.x,q.y)&&!onBridge(view.bridges,q.x,q.y,s)&&navigationSegmentClear(s,p,q,view.obstacles))return {x:q.x-p.x,y:q.y-p.y};
 }
 return offset;
}
function groundOffset(s,view,x,y,junction=false){
 const key=(junction?'node:':'')+x+','+y;
 if(view.offsets.has(key))return view.offsets.get(key);
 const phase=(s.world?.seed||0)*.013;
 // Slow shifts in direction give adjoining lanes different lengths of bend.
 // The same continuous drift also places walkers over the worn ground.
 const dx=.101*Math.sin(y*.66+x*.21-phase+.74*Math.sin(x*.28-y*.19+phase))+.032*Math.sin(x*.64-y*.43+phase);
 const dy=.106*Math.sin(x*.75+y*.28+phase+.68*Math.sin(y*.35+x*.21-phase))+.034*Math.cos(x*.35-y*.70-phase);
 let room=1;
 for(let xx=Math.floor(x);xx<=Math.ceil(x);xx++)for(let yy=Math.floor(y);yy<=Math.ceil(y);yy++){
  for(const box of view.obstacles.get(xx+','+yy)||[]){
   const clearance=Math.hypot(Math.max(box.minX-x,x-box.maxX,0),Math.max(box.minY-y,y-box.maxY,0));
   room=Math.min(room,Math.max(0,(clearance-.06)/.37));
  }
 }
 for(const [ox,oy] of [[0,0],[-.23,-.23],[-.23,.23],[.23,-.23],[.23,.23]]){
  if(!isDryPoint(s,x+ox,y+oy)||onBridge(view.bridges,x+ox,y+oy,s)){room=0;break;}
 }
 room=room*room*(3-2*room);
 let offset={x:dx*room,y:dy*room};
 if(junction)offset=placeJunction(s,view,{x,y},offset);
 view.offsets.set(key,offset);return offset;
}

function footpathControl(s,view,id,from,to){
 if(view.controls.has(id))return view.controls.get(id);
 const [a,b]=from.x<to.x||from.x===to.x&&from.y<to.y?[from,to]:[to,from];
 let control=null;
 if(!onBridge(view.bridges,(a.x+b.x)/2,(a.y+b.y)/2,s)&&navigationSegmentClear(s,a,b,view.obstacles)){
  const along=t=>groundOffset(s,view,a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t,t===0||t===1);
  const start=along(0),end=along(1);
  // Opposite segments evaluate the same gradient at a junction. Convert it
  // to Bézier handles so their verges and walkers share the incoming heading.
  const handle=(point,t,sign)=>{
   if(!point.x&&!point.y)return point;
   const back=along(t-.25),front=along(t+.25);
   return {x:point.x+sign*(front.x-back.x)*2/3,y:point.y+sign*(front.y-back.y)*2/3};
  };
  const offsets=[start,handle(start,0,1),handle(end,1,-1),end];
  const solids=nearbySolids(s,view,a,b).filter(o=>solidClearance(o,a,b)<1.05);
  if(solids.some(o=>solidClearance(o,a,b)<.48)){
   const dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy);
   const first=footpathRibbonPoint(a,b,offsets,0);
   // The quartic lateral displacement has zero slope at both ends. Try
   // offsets on both sides and use the gentlest bend with walking clearance.
   let best=null,bestScore=-Infinity;
   search:for(const [broad,skew] of [[0,0],[.65,0],[1,0],[.65,-.85],[.65,.85],[0,-.85],[0,.85]]){
    candidate:for(const amplitude of [0,.05,-.05,.12,-.12,.20,-.20,.29,-.29,.39,-.39,.50,-.50,.62,-.62,.75,-.75,.88,-.88]){
     if(!amplitude&&(broad||skew))continue;
     const bump={x:-dy/length*amplitude,y:dx/length*amplitude,skew,broad};
     offsets.bump=bump;
     const samples=[first];let room=Infinity,cartRoom=Infinity;
     for(let i=0;i<=20;i++){
      const t=i/20,next=i?footpathRibbonPoint(a,b,offsets,t):first;
      const tangent=footpathRibbonTangent(a,b,offsets,t),length=Math.hypot(tangent.x,tangent.y)||1;
      const ex=tangent.x/length,ey=tangent.y/length;
      for(const o of solids){
       room=Math.min(room,solidClearance(o,samples.at(-1),next));
       // Both directions of the route share this curve. Include the wheel
       // overhang, hubs and front rail of a cart pushed ahead of its porter.
       const ox=o.x-next.x,oy=o.y-next.y,along=Math.abs(ox*ex+oy*ey),across=Math.abs(ox*ey-oy*ex);
       const gap=Math.hypot(Math.max(0,.10-along,along-.315),Math.max(0,across-.115))-o.radius;
       cartRoom=Math.min(cartRoom,gap);
      }
      // Both scores are minima over the entire curve. Later samples cannot
      // rescue a candidate that already ties or loses to a legal alternative.
      if(room-.085<=bestScore||cartRoom<=bestScore)continue candidate;
      if(i)samples.push(next);
     }
     const score=Math.min(room-.085,cartRoom);
     if(score<=bestScore)continue;
     const legal=samples.every((q,i)=>isDryPoint(s,q.x,q.y)&&!onBridge(view.bridges,q.x,q.y,s)&&(!i||navigationSegmentClear(s,samples[i-1],q,view.obstacles)));
     if(!legal)continue;
     best=bump;bestScore=score;
     if(room>=walkerMargin+.012&&cartRoom>.012)break search;
    }
   }
   if(best&&(best.x||best.y||offsets.some(d=>d.x||d.y))){
    if(best.x||best.y)offsets.bump=best;else delete offsets.bump;
    offsets.solids=solids;
    control=offsets;
   }
  }else if(offsets.some(d=>d.x||d.y)){
   let prev=footpathRibbonPoint(a,b,offsets,0),clear=true;
   for(let i=1;i<=8;i++){
    const next=footpathRibbonPoint(a,b,offsets,i/8);
    if(!isDryPoint(s,next.x,next.y)||onBridge(view.bridges,next.x,next.y,s)||!navigationSegmentClear(s,prev,next,view.obstacles)){clear=false;break;}
    prev=next;
   }
   if(clear)control=offsets;
  }
 }
 view.controls.set(id,control);return control;
}

// Take the topology snapshot once for the complete Canvas or WebGL road pass.
export function streetCurveLookup(s){
 const view=terrainAccess(s);
 const lookup=(a,b,id=footpathId(a,b))=>footpathControl(s,view,id,a,b);
 lookup.revision=view;lookup.bridges=view.bridges;
 lookup.obstacles=(a,b,id=footpathId(a,b))=>{
  if(!view.edgeSolids.has(id)){
   const close=nearbySolids(s,view,a,b).filter(o=>solidClearance(o,a,b)<.70);
   view.edgeSolids.set(id,close.length?close:null);
  }
  return view.edgeSolids.get(id);
 };
 return lookup;
}

export function residentFootpathPositions(s){
 let view;
 return c=>{
  if(c.waterTrip?.fire||c.floodShelter||c.fireShelter||c.controlled||c.eventContact||c.festivalContact||c.funeralContact)return null;
  const route=c.waterTrip?.route||c.route,index=c.waterTrip?.index??c.routeIndex;
  const a=route?.[index-1],b=route?.[index];
  if(!a||!b)return null;
  view??=terrainAccess(s);
  let edge=residentEdges.get(b);
  if(edge?.start!==a||edge.view!==view||edge.ax!==a.x||edge.ay!==a.y||edge.bx!==b.x||edge.by!==b.y){
   const origin=routeStart(a,b),grid=origin&&Math.abs(origin.x-a.x)<EPSILON&&Math.abs(origin.y-a.y)<EPSILON;
   const id=grid&&footpathId(a,b);
   edge={start:a,ax:a.x,ay:a.y,bx:b.x,by:b.y,view,id,control:id?footpathControl(s,view,id,a,b):null};
   residentEdges.set(b,edge);
  }
  if(!edge.control)return null;
  const dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((c.x-a.x)*dx+(c.y-a.y)*dy)/(dx*dx+dy*dy)));
  return {...footpathRibbonPoint(a,b,edge.control,t),followingFootpath:true};
 };
}

export function validateFootpaths(s){
 if(s.footpaths===undefined)return true;
 if(!Array.isArray(s.footpaths)||s.footpaths.length>(worldWidth(s)+1)*(worldHeight(s)+1)*4)return false;
 const seen=new Set(),validPoint=p=>p&&Number.isInteger(p.x+.5)&&Number.isInteger(p.y+.5)&&p.x>=-.5&&p.y>=-.5&&p.x<=worldWidth(s)-.5&&p.y<=worldHeight(s)-.5;
 for(const path of s.footpaths){
  if(!path||!validPoint(path.a)||!validPoint(path.b)||!routeStart(path.a,path.b)||
    !Number.isFinite(path.wear)||path.wear<=0||path.wear>MAX_WEAR||!Number.isFinite(path.at)||path.at<0||path.at>s.simTime+EPSILON)return false;
  const id=footpathId(path.a,path.b);
  if(path.cartWear!==undefined||path.cartAt!==undefined){
   if(!Number.isFinite(path.cartWear)||path.cartWear<=0||path.cartWear>MAX_CART_WEAR||
    !Number.isFinite(path.cartAt)||path.cartAt<0||path.cartAt>path.at+EPSILON)return false;
  }
  if(seen.has(id))return false;
  seen.add(id);
 }
 return true;
}

export function footpathRibbonPoint(a,b,control,t){
 const x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t;
 if(!control)return {x,y};
 const u=a.x<b.x||a.x===b.x&&a.y<b.y?t:1-t,v=1-u;
 const k0=v*v*v,k1=3*u*v*v,k2=3*u*u*v,k3=u*u*u;
 const bump=control.bump,broad=bump?.broad||0,arch=4*u*v;
 const weight=arch*(broad+(1-broad)*arch)*(1+(bump?.skew||0)*(1-2*u));
 return {x:x+control[0].x*k0+control[1].x*k1+control[2].x*k2+control[3].x*k3+(bump?bump.x*weight:0),
  y:y+control[0].y*k0+control[1].y*k1+control[2].y*k2+control[3].y*k3+(bump?bump.y*weight:0)};
}

export function footpathRibbonTangent(a,b,control,t){
 const dx=b.x-a.x,dy=b.y-a.y;
 if(!control)return {x:dx,y:dy};
 const sign=a.x<b.x||a.x===b.x&&a.y<b.y?1:-1,u=sign===1?t:1-t,v=1-u;
 const [a0,a1,a2,a3]=control,k0=3*sign*v*v,k1=6*sign*u*v,k2=3*sign*u*u;
 const bump=control.bump,broad=bump?.broad||0,skew=bump?.skew||0,arch=4*u*v;
 const slope=sign*(4*(1-2*u)*(broad+2*(1-broad)*arch)*(1+skew*(1-2*u))-2*skew*arch*(broad+(1-broad)*arch));
 return {x:dx+(a1.x-a0.x)*k0+(a2.x-a1.x)*k1+(a3.x-a2.x)*k2+(bump?bump.x*slope:0),
  y:dy+(a1.y-a0.y)*k0+(a2.y-a1.y)*k1+(a3.y-a2.y)*k2+(bump?bump.y*slope:0)};
}
