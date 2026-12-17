import {createMarshDistanceCover} from './marsh-distance-plants.js';
import {extractionOwner} from '../extraction-courts.js';
import {loadViewModel} from './asset-loading.js';
import {worldWidth,worldHeight,signedRiverDistance} from '../world.js';
import {surfaceElevation,TILE} from '../district3d/terrain.js';
import {footprintSize} from '../footprints.js';
import {lakeContours,lakeDistance,visualSurfaceElevation} from './lake-shore.js';
import {sceneryClear} from './nature.js';
import {resourceDisplayLayout} from './nature-details.js';

export const VALLEY_PLANT_ASSETS=Object.freeze({
 grass:['valley-dry-grass-1.glb','valley-dry-grass-2.glb','valley-dry-grass-3.glb','alluvial-awn-grass.glb'],
 greenGrass:['miracle-green-grass-1.glb','miracle-green-grass-2.glb','miracle-green-grass-3.glb','marsh-clubrush.glb'],
 reed:['valley-reed-1.glb','valley-reed-2.glb','valley-reed-3.glb','marsh-plumed-cane.glb','marsh-cattail.glb'],
 palm:['valley-date-palm.glb']
});
export const VEGETATION_BUDGETS=Object.freeze({low:{grass:180,greenGrass:80,reed:90},balanced:{grass:360,greenGrass:150,reed:180},high:{grass:560,greenGrass:220,reed:260}});
const random=(x,y)=>{const n=Math.sin(x*127.1+y*311.7+73129)*43758.5453;return n-Math.floor(n);};
const distance=(p,a,b)=>{const dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1)));return Math.hypot(p.x-a.x-dx*t,p.y-a.y-dy*t);};
// Unlike saved water-cell distance, the signed lake distance follows the visible,
// rounded outside shore. These are display positions, never resource deposits.
export function vegetationBankDistance(x,y,s,contours=lakeContours(s)){return Math.min(Math.abs(signedRiverDistance(x,y,s))-1.1,lakeDistance(x,y,s,contours));}
export function valleyVegetationPlan(s,roads=[],tier='balanced'){
 const WIDTH=worldWidth(s),HEIGHT=worldHeight(s),budget=VEGETATION_BUDGETS[tier]||VEGETATION_BUDGETS.balanced,contours=lakeContours(s),plan={grass:[],greenGrass:[],reed:[]};
 const clear=(p,r=.24)=>p.x>0&&p.y>0&&p.x<WIDTH-1&&p.y<HEIGHT-1&&sceneryClear(s,p,r)&&roads.every(e=>distance(p,e.a,e.b)>.28+r);
 const put=(kind,p,seed)=>{
  const mix=random(seed,61),size=(kind==='reed'?1:2)*((kind==='reed'?.75:.65)+random(seed,53)*.55);
  // The new marsh plants are distributed by colony; individual sizes and orientations vary.
  const colony=random(Math.floor(p.x/2.15)+(s.world?.seed||0),Math.floor(p.y/2.15));
  let variant=Math.floor(mix*3);
  if(kind==='reed'&&colony>.27)variant=colony>.63?4:3;
  if(kind==='greenGrass'&&colony>.56||kind==='grass'&&colony>.59)variant=3;
  plan[kind].push({...p,angle:random(seed,37)*Math.PI*2,scale:size,variant});
 };
 const homes=s.buildings.filter(b=>b.type==='house'),canals=s.buildings.filter(b=>b.type==='canal');
 const deposits=s.world?.deposits||[],centers=[];
 const districtClear=p=>clear(p,.38)&&!deposits.some(d=>Math.abs(d.x-p.x)<.64&&Math.abs(d.y-p.y)<.64);
 const nearCanal=p=>canals.some(c=>Math.hypot(c.x-p.x,c.y-p.y)<1.85);
 const districtLimits={grass:54,greenGrass:28};
 const districtGround=(p,bank)=>bank>.55&&(bank<6||surfaceElevation(p.x,p.y,s)<.35);
 // Spread the fixed colony budget beyond the earliest houses in a long city.
 const sites=[...homes,...canals];
 if(sites.length>32){
  const rank=b=>random(b.x+17,b.y+43);
  sites.sort((a,b)=>rank(a)-rank(b)||a.y-b.y||a.x-b.x);
 }
 for(const b of sites){
  if(plan.grass.length>=districtLimits.grass&&plan.greenGrass.length>=districtLimits.greenGrass)break;
  const seed=b.x*101+b.y*37+(s.world?.seed||0),half=(footprintSize(b)-1)/2;
  for(let j=0;j<9;j++){
   const a=(j+random(seed,83))*Math.PI*2/9,r=1.05+random(seed,j+109)*1.42;
   const center={x:b.x+half+Math.cos(a)*r,y:b.y+half+Math.sin(a)*r};
   const d=vegetationBankDistance(center.x,center.y,s,contours);
   if(!districtGround(center,d)||!districtClear(center)||centers.some(q=>Math.hypot(q.x-center.x,q.y-center.y)<.72))continue;
   const kind=d<4.1||nearCanal(center)?'greenGrass':'grass';
   if(plan[kind].length>=districtLimits[kind])continue;
   centers.push(center);
   const count=3+Math.floor(random(seed,j+121)*3);
   for(let k=0;k<count&&plan[kind].length<districtLimits[kind];k++){
    const n=seed+j*123+k*43,offset=k?.16+random(n,128)*.27:0,theta=a+k*2.4;
    const p={x:center.x+Math.cos(theta)*offset,y:center.y+Math.sin(theta)*offset,settlement:true};
    const bank=vegetationBankDistance(p.x,p.y,s,contours);
    if(!districtGround(p,bank)||!districtClear(p))continue;
    if(kind==='greenGrass'){
     // Reuse the broadleaf ground-cover mesh as a low, spreading clump.
     // It shares the same material and instance batch as riverside grass.
     put(kind,p,n);const plant=plan[kind].at(-1);plant.scale*=1.22;plant.scaleY=plant.scale*.69;
    }else put(kind,p,n);
   }
   if(sites.length>32)break;
  }
 }
 const spacing=5,dryWidth=Math.ceil(WIDTH/spacing),dryCells=dryWidth*Math.ceil(HEIGHT/spacing);
 const dryClump=cell=>{
  const phase=s.world?.seed||0,cx=(cell%dryWidth)*spacing,cy=Math.floor(cell/dryWidth)*spacing;
  if(random(cell,phase)<.32)return;
  const x=cx+1+random(cell,phase+9)*3,y=cy+1+random(cell,phase+19)*3;
  for(let k=0;k<4&&plan.grass.length<budget.grass;k++){
   const p={x:x+(random(cell+k*17,phase+27)-.5)*1.0,y:y+(random(cell+k*29,phase+37)-.5)*.7,dryland:true};
   if(vegetationBankDistance(p.x,p.y,s,contours)>6&&clear(p))put('grass',p,cell*41+k*73);
  }
 };
 // Stable distributed walk: lower quality is a prefix of each species, and
 // density stays bounded even on a completely empty floodplain.
 for(let i=0;i<WIDTH*HEIGHT*3;i++){
  // Interleave the two sources so all quality tiers share the same stable
  // prefix and the dry clumps do not inflate existing instance budgets.
  if(i%19===0&&i/19<dryCells)dryClump((i/19*137)%dryCells);
  const cell=(i*137)%(WIDTH*HEIGHT),pass=Math.floor(i/(WIDTH*HEIGHT)),p={x:cell%WIDTH+(random(cell,pass+3)-.5)*.8,y:Math.floor(cell/WIDTH)+(random(cell,pass+9)-.5)*.8},d=vegetationBankDistance(p.x,p.y,s,contours);
  const kind=d>.13&&d<.83?'reed':d>=.83&&d<2.5&&random(cell,pass+21)>.36?'greenGrass':d>=.83&&d<6?'grass':null;
  if(!kind||plan[kind].length>=budget[kind]||!clear(p)||random(cell,pass+18)>(kind==='reed'?.63:.46))continue;
  // Clump centres are shared across quality levels; every offset is checked
  // independently against shores, complete building footprints and paths.
  for(let c=0;c<(kind==='reed'?1:3)&&plan[kind].length<budget[kind];c++){const q=c?{x:p.x+(random(cell+c*29,pass+7)-.5)*.44,y:p.y+(random(cell+c*31,pass+11)-.5)*.44}:p,bank=vegetationBankDistance(q.x,q.y,s,contours);if(!clear(q)||bank<.13||(kind==='grass'&&(bank<.83||bank>=6))||(kind==='greenGrass'&&(bank<.83||bank>=2.5)))continue;put(kind,q,cell+pass*1009+c*47);}
 }
 // Render the existing reed deposit with imported clumps as well; its identity
 // and quantities continue to belong exclusively to the simulation.
 for(const d of s.world?.deposits||[]){
  if(d.kind!=='reed')continue;
  const court=extractionOwner(s,d);
  if(court)continue; // Landscape owns stock-scaled clumps inside active plots.
  for(const [i,p]of resourceDisplayLayout(d).entries())if(clear(p,.05)&&vegetationBankDistance(p.x,p.y,s,contours)>.10&&plan.reed.length<budget.reed+90)put('reed',p,d.x*73+d.y*11+i);
 }
 return plan;
}

