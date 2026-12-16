import {fishingLampSeats} from './reference-yards.js';
import {triangleStream} from './triangle-stream.js';
import {roofAccessLayout} from './roof-access.js';
import {visualSurfaceElevation} from './lake-shore.js';
import {riverLocal,riverLength,worldFromRiver} from '../world.js';
import {riverProfileCenter} from '../district3d/river-profile.js';
import {WATER_HEIGHT} from './water.js';

const {sin,cos,PI}=Math,tau=2*PI;
const clamp=x=>Math.max(0,Math.min(1,x));
const phase=x=>x-Math.floor(x);
const seed=i=>phase(sin(i*127.1+311.7)*43758.5453);
const bell=(v,centre,width)=>{const a=clamp(1-Math.abs(v-centre)/width);return a*a*(3-2*a);};

export function valleyAir(clock,weather,seconds=0){
 const strength=kind=>(weather.previous===kind?1-(weather.blend??1):0)+(weather.type===kind?(weather.blend??1):0);
 const rain=strength('rain'),wind=strength('wind');
 return {rain,wind,mist:bell(clock.hour,6.1,2.1)*(1-wind*.76),dust:wind*(1-clock.night),
  sunset:clock.warm*(1-rain*.8),storm:rain*bell(phase((weather.start??0)*.313+seconds/23),.53,.074)};
}

// Stable world anchors. Moving the camera only changes which sites are rendered.
export function valleySites(s,focus){
 const roofs=[],flowers=[],pools=[],wharves=[];
 for(const b of s.buildings){
  if(b.construction?.kind==='new'||Math.abs(b.x*6-focus.x)>28||Math.abs(b.y*6-focus.z)>28)continue;
  const key=b.x*79+b.y*137;
  if(b.type==='house'){
   const roof=roofAccessLayout(b,s);if(!roof)continue;
   const a=(b.rotation||0)*PI/2,u=roof.x-roof.side*.62,v=roof.z-.18;
   roofs.push({key,x:b.x*6+u*cos(a)+v*sin(a),z:b.y*6+v*cos(a)-u*sin(a),
    y:roof.height+visualSurfaceElevation(b.x,b.y,s)+.04});
  }else if(b.type==='fishing'){
   const [u,h,v]=fishingLampSeats[0],a=(b.rotation||0)*PI/2;
   wharves.push({key,x:b.x*6+u*cos(a)+v*sin(a),y:h+.11,z:b.y*6+v*cos(a)-u*sin(a)});
  }else if(['garden','field','reed'].includes(b.type)){
   flowers.push({key,x:b.x*6,z:b.y*6,y:Math.max(0,visualSurfaceElevation(b.x,b.y,s))});
  }
 }
 const {along,across}=riverLocal(focus.x/6,focus.z/6,s);
 for(let i=Math.floor(along)-5;i<=along+5;i++){
  if(i<0||i>=riverLength(s)||Math.abs(across-riverProfileCenter(i,s))>6)continue;
  const p=worldFromRiver(riverProfileCenter(i,s)+(seed(i)-.5)*1.12,i,s);
  if(s.buildings.some(b=>b.type==='bridge'&&Math.abs(riverLocal(b.x,b.y,s).along-i)<1.4))continue;
  pools.push({key:i+731,x:p.x*6,z:p.y*6,y:WATER_HEIGHT});
 }
 const near=p=>(p.x-focus.x)**2+(p.z-focus.z)**2;
 const nearest=(list,count)=>list.sort((a,b)=>near(a)-near(b)).slice(0,count);
 return {roofs:nearest(roofs,5),flowers:nearest(flowers,6),pools:nearest(pools,8),wharves:nearest(wharves,4)};
}

