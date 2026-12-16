import {footprintCells} from '../footprints.js';
import {riverAxis,riverLocal,worldFromRiver,terrain,riverLength} from '../world.js';
import {riverProfileCenter} from '../district3d/river-profile.js';
import {visualSurfaceElevation} from './lake-shore.js';
import {WATER_HEIGHT} from './water.js';

const {sin,cos,PI}=Math,tau=PI*2;
const rand=n=>((Math.sin(n*127.1+311.7)*43758.5453)%1+1)%1;
const clamp=t=>Math.max(0,Math.min(1,t));
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const farms=['fertility','abundance','haste','rain'];
const river=['richCatch','relicAwakening','stars'];
export const sites={
 inannaProtection:'granary',relicAwakening:'waterpoint',earthMemory:'shrine',cat:'granary',
 rain:'field',abundance:'field',bless:'house',fertility:'field',richCatch:'fishing',
 inspiration:'pottery',haste:'field',revelation:'shrine',peace:'market',sunlight:'shrine',
 healing:'house',stars:'shrine',shaping:'brickyard'
};

export function miracleSite(s,id,point){
 const buildings=s.buildings.filter(b=>!b.construction);
 const nearest=list=>list.sort((a,b)=>distance(a,point)-distance(b,point))[0];
 const target=nearest(buildings.filter(b=>b.type===sites[id]))||point;
 if(river.includes(id)){
  let along=Math.min(riverLength(s)-2,Math.max(1,riverLocal(target.x,target.y,s).along));
  const bridge=buildings.find(b=>b.type==='bridge'&&Math.abs(riverLocal(b.x,b.y,s).along-along)<1.9);
  if(bridge)along+=along<riverLength(s)/2?3:-3;
  return worldFromRiver(riverProfileCenter(along,s),along,s);
 }
 // Leave room on the ground for the procession, the kiln yard or the excavation.
 if(['earthMemory','healing','shaping','cat','inspiration','inannaProtection'].includes(id)){
  const occupied=new Set(s.buildings.flatMap(footprintCells).map(b=>b.x+','+b.y));
  const open=(x,y)=>!occupied.has(x+','+y)&&['sand','fertile'].includes(terrain(x,y,s));
  const plots=[];
  for(const b of buildings.filter(b=>b.type===sites[id]).concat(target)){
   for(const [dx,dy] of [[0,1],[1,0],[-1,0],[0,-1]]){
    const x=b.x+dx,y=b.y+dy;
    if(open(x,y))plots.push({x,y,front:open(x,y+1),wide:open(x+1,y)&&open(x-1,y)});
   }
  }
  const plot=nearest(plots.filter(p=>p.front&&(id!=='healing'||p.wide)))||nearest(plots);
  if(plot)return {x:plot.x,y:plot.y};
 }
 return {x:target.x,y:target.y};
}

// Stream opaque and translucent triangles in separate batches so water spray
// can blend while the animals and plants still write depth.
function batch(B,scene,transparent){
 const capacity=transparent?18000:33000;
 const pos=new Float32Array(capacity*3),colors=new Float32Array(capacity*4);
 const mesh=new B.Mesh('miracle-landscape-'+(transparent?'air':'solid'),scene);
 const mat=new B.StandardMaterial(mesh.name,scene);
 mat.disableLighting=true;mat.emissiveColor=B.Color3.White();mat.backFaceCulling=false;
 mesh.material=mat;mesh.isPickable=false;mesh.alwaysSelectAsActiveMesh=true;mesh.hasVertexAlpha=transparent;
 mesh.alphaIndex=transparent?200:100;
 mesh.setVerticesData('position',pos,true);mesh.setVerticesData('color',colors,true);
 mesh.setIndices(Uint16Array.from({length:capacity},(_,i)=>i));
 let n=0;
 function vertex(p,color,shade,alpha){
  const k=n*3,j=n*4;n++;
  pos[k]=p[0];pos[k+1]=p[1];pos[k+2]=p[2];
  colors[j]=(color>>16)*shade/255;colors[j+1]=(color>>8&255)*shade/255;
  colors[j+2]=(color&255)*shade/255;colors[j+3]=alpha;
 }
 return {mesh,mat,tri(a,b,c,color,shade=1,alpha=1){
  vertex(a,color,shade,alpha);vertex(b,color,shade,alpha);vertex(c,color,shade,alpha);
 },flush(){
  if(n>capacity)throw Error('Miracle geometry exceeds batch');
  mesh.setEnabled(n>0);
  if(n){
   mesh.updateVerticesData('position',pos);mesh.updateVerticesData('color',colors);
   const part=mesh.subMeshes[0];
   part.indexCount=n;
   if(!part.getBoundingInfo())part.refreshBoundingInfo();
  }
  n=0;
 },dispose(){mesh.dispose();mat.dispose();}};
}