// Keep original alpha-cutout materials; bake the GLTF reflection into LH geometry.
// After baking, normals/winding match native Babylon meshes (CCW), not the
// source glTF root CW override. A retained CW override flips PBR front lighting.
// Only material-compatible parts merge; textures are never replaced by a tint.
export async function loadValleyPlantSources(B,scene,files,meshes,containers,kind){
 const sources=[];
 // The detailed terrain cannot replace its placeholder until all groups
 // are ready. Queue the variants together but retain their authored order.
 const requests=files.map(file=>loadViewModel(B,scene,()=>3,'assets/art-courtyard/models/',file,scene)
  .catch(()=>null));
 for(const [variant,request] of requests.entries()){let container;try{
  container=await request;if(!container)continue;containers.push(container);container.addAllToScene();const groups=new Map();
  for(const m of container.meshes)if(m.getTotalVertices()>0){m.computeWorldMatrix(true);if(!groups.has(m.material))groups.set(m.material,[]);groups.get(m.material).push(m);}
  for(const [mat,parts]of groups){
   // Dry-grass cards deliberately carry upward canopy normals. Flipping them
   // per front/back face turns half the tuft toward the unlit ground. Preserve
   // this authored lighting convention; ordinary reed/palm normals still flip.
   const upwardCanopy=parts.every(p=>{const n=p.getVerticesData(B.VertexBuffer.NormalKind);return n?.length&&n.every((v,i)=>i%3!==1||v>.98);});
   if(mat){
   mat.metallic=0;mat.roughness=.92;
   // The dry-grass atlas stores the same mid-gloss green channel on every
   // upright blade. Use the matte straw roughness so they do not all flare
   // white together at grazing sun angles. Keep the AO and normal maps.
   if(mat.name==='M_dry_grass'){
    mat.useRoughnessFromMetallicTextureGreen=false;mat.useRoughnessFromMetallicTextureAlpha=false;
   }
   if(mat.albedoTexture?.hasAlpha||mat.transparencyMode===B.Material.MATERIAL_ALPHATEST){
    mat.transparencyMode=B.Material.MATERIAL_ALPHATEST;mat.backFaceCulling=false;
    // Thin leaf cards transmit sunlight through their authored green atlas.
    // This remains lit PBR: opaque trunks and the source textures are untouched.
    mat.subSurface.isTranslucencyEnabled=true;mat.subSurface.translucencyIntensity=.2;
    // Babylon 9.31 otherwise defaults transmission to white independently of
    // the leaf atlas. Match the source olive albedo in linear colour space.
    mat.subSurface.translucencyColor=new B.Color3(.08,.13,.025);
    mat.subSurface.useAlbedoToTintTranslucency=true;mat.subSurface.minimumThickness=0;mat.subSurface.maximumThickness=.03;
   }
   // Cards are viewed from both sides. Back-face visibility alone does not
   // turn their lighting normal toward the light: without two-sided lighting
   // the reverse sides of the palm/reed leaves become black silhouettes.
   // Preserve the source cutoff, colour/normal/ORM maps and solid bark shading.
   if(!mat.backFaceCulling)mat.twoSidedLighting=!upwardCanopy;
  }
   const m=B.Mesh.MergeMeshes(parts,true,true,undefined,false,false);if(!m)continue;m.name=`valley-${kind}-source-${sources.length}`;m.material=mat;m.overrideMaterialSideOrientation=B.Material.CounterClockWiseSideOrientation;m.isPickable=false;m.receiveShadows=true;m.setEnabled(false);m.metadata={valleyVariant:variant,upwardCanopy};sources.push(m);meshes.push(m);
  }
 }catch(error){container?.dispose();/* An unavailable optional plant must not stop the city renderer. */}}
 return sources;
}