export function paintValley(sites,time,clock,air,solid,haze,focus){
 const tri=solid.tri,soft=haze.tri,stats={birds:0,butterflies:0,fish:0,rings:0,rain:0,dust:0,mist:0};
 function oval(x,y,z,w,h,d,color){
  const front=[x+w,y,z],back=[x-w,y,z],top=[x,y+h,z],base=[x,y-h,z];
  for(const sign of [-1,1]){
   const flank=[x,y,z+sign*d];
   tri(front,top,flank,color);tri(back,top,flank,color,.84);
   tri(front,base,flank,color,.69);tri(back,base,flank,color,.62);
  }
 }
 function ring(x,z,u,size){
  const r=.07+u*size,w=.035*(1-u),y=WATER_HEIGHT+.033;
  const point=(i,r)=>[x+r*cos(i*PI/8),y,z+r*sin(i*PI/8)];
  for(let i=0;i<16;i++){
   const a=point(i,r),b=point(i+1,r),c=point(i,r+w),d=point(i+1,r+w);
   tri(a,b,c,0xc0e1dc,.72);tri(c,b,d,0xc0e1dc,.82);
  }
  stats.rings++;
 }
 if(clock.night>.1)for(const {x,y,z,key} of sites.wharves||[]){
  const h=(.21+.037*sin(key+time*8))*clock.night;
  oval(x,y-.05,z,.148,.063,.14,0xa3613e);
  oval(x,y+h*.47,z,.076,h*.71,.078,0xffdc73);
  for(let i=0;i<10;i++){
   const edge=j=>[x+.62*cos(j*tau/10),y+h*.5+.62*sin(j*tau/10),z];
   haze.fan([x,y+h*.5,z],edge(i),edge(i+1),0xff8b23,.36*clock.night);
  }
  stats.lamps=(stats.lamps||0)+1;
 }
 if(clock.night<.92)for(const p of sites.roofs){
  const u=phase(time*.075+seed(p.key)),hop=bell(u,.32,.022),flight=air.reduced?0:bell(u,.77,.21);
  const x=p.x+flight*2.7,z=p.z+flight*sin(u*tau*2),y=p.y+.21+hop*.16+flight*2.54;
  const head=.055*sin(time*4+p.key),flap=sin(time*17+p.key),col=p.key%3?0xb7ac94:0xf9eed6;
  if(flight<.06)for(const side of [-1,1]){
   const k=z+side*.053;
   tri([x-.035,y-.077,k],[x+.023,y-.077,k],[x+.014,y-.23,k],0x965535);
  }
  oval(x,y,z,.265,.145,.143,col);oval(x+.169,y+.127+head,z,.114,.111,.103,0x645453);
  tri([x+.255,y+.15+head,z],[x+.375,y+.11+head,z],[x+.255,y+.086+head,z],0xca8338);
  for(const side of [-1,1]){
   const span=.135+clamp(flight*7)*.49;
   const tip=[x-.21,y+.06+flap*span*.8,z+span*side];
   const edge=[x+.09,y+.04,z+side*.116],tail=[x-.39,y+.085,z+side*.064];
   tri(edge,tail,tip,0x847364);tri(edge,[x,y+.14,z],tail,col);
   tri(tail,[x-.16,y,z],[x-.4,y+.1,z],0x564f49);
  }
  stats.birds++;
 }
 if(!air.reduced&&clock.night<.5&&air.rain<.5)for(const p of sites.flowers){
  for(let i=0;i<3;i++){
   const a=time*(.97+i*.2)+p.key+i*2.15,x=p.x+1.66*cos(a),z=p.z+1.47*sin(a*1.52);
   const y=p.y+1.26+.32*sin(a*3.1)+.09*sin(time*7+i);
   const wing=.24+sin(time*29+a)*.99;
   for(const side of [-1,1]){
    const tip=[x+.11,y+.185*sin(wing),z+side*.19*cos(wing)];
    const upper=[x+.147,y+.13*sin(wing),z+side*.108*cos(wing)];
    tri([x-.056,y,z],upper,tip,i===1?0xffce52:0xfff3c3);
    tri([x-.056,y,z],[x+.08,y,z],upper,i===1?0xf69932:0xf9df96);
    tri([x-.056,y,z],[x-.119,tip[1],tip[2]],tip,i===1?0xdc721f:0xe9c89b);
   }
   stats.butterflies++;
  }
 }
 for(const p of sites.pools){
  const u=phase(time*.26+seed(p.key)),jump=clamp(u*4);
  if(!air.reduced&&u<.25){
   const h=p.y-.14+3.46*jump*(1-jump),x=p.x+2.35*(jump-.5),z=p.z;
   const angle=Math.atan2(3.46*(1-2*jump),2.35);
   const pt=(a,b,c)=>[x+a*cos(angle)-b*sin(angle),h+a*sin(angle)+b*cos(angle),z+c];
   const nose=pt(.42,0,0),tail=pt(-.38,0,0),top=pt(.04,.175,0),bottom=pt(.04,-.146,0);
   for(const side of [-1,1]){
    const flank=pt(.04,0,side*.116);
    tri(nose,top,flank,0x70b5b5);tri(tail,top,flank,0x478789);
    tri(nose,bottom,flank,0xf2dfa8);tri(tail,bottom,flank,0xd4bf79);
    oval(...pt(.22,.038,side*.069),.022,.026,.014,0x171815);
   }
   const wag=.09*sin(time*26);
   tri(tail,pt(-.59,.16,wag),pt(-.59,-.16,wag),0xb6743a);
   stats.fish++;
  }
  if(!air.reduced&&u<.31)ring(p.x-1.17,p.z,u/.31,1.08);
  if(!air.reduced&&u>.25&&u<.72){
   const v=(u-.25)/.47;ring(p.x+1.17,p.z,v,1.47);
   if(v<.31)for(let i=0;i<6;i++)oval(p.x+1.17+1.35*v*cos(i),p.y+12*v*(.31-v),p.z+1.35*v*sin(i),.023,.043,.023,0xd7f9f8);
  }
  if(air.rain>.1)for(let i=0;i<4;i++)ring(p.x+2.15*sin(i+p.key),p.z+2.26*cos(i),phase(time*1.9+i*.27+p.key),.42);
  if(air.mist>.02){
   // Fade every edge to zero. These ribbons drift just above the channel.
   for(let j=0;j<3;j++){
    const z=p.z+sin(time*.27+p.key+j)*2,y=.33+j*.28;
    const c=[p.x+sin(time*.31+j),y,z],alpha=air.mist*.16;
    for(let i=0;i<12;i++){
     const edge=k=>[c[0]+5.5*cos(k*PI/6),y+.51*sin(k*PI/6),z+3*sin(k*PI/6)];
     haze.fan(c,edge(i),edge(i+1),0xffead3,alpha);
    }
    stats.mist++;
   }
  }
 }
 if(air.rain>.01)for(let i=0;i<480;i++){
  const h=phase(seed(i+9)-time*1.12)*16;
  const x=focus.x+(seed(i)-.5)*32-h*.16,z=focus.z+(seed(i+4)-.5)*30;
  soft([x,h,z],[x+.031,h,z],[x-.089,h+.67,z+.014],0xd4edff,1,air.rain*.58);
  stats.rain++;
 }
 if(air.dust>.02)for(let i=0;i<135;i++){
  const u=phase(seed(i)+time*.18),x=focus.x+30*(u-.5),z=focus.z+24*(seed(i+1)-.5),y=.26+seed(i+17)*2.34+.16*sin(time+i);
  soft([x,y,z],[x-.26,y+.05,z],[x-.11,y+.083,z+.046],0xe9b86a,1,air.dust*.6*sin(PI*u));stats.dust++;
 }
 return stats;
}