export function paintLand(city,t,solid,air){
 const {id,ground,plots,actors}=city;
 const onWater=river.includes(id);
 const age=t*7,fade=Math.min(1,t*6,(1-t)*5);
 const T=solid.tri,A=air.tri;
 const foam=0xe5ffff,water=0x5bcde3,amber=0xffc35e,clay=0xc57345,cream=0xffefbf;
 function patch(a,b,c,d,col,shade=1,opacity=1){
  // The river blends after translucent objects. Give foam a depth-writing
  // core above the waterline so the surface cannot cover it at night.
  if(onWater&&opacity>.15&&opacity<1){
   shade*=.64+.36*opacity;opacity=1;
  }
  const tri=opacity<1?A:T;tri(a,b,c,col,shade,opacity);tri(c,d,a,col,shade,opacity);
 }
 function beam(a,b,w,col,opacity=.85){
  const [x,y,z]=a,[u,v,k]=b;
  patch([x-w,y,z],[x+w,y,z],[u+w*.3,v,k],[u-w*.3,v,k],col,1,opacity);
 }
 function ripple(x,y,z,r,w,opacity){
  for(let i=0;i<16;i++){
   const p=(j,d)=>[x+d*cos(j*PI/8),y,z+d*sin(j*PI/8)];
   patch(p(i,r),p(i+1,r),p(i+1,r+w),p(i,r+w),foam,1,opacity);
  }
 }
 function block(x,y,z,w,h,d,col){
  const a=[x-w,y,z-d],b=[x+w,y,z-d],c=[x+w,y,z+d],e=[x-w,y,z+d];
  const top=p=>[p[0],y+h,p[2]],f=top(a),g=top(b),j=top(c),k=top(e);
  patch(a,b,g,f,col,.55);patch(b,c,j,g,col,.65);patch(c,e,k,j,col,.83);patch(e,a,f,k,col,.72);patch(f,g,j,k,col);
 }
 // Faceted ellipsoids with a sloping long axis and a lighter upper surface.
 function body(x,y,z,w,h,d,col,pitch=0){
  const p=(u,v,k)=>[x+w*u*cos(pitch)-h*v*sin(pitch),y+w*u*sin(pitch)+h*v*cos(pitch),z+d*k];
  const tip=p(1,0,0),tail=p(-1,0,0);
  let l=p(-.46,1,0),r=p(.46,1,0);
  for(let j=1;j<=8;j++){
   const b=cos(j*PI/4),c=sin(j*PI/4),m=p(-.46,b,c),n=p(.46,b,c),shade=.8+b*.2;
   T(tail,l,m,col,shade*.82);patch(l,r,n,m,col,shade);T(tip,r,n,col,shade*.91);l=m;r=n;
  }
 }
 function spray(x,y,z,u,scale=1){
  ripple(x,y+.045,z,.1+u*1.6*scale,.045*scale,.85*(1-u));
  for(let j=0;j<14;j++){
   const angle=j*2.4,r=u*scale*(.4+rand(j)),h=scale*4*u*(1-u)*(.23+.65*rand(j+40));
   const a=x+r*cos(angle),b=z+r*sin(angle);
   beam([a,y+h,b],[a+.09*cos(angle),y+h+.14,b+.09*sin(angle)],.044*scale,foam,.85*(1-u));
  }
 }
 if(id==='rain'){
  for(let i=0;i<1050;i++){
   const u=(rand(i)+age*(1.15+.45*rand(i+8)))%1,x=(rand(i+3)-.5)*34,z=(rand(i+90)-.5)*31;
   const y=ground(x,z)+13*(1-u),dx=x+1.6*u;
   beam([dx,y,z],[dx-.083,y+.63,z],.017,0xcef1ff,.52);
   if(i<235&&u>.69)ripple(dx,ground(dx,z)+.08,z,(u-.69)*1.21,.028,2*(1-u));
  }
 }else if(farms.includes(id)){
  for(const [bx,bz,soil] of plots){
   for(let j=0;j<17;j++)for(let k=0;k<16;k++){
    const i=j*16+k,x=bx+(j-8)*.303+.08*rand(i),z=bz+(k-7.5)*.32+.09*rand(i+40);
    const y=soil[i],u=clamp((age-.14*(x+z+6))*1.6)*fade;
    if(y<-.1||u<=0)continue;
    const wind=id==='haste',ripe=id==='abundance';
    const h=(.79+.41*rand(i+4))*u*(ripe?1.26:1);
    const dx=h*(wind?.49+.39*sin(age*4-x*.84-z*.5):.14*sin(age*3+x+z));
    const tip=[x+dx,y+h,z],leaf=ripe?0xc29532:rand(i)>.45?0x518334:0x92ad42;
    T([x-.087,y,z],[x+.09,y,z],tip,leaf);
    T([x,y,z-.12],[x,y+.6*h,z+.085],[x+dx-.24*u,y+.78*h,z-.16],leaf,1.14);
    T([x-.05,y,z],[x+.063,y+.47*h,z],[x+dx+.26*u,y+.68*h,z+.17],leaf,.77);
    if(ripe){
     const [a,b]=tip;
     T([a-.08,b,z],[a+.09,b,z],[a+.08,b+.38*u,z],i%2?0xf3cb69:0xd9a041);
    }
   }
  }
  if(id==='haste')for(let i=0;i<92;i++){
   const x=(age*5+rand(i)*16)%16-8,y=1.6+.6*sin(i+age*3),z=rand(i+21)*9-4.5;
   T([x,y,z],[x+.17,y+.09,z+.14],[x+.39,y+.14*cos(i+age*8),z],i%2?0xbfd666:cream);
  }
 }else if(id==='richCatch'){
  for(let i=0;i<9;i++){
   const u=(age*.79+rand(i))%1,z=(i-4)*1.19,x=2.8*sin(i*7)+3.6*(u-.5);
   const h=WATER_HEIGHT+8*u*(1-u)-.23,pitch=Math.atan2(8-16*u,3.6);
   const fish=(l,v,b)=>[x+l*cos(pitch)-v*sin(pitch),h+l*sin(pitch)+v*cos(pitch),z+b];
   body(x,h,z,.69,.255,.16,i%2?0x86c3b9:0xe2c37e,pitch);
   const wag=.16*sin(age*23+i);
   T(fish(-.47,0,0),fish(-.99,.29,wag),fish(-.99,-.29,wag),0xb36934);
   T(fish(-.35,.17,0),fish(-.24,.42,0),fish(.21,.21,0),0x426b65);
   for(const side of [-1,1]){
    body(...fish(.38,.084,.144*side),.047,.048,.03,0x1d2822);
    T(fish(0,.01,side*.16),fish(-.25,-.2,side*.29),fish(.18,-.07,side*.15),0xcd8548);
   }
   spray(x-3.6*u,WATER_HEIGHT,z,u);
   if(u>.84)spray(x+3.6*(1-u),WATER_HEIGHT,z,(u-.84)*5);
  }
 }else if(id==='relicAwakening'){
  for(let i=0;i<64;i++){
   const angle=i*2.4,u=(age*.73+rand(i))%1,r=1.1+rand(i+8)*3.1;
   const p=k=>[cos(angle)*r*k,WATER_HEIGHT+4*k*(1-k)*(4-r*.65),sin(angle)*r*k];
   for(let j=0;j<6;j++)beam(p(Math.max(0,u-j*.045)),p(Math.max(0,u-(j+1)*.045)),.079,j?water:foam,.78);
   if(i%4===0)spray(r*cos(angle),WATER_HEIGHT,r*sin(angle),u,.64);
  }
 }else if(id==='inannaProtection'||(id==='cat'&&city.realCat)){
  for(let i=0;i<14;i++){
   const u=clamp((age-.11*i)/4.3),angle=i*2.4,r=.46+u*4.8;
   if(u===1)continue;
   const x=r*cos(angle)+.11*sin(age*12+i),z=r*sin(angle),y=ground(x,z)+.13+.036*Math.abs(sin(age*19));
   const dir=cos(angle)>0?1:-1;
   body(x,y,z,.224,.128,.116,i%2?0x49332b:0x715749);
   body(x+.19*dir,y,z,.114,.091,.092,0x44332b);
   for(const j of [-1,1])body(x+.12*dir,y+.096,z+j*.063,.059,.067,.039,0xad806d);
   for(let j=1;j<=6;j++)body(x-dir*(.17+.052*j),y-.065,z+.065*sin(age*8+j*.52),.044,.021,.022,0xb88575);
  }
 }else if(id==='peace'){

  for(let i=0;i<16;i++){
   const u=(age*.14+rand(i)*.44)%1;
   const x=(u-.5)*17,z=sin(i*4)*4+cos(age+i),y=2.7+u*1.6+sin(i+age)*.66;
   const flap=sin(i*4+age*11),col=0xfff8de;
   body(x,y,z,.31,.12,.13,col);
   for(const s of [-1,1]){
    const elbow=[x,y+.2+flap*.22,z+s*.42],wing=[x-.25,y+.11+flap*.55,z+s*.86];
    T([x+.18,y,z],[x-.23,y,z],elbow,col,.81);
    const trailing=[x-.31,y+.07+flap*.24,z+s*.48];
    T([x-.23,y,z],elbow,trailing,col,.92);T(trailing,elbow,wing,col);
   }
   body(x+.23,y+.101,z,.111,.1,.1,col);
   T([x+.29,y+.12,z],[x+.43,y+.08,z],[x+.29,y+.065,z],0xc38a39);
   T([x-.14,y,z],[x-.53,y+.11,z-.15],[x-.53,y+.11,z+.15],col);
  }
 }else if(id==='cat'||id==='healing'){
  const cat=id==='cat';
  // A hunting cat follows a mouse. The arrival procession carries its own baggage.
  for(let i=0;i<(cat?1:3);i++){
   const x=cat?2.16*sin(age*1.52):-4.6+age*1.29-i*1.95,z=cat?.69*cos(age*1.52):.42*sin(i*3.8);
   const dir=cat&&cos(age*1.52)<0?-1:1,step=sin(age*(cat?17:8)+i);
   const y=ground(x,z)+.04,col=cat?0xe49b49:0x9c7658;
   const h=y+(cat?.45:1.04)+.053*Math.abs(step);
   const scale=cat?.77:1;
   body(x,h,z,.69*scale,.31*scale,.26*scale,col);
   const head=x+dir*.59*scale,hy=h+(cat?.17:.51);
   if(!cat){
    body(x+dir*.43,h+.24,z,.46,.217,.207,col,dir*1.01);
    block(x,h+.19,z,.33,.31,.43,i%2?0xb34d2c:0x3c7883);
    block(x,h+.48,z,.24,.14,.33,cream);
   }
   body(head,hy,z,.23,.21,.205,col);
   body(head+dir*.19,hy-.055,z,.121,.09,.13,cream);
   for(const s of [-1,1]){
    T([head-.11,hy+.1,z+s*.12],[head+.12,hy+.1,z+s*.12],[head-.08,hy+(cat?.38:.56),z+s*.17],col);
    body(head+dir*.119,hy+.038,z+s*.164,.034,.038,.023,0x211710);
    for(const j of [-1,1]){
     const foot=x+j*.36*scale+s*j*step*.11;
     block(foot,y+Math.max(0,step*s*j)*.1,z+s*.123,.065,h-y-.07,.06,col);
    }
   }
   for(let j=0;j<10;j++)body(x-dir*(.48*scale+j*.066),h+(cat?.056:-.067)*j,z+.13*sin(age*5+j*.23),.079,.07,.07,col);
   if(cat)body(x+dir*.96,y+.09,z+.11,.18,.087,.09,0x675342);
  }
 }else if(id==='shaping'||id==='earthMemory'){
  const ruins=id==='earthMemory';
  for(let row=0;row<8;row++)for(let j=0;j<12;j++){
   const x=(j-5.5)*.49+(row%2)*.21;
   const progress=clamp((age-row*.41-j*.085)*2);
   if(!progress)continue;
   for(let k=0;k<(ruins?3:1);k++){
    if(ruins&&((Math.abs(x)<.76&&k===0)||row>5+sin(j)))continue;
    const px=k?2.74*(k===1?-1:1):x,z=k?x:-2.6;
    const height=ruins?.36:.269;
    const y=ground(px,z)+.03+height*row;
    if(ruins)block(px,y,z,k?.234:.239,height*progress-.008,k?.236:.23,0xe2b87d);
    else block(px,y+3*(1-progress)**2,z+2.42-(row%2)*.31,.23,.25,.33,j%2?clay:0xe69757);
   }
  }
  for(let j=0;j<85;j++){
   const x=rand(j)*5-2.5,z=rand(j+6)*3-1,u=(rand(j)+age*.6)%1;
   beam([x,u,z],[x+.31,u+.27,z],.22,0xe4b073,.24*(1-u));
  }
 }else if(id==='inspiration'){
  for(let i=0;i<6;i++){
   const x=i%3*1.35-1.35,z=Math.floor(i/3)*1.6-.8,y=ground(x,z)+.04;
   const h=.98+.14*sin(i);
   body(x,y+.43,z,.47,.46,.47,clay);
   body(x,y+h-.24,z,.24,.28,.24,clay);
   body(x,y+h,z,.31,.079,.31,0xec9858);
   body(x,y+h+.036,z,.235,.056,.235,0x572812);
   for(let j=0;j<12;j++){
    const u=(rand(i*15+j)+age*1.24)%1,b=x+.46*sin(j),d=z+.46*cos(j);
    beam([b,y,d],[b+.17*sin(age*7+j),y+u*1.42,d],.17,j%2?0xff6812:amber,.82);
    beam([b+.23*u,y+u*2,d],[b+.29*u,y+u*2+.13,d],.022,cream,.86);
   }
  }
 }else if(id==='bless'||id==='revelation'){
  const flowers=id==='bless';
  for(const [x,z,y] of city.groundPoints){
   const u=clamp((age-Math.hypot(x,z)*.28)*2)*fade;
   if(!u)continue;
   if(flowers){
    const h=(.27+rand(x)*.39)*u;
    T([x-.05,y,z],[x+.05,y,z],[x+.04,y+h,z],0x478631);
    for(let i=0;i<5;i++){
     const a=i*tau/5;
     T([x,y+h,z],[x+.16*u*cos(a),y+h+.1*u,z+.16*u*sin(a)],[x+.16*u*cos(a+1.1),y+h+.14*u,z+.16*u*sin(a+1.1)],rand(z)>.47?0xff8167:cream);
    }
   }else{
    block(x,y,z,.114,.09*u,.17,0xf6c059);
    beam([x,y+.1,z],[x+.04,y+.42*u,z],.09,0xffe98a,.89);
   }
  }
  for(const root of actors){
   if(!root.isEnabled())continue;
   const p=root.getAbsolutePosition(),x=p.x-city.x,z=p.z-city.z;
   if(Math.hypot(x,z)>9)continue;
   if(!flowers)beam([x,p.y+.03,z],[x,p.y+.45,z],.08,amber);
   else for(let j=0;j<5;j++){
    const a=age*3+j*1.27,h=p.y+(age+j*.48)%2.4;
    T([x+.41*cos(a),h,z+.41*sin(a)],[x+.54*cos(a),h+.06,z+.54*sin(a)],[x+.45*cos(a),h+.14,z+.41*sin(a)],0xffb49a);
   }
  }
 }else if(id==='sunlight'){
  for(let i=0;i<17;i++){
   const x=(rand(i)-.5)*16+sin(age*.82+i),z=(rand(i+8)-.5)*12;
   beam([x,.08,z],[x-6,16,z-3],.48+rand(i),0xffe595,.14);
   for(let j=0;j<10;j++){
    const u=(age*.22+rand(i*11+j))%1;
    beam([x-u*3,u*8,z-u*1.5],[x-u*3+.06,u*8+.09,z-u*1.5],.043,cream,.85);
   }
  }
 }else if(id==='stars'){
  for(let i=0;i<28;i++){
   const u=(age*.52+rand(i))%1,x=(rand(i+9)-.5)*9,z=(rand(i+2)-.5)*14;
   const h=WATER_HEIGHT+8*(1-u);
   beam([x+(1-u)*4,h,z],[x+(1-u)*4+1.3,h+2.6,z],.073,0xbce8ff,.84);
   if(u>.75)spray(x,WATER_HEIGHT,z,(u-.75)*4,.65);
   for(let j=0;j<7;j++){
    const a=x+.078*sin(j+age*6),d=z+j*.166;
    patch([a-.19,-.12,d],[a+.19,-.12,d],[a+.13,-.12,d+.085],[a-.13,-.12,d+.085],0xb0deff,1,.62*u);
   }
  }
 }
}

