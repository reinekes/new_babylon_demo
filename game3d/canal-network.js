import {canalArm,WATER_HEIGHT} from './water.js';
import {visualSurfaceElevation,lakeDistance,lakeContours} from './lake-shore.js';
import {renderedShoreDistance} from './shore-profile.js';
const OUTER=1.40,INNER=.49,TILE=6,clamp=n=>Math.max(0,Math.min(1,n));
const empty=()=>({positions:[],indices:[],colors:[],uvs:[]});
const geometryCache=new WeakMap();
function surfaceSampler(s){
 const contours=lakeContours(s),samples=new Map();
 return (x,z)=>{const key=`${x},${z}`;let value=samples.get(key);if(!value){const X=x/TILE,Y=z/TILE;value={ground:visualSurfaceElevation(X,Y,s,contours),shore:renderedShoreDistance(X,Y,s,contours),lake:lakeDistance(X,Y,s,contours)};samples.set(key,value);}return value;};
}
export function canalArms(s,canals){return canals.flatMap(c=>(c.arms?.length?c.arms:[[1,0],[-1,0]]).map(([dx,dy])=>({...canalArm(s,c,dx,dy),wet:c.wet,progress:c.progress,width:c.flowWidth||1,drain:!!c.drain})));}
export function canalDistance(x,z,arms,wetOnly=false){let best=Infinity,arm=null,t=0;for(const a of arms){if(wetOnly&&!a.wet)continue;const dx=(a.b.x-a.a.x)*TILE,dz=(a.b.y-a.a.y)*TILE,q=clamp(((x-a.a.x*TILE)*dx+(z-a.a.y*TILE)*dz)/(dx*dx+dz*dz||1)),d=Math.hypot(x-a.a.x*TILE-q*dx,z-a.a.y*TILE-q*dz)/(wetOnly?a.width||1:1);if(d<best){best=d;arm=a;t=q;}}return {distance:best,arm,t};}
function clip(points,limit){const out=[];for(let i=0;i<points.length;i++){const a=points[i],b=points[(i+1)%points.length],da=a.d-limit,db=b.d-limit;if(da<=0)out.push(a);if((da<0)!==(db<0)){const t=da/(da-db);out.push({x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t,d:limit});}}return out;}
function append(g,poly,sample,arms,water){if(poly.length<3)return;const index=g.positions.length/3;for(const p of poly){const near=canalDistance(p.x,p.z,arms),level=near.arm?.wet?WATER_HEIGHT+.006:.095,{ground,shore,lake}=sample(p.x,p.z),blend=clamp((near.distance-.43)/.44),ease=blend*blend*(3-2*blend),height=water?WATER_HEIGHT+.006:Math.min(ground+.018,level-.25+(ground+.018-level+.25)*ease);
  // The bed has a wet toe, a steep cut and a compacted berm above it.
  // The same distance field runs through bends and T junctions. The berm
  // sinks into the river/lake at a mouth rather than damming the inlet.
  const outerBlend=clamp((near.distance-.73)/.25)*clamp((1.40-near.distance)/.37);
  const lip=water?0:.22*outerBlend*clamp((shore+.01)/.40);
  const shelf=water?0:.024*Math.sin(Math.PI*blend)*(.58+.42*Math.cos(p.x*2.1+p.z*1.7));
  g.positions.push(p.x,height+shelf+lip,p.z);g.uvs.push(p.x/2,p.z/2);
  if(water){
   const cutBed=Math.min(ground+.018,level-.25+(ground+.018-level+.25)*ease);
   const inlet=clamp((shore+.16)/.16);
   g.colors.push(Math.max(0,height-cutBed),lake<0?1:0,.125+.875*inlet,1);
  }
  else{
   const tone=.68+.29*blend+.05*Math.cos(p.x*3.5-p.z*1.8)*Math.sin(Math.PI*blend);
   if(near.arm?.drain)g.colors.push(tone*.71,tone*.66,tone*.53,1);
   else g.colors.push(tone+.22*outerBlend,tone+.13*outerBlend,tone+.04*outerBlend,1);
  }
 }for(let i=1;i<poly.length-1;i++)g.indices.push(index,index+i,index+i+1);}