export function livingValley(B,scene){
 const solid=triangleStream(B,scene,false,7800,'valley-life-'),haze=triangleStream(B,scene,true,3600,'valley-life-');
 let previous,sites,anchor,count,frame,lastRadius,stats,lastHour;
 return {get wharves(){return frame===null?[]:sites?.wharves||[];},get stats(){return stats;},update(s,camera,clock,air,hidden,reduced=false){
  const p=camera.target,far=hidden||camera.radius>62;
  if(far){solid.mesh.setEnabled(false);haze.mesh.setEnabled(false);frame=null;return;}
  const tick=Math.floor(s.simTime*12);
  if(s!==previous||!anchor||Math.hypot(anchor.x-p.x,anchor.z-p.z)>3||count!==s.buildings.length||tick<frame||Math.floor(tick/48)!==Math.floor(frame/48)){
   previous=s;anchor={x:p.x,z:p.z};count=s.buildings.length;
   sites=valleySites(s,anchor);frame=null;
  }
  if(tick===frame&&lastRadius===camera.radius&&Math.abs(lastHour-clock.hour)<.1)return;
  frame=tick;lastHour=clock.hour;lastRadius=camera.radius;
  const light=1-clock.night*.68;
  solid.mat.emissiveColor.set(light,light,light+.1*clock.night);
  stats=paintValley(sites,reduced?0:s.simTime*.56,clock,reduced?{...air,reduced:true,rain:0,dust:0}:air,solid,haze,anchor);
  solid.flush();haze.flush();
 },dispose(){solid.dispose();haze.dispose();}};
}