export async function createValleyVegetation(B,scene,{tier='balanced',assets=VALLEY_PLANT_ASSETS}={}){
 const meshes=[],containers=[],sources={},distant=createMarshDistanceCover(B,scene);let currentTier=tier,signature='',disposed=false,plan=null;const batches=[];
 await Promise.all(['grass','greenGrass','reed'].map(async kind=>{
  sources[kind]=await loadValleyPlantSources(B,scene,assets[kind]||[],meshes,containers,kind);
 }));
 function clear(){for(const m of distant.meshes){const i=meshes.indexOf(m);if(i>=0)meshes.splice(i,1);}distant.clear();for(const m of batches){m.dispose();const i=meshes.indexOf(m);if(i>=0)meshes.splice(i,1);}batches.length=0;}
 return {meshes,sources,get plan(){return plan;},setQuality(next){if(VEGETATION_BUDGETS[next]&&next!==currentTier){currentTier=next;signature='';}},update(s,roads,key){if(disposed)return false;if(signature===`${key}|${currentTier}`){distant.update();return false;}signature=`${key}|${currentTier}`;clear();plan=valleyVegetationPlan(s,roads,currentTier);
  for(const kind of ['grass','greenGrass','reed']){
   const variants=[...new Set(sources[kind].map(m=>m.metadata.valleyVariant))];
   const available=new Set(variants);
   for(const src of sources[kind]){
   // Static plants keep their exact transforms/materials, grouped in 16-tile
   // cells. One GPU instance buffer replaces hundreds of scene graph objects;
   // cells retain useful frustum bounds for close views of the enlarged valley.
   const cells=new Map();
   for(const p of plan[kind]){if((available.has(p.variant)?p.variant:variants[p.variant%variants.length])!==src.metadata.valleyVariant)continue;const key=`${Math.floor(p.x/16)},${Math.floor(p.y/16)}`;if(!cells.has(key))cells.set(key,[]);cells.get(key).push(p);}
   for(const [cell,points]of cells){
    const m=src.clone(`valley-${kind}-batch-${cell}-${src.uniqueId}`);m.setEnabled(true);m.isVisible=true;m.position.setAll(0);m.rotation.setAll(0);m.rotationQuaternion=null;m.scaling.setAll(1);
    const matrices=new Float32Array(points.length*16);
    for(const [i,p]of points.entries())B.Matrix.Compose(new B.Vector3(p.scale,p.scaleY??p.scale,p.scale),B.Quaternion.RotationYawPitchRoll(p.angle,0,0),new B.Vector3(p.x*TILE,visualSurfaceElevation(p.x,p.y,s),p.y*TILE)).copyToArray(matrices,i*16);
    // Thin-instance world attributes live on geometry, so regions need their
    // own geometry bindings even though they retain the same plant/material.
    m.makeGeometryUnique();
    m.thinInstanceSetBuffer('matrix',matrices,16,true);m.thinInstanceRefreshBoundingInfo();m.overrideMaterialSideOrientation=B.Material.CounterClockWiseSideOrientation;m.isPickable=false;m.receiveShadows=true;m.metadata={valleyBatch:{kind,cell,points}};m.freezeWorldMatrix();meshes.push(m);batches.push(m);distant.collect(m,points,cell,matrices);
   }
  }}
  distant.finish();meshes.push(...distant.meshes);distant.update();return true;
 },dispose(){if(disposed)return;disposed=true;clear();distant.dispose();for(const m of meshes)if(!m.isDisposed?.())m.dispose();meshes.length=0;for(const c of containers)c.dispose();}};
}
