import {BASE_TIME_RATE,motionTimeFor} from './calendar.js';
import {roadsideNature,sceneryObstacleKey} from './street-obstacles.js';
import {resourceDisplayLayout} from './resource-layout.js';
import {cartParking,cartHeading,drawFreightCart} from './porter-cart-art.js';
import {availableFreightCarts} from './freight-carts.js';
import {hasCivicApron,civicEntranceBricks,civicBrickCanvasLayer} from './civic-entrance-bricks.js';
import {createHomeVisits} from './game3d/home-visits.js';
import {ovenHeat} from './kilns.js';
import {extractionStockFraction} from './extraction-stock.js';
import {mineralExcavations} from './game3d/mineral-excavation.js';
import {drawMapMineral} from './mineral-map-art.js';
import {workstationBuilding} from './game3d/workstations.js';
import {extractionOwner,extractionKinds} from './extraction-courts.js';
import {localFerryVessel} from './river-stores.js';
import {showBlessingApproach} from './blessing-presentation.js';
import {blessingCupAt} from './blessing-discovery.js';
import {showRainObserver} from './rain-presentation.js';
import {floodMapView} from './river-flood.js';
import {catDiscoveryView} from './miracle-discovery.js';
import {drawCatDiscoveryGround,drawCatOffering} from './map-cat-discovery.js';
import {isStrictSumer} from './scenario-profiles.js';
import {manualGatheringActivity} from './manual-gathering.js';
import {miracleCelebrationView} from './miracle-celebration.js';
import {miracleGardenPlan} from './miracle-garden-plan.js';
import {footprintCells,footprintSize,newFootprint,occupiesCell} from './footprints.js';
import {roadIsBuilt,roadTopologyRevision} from './roads.js';
import {footpathRibbonPoint,streetCurveLookup} from './footpaths.js';
import {roadNear} from './street-picking.js';
import {streetSurfaceLayout,streetCrossSections,streetEndFade,streetTrafficAt,streetCoverAt,streetWheelSection,streetSoilCoverage} from './street-surfaces.js';
import {obstacleIndex} from './navigation.js';
import {festivalView} from './festival.js';
import {drawFestivalCourt,drawFestivalBuildingLights,drawFestivalBlessing} from './festival-art.js';
import {ceremonyJoinStep} from './festival-layout.js';
import {drawCultSign,houseVariant} from './map-art.js';
import {residentPose,drawActorGesture} from './actor-art.js';
import {drawTradeBoat} from './waterfront-art.js';
import {residentAppearance,drawResidentClothes} from './resident-appearance.js';
import {drawCanal,irrigationFor} from './irrigation.js';
import {drawGroundTexture} from './terrain-texture.js';
import {TILE} from './district3d/terrain.js';
import {houseLightCount} from './households.js';
import {drawConstruction,drawConstructionLabel} from './construction-art.js';
import {buildingPlacement,canPlace} from './engine.js';
import {generateStreets,sortScene,lightingAt} from './city-life.js';
import {worldWidth,worldHeight,terrain,riverPoint,riverLocal,worldFromRiver,riverLength,riverFlowSign,signedRiverDistance,bridgeSpanAt,onBridge,isShore,nearDeposit,isDryPoint} from './world.js';
import {visibleCitizens,networkFor} from './workforce.js';
import {drawFishBasketLoad,drawFishingFrame,drawFishingWorker} from './fishing-yard-art.js';
import {drawBuilding} from './architecture.js';
import {ploughTeams} from './plough-team.js';
import {fieldPatches} from './field-patches.js';
import {drawPloughTeam} from './plough-art.js';
import {weatherAt,vegetationFor} from './environment.js';
import {animalsFor} from './fauna.js';
import {funeralView} from './funerals.js';
const spriteTypes=new Set(['house','brickyard','waterpoint','watchHouse','weaver','tailor','healer','depot','granary','clay','reed','market','fishing','hunting','logging','quarry']);
const spriteBudget=24*1024*1024;
const placementTypes=new Set(['clay','reed','garden','quarry','logging','hunting','fishing']);
const hash=(x,y)=>{const n=Math.sin(x*127.1+y*311.7)*43758.5453;return n-Math.floor(n);};
// Match the 3D garden's foundation clearance without loading 3D scenery assets.
export function miraclePlantClear(s,p){
 return isDryPoint(s,p.x,p.y)&&!(s.buildings||[]).some(b=>{const size=footprintSize(b),center=(size-1)/2,half=size/2+.16;return Math.abs(b.x+center-p.x)<half&&Math.abs(b.y+center-p.y)<half;});
}
// Stamp colour into a transparent, camera-cached layer. Bare lanes show the
// lighter compressed clay; light traffic leaves much of the local soil visible.
function paintStreetSoil(renderer,ctx,shapes){
 const palettes=[[239,213,163],[222,191,145],[171,151,124],[168,113,84]];
 const mapped=(row,side)=>{const d=row.reach/1.045*side*(side<0?row.left*row.trimLeft:row.right*row.trimRight);return {x:row.p.x+row.nx*d,y:row.p.y+row.nz*d};};
 ctx.save();
 ctx.transform(renderer.tw/2,renderer.th/2,-renderer.tw/2,renderer.th/2,renderer.ox,renderer.oy);
 ctx.globalCompositeOperation='source-over';
 for(const {profile,rows,level} of shapes.values()){
  const {a,b}=profile;
  if(rows.length<2||!renderer.inView((a.x+b.x)/2,(a.y+b.y)/2,60))continue;
  const rgb=palettes[level];
  const pressure=(t,cover)=>.55*cover+(.12+.33*Math.sqrt(streetTrafficAt(profile,t)))*Math.min(1,cover/.70);
  const shade=(opacity,tone=1)=>'rgba('+rgb.map(v=>Math.min(255,Math.round(v*tone))).join(',')+','+Math.min(1,opacity)+')';
  let left=mapped(rows[0],-1),right=mapped(rows[0],1),previousLeft=left,previousRight=right;
  for(let i=1;i<rows.length;i++){
   const row=rows[i],prev=rows[i-1],endLeft=mapped(row,-1),endRight=mapped(row,1);
   const lx=(left.x+endLeft.x)/2,ly=(left.y+endLeft.y)/2;
   const rx=(right.x+endRight.x)/2,ry=(right.y+endRight.y)/2;
   if(Math.hypot(rx-lx,ry-ly)>.0001){
    const gradient=ctx.createLinearGradient(lx,ly,rx,ry);
    const t=(prev.t+row.t)/2,cover=streetCoverAt(profile,t),wear=pressure(t,cover)*(.88+.09*Math.sin(lx*2.9-ly*1.8)+.03*Math.cos(rx*6.1+ry*2.8))*Math.sqrt(streetEndFade(profile,t));
    const wheel=level<=2&&streetWheelSection(profile,{...row,t,x:(prev.x+row.x)/2,z:(prev.z+row.z)/2,half:(prev.half+row.half)/2});
    const stops=[[-1,1],[-.82,1],[0,1],[.82,1],[1,1]];
    if(wheel){
     const depth=wheel.depth*(level===2?.58:1);
     for(const sign of [-1,1]){
      const centre=sign*wheel.gauge;
      stops.push([centre+sign*wheel.rim,1+.05*depth],[centre,1-.32*depth],[centre-sign*wheel.rim,1]);
     }
    }else stops.push([-.48,1],[.48,1]);
    stops.sort((a,b)=>a[0]-b[0]);
    // The walking line is off-centre where one shoulder is clipped. Project
    // it onto the actual cross-section before positioning the wheel contacts.
    const dx=rx-lx,dy=ry-ly,midX=(prev.p.x+row.p.x)/2,midY=(prev.p.y+row.p.y)/2;
    const middle=Math.max(0,Math.min(1,((midX-lx)*dx+(midY-ly)*dy)/(dx*dx+dy*dy)));
    for(const [side,tone] of stops){
     const u=middle+side*(side<0?middle:1-middle);
     const strength=streetSoilCoverage(row,side,(lx+u*dx)*TILE,(ly+u*dy)*TILE,cover,level);
     gradient.addColorStop(u,shade(wear*strength,tone));
    }
    // Slight overlap at internal samples prevents antialiasing hairlines.
    const back=(start,previous)=>start+(previous-start)*.035;
    ctx.fillStyle=gradient;ctx.beginPath();ctx.moveTo(back(left.x,previousLeft.x),back(left.y,previousLeft.y));ctx.lineTo(back(right.x,previousRight.x),back(right.y,previousRight.y));ctx.lineTo(endRight.x,endRight.y);ctx.lineTo(endLeft.x,endLeft.y);ctx.closePath();ctx.fill();
   }
   previousLeft=left;previousRight=right;left=endLeft;right=endRight;
  }
  if(level<2||renderer.s<.30)continue;
  // Map a little piece of the laid bed into the same clipped cross-sections
  // that form the verge. Curved rows and the brick courses then turn together.
  function place(t,side){
   const f=t*(rows.length-1),i=Math.min(Math.floor(f),rows.length-2),u=f-i;
   const p=mapped(rows[i],side),q=mapped(rows[i+1],side);
   return {x:p.x+(q.x-p.x)*u,y:p.y+(q.y-p.y)*u};
  }
  const strength=(t,side)=>{
   const p=place(t,side),row=rows[Math.round(t*(rows.length-1))];
   return streetEndFade(profile,t)*streetSoilCoverage(row,side,p.x*TILE,p.y*TILE,1,level);
  };
  function face(points,color,opacity){
   if(opacity<.035)return;
   ctx.fillStyle='rgba('+color+','+Math.min(1,opacity)+')';ctx.beginPath();
   ctx.moveTo(points[0].x,points[0].y);
   for(let k=1;k<points.length;k++)ctx.lineTo(points[k].x,points[k].y);
   ctx.closePath();ctx.fill();
  }
  const seed=a.x*39.5+a.y*15.7+b.x*.81+b.y*26.74;
  if(level===2){
   const tones=['197,180,145','143,131,114','181,166,139','114,101,85','174,110,75','162,96,65'];
   const count=Math.ceil(profile.length*profile.width*42);
   for(let k=0;k<count;k++){
    const t=.025+.95*hash(seed,k+3),side=(hash(seed,k+180)-.5)*1.63;
    const size=.003+.013*hash(seed+7,k)**2,half=size*TILE/profile.width;
    const color=tones[Math.floor(hash(seed,k+440)*tones.length)];
    face([place(t-size,side),place(t+size*.18,side-half),place(t+size,side-half*.15),place(t+size*.58,side+half)],color,strength(t,side)*.89);
   }
  }else{
   const tones=['187,135,95','179,127,93','207,161,113','184,141,106','170,116,84','201,152,110'];
   const courses=Math.ceil(profile.length*TILE/.32),columns=Math.max(2,Math.round(profile.width*.72/.40)),step=1.52/columns;
   for(let row=0;row<courses;row++)for(let column=-1;column<columns;column++){
    const left=Math.max(-.76,-.76+(column+(row%2)*.5)*step+.025*step);
    const right=Math.min(.76,-.76+(column+1+(row%2)*.5)*step-.025*step);
    if(right-left<.1*step)continue;
    const t0=(row+.048)/courses,t1=(row+.952)/courses,t=(t0+t1)/2;
    const color=tones[Math.floor(hash(seed+row,column+11)*tones.length)];
    face([place(t0,left+.025),place(t0,right-.02),place(t0+(t1-t0)*.12,right),place(t1,right-.016),place(t1,left),place(t0+(t1-t0)*.12,left)],color,strength(t,(left+right)/2)*.95);
   }
  }
 }
 ctx.restore();
}
export class Renderer{
 localizeText(text){return this.translateText?.(text)??text;}
 constructor(canvas,onSelect,onRoadSelect,translateText=text=>text){this.translateText=translateText;this.onRoadSelect=onRoadSelect;this.canvas=canvas;this.ctx=canvas.getContext('2d');this.zoom=1.75;this.pan={x:0,y:0};this.ambient=0;this.visualLast=null;this.lightMode='auto';this.lights=[];this.hover=null;this.selected=null;this.effects=[];this.reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;canvas.addEventListener('pointermove',e=>{if(this.dragOrigin){this.pan.x=this.dragOrigin.panX+e.clientX-this.dragOrigin.x;this.pan.y=this.dragOrigin.panY+e.clientY-this.dragOrigin.y;this.hover=null;}else this.hover=this.pick(e.clientX,e.clientY);});canvas.addEventListener('pointerleave',()=>this.hover=null);canvas.addEventListener('contextmenu',e=>e.preventDefault());canvas.addEventListener('pointerup',()=>this.dragOrigin=null);canvas.addEventListener('pointercancel',()=>this.dragOrigin=null);canvas.addEventListener('pointerdown',e=>{if(e.button===1||e.button===2||e.shiftKey){e.preventDefault();this.dragOrigin={x:e.clientX,y:e.clientY,panX:this.pan.x,panY:this.pan.y};canvas.setPointerCapture(e.pointerId);return;}if(e.button===0){this.hover=this.pick(e.clientX,e.clientY);if(this.hover)this.selectPoint(this.hover,onSelect);}});canvas.addEventListener('keydown',e=>{const moves={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]},home=this.state?.world?.foundingCenter||{x:10,y:9},defaultTile={x:Math.round(home.x),y:Math.round(home.y)};if(moves[e.key]){e.preventDefault();const current=this.hover||defaultTile;const [dx,dy]=moves[e.key];this.hover={x:Math.max(0,Math.min(worldWidth(this.state)-1,current.x+dx)),y:Math.max(0,Math.min(worldHeight(this.state)-1,current.y+dy))};}if(e.key==='Enter'){e.preventDefault();this.hover ||= defaultTile;this.selectPoint(this.hover,onSelect);}if(this.hover)canvas.setAttribute('aria-description',`Выбрана клетка ${this.hover.x}, ${this.hover.y}`);});this.observer=new ResizeObserver(()=>this.resize());this.observer.observe(canvas);this.resize();}
 setRoadMode(enabled){this.roadMode=!!enabled;if(!enabled)this.roadDrawMode=false;}
 selectPoint(point,onSelect){if(this.roadDrawMode){this.onRoadGround?.(point);return;}if(!this.roadMode){onSelect(point);return;}const road=this.roadNear(point);if(road)this.onRoadSelect?.(road);}
 roadNear(point,curve){return roadNear(this.state,point,curve);}
 resize(){const r=this.canvas.getBoundingClientRect();this.w=r.width;this.h=r.height;const d=Math.min(devicePixelRatio||1,2);this.canvas.width=Math.round(r.width*d);this.canvas.height=Math.round(r.height*d);this.ctx.setTransform(d,0,0,d,0,0);this.layout();}
 layout(){const WIDTH=worldWidth(this.state),HEIGHT=worldHeight(this.state),scale=Math.min((this.w-22)/1200,(this.h-165)/670)*this.zoom;this.s=this.mapOverview?Math.max(.1,Math.min((this.w-30)/((WIDTH+HEIGHT)*30),(this.h-60)/((WIDTH+HEIGHT)*15))):Math.max(.22,scale);this.tw=60*this.s;this.th=30*this.s;const focus=this.mapOverview?{x:(WIDTH-1)/2,y:(HEIGHT-1)/2}:this.state?.world?.foundingCenter||{x:10,y:9};this.ox=this.w*.49-(focus.x-focus.y)*this.tw/2+(this.pan?.x||0);this.oy=this.h*.52-(focus.x+focus.y)*this.th/2+(this.pan?.y||0);}
 home(){this.mapOverview=false;this.zoom=1.75;this.pan={x:0,y:0};this.layout();}
 focusOn(x,y){this.home();const p=this.point(x+.5,y+.5);this.pan={x:this.w*(this.w>=600?.67:.88)-p.x,y:this.h*.48-p.y};this.layout();this.hover={x,y};}
 overview(){this.mapOverview=true;this.zoom=.72;this.pan={x:0,y:0};this.layout();}
 inView(x,y,padding=100){const p=this.point(x,y);return p.x>-padding*this.s&&p.x<this.w+padding*this.s&&p.y>-30*this.s&&p.y<this.h+padding*this.s;}
 point(x,y,z=0){return {x:this.ox+(x-y)*this.tw/2,y:this.oy+(x+y)*this.th/2-z*this.s};}
 pick(clientX,clientY){const r=this.canvas.getBoundingClientRect();const dx=(clientX-r.left-this.ox)/(this.tw/2),dy=(clientY-r.top-this.oy)/(this.th/2);const x=Math.floor((dx+dy)/2+.5),y=Math.floor((dy-dx)/2+.5);if(terrain(x,y,this.state)==='void')return null;return this.roadMode&&!this.roadDrawMode?{x,y,roadPoint:{x:(dx+dy)/2,y:(dy-dx)/2}}:{x,y};}
 polygon(points,fill,stroke){const c=this.ctx;c.beginPath();points.forEach((p,i)=>i?c.lineTo(p.x??p[0],p.y??p[1]):c.moveTo(p.x??p[0],p.y??p[1]));c.closePath();if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=.7;c.stroke();}}
 line(points,color,width=1){const c=this.ctx;c.beginPath();points.forEach((p,i)=>i?c.lineTo(p.x??p[0],p.y??p[1]):c.moveTo(p.x??p[0],p.y??p[1]));c.strokeStyle=color;c.lineWidth=width;c.stroke();}
 tile(x,y,color,stroke){this.polygon([this.point(x-.5,y-.5),this.point(x+.5,y-.5),this.point(x+.5,y+.5),this.point(x-.5,y+.5)],color,stroke);}
 box(x,y,w,d,h,top='#d9bd81',left='#b99460',right='#c5a36b'){this.polygon([[x-w,y-h],[x,y+d-h],[x,y+d],[x-w,y]],left);this.polygon([[x,y+d-h],[x+w,y-h],[x+w,y],[x,y+d]],right);this.polygon([[x,y-d-h],[x+w,y-h],[x,y+d-h],[x-w,y-h]],top);}
 palm(x,y,size=1,t=0){const c=this.ctx;const s=this.s*size;const sway=this.reduce?0:Math.sin(t*.5+x)*1.5*s;c.strokeStyle='#8c7950';c.lineWidth=3*s;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x-4*s,y-17*s,x+sway,y-32*s);c.stroke();const tx=x+sway,ty=y-32*s;for(let k=0;k<7;k++){const a=k*Math.PI*2/7;const len=(14+(k%2)*4)*s;c.beginPath();c.moveTo(tx,ty);c.quadraticCurveTo(tx+Math.cos(a)*len*.75,ty+Math.sin(a)*len*.5-6*s,tx+Math.cos(a)*len,ty+Math.sin(a)*len*.5+5*s);c.quadraticCurveTo(tx+Math.cos(a+.2)*len*.5,ty+Math.sin(a)*len*.3+2*s,tx,ty);c.fillStyle=k%2?'#6c8a54':'#7e995f';c.fill();}c.fillStyle='#b29a51';c.beginPath();c.arc(tx,ty+3*s,3*s,0,7);c.fill();}
 building(b,state,t){
  if(b.reedCamp||!spriteTypes.has(b.type)||b.construction||footprintSize(b)>1){drawBuilding(this,b,state,t);return;}
  const dx=(this.canvas?.width/this.w)||1,dy=(this.canvas?.height/this.h)||dx,q=this.s,scale=`${q}/${dx}/${dy}`;
  if(this.spriteScale!==scale){this.spriteScale=scale;this.buildingSprites=new Map();this.spriteBytes=0;}
  const variant=b.type==='brickyard'?(b.brickmaking?.wet?'wet':b.brickmaking?.ready?'ready':'empty'):b.type==='house'?`${houseVariant(b)}:${Number(blessingCupAt(state,b))}`:['clay','quarry'].includes(b.type)?`${b.x}/${b.y}/${workstationBuilding(b,state).workCorner}`:'';
  const key=`${isStrictSumer(state)?'sumer-iii-v1':'legacy-v1'}/${b.type}/${variant}/${b.level||1}/${(this.lighting?.night||0)>.12}/${b.type==='house'?houseLightCount(b,this.houseOccupancy?.get(`${b.x},${b.y}`)??state.citizens?.filter(c=>c.home===`${b.x},${b.y}`).length??0):''}`;
  let entry=this.buildingSprites.get(key);
  if(!entry){
   const canvas=this.createLayerCanvas?.()||(typeof document!=='undefined'?document.createElement('canvas'):null);
   if(!canvas){drawBuilding(this,b,state,t);return;}
   const width=84*q,height=152*q,origin={x:42*q,y:120*q},center=this.point(b.x,b.y);
   canvas.width=Math.ceil(width*dx);canvas.height=Math.ceil(height*dy);
   const ctx=canvas.getContext('2d');if(!ctx){drawBuilding(this,b,state,t);return;}
   ctx.setTransform(dx,0,0,dy,0,0);
   const painter=Object.create(this);painter.ctx=ctx;painter.lights=[];painter.marketCargo=()=>{};
   painter.point=(x,y,z=0)=>{const p=this.point(x,y,z);return {x:p.x-center.x+origin.x,y:p.y-center.y+origin.y};};
   drawBuilding(painter,b,state,t);
   entry={canvas,width:canvas.width/dx,height:canvas.height/dy,origin,lights:painter.lights,bytes:canvas.width*canvas.height*4};
   while(this.buildingSprites.size&&(this.spriteBytes+entry.bytes>spriteBudget||this.buildingSprites.size>=128)){const oldest=this.buildingSprites.keys().next().value;this.spriteBytes-=this.buildingSprites.get(oldest).bytes;this.buildingSprites.delete(oldest);}
   if(entry.bytes<=spriteBudget){this.buildingSprites.set(key,entry);this.spriteBytes+=entry.bytes;}
  }else{this.buildingSprites.delete(key);this.buildingSprites.set(key,entry);}
  const p=this.point(b.x,b.y),x=p.x-entry.origin.x,y=p.y-entry.origin.y;
  this.ctx.drawImage(entry.canvas,x,y,entry.width,entry.height);
  for(const light of entry.lights)this.lights.push({x:x+light.x,y:y+light.y,size:light.size});
  if(b.type==='market')this.marketCargo(b,state);
 }
 refreshCity(state) {
  this.state=state;this.professionByWork=new Map(state.buildings.map(b=>[b.id||`${b.x},${b.y}`,b.threshingYard?'field':b.type]));this.houseOccupancy=new Map();for(const c of state.citizens||[])this.houseOccupancy.set(c.home,(this.houseOccupancy.get(c.home)||0)+1);
  const signature=[...state.buildings,...state.roadAnchors||[]].map(b=>`${b.type}:${b.x},${b.y}:${b.construction?.kind||'ready'}:${b.footprint||1}${hasCivicApron(b)?'/'+(b.rotation||0)+'/'+(b.level||1):''}`).join('|')+`|roads:${roadTopologyRevision(state)}|world:${JSON.stringify(state.world)}`;
  if(signature!==this.citySignature){this.citySignature=signature;this.streets=generateStreets([...state.buildings,...state.roadAnchors||[]],state);}
  this.sceneryRevision=sceneryObstacleKey(state);
  const vegetationKey=signature+'|'+this.sceneryRevision+'|'+state.season+'|'+!!state.drought+'|'+weatherAt(state).type+'|'+Math.floor((state.simTime||0)/10);
  if(this.vegetationKey!==vegetationKey){
   this.vegetationKey=vegetationKey;
   const nature=roadsideNature(state);
   this.scenery=vegetationFor(state,this.streets).filter(p=>p.kind!=='palm');
   this.scenery.push(...nature.boulders,...nature.trees.filter(p=>!p.workingDates),...nature.features.map(f=>({x:f.x,y:f.y,feature:f,kind:f.kind==='tree'?'workingTree':'rock'})));
  }
 }
 caravan(e){
  if(e.transport==='river'){drawTradeBoat(this,e);return;}
  const p=this.point(e.x,e.y,onBridge(this.state.buildings,e.x,e.y,this.state)?5:0),q=this.s,c=this.ctx;
  const next=e.route?.[e.routeIndex||0],previous=e.route?.[Math.max(0,(e.routeIndex||0)-1)];
  const direction=next&&Math.hypot(next.x-e.x,next.y-e.y)>.001?next:previous;
  const facing=direction?((next===direction?1:-1)*((direction.x-e.x)-(direction.y-e.y))>=0?1:-1):1;
  const moving=['arriving','departing'].includes(e.phase),step=this.reduce||!moving?0:Math.sin(motionTimeFor(this.state)*6),bob=Math.abs(step)*q;
  c.save();c.translate(p.x,p.y);c.scale(facing,1);
  c.fillStyle='#5d614632';c.beginPath();c.ellipse(-2*q,5*q,15*q,4*q,0,0,7);c.fill();
  for(const [x,offset]of [[-10,1],[0,-1]]){this.line([[x*q,-3*q],[(x+step*offset*2)*q,8*q]],'#8a7353',2*q);this.line([[(x+4)*q,-2*q],[(x+4-step*offset*2)*q,9*q]],'#a58b63',1.8*q);}
  c.fillStyle='#b59b71';c.beginPath();c.ellipse(-4*q,-5*q-bob,12*q,6*q,0,0,7);c.fill();
  const donkey=isStrictSumer(this.state),head=donkey?11:20;
  this.line([[5*q,-6*q-bob],[9*q,-head*q-bob],[16*q,-head*q-bob]],'#b59b71',donkey?4*q:5*q);
  this.line([[12*q,-(head+2)*q-bob],[11*q,-(head+(donkey?9:6))*q-bob]],'#92794f',1.4*q);
  if(donkey)this.line([[14*q,-(head+2)*q-bob],[15*q,-(head+9)*q-bob]],'#92794f',1.4*q);
  c.fillStyle='#655a40';c.beginPath();c.arc(16*q,-(head+1)*q-bob,.8*q,0,7);c.fill();
  this.line([[-15*q,-6*q-bob],[-19*q,-3*q-bob]],'#8d7754',1.2*q);
  this.polygon([[-13*q,-9*q-bob],[2*q,-9*q-bob],[3*q,-1*q-bob],[-12*q,-1*q-bob]],'#ab705c');
  this.line([[-11*q,-8*q-bob],[1*q,-8*q-bob]],'#e4cea1',1.3*q);
  for(const [x,color]of [[-10,'#a4aa79'],[-3,'#d2b284']]){this.box(x*q,-9*q-bob,4*q,2*q,6*q,color,'#8d7953','#b8a074');this.line([[x*q,-14*q-bob],[x*q,-7*q-bob]],'#e7d6a6',.8*q);}
  this.line([[17*q,-head*q-bob],[24*q,-3*q]],'#917e57',.7*q);
  c.restore();
  // The merchant and the animal share the same depth entry and simulation clock.
  const mx=p.x+facing*23*q,my=p.y+2*q;
  this.line([[mx-q,my-3*q],[mx-step*q,my+3*q],[mx+q,my-3*q],[mx+step*q,my+3*q]],'#6f6249',1.2*q);
  this.polygon([[mx-3*q,my-10*q],[mx+2*q,my-10*q],[mx+4*q,my-2*q],[mx-3*q,my-2*q]],'#687f79');
  c.fillStyle='#a88b62';c.beginPath();c.arc(mx,my-12*q,2*q,0,7);c.fill();
  this.line([[mx-2*q,my-14*q],[mx+3*q,my-14*q]],'#ead7ad',2*q);
  if(['unloading','loading'].includes(e.phase)){const lift=this.reduce?0:(Math.sin((this.state.simTime||0)*3)+1)*2*q;this.box(mx-facing*5*q,my-3*q-lift,3*q,1.5*q,4*q,'#ceb184','#977b54','#b89b6c');}
 }
 marketCargo(b,state){
  const queue=state.trade?.deliveries||[],loads=queue.filter(item=>item.market===`${b.x},${b.y}`);
  let amount=loads.reduce((n,item)=>n+(item.remaining||0),0);
  const outgoing=(state.trade?.sales||[]).filter(item=>item.market===`${b.x},${b.y}`&&item.caravanId===state.trade?.caravan?.id).reduce((n,item)=>n+(item.loaded||0),0);
  if(!amount&&!outgoing)return;
  const p=this.point(b.x,b.y),q=this.s;
  for(let k=0;k<Math.min(8,Math.ceil(amount/6));k++){const x=p.x+(15+(k%3)*4)*q,y=p.y+(-6+Math.floor(k/3)*3)*q;this.box(x,y,3*q,1.5*q,(4+Math.floor(k/6)*4)*q,'#d0b081','#99764e','#b69362');this.line([[x,y-4*q],[x,y+q]],'#e6d09b',.7*q);}
  for(let k=0;k<Math.min(4,Math.ceil(outgoing/6));k++){const x=p.x+(-21+k*4)*q,y=p.y+9*q;this.box(x,y,3*q,1.5*q,4*q,'#8fa498','#657f72','#7e9585');this.line([[x,y-4*q],[x,y+q]],'#d9d9aa',.7*q);}
 }
 placementSites(s,selection){
  if(!placementTypes.has(selection))return [];
  const key=JSON.stringify([selection,s.buildings.map(b=>[b.type,b.x,b.y,b.footprint]),s.world]);
  if(this.placementCache?.state===s&&this.placementCache.key===key)return this.placementCache.tiles;
  const kind=extractionKinds[selection],tiles=[];
  if(kind){
   for(const {kind:resource,x,y}of s.world?.deposits||[])if(resource===kind&&!canPlace(s,selection,x,y))tiles.push({x,y});
  }else{
   for(let y=0;y<worldHeight(s);y++)for(let x=0;x<worldWidth(s);x++)if(!canPlace(s,selection,x,y))tiles.push({x,y});
  }
  this.placementCache={state:s,key,tiles};return tiles;
 }
 placementLayer(s,selection){
  if(!placementTypes.has(selection))return;
  const pulse=this.reduce?1:.82+Math.sin((s.simTime||0)*2)*.18,special=['clay','reed','garden','quarry','logging','hunting','fishing'].includes(selection),c=this.ctx;
  c.save();c.lineJoin='round';c.shadowColor='#efff96';c.shadowBlur=5*this.s;
  for(const {x,y}of this.placementSites(s,selection)){
   if(!this.inView(x,y,40))continue;
   const points=[this.point(x-.45,y-.45),this.point(x+.45,y-.45),this.point(x+.45,y+.45),this.point(x-.45,y+.45)];
   c.globalAlpha=pulse;
   this.polygon(points,special?'#d0ec9650':'#fff8d223');
   this.line([...points,points[0]],special?'#c7ff82':'#fff5b0',Math.max(1,(special?2.6:1.15)*this.s));
   if(special){const inner=[this.point(x-.39,y-.39),this.point(x+.39,y-.39),this.point(x+.39,y+.39),this.point(x-.39,y+.39)];this.line([...inner,inner[0]],'#f7e78b',1.1*this.s);}
  }
  c.restore();
 }
 groundStocks(s){
  if(s.buildings.some(b=>b.type==='granary'&&b.construction?.kind!=='new'))return [];
  const depot=s.buildings.find(b=>b.type==='shrine'&&b.construction?.kind!=='new')||s.buildings.find(b=>b.type==='house'&&b.construction?.kind!=='new');
  if(!depot)return [];
  const port=this.streets.ports.find(p=>p.building.x===depot.x&&p.building.y===depot.y);
  const stock={...s.resources};for(const order of s.trade?.sales||[])stock[order.resource]=(stock[order.resource]||0)+order.remaining;for(const b of [...s.buildings,...s.roads||[]])for(const [k,n]of Object.entries(b.construction?.remaining||{}))stock[k]=(stock[k]||0)+n;
  return [{kind:'groundStocks',x:port?.x??depot.x+.5,y:port?.y??depot.y+.5,stock}];
 }
 stockPile(e){
  const p=this.point(e.x,e.y),q=this.s,c=this.ctx,materials=['food','clay','reed','wood','stone','hides','wool','cloth'];
  for(const [i,kind]of materials.entries()){
   const amount=e.stock[kind]||0;if(amount<=0)continue;
   const x=p.x+((i%3)-1)*12*q,y=p.y+Math.floor(i/3)*9*q;
   const n=Math.min(3,Math.max(1,Math.ceil(amount/50)));
   for(let k=0;k<n;k++){
    const a=x+(k-1)*3*q,z=y-k*2*q;
    if(kind==='reed'){for(let j=0;j<4;j++)this.line([[a+(j-2)*q,z],[a+(j+3)*q,z-8*q]],'#8e9c66',1.4*q);this.line([[a-q,z-3*q],[a+4*q,z-5*q]],'#e0ce93',q);}
    else if(kind==='wood'){this.line([[a-5*q,z],[a+5*q,z-5*q]],'#9b7951',4*q);c.fillStyle='#d1b77e';c.beginPath();c.ellipse(a-5*q,z,2*q,1.7*q,0,0,7);c.fill();}
    else if(kind==='wool'){c.fillStyle='#e7dec0';c.beginPath();c.arc(a,z-3*q,4*q,0,7);c.fill();this.line([[a-2*q,z-5*q],[a+2*q,z-q]],'#b5a989',.8*q);}
    else if(kind==='cloth')this.box(a,z,4*q,2*q,2*q,'#a0b198','#6e8876','#8c9e85');
    else if(kind==='hides'){this.polygon([[a-4*q,z],[a-2*q,z-4*q],[a+4*q,z-5*q],[a+5*q,z-2*q],[a+2*q,z+q]],'#b78e62');this.line([[a-2*q,z-2*q],[a+3*q,z-3*q]],'#ddc69c',.7*q);}
    else this.box(a,z,(kind==='food'?3.5:4)*q,2*q,(kind==='stone'?4:3)*q,{food:'#d1bb76',clay:'#bd8b65',stone:'#b7bba9'}[kind],kind==='stone'?'#8c968c':'#9a7952',kind==='stone'?'#a3ad9f':'#b89a68');
   }
   if(kind==='food'){c.strokeStyle='#8a7750';c.lineWidth=q;c.beginPath();c.ellipse(x,y-3*q,4*q,2*q,0,0,7);c.stroke();}
  }
 }
 animal(e){
  const p=this.point(e.x,e.y),q=this.s,c=this.ctx,t=this.reduce?0:motionTimeFor(this.state),step=this.reduce||e.walking===false?0:Math.sin(e.step??t*4),color={goat:'#c4bb96',gazelle:'#b99b6f',jackal:'#a39270'}[e.kind]||'#b99b6f';
  c.save();
  if(e.kind!=='bird'){c.fillStyle='#3f57452b';c.beginPath();c.ellipse(p.x,p.y+1.5*q,(e.kind==='mouse'?2.5:e.kind==='cat'?5:7)*q,1.8*q,0,0,7);c.fill();}
  if(e.kind==='sheep'){
   c.translate(p.x,p.y);const size=e.young?.49:.72;c.scale((e.heading||1)*size,size);if(!e.walking&&!this.reduce)c.translate(0,Math.sin(t*1.7+String(e.id).length)*.25*q);
   for(const a of [-4,3])this.line([[a*q,-2*q],[(a+step*.7)*q,4*q]],'#786e54',1.3*q);
   c.fillStyle='#e6dcc0';for(const [a,z,r]of [[-5,-5,4],[0,-7,4.5],[5,-5,3.7],[-1,-3,5]]){c.beginPath();c.arc(a*q,z*q,r*q,0,7);c.fill();}
   this.line([[-7*q,-5*q],[-9*q,-3*q]],'#c6b995',1.7*q);const head=e.behavior==='grazing'||e.behavior==='drinking'?0:e.behavior==='looking'?-7+(e.headTurn||0):-5;c.fillStyle='#8d8060';c.beginPath();c.ellipse(7*q,head*q,2.8*q,2.4*q,.3,0,7);c.fill();this.line([[6*q,(head-1)*q],[4*q,(head-3)*q]],'#a99b77',1.7*q);c.fillStyle='#514f3c';c.fillRect(8*q,(head-.7)*q,.8*q,.8*q);c.restore();return;
  }
  if(e.kind==='cat'||e.kind==='mouse'){
   const cat=e.kind==='cat',z=cat?1:.42,face=e.heading||1,asleep=e.behavior==='sleeping';c.translate(p.x,p.y);c.scale(face*z,z);
   c.fillStyle=cat?'#9c8d70':'#827866';c.beginPath();c.ellipse(0,-2*q,(asleep?5:4.5)*q,(asleep?2.8:2.3)*q,0,0,7);c.fill();
   if(cat){this.line([[-4*q,-2*q],[-7*q,-4*q],[-6*q,-7*q]],'#8b7d64',1.3*q);if(!asleep){for(const a of [-2,2])this.line([[a*q,-q],[(a+step)*q,2*q]],'#756b55',q);this.polygon([[2*q,-3*q],[3*q,-7*q],[5*q,-4*q],[6*q,-6*q],[7*q,-2*q]],'#a5987c');this.line([[-2*q,-4*q],[-q,-q]],'#746b56',.8*q);this.line([[q,-4*q],[2*q,-q]],'#746b56',.8*q);}}else this.line([[-4*q,-2*q],[-9*q,-q]],'#9a8e78',q);
   c.restore();return;
  }
  if(e.kind==='bird'&&e.walking===false){c.fillStyle='#eee6c9';c.beginPath();c.ellipse(p.x,p.y-2*q,3.3*q,2*q,-.2,0,7);c.fill();c.fillStyle='#6c7e6a';c.beginPath();c.arc(p.x+2*q,p.y-(e.behavior==='drinking'?1:4)*q,1.5*q,0,7);c.fill();this.line([[p.x+3*q,p.y-(e.behavior==='drinking'?1:4)*q],[p.x+5*q,p.y-(e.behavior==='drinking'?0:4)*q]],'#bd9561',q);c.restore();return;}
  if(e.kind==='bird'){const flap=this.reduce?2:Math.sin(t*5+(Number(e.id)||0))*3;this.line([[p.x-5*q,p.y-(3+flap)*q],[p.x,p.y],[p.x+5*q,p.y-(3+flap)*q]],'#758473',1.2*q);c.restore();return;}
  const facing=e.heading||e.facing||(String(e.id).startsWith('funeral-')?(this.state.funeral?.boundary.x<worldWidth(this.state)/2?-1:1):1),x=p.x,y=p.y;
  c.translate(x,y);c.scale(facing,1);if(e.behavior==='grazing'||e.behavior==='drinking'){c.translate(0,2*q);c.rotate(.13);}if(e.behavior==='resting')c.translate(0,3*q);

  for(const a of [-4,3]){const foot=e.behavior==='resting'?1:4;this.line([[a*q,-2*q],[(a+step*.6)*q,foot*q]],'#81704f',q);this.line([[(a+2)*q,-2*q],[(a+2-step*.6)*q,foot*q]],'#97835d',q);}
  c.fillStyle=color;c.beginPath();c.ellipse(-q,-4*q,7*q,3.5*q,0,0,7);c.fill();
  c.fillStyle=e.kind==='jackal'?'#baa580':'#ded0a6';c.beginPath();c.ellipse(-q,-2.6*q,5.3*q,1.4*q,0,0,7);c.fill();this.line([[-5*q,-6*q],[q,-7*q]],e.kind==='jackal'?'#746e5b':'#cbbb93',1.2*q);
  const headY=e.behavior==='drinking'?-1:e.behavior==='looking'?-12+(e.headTurn||0)*2:e.kind==='jackal'?-7:-10;this.line([[4*q,-4*q],[6*q,headY*q],[10*q,headY*q]],color,e.kind==='jackal'?2.8*q:2.8*q);
  const tail=this.reduce?0:Math.sin(t*3+(Number(e.id)||0))*.7;this.line([[-7*q,-4*q],[-11*q,((e.kind==='jackal'?-2:-7)+tail)*q]],color,e.kind==='jackal'?2*q:q);
  if(e.kind==='jackal'){const hy=headY+7;this.polygon([[5*q,(-7+hy)*q],[6*q,(-12+hy)*q],[8*q,(-7+hy)*q]],'#796f59');this.polygon([[8*q,(-7+hy)*q],[10*q,(-11+hy)*q],[11*q,(-6+hy)*q]],'#a39270');this.polygon([[9*q,(-8+hy)*q],[14*q,(-5+hy)*q],[9*q,(-5+hy)*q]],'#bca47b');}
  else{const hy=headY+10;this.line([[7*q,(-11+hy)*q],[6*q,(-16+hy)*q]],'#786c4e',q);this.line([[9*q,(-11+hy)*q],[10*q,(-16+hy)*q]],'#786c4e',q);if(e.kind==='gazelle'){this.line([[6*q,(-16+hy)*q],[7*q,(-19+hy)*q]],'#786c4e',.7*q);this.line([[10*q,(-16+hy)*q],[9*q,(-19+hy)*q]],'#786c4e',.7*q);this.line([[-5*q,-2*q],[3*q,-2*q]],'#8e7757',.65*q);}else this.line([[10*q,(-9+hy)*q],[9*q,(-6+hy)*q]],'#9d9274',1.4*q);}
  c.fillStyle='#4f513b';c.beginPath();c.arc(10*q,headY*q,.6*q,0,7);c.fill();c.restore();
 }
 bier(e){
  const p=this.point(e.x,e.y,onBridge(this.state?.buildings||[],e.x,e.y,this.state)?5:0),q=this.s;
  this.line([[p.x-13*q,p.y+q],[p.x+14*q,p.y+q]],'#8b7957',2*q);
  this.box(p.x,p.y,10*q,4*q,3*q,'#c7b78d','#9e8b62','#b6a477');
  const cloth=e.drag?this.point(e.drag.x,e.drag.y):p;
  this.polygon([[cloth.x-9*q,cloth.y-4*q],[cloth.x-3*q,cloth.y-9*q],[cloth.x+7*q,cloth.y-6*q],[cloth.x+10*q,cloth.y-2*q],[cloth.x,cloth.y+2*q]],'#ece0bd');
  this.line([[cloth.x-6*q,cloth.y-3*q],[cloth.x+6*q,cloth.y-3*q]],'#c8b996',.8*q);
 }
 vegetation(e,t,state){
  const p=this.point(e.x,e.y),q=this.s*(e.growth||1),c=this.ctx,dry=state.drought||e.vigor<.5,color=dry?'#a49c64':state.season===3?'#8c9a69':e.vigor>.9?'#668b56':'#78935f';
  if(e.kind==='workingTree'){if(e.feature.health>0)this.palm(p.x,p.y,.72,t);else this.box(p.x,p.y,1.2*q,.8*q,1.1*q,'#b39265','#9a7856','#977454');return;}
  if(e.kind==='palm'){this.palm(p.x,p.y,e.size||.8,t*(this.weather?.type==='wind'?3:1));return;}
  if(e.kind==='rock'){this.box(p.x,p.y,5*q,3*q,4*q,'#c6bf9d','#aea98b','#b6b293');return;}
  const sway=this.reduce?0:Math.sin(t*(this.weather?.type==='wind'?3:1.2)+e.x)*1.6;
  if(e.kind==='shrub'){for(let k=0;k<4;k++){c.fillStyle=color;c.beginPath();c.ellipse(p.x+(k-1.5)*3*q,p.y-(3+k%2*2)*q,4*q,3*q,0,0,7);c.fill();}return;}
  for(let k=0;k<5;k++){const x=p.x+(k-2)*2*q,height=(e.kind==='reed'?13:4)+(k%3)*2;this.line([[x,p.y],[x+(sway+k%2)*q,p.y-height*q]],color,q);if(e.kind==='reed')this.line([[x+sway*q,p.y-height*q],[x+sway*q,p.y-(height+3)*q]],'#9b8057',2*q);}
 }
 weatherLayer(s){
  const c=this.ctx,weather=this.weather,{w,h}=this,t=this.reduce?0:(s.simTime||0),weight=type=>(weather.type===type?weather.blend:0)+(weather.previous===type?1-weather.blend:0);
  const cloud=weight('cloudy')+weight('rain')*.65;
  if(cloud){c.fillStyle=`rgba(73,94,101,${cloud*.11})`;c.fillRect(0,0,w,h);}
  const rain=weight('rain');if(rain){c.save();c.globalAlpha=rain;c.strokeStyle='#c7e2dc88';c.lineWidth=.8;for(let k=0;k<(this.reduce?28:120);k++){const x=hash(k,31)*w,y=(hash(k,76)*h+t*190)%h;this.line([[x,y],[x-4,y+11]],'#c7e2dc88',.8);}for(let k=0;k<20;k++){const along=hash(k,8)*(riverLength(this.state)-1),at=riverPoint(along,this.state,hash(k,9)-.5),p=this.point(at.x,at.y);c.beginPath();c.ellipse(p.x,p.y,(2+(t*2+k)%4)*this.s,this.s,0,0,7);c.stroke();}c.restore();}
  if(weight('wind')&&!this.reduce){c.save();c.globalAlpha=weight('wind')*.5;for(let k=0;k<16;k++){const x=(hash(k,63)*w+t*27)%w,y=hash(k,28)*h;this.line([[x,y],[x+5,y-2]],'#b0ad76',1);}c.restore();}
 }
 person(person) {
  const rain=this.rainReaction?.id===person.id?this.rainReaction.phase:null;
  const c=this.ctx,q=this.s*(person.age<16?.82:1.3),p=this.point(person.x,person.y,person.homeVisit?person.homeVisit.height*10:person.onBridge?5:0);
  const seated=Number.isFinite(person.homeVisit?.seatHeight);
  const playTime=person.miracleContact?this.state?.miracleCelebration?.elapsed||0:motionTimeFor(this.state)+(person.celebrating||person.festivalTorch?this.state?.festival?.elapsed||0:person.mourningTorch?this.state?.funeral?.timer||0:0);
  const dance=person.celebrating&&!this.reduce?Math.sin(playTime*4+(Number(person.id)||0))*.7:0;p.y-=Math.abs(dance)*q;
  const stride=person.walking&&!this.reduce?Math.sin((person.festivalTorch||person.homeVisit?motionTimeFor(this.state)*4:person.step||0)+(Number(person.id)||0))*1.45:0;
  c.save();
  if(person.playing&&person.id%2===0){c.fillStyle='#b4804f';c.beginPath();c.arc(p.x+6*q,p.y-Math.abs(Math.sin(playTime*3))*3*q,1.8*q,0,7);c.fill();}
  c.fillStyle='#4e543b40';c.beginPath();c.ellipse(p.x+q,p.y+q,3.8*q,1.7*q,0,0,7);c.fill();
  if(seated)p.y+=1.6*q;
  this.line([[p.x-1.1*q,p.y-3*q],[p.x+(seated?-1.8:stride)*q,p.y-(seated?1.7:0)*q]],'#665841',1.25*q);
  this.line([[p.x+1.1*q,p.y-3*q],[p.x+(seated?2.2:-stride)*q,p.y-(seated?1.7:0)*q]],'#665841',1.25*q);
  const look=residentAppearance(person,this.professionByWork||[],this.state),pose=residentPose(person,manualGatheringActivity(this.state,person)?.task||look.work,playTime,this.reduce);drawResidentClothes(this,p,q,look);
  if(rain){
   const raised=rain==='cover';
   this.line([[p.x-2*q,p.y-7*q],[p.x-4*q,p.y-(raised?9:6)*q],[p.x-(raised?1:5)*q,p.y-(raised?11:7)*q]],'#a3835e',1.2*q);
   this.line([[p.x+2*q,p.y-7*q],[p.x+4*q,p.y-(raised?9:6)*q],[p.x+(raised?1:5)*q,p.y-(raised?11:7)*q]],'#a3835e',1.2*q);
  }
  if(person.homeVisit?.speaking){
   const side=person.homeVisit.companion===1?-1:1,wave=this.reduce?0:Math.sin(playTime*15)*.85;
   this.line([[p.x+side*2*q,p.y-7*q],[p.x+side*3.5*q,p.y-6.5*q],[p.x+side*4.4*q,p.y-(7.1+wave)*q]],'#a3835e',1.2*q);
   this.line([[p.x-side*2*q,p.y-7*q],[p.x-side*2.5*q,p.y-3.5*q]],'#a3835e',1.2*q);
  }
  if(!rain&&!person.homeVisit?.speaking&&!['weave','mould','harvest','carry','unload','stir','dance','chat','play','elder','peaceRelief'].includes(pose.kind)){
   this.line([[p.x-2*q,p.y-7*q],[p.x-3*q,p.y-(4+stride*.4)*q]],'#a3835e',1.2*q);
   this.line([[p.x+2*q,p.y-7*q],[p.x+3*q,p.y-(4-stride*.4)*q]],'#a3835e',1.2*q);
  }
  c.fillStyle='#a68259';c.beginPath();c.arc(p.x,p.y-10.5*q,1.9*q,0,7);c.fill();
  c.fillStyle='#d2ad7c';c.beginPath();c.arc(p.x+.6*q,p.y-10.7*q,.8*q,0,7);c.fill();
  this.line([[p.x-1.6*q,p.y-11.7*q],[p.x+1.7*q,p.y-11.7*q]],person.age>=55?'#deddd3':person.id%2?'#eee0b7':'#5c5140',1.7*q);
  if(rain==='laugh')this.line([[p.x-.8*q,p.y-9.9*q],[p.x,p.y-9.55*q],[p.x+.8*q,p.y-9.9*q]],'#684737',.45*q);
  if(person.mourningTorch||person.festivalTorch||person.nightWatch){const candle=person.festivalTorch,x=p.x+5*q,y=p.y-(candle?10:12)*q,flicker=this.reduce?0:Math.sin(playTime*9+(person.id||0))*q*(candle?.25:1);
   this.line([[p.x+2*q,p.y-6*q],[x,p.y-8*q]],'#936746',1.4*q);
   this.line([[x,p.y-8*q],[x,y]],candle?'#ead8b4':'#936746',(candle?2.4:1.4)*q);
   const h=candle?2.8:6,w=candle?.85:2;this.polygon([[x-w*q,y],[x+flicker,y-h*q],[x+w*q,y]],'#ee983f');this.polygon([[x-w*.5*q,y],[x,y-h*.66*q],[x+w*.5*q,y]],'#ffe19a');
   if(candle||(person.id||0)%4===0)this.lights.push({x,y:y-q,size:(candle?11:17)*q});
  }
  if(person.guarding){const swing=this.reduce?0:Math.sin(person.step||0);this.line([[p.x+2*q,p.y-5*q],[p.x+(7+swing)*q,p.y-10*q]],'#92764f',1.4*q);for(let i=0;i<4;i++)this.line([[p.x+(6+swing)*q,p.y-10*q],[p.x+(6+i+swing)*q,p.y-14*q]],'#b5a36c',q);}
  else if(person.calling==='scribe'&&person.role==='production'&&person.phase==='working'&&person.work&&person.work===person.workplace&&!person.carrying&&look.work==='granary'){
   const stroke=this.reduce?0:Math.sin(playTime*3)*q;
   this.line([[p.x-2*q,p.y-7*q],[p.x+3*q,p.y-5*q]],'#a3835e',1.3*q);
   this.box(p.x+4*q,p.y-6*q,2.3*q,1.45*q,1.15*q,'#c88c64','#85583e','#ae714e');
   this.line([[p.x+2*q,p.y-7*q],[p.x+(4.5*q+stroke),p.y-9.2*q]],'#a3835e',1.15*q);
   this.line([[p.x+(4.5*q+stroke),p.y-9.2*q],[p.x+4*q,p.y-7*q]],'#704c31',.7*q);
  }
  else if(look.work==='fishing'&&(person.phase==='working'||person.fishingLanding))drawFishingWorker(this,person,p,q);
  else if(['weave','mould','harvest','carry','unload','stir','dance','chat','play','elder','peaceRelief'].includes(pose.kind))drawActorGesture(this,p,q,person,pose);
  else if(look.craft&&person.phase==='working'){const swing=this.reduce?0:Math.sin(person.step||0);this.line([[p.x+2*q,p.y-6*q],[p.x+(4+swing)*q,p.y-7*q]],'#a3835e',q);}
  else if(['working','manualGathering','constructing'].includes(person.phase)){const swing=this.reduce?0:Math.sin(person.step||0)*2;this.line([[p.x+3*q,p.y-5*q],[p.x+(7+swing)*q,p.y-11*q]],'#7b6548',1.2*q);this.line([[p.x+(5+swing)*q,p.y-12*q],[p.x+(10+swing)*q,p.y-10*q]],'#aaa17c',1.8*q);}
  if(person.waterTrip?.load>0){for(const side of [-1,1]){const x=p.x+side*4*q,y=p.y-4*q;c.fillStyle='#b4784f';c.beginPath();c.ellipse(x,y,2.4*q,3.1*q,0,0,7);c.fill();this.line([[x-1.4*q,y-2.7*q],[x+1.4*q,y-2.7*q]],'#78aaa6',1.2*q);this.line([[p.x+side*1.5*q,p.y-7*q],[x,y-3*q]],'#a3835e',1.2*q);}}else if(person.freightCart){drawFreightCart(this,person.x,person.y,cartHeading(person),Object.keys(person.cargo||{}).find(k=>person.cargo[k]>0),person.onBridge?5:0);}else if(person.carrying&&person.cargo?.food>0&&(look.work==='fishing'||this.state?.lastFishLotId&&person.districtJob&&this.state.district?.jobs.find(job=>job.id===person.districtJob)?.fishLot))drawFishBasketLoad(this,p,q,look.work!=='fishing');else if(person.carrying){const cargo=typeof person.cargo==='string'?person.cargo:Object.keys(person.cargo||{})[0];const color={firedBrick:'#bd7550',brick:'#cba373',food:'#dfbf62',wood:'#9b7850',stone:'#aeb5a6',hides:'#b38a61',wool:'#e7dec0',cloth:'#91a58b',grain:'#dfbf62',clay:'#bd8059',reed:'#8eaa6a',faith:'#7bb6b3',prestige:'#dec47b'}[cargo]||'#d4b77d';this.box(p.x+3*q,p.y-3*q,2.6*q,1.3*q,3.5*q,color,'#9b7f51','#b99b65');this.line([[p.x+1.5*q,p.y-7*q],[p.x+4*q,p.y-8*q]],'#c5b085',.8*q);}
  c.restore();
 }
 riverScreen(across,along,z=0){const p=worldFromRiver(across,along,this.state);return this.point(p.x,p.y,z);}
 bridge(b,rails=true){const span=bridgeSpanAt(b,this.state),{left,right,y}=span;this.polygon([this.riverScreen(left,y-.13,5),this.riverScreen(right,y-.13,5),this.riverScreen(right,y+.13,5),this.riverScreen(left,y+.13,5)],'#c7ad7c','#8e7853');this.line([this.riverScreen(left,y+.13,5),this.riverScreen(right,y+.13,5)],'#92784d',3*this.s);for(let x=left;x<right;x+=.18)this.line([this.riverScreen(x,y-.13,5),this.riverScreen(x,y+.13,5)],'#8b754e',this.s*.65);this.bridgeRail(left,right,y-.13);if(rails)this.bridgeRail(left,right,y+.13);}
 bridgeRail(left,right,y){this.line([this.riverScreen(left,y,13),this.riverScreen(right,y,13)],'#ac8e5e',1.7*this.s);for(let x=left;x<=right+.01;x+=.5)this.line([this.riverScreen(x,y,3),this.riverScreen(x,y,14)],'#8e754e',2*this.s);}
 streetLamp(lamp,t) {
  const p=this.point(lamp.x,lamp.y),q=this.s;
  this.line([[p.x,p.y],[p.x,p.y-16*q]],'#80704f',1.5*q);
  this.box(p.x,p.y-15*q,2.5*q,1.25*q,2*q,'#a58b58','#7d6946','#8e794d');
  this.polygon([[p.x-1.8*q,p.y-18*q],[p.x,p.y-(24+Math.sin(t*5+lamp.x)*1.2)*q],[p.x+1.8*q,p.y-18*q]],'#f6c878');
  this.lights.push({x:p.x,y:p.y-20*q,size:30*q});
 }
 prepareStreets() {
  const state=this.state,roads=state.roads||[];
  const finished=new Set(roads.filter(r=>r.construction||roadIsBuilt(r)).map(r=>r.id));
  const bucket=Math.floor((state.simTime||0)/2),paved=roads.filter(r=>finished.has(r.id));
  const pavedKey=paved.map(r=>r.id+'/'+r.level).join('|');
  let cache=this.streetPaint;
  if(!cache||cache.state!==state||cache.city!==this.citySignature||cache.nature!==this.sceneryRevision){
   cache=this.streetPaint={state,city:this.citySignature,nature:this.sceneryRevision,obstacles:obstacleIndex(state.buildings||[]),shapes:new Map(),aprons:civicBrickCanvasLayer(civicEntranceBricks(state))};
  }
  if(cache.bucket!==bucket||cache.pavedKey!==pavedKey){
   const shapes=new Map(),levels=new Map(paved.map(r=>[r.id,r.level||1]));
   let changed=false;
   for(const profile of streetSurfaceLayout(state,paved).values()){
    const previous=cache.shapes.get(profile.id),level=levels.get(profile.id)||0;
    if(previous&&previous.profile.shapeKey===profile.shapeKey&&previous.profile.control===profile.control&&previous.profile.solids===profile.solids&&previous.profile.start===profile.start&&previous.profile.end===profile.end&&previous.profile.width===profile.width&&previous.profile.startTip===profile.startTip&&previous.profile.endTip===profile.endTip&&previous.level===level){shapes.set(profile.id,previous);continue;}
    const rows=streetCrossSections(state,profile.a,profile.b,profile,profile.control,cache.obstacles,12);
    shapes.set(profile.id,{profile,rows,level});changed=true;
   }
   if(changed||cache.shapes.size!==shapes.size){
    cache.paintKey=null;cache.vergeCells=new Set();
    for(const {profile:{a,b},rows} of shapes.values()){
     if(!rows.length)continue;
     for(let x=Math.ceil(Math.min(a.x,b.x)-.5);x<=Math.floor(Math.max(a.x,b.x)+.5);x++)
      for(let y=Math.ceil(Math.min(a.y,b.y)-.5);y<=Math.floor(Math.max(a.y,b.y)+.5);y++)cache.vergeCells.add(x+','+y);
    }
   }
   Object.assign(cache,{bucket,pavedKey,shapes,finished});
  }
  return cache;
 }
 streetsLayer(cache=this.prepareStreets()) {
  const c=this.ctx;c.save();c.lineCap='round';c.lineJoin='round';
  const roads=this.state.roads||[],finished=cache.finished;
  if(cache.shapes.size&&this.canvas?.width&&this.canvas.height){
   const key=[this.canvas.width,this.canvas.height,this.w,this.h,this.s,this.ox,this.oy].join('/');
   if(cache.paintKey!==key){
    const layer=cache.layer||this.createLayerCanvas?.()||(typeof document!=='undefined'?document.createElement('canvas'):null);
    if(layer){
     cache.layer=layer;layer.width=this.canvas.width;layer.height=this.canvas.height;
     const ctx=layer.getContext('2d');
     ctx.setTransform(layer.width/this.w,0,0,layer.height/this.h,0,0);
     paintStreetSoil(this,ctx,cache.shapes);
     cache.paintKey=key;
    }
   }
   if(cache.layer&&cache.paintKey===key){
    c.save();c.globalCompositeOperation='source-over';c.drawImage(cache.layer,0,0,this.w,this.h);c.restore();
   }
  }
  let curve;
  const points=r=>{
   const shape=cache.shapes.get(r.id);
   if(shape?.rows.length)return shape.rows.map(({p})=>this.point(p.x,p.y));
   curve??=streetCurveLookup(this.state);
   const control=curve(r.a,r.b,r.id);
   return Array.from({length:control?13:2},(_,i)=>{const p=footpathRibbonPoint(r.a,r.b,control,control?i/12:i);return this.point(p.x,p.y);});
  };
  const showNetwork=this.roadMode&&!this.photoMode,hovered=showNetwork?this.roadNear(this.hover||{},curve??=streetCurveLookup(this.state))?.id:null;
  const visibleRoads=roads.filter(r=>(finished.has(r.id)||showNetwork||this.routeRoads?.has(r.id)||this.selectedRoad===r.id||this.selectedRoad?.id===r.id)&&this.inView(r.x,r.y,55));
  for(const road of visibleRoads){
   const {a,b}=road,path=points(road);
   if(finished.has(road.id)){
    const shape=cache.shapes.get(road.id);
    if(road.construction){const q=footpathRibbonPoint(a,b,shape?.profile.control,.5),p=this.point(q.x,q.y);this.box(p.x,p.y,4*this.s,2*this.s,3*this.s,'#e4ba77','#aa8054','#c69b62');this.line([[p.x-5*this.s,p.y-6*this.s],[p.x+5*this.s,p.y-2*this.s]],'#977b4b',2*this.s);}
   }else if(showNetwork)this.line(path,'rgba(238,211,143,.55)',1.1*this.s);
   if(!this.photoMode&&(this.routeRoads?.has(road.id)||this.selectedRoad===road.id||this.selectedRoad?.id===road.id||hovered===road.id))this.line(path,'#fff0ae',2*this.s);
  }
  if(!this.photoMode)for(const r of this.plannedRoads||[])this.line(points(r),'#fff0ae',3*this.s);
  if(!this.photoMode&&this.supplyRoute?.length>1)this.line(this.supplyRoute.map(p=>this.point(p.x,p.y)),'#79edec',Math.max(3,3*this.s));
  c.restore();
 }
 nightLayer(light,t) {
  const c=this.ctx;
  if(light.warm){c.fillStyle=`rgba(223,133,63,${light.warm*.18})`;c.fillRect(0,0,this.w,this.h);}
  if(!light.night)return;
  c.fillStyle=`rgba(29,48,68,${light.night*.56})`;c.fillRect(0,0,this.w,this.h);
  c.save();c.globalCompositeOperation='screen';
  for(const p of this.lights){const alpha=light.night*(this.reduce?.3:.28+Math.sin(t*3+p.x)*.025);const glow=c.createRadialGradient(p.x,p.y,0,p.x,p.y,p.size);glow.addColorStop(0,`rgba(255,181,67,${alpha*1.2})`);glow.addColorStop(.25,`rgba(245,154,45,${alpha*.6})`);glow.addColorStop(1,'rgba(240,138,44,0)');c.fillStyle=glow;c.fillRect(p.x-p.size,p.y-p.size,p.size*2,p.size*2);}
  c.restore();
 }
 terrainLayer(s){
  const key=JSON.stringify([this.w,this.h,this.canvas.width,this.canvas.height,this.s,this.ox,this.oy,!!s.drought,s.season,s.world]);
  let cache=this.terrainCache;
  if(!cache||cache.key!==key){
   const canvas=cache?.canvas||this.createLayerCanvas?.()||(typeof document!=='undefined'?document.createElement('canvas'):null);
   if(!canvas){this.drawTerrain(s);return;}
   canvas.width=this.canvas.width||Math.ceil(this.w);canvas.height=this.canvas.height||Math.ceil(this.h);
   const layer=canvas.getContext('2d');if(!layer){this.drawTerrain(s);return;}
   layer.setTransform(canvas.width/this.w,0,0,canvas.height/this.h,0,0);
   const destination=this.ctx;this.ctx=layer;try{this.drawTerrain(s);}finally{this.ctx=destination;}
   this.terrainCache=cache={key,canvas};
  }
  this.ctx.drawImage(cache.canvas,0,0,this.w,this.h);
 }
 drawTerrain(s){
  const c=this.ctx,WIDTH=worldWidth(s),HEIGHT=worldHeight(s),length=riverLength(s),waterPoint=(along,offset=0)=>{const p=riverPoint(along,s,offset);return this.point(p.x,p.y);};
 // A raised alluvial plain, its strata visible along the southern edge.
 const a=this.point(-.5,HEIGHT-.5),b=this.point(WIDTH-.5,HEIGHT-.5),d=this.point(WIDTH-.5,-.5);this.polygon([a,b,{x:b.x,y:b.y+12*this.s},{x:a.x,y:a.y+12*this.s}],'#c4b68d');this.polygon([b,d,{x:d.x,y:d.y+12*this.s},{x:b.x,y:b.y+12*this.s}],'#b2ab83');
 for(let y=0;y<HEIGHT;y++)for(let x=0;x<WIDTH;x++){if(!this.inView(x,y,40))continue;const k=hash(x,y),type=terrain(x,y,s),dist=Math.abs(signedRiverDistance(x,y,s));const blend=Math.max(0,Math.min(1,(dist-1.2)/4.3)),smooth=blend*blend*(3-2*blend),near=s.drought?[193,181,132]:[179,190,139],far=[216,201,158],base=near.map((n,i)=>n+(far[i]-n)*smooth);const variation=(k-.5)*4;let color=`rgb(${base.map(n=>Math.round(n+variation)).join(',')})`;this.tile(x,y,color);drawGroundTexture(this,s,x,y,type);if(k>.88&&type==='sand'){const p=this.point(x,y);this.line([[p.x-5*this.s,p.y],[p.x+3*this.s,p.y+2*this.s]],'#bdb58b',this.s);}}
 const riverPoints=[];for(let y=-.5;y<=length-.5;y+=.25)riverPoints.push(waterPoint(y,-1.12));for(let y=length-.5;y>=-.5;y-=.25)riverPoints.push(waterPoint(y,1.12));this.polygon(riverPoints,s.drought?'#80aaa0':'#77aaa0');const inner=[];for(let y=-.5;y<=length-.5;y+=.25)inner.push(waterPoint(y,-.7));for(let y=length-.5;y>=-.5;y-=.25)inner.push(waterPoint(y,.6));this.polygon(inner,'#4d9192');for(const side of [-1,1]){const bank=[],shallows=[];for(let yy=-.5;yy<=length-.5;yy+=.25){bank.push(waterPoint(yy,side*1.15));shallows.push(waterPoint(yy,side*.91));}this.line(bank,'#a9b58a',2.2*this.s);this.line(shallows,'#a4c5af70',1.3*this.s);}
 for(let y=0;y<HEIGHT;y++)for(let x=0;x<WIDTH;x++){if(!this.inView(x,y,40))continue;if(terrain(x,y,s)==='water'&&Math.abs(signedRiverDistance(x,y,s))>1.2){this.tile(x,y,'#70aaa2');for(const [dx,dy,a,b]of [[0,-1,[x-.5,y-.5],[x+.5,y-.5]],[1,0,[x+.5,y-.5],[x+.5,y+.5]],[0,1,[x+.5,y+.5],[x-.5,y+.5]],[-1,0,[x-.5,y+.5],[x-.5,y-.5]]])if(terrain(x+dx,y+dy,s)!=='water')this.line([this.point(...a),this.point(...b)],'#a5bb8a',3*this.s);const p=this.point(x,y);this.line([[p.x-8*this.s,p.y],[p.x+5*this.s,p.y+2*this.s]],'#b1d1be77',this.s);}}
 }
 depositsLayer(s,vergeCells){
  const colors={clay:'#b88764',reed:'#8ca16a',stone:'#a8ae9b',forest:'#719064',wildlife:'#b69c72',dates:'#bba161'};
  const pits=new Map(mineralExcavations(s).map(p=>[`${p.x},${p.y}`,p]));
  for(const deposit of s.world?.deposits||[]){
   const {kind,x,y}=deposit,color=colors[kind];
   if(!color||!this.inView(x,y,40)||terrain(x,y,s)==='water')continue;
   const size=Math.cbrt(extractionStockFraction(s,deposit));
   if(kind==='clay'||kind==='stone'){
    const key=`${x},${y}`,pit=pits.get(key);
    if(pit||(size>0&&!s.buildings?.some(b=>occupiesCell(b,x,y))))drawMapMineral(this,deposit,pit,size);
    pits.delete(key);continue;
   }
   // On a worn street the boundary of a resource marker otherwise runs down
   // the middle of the road. Fade the patch into the soil before the verge.
   if(vergeCells?.has(x+','+y)){
    const c=this.ctx,p=this.point(x,y);c.save();
    c.transform(this.tw/2,this.th/2,-this.tw/2,this.th/2,p.x,p.y);
    const wash=c.createRadialGradient(0,0,.12,0,0,.52);
    wash.addColorStop(0,color+'77');wash.addColorStop(.58,color+'51');wash.addColorStop(1,color+'00');
    c.fillStyle=wash;c.fillRect(-.5,-.5,1,1);c.restore();
   }else this.tile(x,y,color+'77');
   if(size<=0&&kind!=='dates')continue;
   if(extractionOwner(s,deposit)){
    for(const stand of resourceDisplayLayout(deposit)){
     const p=this.point(stand.x,stand.y);
     if(kind==='forest'||kind==='dates')this.palm(p.x,p.y,.57*(kind==='dates'?1:size));
     if(kind==='dates'&&size>0)this.box(p.x,p.y-13*this.s,2.5*this.s*size,1.25*this.s*size,2*this.s*size,'#b98348','#8c522d','#9d6536');
     if(kind==='reed')this.line([[p.x-4*this.s,p.y],[p.x,p.y-10*this.s*size],[p.x+3*this.s,p.y]],color,1.7*this.s);
    }
   }
  }
  for(const pit of pits.values())if(this.inView(pit.x,pit.y,40))drawMapMineral(this,pit,pit,Math.cbrt(extractionStockFraction(s,pit)));
 }
 miraclePlant(e){
  const grow=Math.max(0,Math.min(1,(e.age-e.delay)/2.4)),fade=Math.max(0,Math.min(1,(60-e.age)/5));if(!grow||!fade)return;
  const p=this.point(e.x,e.y),q=this.s*grow*fade,c=this.ctx,kind=e.plantKind;c.save();
  if(kind==='grass'){this.line([[p.x-2*q,p.y],[p.x,p.y-4*q],[p.x+2*q,p.y]],'#579c51',1.4*q);}
  else if(kind==='birch'){this.line([[p.x,p.y],[p.x-2*q,p.y-38*q]],'#eeead8',3*q);for(let i=0;i<5;i++){c.fillStyle='#80bd64';c.beginPath();c.ellipse(p.x+(i%2?6:-6)*q,p.y-(25+i*4)*q,10*q,6*q,0,0,7);c.fill();}}
  else if(kind==='cactus'){this.line([[p.x,p.y],[p.x,p.y-14*q]],'#4e9d6e',4*q);this.line([[p.x-5*q,p.y-12*q],[p.x-5*q,p.y-7*q],[p.x+5*q,p.y-7*q],[p.x+5*q,p.y-13*q]],'#60ac78',3*q);}
  else {const h=kind==='lilac'?13:5;this.line([[p.x,p.y],[p.x,p.y-h*q]],'#579b50',q);c.fillStyle=kind==='lilac'?'#c69bd8':'#fffcdf';for(let i=0;i<5;i++){const a=i*Math.PI*2/5;c.beginPath();c.arc(p.x+Math.cos(a)*2*q,p.y-h*q+Math.sin(a)*2*q,1.8*q,0,7);c.fill();}c.fillStyle='#e5bc49';c.beginPath();c.arc(p.x,p.y-h*q,q,0,7);c.fill();}c.restore();
 }
 addEffect(id,at){this.effects.push({id,at,start:performance.now()});}
 resetPresentation(){this.presentedCeremonyState=null;this.ceremonyPositions=new Map();this.effects=[];this.visualLast=null;}
 ceremonyCitizens(s,dt,{paused=false,speed=1}={}){
  if(this.presentedCeremonyState!==s){this.presentedCeremonyState=s;this.ceremonyPositions=new Map();}
  const records=this.ceremonyPositions,seen=new Set();let network;
  const miracle=miracleCelebrationView(s),overrides=new Map(miracle?.participants.map(p=>[p.id,p])||[]),source=miracle?s.citizens:showBlessingApproach(showRainObserver(visibleCitizens(s),s,this.rainReaction),s,this.blessingApproach);
  const households=this.homeVisits??=createHomeVisits();
  const residents=miracle?source:households(s,source,this.weather?.type);
  const people=residents.map(original=>{
   const participant=overrides.get(original.id),person=participant?{...original,...participant,activity:null,phase:'miracle',carrying:false,cargo:{},playing:false,eventContact:null,festivalContact:null,miracleContact:participant}:original;
   seen.add(person.id);const contact=person.eventContact||person.festivalContact,target={x:contact?.x??person.x,y:contact?.y??person.y},eventContact=!!person.eventContact;
   let record=records.get(person.id),point=target;
   if(!record){record={lastX:target.x,lastY:target.y,eventContactActive:eventContact,ceremonyJoin:null};records.set(person.id,record);}
   else if(eventContact!==record.eventContactActive)record.ceremonyJoin={path:null,index:0,target:null};
   record.eventContactActive=eventContact;
   if(person.miracleContact||person.funeralContact||person.controlled)record.ceremonyJoin=null;
   else if(record.ceremonyJoin){network??=networkFor(s);point=ceremonyJoinStep(record,s,network,target,dt,paused,speed);}
   record.lastX=point.x;record.lastY=point.y;
   return {...person,...point,kind:'person',onBridge:onBridge(s.buildings,point.x,point.y,s)};
  });
  for(const id of records.keys())if(!seen.has(id))records.delete(id);
  return people;
 }
 draw(s,selection,time=performance.now(),{paused=false,speed=1,rainReaction=null,blessingApproach=null}={}){this.state=s;this.rainReaction=rainReaction;this.blessingApproach=blessingApproach;this.layout();
 const dt=this.visualLast===null?0:Math.min(.1,Math.max(0,(time-this.visualLast)/1000));speed=Math.max(0,Number.isFinite(speed)?speed:1);
 if(this.visualLast!==null&&!(typeof document!=='undefined'&&document.hidden))this.ambient+=Math.min(.25,Math.max(0,(time-this.visualLast)/1000));
 this.visualLast=time;
 const c=this.ctx,w=this.w,h=this.h,t=this.reduce?0:this.ambient;
 const modeSeconds={day:10,sunset:26.25,night:37.5};
 this.lighting=lightingAt(this.lightMode==='auto'?(s.simTime||0):(modeSeconds[this.lightMode]??s.simTime??0));
 this.refreshCity(s);this.weather=weatherAt(s);this.lights=[];c.clearRect(0,0,w,h);c.save();const ground=this.point(10,9);const glow=c.createRadialGradient(ground.x,ground.y,10,ground.x,ground.y,w*.7);glow.addColorStop(0,'#f0ecd9');glow.addColorStop(1,'#e2e6d8');c.fillStyle=glow;c.fillRect(0,0,w,h);
 if(this.lighting.night){c.fillStyle=`rgba(239,232,207,${this.lighting.night*.65})`;for(let k=0;k<55;k++){const px=hash(k,34)*w,py=hash(k,56)*(h-80);c.beginPath();c.arc(px,py,(k%5===0?1.2:.6)*this.s,0,7);c.fill();}}
 const streets=this.prepareStreets();this.terrainLayer(s);this.depositsLayer(s,streets.vergeCells);
 for(let k=0;k<42;k++){const length=riverLength(s)-.3,along=((k*.47+t*.13*riverFlowSign(s))%length+length)%length-.4,offset=(hash(k,9)-.5)*1.45,at=riverPoint(along,s,offset),to=riverPoint(along+.13+hash(k,8)*.4,s,offset+.06),p=this.point(at.x,at.y),p2=this.point(to.x,to.y);this.line([p,p2],'#c3d9bd70',this.s);}
 const irrigation=irrigationFor(s);
 for(const b of s.buildings)if(b.type==='canal'&&!b.construction)drawCanal(this,b,s,{network:irrigation});
 this.streetsLayer(streets);streets.aprons(this);
 const flood=floodMapView(s);
 if(flood)for(const {x,y} of flood.tiles)if(this.inView(x,y,50))this.tile(x,y,flood.phase==='active'?'#4b9fa5a6':'#4b9fa54a','#28737d75');
 for(const b of s.buildings)if(b.type==='canal'&&!b.construction)drawCanal(this,b,s,{crossings:true,network:irrigation});
 const catTrace=catDiscoveryView(s);if(catTrace)drawCatDiscoveryGround(this,catTrace);
 const vessels=[s.trade?.caravan,localFerryVessel(s)].filter(v=>v&&Number.isFinite(v.x)&&Number.isFinite(v.y));
 const underBridge=v=>v.transport==='river'&&s.buildings.some(b=>b.type==='bridge'&&b.construction?.kind!=='new'&&Math.abs(bridgeSpanAt(b,s).y-riverLocal(v.x,v.y,s).along)<.65);
 const bridgeVessels=new Set(vessels.filter(underBridge));
 for(const v of bridgeVessels)if(this.inView(v.x,v.y,150))this.caravan(v);
 for(const b of s.buildings)if(b.type==='bridge'&&!b.construction)this.bridge(b,false);
 const people=this.ceremonyCitizens(s,dt,{paused:paused||!dt||speed===0,speed}),teams=ploughTeams(s,people);
 const drivers=new Map(teams.map(team=>[team.driverId,team]));
 const patches=fieldPatches(s.buildings);
 const entities=[...s.buildings.filter(b=>!['bridge','canal'].includes(b.type)||b.construction).map(b=>({...b,kind:'building',fieldPatch:patches.get(b)})),...this.scenery,...people.map(c=>{
  const team=drivers.get(c.id);return team?{...c,...team.driver,walking:true,step:team.travelMetres*13/1.5,ploughDepth:team.fieldDepth+.002}:c;
 }),...teams.map(team=>({...team,kind:'ploughTeam',ploughDepth:team.fieldDepth+.001}))];
 if(catTrace)entities.push({...catTrace,kind:'catOffering'});
 const miracle=miracleCelebrationView(s);if(miracle?.kind==='fertility'){const key=`${miracle.center.x}:${miracle.center.y}`;if(this.miraclePlanKey!==key){this.miraclePlanKey=key;this.miraclePlan=miracleGardenPlan(miracle.center);}entities.push(...this.miraclePlan.filter(p=>miraclePlantClear(s,p)).map(p=>({...p,plantKind:p.kind,kind:'miraclePlant',age:miracle.elapsed})));}
 const feast=festivalView(s);if(feast)entities.push({kind:'festivalCourt',x:feast.court?.x??feast.x+.25,y:feast.court?.y??feast.y+.35,view:feast});
 const funeral=funeralView(s);
 if(this.footstepFuneral!==s.funeral){this.footstepFuneral=s.funeral;this.funeralFootsteps=new Map();}
 entities.push(...animalsFor(s),...this.groundStocks(s));
 if(funeral){
  if(funeral.coffin)entities.push({...funeral.coffin,kind:'bier'});
  for(const bier of funeral.biers||[])if(bier.visible!==false)entities.push({...bier,kind:'bier'});
  entities.push(...funeral.jackals);
  const mourners=new Map((funeral.participants||[]).map(person=>[person.id,person]));
  for(const id of funeral.mourners||[]){
   const existing=entities.find(e=>e.kind==='person'&&e.id===id),citizen=existing||s.citizens.find(c=>c.id===id);
   if(!citizen)continue;
   const person=mourners.get(id),walking=person?.walking??true,position=person||citizen;
   const prior=this.funeralFootsteps.get(id),stride=prior?prior.stride+Math.hypot(position.x-prior.x,position.y-prior.y)*(4+(id%4)*.2)/1.05:id*.73;
   this.funeralFootsteps.set(id,{x:position.x,y:position.y,stride});
   const appearance={...person,kind:'person',robe:'#c7c9ae',mourningTorch:person?.torch??!!funeral.torches,
    carrying:false,walking,phase:'mourning',step:stride};
   if(existing)Object.assign(existing,appearance);
   else entities.push({...citizen,...appearance});
  }
 }
 for(const b of s.buildings)if(b.type==='bridge'&&b.construction?.kind!=='new'){const span=bridgeSpanAt(b,s);for(let across=span.left;across<span.right;across+=.5)entities.push({...worldFromRiver(across+.25,span.y+.13,s),across,along:span.y+.13,kind:'bridgeRail',end:Math.min(across+.5,span.right)});}
 const builtRoadNodes=new Map((s.roads||[]).filter(r=>roadIsBuilt(r)).flatMap(r=>[[r.a.key,r.a],[r.b.key,r.b]]));
 const lamps=[...builtRoadNodes.values()].filter((_,i)=>i%4===0).map(p=>({...p,kind:'lamp'}));
 entities.push(...lamps,...vessels.filter(v=>!bridgeVessels.has(v)).map(v=>({...v,kind:'caravan'})));
 for(const e of sortScene(entities)){
  if(!this.inView(e.x,e.y,150))continue;
  if(e.kind==='person'&&s.funeral?.actors.some(a=>a.id===e.id)&&funeral?.gather&&funeral.stage==='gathering'&&Math.abs(e.x-funeral.gather.x)+Math.abs(e.y-funeral.gather.y)<.05)continue;
  const p=this.point(e.x,e.y);
  if(e.kind==='bridgeRail')this.bridgeRail(e.across,e.end,e.along);
  else if(e.kind==='building'){if(e.construction)drawConstruction(this,e,s,t);else this.building(e,s,t);const heat=ovenHeat(e);
   if(heat?.flame&&!this.reduce){
    const mouth={kiln:[0,-6],pottery:[-7,-4],bakery:[8,1],coppersmith:[10,-3]}[e.type],clock=(s.simTime||0)/BASE_TIME_RATE;
    for(let i=0;i<4;i++){const age=(clock*(.57+i*.07)+i*.39)%1;if(age>.68)continue;
     const x=p.x+(mouth[0]+Math.sin(i+age*5)*2.2)*this.s,y=p.y+(mouth[1]-age*17)*this.s;
     this.line([[x,y],[x+.27*this.s,y-.85*this.s]],'#ffbc56',this.s*.65*heat.flame);
    }
   }
   if(e.type==='fishing'&&!e.construction)drawFishingFrame(this,e);
   if(availableFreightCarts(s,e)){const p=cartParking(e);drawFreightCart(this,p.x,p.y,p.angle,null);}
   drawCultSign(this,e,s);drawFestivalBuildingLights(this,e,s);}
  else if(e.kind==='catOffering')drawCatOffering(this,e);
  else if(e.kind==='person')this.person(e);
  else if(e.kind==='ploughTeam')drawPloughTeam(this,e);
  else if(e.kind==='miraclePlant')this.miraclePlant(e);
  else if(e.kind==='festivalCourt')drawFestivalCourt(this,s,e.view);
  else if(e.kind==='caravan')this.caravan(e);
  else if(e.kind==='groundStocks')this.stockPile(e);
  else if(e.kind==='bier')this.bier(e);
  else if(e.kind==='pestCatch'){const p=this.point(e.x,e.y);c.save();c.globalAlpha=1-e.progress;c.font=`${Math.max(9,11*this.s)}px Arial`;c.fillStyle='#427c67';c.textAlign='center';c.fillText(this.localizeText(e.by==='cat'?'Поймала!':'Прогнал!'),p.x,p.y-(12+e.progress*12)*this.s);c.restore();}
  else if(['goat','gazelle','bird','jackal','cat','mouse','sheep'].includes(e.kind))this.animal(e);
  else if(['palm','workingTree','shrub','grass','reed','rock'].includes(e.kind))this.vegetation(e,this.reduce?0:s.simTime||0,s);
  else if(e.kind==='lamp')this.streetLamp(e,t);
  else this.box(p.x,p.y,5*this.s,3*this.s,4*this.s,'#c6bf9d','#aea98b','#b6b293');
 }
 for(const b of [...s.buildings,...s.roads||[]])if(b.construction&&this.inView(b.x,b.y,150))drawConstructionLabel(this,b);
 const center=s.world?.foundingCenter,p=this.point(center?.x??8.5,center?center.y-4:4.7);c.textAlign='center';c.fillStyle='#5e7057';c.font=`${Math.max(9,13*this.s)}px Georgia`;c.fillText(this.localizeText('Э Р И Д У'),p.x,p.y-12*this.s);c.fillStyle='#7c8b70';c.font=`${Math.max(7,9*this.s)}px Arial`;c.fillText(this.localizeText(`${s.population} жителей · ${s.name}`),p.x,p.y+3*this.s);
 if(this.hover&&!this.photoMode){const {x,y}=this.hover;const placement=selection?buildingPlacement(s,selection,x,y):{x,y,reason:''},reason=placement.reason;const draft={...placement,type:selection,footprint:newFootprint(selection)};for(const cell of footprintCells(draft))this.tile(cell.x,cell.y,selection?(reason?'#bd65433b':'#edf0b86b'):'#fff7cf38',selection?(reason?'#a8573e':'#79905c'):'#f6edd1');if(selection&&!reason){c.globalAlpha=.55;this.building(draft,s,t);c.globalAlpha=1;}}
 this.effects=this.effects.filter(e=>time-e.start<4000);for(const e of this.effects){const actualAge=(time-e.start)/1000,age=this.reduce?.6:actualAge,alpha=Math.max(0,1-actualAge/4);if(e.id==='rain'){c.strokeStyle=`rgba(210,233,220,${alpha*.8})`;c.lineWidth=1;for(let k=0;k<100;k++){const xx=hash(k,1)*w,yy=(hash(k,2)*h+age*180)%h;c.beginPath();c.moveTo(xx,yy);c.lineTo(xx-6,yy+15);c.stroke();}}else if(e.id==='richCatch'&&e.at){
  const pos=this.point(e.at.x,e.at.y);c.strokeStyle=`rgba(146,218,233,${alpha})`;c.lineWidth=2;
  c.beginPath();c.ellipse(pos.x,pos.y,(.5+age)*this.s,(.25+age*.5)*this.s,0,0,Math.PI*2);c.stroke();
 }else{const pos=this.point(9,8);for(let k=0;k<24;k++){const theta=k*2.4;const r=age*35*this.s*(.6+hash(k,7));const xx=pos.x+Math.cos(theta)*r,yy=pos.y+Math.sin(theta)*r*.5-age*18*this.s;c.fillStyle=`rgba(227,190,91,${alpha})`;c.beginPath();c.arc(xx,yy,2*this.s,0,7);c.fill();}}}
 const vignette=c.createRadialGradient(w/2,h/2,w*.25,w/2,h/2,w*.75);vignette.addColorStop(0,'#f0edd900');vignette.addColorStop(1,'#e3e7d777');c.fillStyle=vignette;c.fillRect(0,0,w,h);this.nightLayer(this.lighting,t);this.weatherLayer(s);drawFestivalBlessing(this,feast);this.placementLayer(s,selection);c.restore();
 }
}
