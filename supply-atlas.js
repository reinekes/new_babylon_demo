import {waterDemand} from './water.js';
// Display only. The store lookup and household membership come from the council.
export function supplyCells(groups,houses,sites){
 const addresses=new Map(groups.flatMap(g=>g.homes.map(key=>[key,g.focus])));
 const homes=houses.filter(h=>addresses.has(h.key)).map(h=>{
  const need=h.residents.reduce((n,c)=>n+waterDemand(c),0);
  return {x:h.x,y:h.y,key:h.key,focus:addresses.get(h.key),
   food:h.hungry?2:h.food+1e-7<h.need?1:0,
   water:h.residents.some(c=>c.thirst>=30)?2:(sites.get(h.key)?.water||0)+1e-7<need?1:0};
 });
 // Clip a limited catchment around each house against nearby perpendicular
 // bisectors. Empty space outside the settlement stays unclaimed.
 for(const h of homes){
  let points=[[-1.55,-1.55],[1.55,-1.55],[1.55,1.55],[-1.55,1.55]].map(([x,y])=>({x:x+h.x,y:y+h.y}));
  for(const other of homes){
   const dx=other.x-h.x,dy=other.y-h.y,d2=dx*dx+dy*dy;
   if(!d2||d2>20)continue;
   const side=p=>(p.x-h.x)*dx+(p.y-h.y)*dy-d2/2;
   const next=[];
   for(let i=0;i<points.length;i++){
    const a=points[i],b=points[(i+1)%points.length],u=side(a),v=side(b);
    if(u<=0)next.push(a);
    if(u*v<0)next.push({x:a.x+(b.x-a.x)*u/(u-v),y:a.y+(b.y-a.y)*u/(u-v)});
   }
   points=next;
  }
  h.points=points;
  h.border=points.map((a,i)=>{
   const b=points[(i+1)%points.length],x=(a.x+b.x)/2,y=(a.y+b.y)/2;
   const d=(x-h.x)**2+(y-h.y)**2;
   return !homes.some(o=>o!==h&&o.focus===h.focus&&Math.abs((x-o.x)**2+(y-o.y)**2-d)<1e-6);
  });
 }
 return homes;
}

export function cargoTrip(c){
 const w=c.waterTrip;
 if(w?.phase==='deliver'&&w.load>0)return {kind:'water',route:w.route,index:w.index,target:w.target};
 if(c.phase==='toPantryHome'&&c.pantryFood>0)return {kind:'food',route:c.route,index:c.routeIndex,target:c.pantryTarget||c.home};
 if(c.phase==='toDistrictStore'&&(c.cargo?.food>0||c.cargo?.milk>0))return {kind:'food',route:c.route,index:c.routeIndex,target:c.store};
}

