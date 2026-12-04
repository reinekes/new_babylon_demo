import {navigationSegmentClear,obstacleIndex} from '../navigation.js';

export function createConfirmedMotion(){
 let state,wall=0,duration=0,live=false,overflow=false,simTime=null,frame=0,obstacles;
 const walking=[],stats={eligible:0,lastVisible:0,motionFrames:0,visibleMoves:0};
 function begin(city,now){
  frame++;walking.length=0;obstacles=undefined;stats.eligible=0;stats.lastVisible=0;
  if(!city){live=false;state=undefined;return;}
  const interval=now-wall;
  live=state===city&&city.simTime>simTime&&interval>0&&interval<=300;
  overflow=!!(city.riverFlood||city.funeral||city.festival||city.miracleCelebration);
  duration=Math.min(140,Math.max(32,interval));wall=now;state=city;simTime=city.simTime;
 }
 function prepare(p,c,x,y,z){
  const route=c.waterTrip?.route||c.route,index=c.waterTrip?.index??c.routeIndex,a=route?.[index-1],b=route?.[index];
  const eligible=c.walking&&a&&b&&!c.controlled&&!c.activity&&!c.homeVisit&&!c.freightHandoff&&!c.freightCart&&!c.guardPost&&!c.swimming&&!c.eventContact&&!c.miracleContact&&!c.funeralContact&&!c.festivalContact&&!c.waterDip&&!c.floodShelter&&!c.fireShelter;
  const prev=p.confirmed,previousSegment=p.segment;
  p.segment=null;
  if(!eligible||overflow){p.confirmed=null;return;}
  p.confirmed={state,frame,x,y,z,ax:a.x,az:a.y,bx:b.x,bz:b.y,phase:c.phase};
  if(!prev||prev.state!==state||prev.frame!==frame-1)return;
  if(!live||prev.phase!==c.phase||prev.ax!==a.x||prev.az!==a.y||prev.bx!==b.x||prev.bz!==b.y)return;
  const distance=Math.hypot(x-prev.x,z-prev.z);
  // A turn, long jump, ramp or foot-height change belongs to the full presentation.
  if(distance<.001||distance>1.3||Math.abs(y-prev.y)>.006)return;
  // All walkers in this confirmed city update share one obstacle lookup.
  obstacles??=obstacleIndex(state.buildings||[]);
  if(!navigationSegmentClear(state,{x:prev.x/6,y:prev.z/6},{x:x/6,y:z/6},obstacles))return;
  p.segment={x:prev.x,y:prev.y,z:prev.z,dx:x-prev.x,dy:y-prev.y,dz:z-prev.z};
  // If a confirmation arrived early, finish the previous checked edge first.
  // Never rewind the resident to the start of an edge already shown on screen.
  if(previousSegment){
   const {x:sx,y:sy,z:sz}=p.root.position,gap=Math.hypot(sx-prev.x,sz-prev.z);
   if(gap>.001&&gap<=1.3&&Math.abs(sy-prev.y)<=.006&&navigationSegmentClear(state,{x:sx/6,y:sz/6},{x:prev.x/6,y:prev.z/6},obstacles)){
    p.segment.lead={x:sx,y:sy,z:sz,dx:prev.x-sx,dy:prev.y-sy,dz:prev.z-sz,fraction:gap/(gap+distance)};
   }
  }
  const start=p.segment.lead||p.segment;
  p.root.position.copyFromFloats(start.x,start.y,start.z);walking.push(p);stats.eligible++;
 }
 function present(now,planes,move,flush){
  const t=Math.max(0,Math.min(1,(now-wall)/duration));
  if(!live||!walking.length||!(t>0))return false;
  let changed=false,touched=false;stats.lastVisible=0;
  for(const p of walking){
   const q=p.segment;
   if(!q||p.root.isDisposed())continue;
   const lead=q.lead,point=lead&&t<lead.fraction?lead:q;
   const f=!lead?t:point===lead?t/lead.fraction:(t-lead.fraction)/(1-lead.fraction);
   const x=point.x+point.dx*f,y=point.y+point.dy*f,z=point.z+point.dz*f,shown=p.root.position;
   if(shown.x===x&&shown.y===y&&shown.z===z)continue;
   // Show a frame only for real motion inside the current camera volume.
   const outside=planes?.some(({normal,d})=>normal.x*x+normal.y*(y+.8)+normal.z*z+d<0);
   if(outside&&t<1)continue;
   shown.copyFromFloats(x,y,z);move(p);touched=true;
   if(!outside){changed=true;stats.lastVisible++;}
  }
  if(touched)flush();
  if(changed){stats.motionFrames++;stats.visibleMoves+=stats.lastVisible;}
  if(t===1)walking.length=0;
  return changed;
 }
 return {begin,prepare,present,stats};
}