// One union surface for all branches: no crossed arm walls, overlapping lids or
// square cut-outs at L/T/X junctions. Fine cells are allocated only near channels.
export function canalNetworkGeometry(s,canals){
 // Ground dunes depend on building positions, but never on their work counters.
 // Keep only one result per state; drawing and foreign construction remain pure.
 const groundKey=JSON.stringify([s.world?.seed,s.world?.width,s.world?.height,s.world?.river,s.world?.lakes,(s.buildings||[]).map(b=>[b.x,b.y])]);
 const signature=JSON.stringify(canals.map(c=>[c.x,c.y,c.wet,c.progress,c.arms,c.flowWidth||1,!!c.drain])),cached=geometryCache.get(s);
 const STEP=canals.length>=64 ? .375 : .24;
 const previous=cached?.groundKey===groundKey&&cached.step===STEP?cached.chunks:null;
 if(previous&&cached.signature===signature)return cached.result;
 const sample=surfaceSampler(s);
 const arms=canalArms(s,canals).filter(a=>a.progress>0),chunks=new Map();
 // Each grid cell belongs to one chunk. Include every overlapping arm so
 // junctions remain a single surface even at chunk boundaries.
 // Keep the grid aligned to tile centres at both network sizes.
 const span=24;
 for(const a of arms){const minX=Math.floor((Math.min(a.a.x,a.b.x)*TILE-OUTER)/STEP),maxX=Math.ceil((Math.max(a.a.x,a.b.x)*TILE+OUTER)/STEP),minZ=Math.floor((Math.min(a.a.y,a.b.y)*TILE-OUTER)/STEP),maxZ=Math.ceil((Math.max(a.a.y,a.b.y)*TILE+OUTER)/STEP);for(let x=Math.floor(minX/span);x*span<maxX;x++)for(let z=Math.floor(minZ/span);z*span<maxZ;z++){
   const key=x+','+z;
   if(!chunks.has(key))chunks.set(key,{regions:[]});
   chunks.get(key).regions.push({arm:a,x0:Math.max(minX,x*span),x1:Math.min(maxX,(x+1)*span),z0:Math.max(minZ,z*span),z1:Math.min(maxZ,(z+1)*span)});
  }
 }
 const result={water:empty(),wetBed:empty(),dryBed:empty(),arms};
 for(const [key,chunk]of chunks){
  const old=previous?.get(key);
  chunk.key=JSON.stringify(chunk.regions);
  chunk.parts=old?.key===chunk.key?old.parts:tessellate(chunk.regions,sample,STEP);
  delete chunk.regions;
 }
 // Allocate the final vertex buffers once, including the offset index list.
 for(const name of ['water','wetBed','dryBed']){
  const target=result[name],parts=Array.from(chunks.values(),c=>c.parts[name]);
  for(const k of ['positions','colors','uvs','indices']){
   const length=parts.reduce((n,part)=>n+part[k].length,0);
   const out=target[k]=k==='indices'?new Uint32Array(length):new Float32Array(length);
   let cursor=0,offset=0;
   for(const part of parts){
    if(k==='indices'){
     for(const i of part.indices)out[cursor++]=i+offset;
     offset+=part.positions.length/3;
    }else{out.set(part[k],cursor);cursor+=part[k].length;}
   }
  }
 }
 geometryCache.set(s,{signature,groundKey,chunks,result,step:STEP});return result;
}
function tessellate(regions,sample,STEP){
 const cells=new Map(),water=empty(),wetBed=empty(),dryBed=empty();
 for(const {arm,x0,x1,z0,z1}of regions)for(let x=x0;x<x1;x++)for(let z=z0;z<z1;z++){
  const key=x+','+z;
  if(!cells.has(key))cells.set(key,{x,z,arms:[]});
  cells.get(key).arms.push(arm);
 }
 for(const {x,z,arms:local}of cells.values()){
  const p=[[x,z],[x,z+1],[x+1,z],[x+1,z+1]].map(([i,j])=>({x:i*STEP,z:j*STEP}));
  for(const ids of [[0,1,2],[2,1,3]]){const tri=ids.map(i=>({...p[i],d:canalDistance(p[i].x,p[i].z,local).distance})),poly=clip(tri,OUTER),center=poly.length&&canalDistance(poly[0].x,poly[0].z,local);if(poly.length)append(center.arm?.wet?wetBed:dryBed,poly,sample,local,false);
   const wet=ids.map(i=>({...p[i],d:canalDistance(p[i].x,p[i].z,local,true).distance}));append(water,clip(wet,INNER),sample,local,true);
  }
 }
 return {water,wetBed,dryBed};
}
// Shore dressing must open too, otherwise its decorative rim seals a real inlet.
export function openCanalMouths(g,arms){const mouths=arms.filter(a=>a.mouth);for(let i=0;i<g.positions.length;i+=3){const p=g.positions,d=canalDistance(p[i],p[i+2],mouths);if(d.distance>1.5)continue;const blend=clamp((1.5-d.distance)/.6),h=(d.arm?.endHeight??WATER_HEIGHT)-.24;p[i+1]=Math.min(p[i+1],p[i+1]*(1-blend)+h*blend);if(g.colors)g.colors[i/3*4+3]*=1-blend;}return g;}