export function startLandscape(renderer,id,point,{preview=false}={}){
 if(!renderer.scene||!Object.hasOwn(sites,id))return;
 renderer.landGift?.dispose();
 const {B,scene,camera,state:s}=renderer;
 const fallback={x:camera.target.x/6,y:camera.target.z/6};
 const target=Number.isFinite(point?.x)&&Number.isFinite(point?.y)?point:fallback;
 const realCat=!preview&&id==='cat'&&s.miracleCelebration?.kind==='cat';
 const at=realCat?s.miracleCelebration.center:miracleSite(s,id,target),x=at.x*6,z=at.y*6;
 const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 const view=renderer.captureView(),overview=renderer.mapOverview,hover=renderer.hover;
 const radius=river.includes(id)?17:farms.includes(id)?21:['cat','inspiration'].includes(id)?10:16;
 renderer.focusOn(at.x,at.y);camera.radius=radius;camera.alpha=1.28;camera.beta=.98;
 const framed=renderer.captureView();
 const solid=batch(B,scene,false),air=batch(B,scene,true);
 const axis=river.includes(id)&&riverAxis(s)==='x';
 for(const {mesh} of [solid,air]){mesh.position.set(x,0,z);if(axis)mesh.rotation.y=PI/2;}
 const cache=new Map();
 function ground(a,b){
  const u=Math.round(a*2),v=Math.round(b*2),key=u*1000+v;
  if(!cache.has(key))cache.set(key,Math.max(WATER_HEIGHT,visualSurfaceElevation((x+u/2)/6,(z+v/2)/6,s)));
  return cache.get(key);
 }
 const plots=[],groundPoints=[],actors=[];
 if(farms.includes(id)&&id!=='rain'){
  const fields=s.buildings.filter(b=>b.type==='field'&&!b.construction&&distance(b,at)<2.7).sort((a,b)=>distance(a,at)-distance(b,at));
  for(const b of (fields.length?fields:[at]).slice(0,7)){
   const a=b.x*6-x,d=b.y*6-z;
   const soil=Array.from({length:272},(_,i)=>ground(a+(Math.floor(i/16)-8)*.303,d+(i%16-7.5)*.32)+.054);
   plots.push([a,d,soil]);
  }
 }
 if(id==='bless'||id==='revelation'){
  const occupied=new Set(s.buildings.flatMap(footprintCells).map(b=>b.x+','+b.y));
  for(let i=0;i<1250;i++){
   const a=rand(i)*16-8,b=rand(i+27)*16-8;
   const u=at.x+a/6,v=at.y+b/6,dx=Math.abs(u-Math.round(u)),dz=Math.abs(v-Math.round(v));
   if(id==='revelation'&&Math.max(dx,dz)<.46)continue;
   if(Math.max(dx,dz)<.37&&occupied.has(Math.round(u)+','+Math.round(v)))continue;
   const y=ground(a,b);if(y>-.1)groundPoints.push([a,b,y+.055]);
  }
  for(const c of s.citizens){
   const root=renderer.actors.rootFor({citizenId:c.id});
   if(root?.isEnabled()&&distance(c,at)<2)actors.push(root);
  }
 }
 const city={id,realCat,x,z,ground,plots,actors,groundPoints};
 const light=['sunlight','inspiration','stars','revelation'].includes(id)?new B.PointLight('miracle-local',new B.Vector3(x,4,z),scene):null;
 if(light){light.diffuse=B.Color3.FromHexString(id==='stars'?'#86baff':'#ffd489');light.range=14;}
 let last=performance.now(),elapsed=0,frame=-1;
 const effect={id,at,solid,air,dispose(){
  scene.onBeforeRenderObservable.remove(observer);
  solid.dispose();air.dispose();light?.dispose();
  if(preview&&camera.target.equals(framed.target)&&camera.radius===radius&&camera.alpha===framed.alpha&&camera.beta===framed.beta){
   renderer.restoreView(view);renderer.mapOverview=overview;renderer.hover=hover;
  }
  if(renderer.landGift===effect)renderer.landGift=null;
 }};
 function update(){
  const now=performance.now();elapsed+=Math.min(120,now-last);last=now;
  const t=elapsed/(reduced?2200:7000);
  if(t>=1){effect.dispose();return;}
  const index=reduced?0:Math.floor(elapsed*.03);
  if(index===frame)return;
  frame=index;
  const u=reduced?.57:t,fade=Math.min(1,u*7,(1-u)*6);
  if(light){light.position.x=x+4*sin(u*tau);light.intensity=fade*(id==='sunlight'?3:1);}
  const brightness=.62+.38*clamp(renderer.sun?.intensity??1);
  solid.mat.emissiveColor.set(brightness,brightness,brightness);
  solid.mat.alpha=air.mat.alpha=fade;
  paintLand(city,u,solid,air);solid.flush();air.flush();
 }
 const observer=scene.onBeforeRenderObservable.add(update);
 renderer.landGift=effect;update();
}