export function createAtlas(world,renderer){
 const canvas=document.createElement('canvas'),base=document.createElement('canvas');
 canvas.id='supply-atlas';canvas.hidden=true;canvas.setAttribute('aria-hidden','true');
 world.append(canvas);
 let cells=[],focus,mode,dirty=true,stamp,paintedTime,showTrips=true,selected;
 const project=p=>renderer.ctx?renderer.point(p.x+.5,p.y+.5,0):renderer.projectWindPoint(p);
 function refresh(s,groups,houses,chosen,layer,trips,home){
  cells=supplyCells(groups,houses,new Map(s.buildings.map(b=>[b.x+','+b.y,b])));
  focus=chosen?.focus;mode=layer;showTrips=trips;selected=home;
  canvas.hidden=!cells.length;dirty=true;
 }
 function terrain(ctx,w,h){
  ctx.clearRect(0,0,w,h);
  ctx.fillStyle='#061d2e42';ctx.fillRect(0,0,w,h);
  ctx.lineJoin='round';
  const pins=[];
  for(const cell of cells){
   const center=project(cell);
   if(!center||center.x< -150||center.y< -150||center.x>w+150||center.y>h+150)continue;
   const level=mode==='all'?Math.max(cell.water,cell.food):cell[mode];
   const color=['#49dfac','#ffbc48','#ff5039'][level];
   const points=cell.points.map(project);
   if(points.some(p=>!p))continue;
   const current=cell.focus===focus;
   ctx.beginPath();for(const p of points)ctx.lineTo(p.x,p.y);ctx.closePath();
   ctx.fillStyle=color+(current?'65':'39');ctx.fill();
   ctx.beginPath();
   points.forEach((p,i)=>{
    if(!cell.border[i])return;
    const q=points[(i+1)%points.length];ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);
   });
   ctx.strokeStyle=current?'#ffedac':'#f9edd387';ctx.lineWidth=current?2.3:1;ctx.stroke();
   pins.push({cell,center,color,level,current});
  }
  for(const {cell,center,color,level,current} of pins){
   const {x,y}=center;
   const r=level===2?10:current?6:3.5;
   ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=level===2?'#b32e1c':color;ctx.fill();
   ctx.lineWidth=2;ctx.strokeStyle=level===2?'#fff5cd':'#123337';ctx.stroke();
   if(level===2){ctx.fillStyle='white';ctx.font='bold 14px system-ui';ctx.textAlign='center';ctx.fillText('!',x,y+5);}
   if(cell.key===selected){ctx.beginPath();ctx.arc(x,y,r+5,0,Math.PI*2);ctx.strokeStyle='#fff7ce';ctx.stroke();}
  }
 }
 function paint(s){
  if(canvas.hidden)return;
  const w=Math.round(renderer.w),h=Math.round(renderer.h);
  if(!w||!h)return;
  const scale=Math.min(1.5,window.devicePixelRatio||1);
  const view=renderer.scene?.getTransformMatrix().m.join(',')||[renderer.zoom,renderer.pan.x,renderer.pan.y].join(',');
  if(canvas.width!==Math.round(w*scale)||canvas.height!==Math.round(h*scale)){
   for(const c of [canvas,base]){c.width=Math.round(w*scale);c.height=Math.round(h*scale);c.getContext('2d').scale(scale,scale);}
   dirty=true;
  }
  if(!dirty&&stamp===view&&(!showTrips||s.simTime===paintedTime))return;
  paintedTime=s.simTime;
  if(dirty||stamp!==view){terrain(base.getContext('2d'),w,h);stamp=view;dirty=false;}
  const ctx=canvas.getContext('2d');
  ctx.clearRect(0,0,w,h);ctx.drawImage(base,0,0,w,h);
  if(!showTrips)return;
  ctx.lineCap='round';ctx.lineJoin='round';
  for(const c of s.citizens){
   const trip=cargoTrip(c);
   if(!trip||mode!=='all'&&mode!==trip.kind)continue;
   const start=project(c);
   if(!start)continue;
   const color=trip.kind==='water'?'#65ebff':'#ffda67';
   ctx.beginPath();ctx.moveTo(start.x,start.y);
   for(let i=trip.index;i<trip.route.length;i++){
    const p=project(trip.route[i]);if(!p)break;
    ctx.lineTo(p.x,p.y);
   }
   ctx.lineWidth=4;ctx.strokeStyle='#122e39be';ctx.stroke();
   ctx.strokeStyle=color;ctx.lineWidth=2;ctx.setLineDash([6,4]);ctx.stroke();ctx.setLineDash([]);
   ctx.beginPath();ctx.arc(start.x,start.y,5,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();ctx.strokeStyle='#102e3a';ctx.stroke();
   ctx.fillStyle='white';ctx.fillRect(start.x-1,start.y-1,2,2);
  }
 }
 return {paint,refresh,hide(){canvas.hidden=true;},pick(x,y){
  if(canvas.hidden)return;
  return cells.find(c=>c.x===x&&c.y===y);
 }};
}
