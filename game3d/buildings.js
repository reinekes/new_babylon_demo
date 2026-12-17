import {raisedBankIndex,raisedBankLayout} from '../raised-bank.js';
import {createQuarryFence,quarryFencePanels} from './quarry-fence.js';
import {createHomeLightSpill} from './home-light-spill.js';
import {createOvenFires} from './oven-fire.js';
import {ovenChambers} from './reference-workshops.js';
import {BASE_TIME_RATE} from '../calendar.js';
import {isExtractionCourt,extractionWorkArea,extractionSources} from '../extraction-courts.js';
import {blessingCupAt} from '../blessing-discovery.js';
import {cultSign} from '../cult-sign.js';
import {isStrictSumer} from '../scenario-profiles.js';
import {potterWheelView} from '../potter-wheel.js';
import {harvestFurniture} from './harvest-gear.js';
import {workstationBuilding,workstationContext} from './workstations.js';
import {createRoofAccess} from './roof-access.js';
import {fieldPatches} from '../field-patches.js';
import {cropSeed,fieldCropKind} from './crop-varieties.js';
import {loadFieldCrops,usesBarleyCards} from './field-crops.js';
import {shoreWalkways,createBuildingFoundations,foundationContext,foundationSignature} from './building-foundations.js';
import {createConstructionSite} from './construction-sites.js';
import {footprintSize} from '../footprints.js';
import {fortificationSignature} from '../fortification-layout.js';
import {sheepfoldGateSide} from '../sheepfold-layout.js';
import {createWatchHouseFire} from './watch-house-fire.js';
import {createGateTorches,createImportedFortification,createSumerWatchTorches} from './fortification-models.js';
import {createArchitecture} from './architecture.js';
import {createHouseArchitecture,houseVisualKind,courtLayout} from './house-architecture.js';
import {fieldBorderSignature,bankFieldLayout,clippedFieldGeometry,organicHousePoint,organicHouseVariant} from './field-shore.js';
import {constructionProgress} from '../construction.js';
import {buildingKey,capacityOf} from '../definitions.js';
import {createDistrictBuilding, districtCropVisual} from '../district3d/buildings.js';
import {createSacredModels,sacredModelTransform} from './sacred-models.js';
import {createReedRoof} from './reed-roof.js';
import {applyWorkshopArchitecture} from './workshop-architecture.js';
import {createMusicCourtyard} from './music-courtyard.js';

const rotationOf=b=>((Math.trunc(Number(b?.rotation)||0)%4)+4)%4;
const HOME_ASSET='assets/art-courtyard/models/adobe-courtyard.glb';
function leveeSignature(b,state,context){
 if(b.type!=='levee')return '';
 const index=context?(context.bankIndex??=raisedBankIndex(state)):undefined;
 return JSON.stringify([b.x,b.y,b.rotation,state?.world?.river,state?.world?.generationVersion,raisedBankLayout(b,state,index).joins]);
}
const tier=b=>Math.max(1,Math.min(3,b.level||1));
const progress=b=>{const p=constructionProgress(b);return [Math.floor(p.materials*12),Math.floor(p.work*40),Math.floor(p.materials*(1-p.work)*9+.000001),Math.floor(p.materials*(1-p.work)*5)];};
const isHouse=b=>!b.reedCamp&&b.type==='house'&&b.construction?.kind!=='new';

// The adapter only reads simulation objects. Templates live outside the game state.
export function gameBuildingSignature(b,state,shoreContext,fieldPatch=b.type==='field'?fieldPatches(state?.buildings).get(b):null,stationContext=null,withCrop=true){
 const quarry=b.type==='clay'||b.type==='quarry'?`${b.x},${b.y},${rotationOf(b)}:${extractionSources(state,b).map(p=>p.x+','+p.y).join('/')}`:'';
 const crop=b.type==='field'&&withCrop?districtCropVisual(b).signature+':'+(usesBarleyCards(b)?fieldCropKind(b):'sprouts'):'bed';
 const field=b.type==='field'?`${rotationOf(b)}:${crop}:${fieldPatch?.signature||''}:${fieldBorderSignature(b,state,shoreContext?.occupied)}`:'';
 return [b.coveredDryer?'dryer':'',isStrictSumer(state)?'sumer-iii-v1':'legacy-v1',workstationBuilding(b,state,stationContext).workCorner?.join(',')||'',b.campSalvage?`reed-camp-salvage-${Number(b.campSalvage.reed>0)}`:b.reedCamp?'reed-camp':b.type,b.footprint||1,isExtractionCourt(b)?Object.values(extractionWorkArea(b,state)).join(','):'',Number(!!b.commonMeals),tier(b),b.construction?.kind||'complete',b.construction?.target||'',progress(b),field,quarry,b.type==='bridge'||b.type==='field'?`${b.x},${b.y}`:'',b.type==='field'||b.type==='bridge'?JSON.stringify([state?.world?.river,state?.world?.lakes||[]]):'',isHouse(b)?`${houseVisualKind(b,state)}:${houseVisualKind(b,state)==='courtyard-1'?courtLayout(b):organicHouseVariant(b)}:${Math.floor(b.householdStock?.mat||0)}:${Number(blessingCupAt(state,b))}`:'',foundationSignature(b,state,shoreContext),b.type==='sheepfold'?sheepfoldGateSide(b,state):'',leveeSignature(b,state,shoreContext),fortificationSignature(b,state),cultSign(state,b).map(mark=>mark.id).join(',')].join('|');
}

// glTF's handedness conversion is a reflected root. MergeMeshes bakes its negative
// determinant into the vertices but loses the root's automatic winding override.
export function mergeCourtyardAsset(B,container){
 container.addAllToScene();
 const groups=new Map();
 for(const mesh of container.meshes){
  if(!mesh.getTotalVertices())continue;
  mesh.computeWorldMatrix(true);
  if(!groups.has(mesh.material))groups.set(mesh.material,[]);
  groups.get(mesh.material).push(mesh);
 }
 const merged=[];
 for(const [material,parts] of groups){
  const reflected=parts[0].getWorldMatrix().determinant()<0;
  const mesh=B.Mesh.MergeMeshes(parts,true,true,undefined,false,false);
  if(!mesh)throw Error('Не удалось объединить геометрию сырцового двора');
  mesh.name=`game-courtyard-${material?.name||'surface'}`;
  mesh.material=material;
  mesh.overrideMaterialSideOrientation=reflected?B.Material.ClockWiseSideOrientation:B.Material.CounterClockWiseSideOrientation;
  mesh.isVisible=false;mesh.isPickable=false;mesh.checkCollisions=false;
  merged.push(mesh);
 }
 if(!merged.length)throw Error('Модель сырцового двора не содержит геометрии');
 return merged;
}

export async function createGameBuildings(B,scene,materials,options={}){
 let cropAssets=options.deferAssets?null:await loadFieldCrops(B,scene),cropPromise=null;
 const templates=new Map(),active=new Map(),meshes=[],ownedMaterials=[],fieldBeds=new Map();let fieldBedState=null;
 const walkways=shoreWalkways(),homeLightSpill=createHomeLightSpill(B,scene);
 let disposed=false,previewRecord=null,highlightSignature='';const highlighted=[];
 const sacredModels=createSacredModels(B,scene);
 const watchHouseFire=createWatchHouseFire(B,scene),ovenFires=createOvenFires(B,scene);
 let fortificationClay;
 const visualSignature=(b,state,shoreContext,fieldPatch=null,stationContext=null,withCrop=true)=>gameBuildingSignature(b,state,shoreContext,fieldPatch,stationContext,withCrop)+(sacredModels.ready(b,state)?'|model-ready':'')+(b.type==='cityGate'&&sacredModels.ready({type:'cityWall'},state)?'|wing-model':'');
 const highlightMaterial=new B.StandardMaterial('nearby-building-glow',scene);highlightMaterial.emissiveColor=B.Color3.FromHexString('#f5ce79');highlightMaterial.diffuseColor=B.Color3.FromHexString('#f5ce79');highlightMaterial.disableLighting=true;highlightMaterial.alpha=.17;highlightMaterial.disableDepthWrite=true;ownedMaterials.push(highlightMaterial);
 function clearHighlights(){for(const mesh of highlighted)mesh.dispose();highlighted.length=0;highlightSignature='';}
 function highlight(keys=[]){
  const sig=keys.map(key=>{const r=active.get(key);return key+':'+r?.signature+':'+(r?.fieldVisual||'');}).join('|');if(sig===highlightSignature)return;clearHighlights();highlightSignature=sig;
  for(const key of keys){const record=active.get(key);if(!record)continue;
   for(const original of record.meshes){if(original.metadata?.homeLamp||!original.isEnabled())continue;const source=original.sourceMesh||original,mesh=source.clone('nearby-building-highlight',original.parent,true);mesh.position.copyFrom(original.position);mesh.position.y+=.006;mesh.rotation.copyFrom(original.rotation);mesh.scaling.copyFrom(original.scaling);mesh.isVisible=true;mesh.isPickable=false;mesh.material=highlightMaterial;mesh.metadata={highlight:true};mesh.receiveShadows=false;highlighted.push(mesh);}
   const n=record.root.metadata.type==='ziggurat'?2:1,c=(n-1)*3,r=n*3-.12,points=[];
   for(const x of [-1,1])for(const z of [-1,1])points.push([new B.Vector3(c+x*(r-.8),.16,c+z*r),new B.Vector3(c+x*r,.16,c+z*r),new B.Vector3(c+x*r,.16,c+z*(r-.8))]);
   const line=B.MeshBuilder.CreateLineSystem('nearby-building-corners',{lines:points},scene);line.parent=record.root;line.color=B.Color3.FromHexString('#ffe099');line.isPickable=false;highlighted.push(line);
  }
 }

 const previewTemplates=new Map(),ghostMaterials=new Map();
 const finish=(name,color,base)=>{
  // PBRMaterial.clone() deep-clones DynamicTexture without uploading its canvas.
  // Share immutable maps explicitly so scene readiness never waits on orphan copies.
  const m=new B.PBRMaterial(`game-${name}`,scene);
  if(base)for(const slot of ['albedoTexture','bumpTexture','ambientTexture','opacityTexture','emissiveTexture','metallicTexture','reflectivityTexture','reflectionTexture','lightmapTexture'])if(base[slot])m[slot]=base[slot];
  m.albedoColor=B.Color3.FromHexString(color);m.metallic=0;m.roughness=.96;
  ownedMaterials.push(m);return m;
 };
 const raw=finish('raw-brick-facing','#c3aa83',materials.brick);
 const fired=finish('fired-brick-facing','#b1815b',materials.brick);
 const shade=finish('door-shadow','#40382d');
 const warm=finish('occupied-home','#bd8950');warm.emissiveColor=new B.Color3(.5,.29,.1);
 let lampSources;
 const trim=finish('plaster-trim','#d9c4a1',materials.plaster);
 const houseFinishes=[1,2,3].map(level=>['#dfc8a1','#cab18c','#ead6b5'].map((color,variant)=>finish(`house-${level}-finish-${variant}`,color,materials.plaster)));
 const courtyardFinishes=new Map();
 const homeShade=finish('home-interior-shadow','#100c08');
 const homePlasters=houseFinishes.map((variants,level)=>variants.map((base,variant)=>{const mat=finish(`home-plaster-${level+1}-${variant}`,['#ceb18a','#d8c29e','#e0cdaa'][variant],materials.plaster);mat.albedoTexture=null;mat.albedoColor=mat.albedoColor.toLinearSpace();return mat;}));
 const materialSet={...materials,raw,fired,shade,trim,warm};
 // Keep the already clipped/uploaded soil across sowing and harvest templates.
 // A disabled owner keeps Geometry alive after the previous template is released.
 function clearFieldBeds(){for(const entry of fieldBeds.values())entry.owner.dispose();fieldBeds.clear();}
 function fieldBedContext(state){if(fieldBedState!==state){clearFieldBeds();fieldBedState=state;}}
 function clipField(mesh,b,state,layout){
  const key=mesh.metadata?.fieldBed?JSON.stringify([b.x,b.y,rotationOf(b),b.fieldPatch?.signature,state?.world?.river,state?.world?.lakes||[],fieldBorderSignature(b,state)]):null;
  const cached=key&&fieldBeds.get(key);
  // Clipping can expand the index buffer. Babylon retains an existing draw
  // range when it still fits, so detach it before attaching the replacement.
  if(cached){
   fieldBeds.delete(key);fieldBeds.set(key,cached);
   mesh.releaseSubMeshes();
   mesh.geometry.releaseForMesh(mesh,true);
   cached.owner.geometry.applyToMesh(mesh);
   return true;
  }
  const data=B.VertexData.ExtractFromMesh(mesh),clipped=clippedFieldGeometry(data,b,state,layout);
  if(!clipped.indices.length){mesh.dispose();return false;}
  if(clipped===data)return true;
  mesh.releaseSubMeshes();
  mesh.geometry.releaseForMesh(mesh,true);
  const geometry=new B.VertexData();Object.assign(geometry,clipped);
  if(mesh.metadata?.fieldBed){geometry.normals=[];B.VertexData.ComputeNormals(geometry.positions,geometry.indices,geometry.normals);}
  geometry.applyToMesh(mesh);
  if(key){
   const owner=mesh.clone('game-field-bed-cache',null,true);owner.parent=null;owner.isVisible=false;owner.isPickable=false;owner.setEnabled(false);owner.metadata={fieldBedCache:true};owner.freezeWorldMatrix();
   fieldBeds.set(key,{owner,x:b.x,y:b.y});
   while(fieldBeds.size>128){const oldest=fieldBeds.keys().next().value;fieldBeds.get(oldest).owner.dispose();fieldBeds.delete(oldest);}
  }
  return true;
 }
 function acquire(b,key,state,shoreContext,splitField=false){
  let t=templates.get(key);if(t){t.users++;return t;}
  const root=new B.TransformNode(`game-template-${key}`,scene);let sources=[],lampOrigin=null;
  if(b.construction?.kind==='new'){
   sources=createConstructionSite(B,scene,b,materialSet,state);for(const mesh of sources)mesh.parent=root;
  }else if(b.reedCamp){
   const part=(name,dimensions,position,material,angle=0)=>{
    const [width,height,depth]=dimensions,mesh=B.MeshBuilder.CreateBox(name,{width,height,depth},scene);
    mesh.position.set(...position);mesh.rotation.z=angle;mesh.material=material;mesh.parent=root;sources.push(mesh);
   };
   if(b.campSalvage){
    if(b.campSalvage.reed>0)part('camp-reed-bundle',[1.4,.22,.65],[0,.13,0],materials.reed||trim);
   }else if(sacredModels.sources(b,state)){
    for(const source of sacredModels.sources(b,state)){
     const catalogue=sacredModels.catalogue(b,state);
     const mesh=source.clone(catalogue?'game-camp-earth-'+source.material.name:'camp-sf3d',root,true);
     if(catalogue)mesh.position.y=.018;
     mesh.overrideMaterialSideOrientation=source.overrideMaterialSideOrientation;
     sources.push(mesh);
    }
   }else{
   part('camp-mat',[3.3,.05,3.1],[0,.06,0],raw);
   const roof=createReedRoof(B,scene,'camp-woven-roof',materials.reedRoof||materials.reed||trim,{
    width:3.35,depth:3.27,profile:[[-1.665,.105],[-.94,.73],[0,1.58],[.94,.73],[1.665,.105]]
   });
   roof.parent=root;sources.push(roof);
   part('camp-back',[.8,.8,.06],[0,.43,-1.45],shade);
   part('camp-ridge',[.14,.14,3.46],[0,1.59,0],raw);
   }
  }else if(isHouse(b)){
   const houseAsset=sacredModels.sources(b,state);
   sources=createHouseArchitecture(B,scene,b,{...materialSet,plaster:homePlasters[tier(b)-1][organicHouseVariant(b)],shade:homeShade},state,{furnishingsOnly:!!houseAsset});
   for(const mesh of sources)mesh.parent=root;
   for(const source of houseAsset||[]){
    const mesh=source.clone('game-house-earth-'+(houseVisualKind(b,state)==='hut'?'hut':tier(b))+'-'+source.material.name,root,true);
    mesh.position.y=.018;
    if(houseVisualKind(b,state)==='courtyard-1'&&source.material.name==='Straw-tempered mud plaster'){
     const variant=organicHouseVariant(b);
     if(!courtyardFinishes.has(variant)){
      // Retain glTF two-sided lighting, tangent space and authored surface maps.
      const mat=source.material.clone('courtyard-plaster-'+variant);
      ownedMaterials.push(mat);
      mat.albedoColor=new B.Color3(...[[1.28,1.2,1.04],[1.04,.78,.64],[.9,.94,.97]][variant]);
      courtyardFinishes.set(variant,mat);
     }
     mesh.material=courtyardFinishes.get(variant);
    }
    mesh.overrideMaterialSideOrientation=source.overrideMaterialSideOrientation;
    sources.push(mesh);
   }
  }else{
   if(b.type==='field'||b.type==='bridge'||b.type==='house'||b.type==='canal'){
    const adapted=cropAssets&&usesBarleyCards(b)?{...b,crop:{...b.crop,sown:0}}:b;
    const base=createDistrictBuilding(B,scene,{...adapted,id:'template'},materialSet,state,{standalone:false,fieldPart:splitField?'soil':'all'});
    for(const mesh of base.meshes){mesh.unfreezeWorldMatrix();mesh.parent=root;sources.push(mesh);}
    base.root.dispose();
   }else if(b.type==='musicHouse'){
    for(const mesh of createMusicCourtyard(B,scene,workstationBuilding(b,state),materialSet)){mesh.parent=root;sources.push(mesh);}
   }else if((b.type==='cityGate'||b.type==='cityWall')&&sacredModels.ready(b,state)){
    if(!fortificationClay){
     fortificationClay=new B.PBRMaterial('fortification-joint-clay',scene);
     fortificationClay.albedoColor=B.Color3.FromHexString('#b9815c').toLinearSpace();
     fortificationClay.roughness=1;fortificationClay.metallic=0;ownedMaterials.push(fortificationClay);
    }
    sources=createImportedFortification(B,scene,b,state,fortificationClay,sacredModels.sources(b,state),sacredModels.sources({type:'cityWall'},state));
    for(const mesh of sources)mesh.parent=root;
   }else if(b.type==='market'&&sacredModels.ready(b,state)){
    for(const source of sacredModels.sources(b,state)){
     const mesh=source.clone(`market-model-${source.name}`,root,true);
     mesh.overrideMaterialSideOrientation=source.overrideMaterialSideOrientation;
     mesh.rotation.y=Math.PI;
     mesh.position.set(3,.012,3);
     sources.push(mesh);
    }
   }else if(b.type==='watchHouse'&&sacredModels.ready(b,state)){
    for(const source of sacredModels.sources(b,state)){
     const mesh=source.clone(`watch-house-model-${source.name}`,root,true);
     mesh.overrideMaterialSideOrientation=source.overrideMaterialSideOrientation;
     mesh.rotation.y=Math.PI;
     mesh.position.set(0,-.008,-.18);
     sources.push(mesh);
    }
   }else if(sacredModels.sources(b,state)){
    const {center,scale}=sacredModelTransform(b);
    for(const source of sacredModels.sources(b,state)){const mesh=source.clone(`game-${source.name}`,null,true);mesh.parent=root;mesh.position.set(center,b.type==='communalHouse'?0:.06,center);mesh.scaling.setAll(scale);mesh.overrideMaterialSideOrientation=source.overrideMaterialSideOrientation;sources.push(mesh);}
   }else for(const mesh of sacredModels.fallback(b,materialSet,state)||createArchitecture(B,scene,workstationBuilding(b,state),materialSet,state)){mesh.parent=root;sources.push(mesh);}

  }
  applyWorkshopArchitecture(B,scene,b,state,materialSet,sources,root);
  for(const mesh of harvestFurniture(B,scene,workstationBuilding(b,state),materialSet)){mesh.parent=root;sources.push(mesh);}
  const marks=cultSign(state,b);
  if(marks.length){
   const x=1.65,y=.89,z=2.62;
   const part=(name,width,height,depth,position,material)=>{
    const mesh=B.MeshBuilder.CreateBox(name,{width,height,depth},scene);
    mesh.position.set(...position);mesh.parent=root;mesh.material=material;sources.push(mesh);
    return mesh;
   };
   part('cult-tablet-plinth',.94,.36,.38,[x,.18,z],raw);
   part('cult-tablet-clay',.98,1.04,.15,[x,y-.01,z],fired);
   marks.forEach((mark,i)=>{
    const centre=y+.23-i*.46;
    for(const line of mark.lines)for(let j=1;j<line.length;j++){
     const [a,b]=line[j-1],[c,d]=line[j],dx=c-a,dy=d-b;
     const stroke=part('cult-tablet-'+mark.id,Math.hypot(dx,dy)*.48,.027,.018,[x+(a+c)*.24,centre+(b+d)*.24,z+.08],trim);
     stroke.rotation.z=Math.atan2(dy,dx);
    }
   });
  }
  // Supplied stepped sanctuaries have real stair flights; the former flat-roof
  // ladder would pass through their terraces at the obsolete roof height.
  if(!b.reedCamp&&!sacredModels.sources(b,state))for(const mesh of createRoofAccess(B,scene,workstationBuilding(b,state),materialSet,state)){mesh.parent=root;sources.push(mesh);}
  if(b.construction&&b.construction.kind!=='new')for(const mesh of createConstructionSite(B,scene,b,materialSet,state)){mesh.parent=root;sources.push(mesh);}
  if(b.type==='field'){const layout=bankFieldLayout(b,state);sources=sources.filter(mesh=>clipField(mesh,b,state,layout));}
  if(!splitField&&cropAssets&&b.type==='field')for(const mesh of cropAssets.create(b,state)){mesh.parent=root;sources.push(mesh);}
  if(b.type==='communalHouse'&&sacredModels.ready(b,state)){
   // Three narrow ventilation slits over the hall entrance in the supplied facade.
   const {center}=sacredModelTransform(b);
   lampOrigin={x:center-.48,y:2.92,z:center-2.285,spacing:.48,slots:3};
  }
  if(isHouse(b)){
   const earth=sacredModels.ready(b,state);
   const kind=houseVisualKind(b,state);
   const [doorCentre,doorZ]=earth?({hut:[0,1.07],'courtyard-1':[-.22,-.09],
    'courtyard-2':[.45,-.84],'courtyard-3':[-.56,-.57]})[kind]:
    kind==='hut'?[0,1.07]:tier(b)===3?[-.75,-.69]:tier(b)===2?[.2,-.875]:[0,-.245];
   lampOrigin={x:doorCentre-.27,y:.73,z:doorZ};
  }
  if(b.type==='watchHouse'&&isStrictSumer(state)&&b.construction?.kind!=='new')for(const mesh of createSumerWatchTorches(B,scene,materialSet)){mesh.parent=root;sources.push(mesh);}
  if(b.type==='cityGate'&&b.construction?.kind!=='new')for(const mesh of createGateTorches(B,scene,b,materialSet)){mesh.parent=root;sources.push(mesh);}
  if(!b.reedCamp){
   const footing=createBuildingFoundations(B,scene,b,materialSet,state,shoreContext),lift=footing[0]?.metadata?.lift;
   if(lift){for(const mesh of sources)mesh.position.y+=lift;if(lampOrigin)lampOrigin.y+=lift;}
   for(const mesh of footing){mesh.parent=root;sources.push(mesh);}
  }
  if((b.type==='clay'||b.type==='quarry')&&b.construction?.kind!=='new'){
   const panels=quarryFencePanels(workstationBuilding(b,state),state,shoreContext.contours);
   const fence=createQuarryFence(B,scene,panels,materialSet.reed||trim);
   if(fence){fence.parent=root;sources.push(fence);}
  }
  for(const source of sources){source.isVisible=false;source.isPickable=false;source.checkCollisions=false;source.receiveShadows=true;source.computeWorldMatrix(true);}
  t={root,sources,lampOrigin,users:1};templates.set(key,t);return t;
 }
 function syncHomeLamps(record,b,occupants){
  const slots=record.lampOrigin.slots||4,count=Math.ceil(Math.min(1,occupants/Math.max(1,capacityOf(b)))*slots);
  if(record.litWindows===count)return;
  if(Boolean(record.litWindows)!==Boolean(count))homeLightSpill.invalidate();
  if(!lampSources){
   const dark=B.MeshBuilder.CreateBox('home-lamp-unlit-source',{width:.15,height:.2,depth:.04},scene);
   const lit=dark.clone('home-lamp-lit-source');
   dark.material=shade;lit.material=warm;lampSources=[dark,lit];
   for(const source of lampSources){source.isVisible=false;source.isPickable=false;source.receiveShadows=true;}
  }
  for(let index=0;index<slots;index++){
   const lit=index<count,slot=record.lampStart+index,previous=record.meshes[slot];
   if(previous&&lit===(index<record.litWindows))continue;
   const mesh=lampSources[Number(lit)].createInstance(`${record.root.metadata.buildingKey}-game-home-lamp-${index}`);
   const origin=record.lampOrigin;
   mesh.parent=record.root;mesh.position.set(origin.x+index*(origin.spacing||.18),origin.y,origin.z);
   if(origin.slots)mesh.scaling.set(.72,1.78,.65);
   mesh.metadata={...record.root.metadata,homeLamp:true,litHomeLamp:lit,lampIndex:index};mesh.isVisible=true;mesh.isPickable=true;mesh.freezeWorldMatrix();
   record.meshes[slot]=mesh;
   if(previous){meshes[meshes.indexOf(previous)]=mesh;previous.dispose();}
   else meshes.push(mesh);
  }
  record.litWindows=count;
 }
 const sheafTemplates=new Map();
 function districtFieldParts(b,state,fieldPart){
  const built=createDistrictBuilding(B,scene,b,materialSet,state,{standalone:false,fieldPart});
  for(const mesh of built.meshes){mesh.unfreezeWorldMatrix();mesh.parent=null;}
  built.root.dispose();
  return built.meshes;
 }
 function replaceFieldParts(record,group,parts){
  for(const mesh of record[group]||[]){
   record.meshes.splice(record.meshes.indexOf(mesh),1);
   meshes.splice(meshes.indexOf(mesh),1);
   mesh.dispose();
  }
  for(const mesh of parts){
   mesh.parent=record.root;mesh.isVisible=true;mesh.isPickable=true;mesh.receiveShadows=true;
   mesh.metadata={...mesh.metadata,...record.root.metadata};
   mesh.computeWorldMatrix(true);mesh.freezeWorldMatrix();
  }
  record[group]=parts;
  record.meshes.push(...parts);meshes.push(...parts);
 }
 function syncField(record,b,state){
  const visual=districtCropVisual(b),cards=cropAssets&&usesBarleyCards(b,visual);
  const kind=cards?fieldCropKind(b):'sprouts',step=`${visual.signature}:${kind}`;
  if(record.fieldVisual===step)return;
  record.fieldVisual=step;
  const count=Math.min(6,Math.ceil(visual.sheaves/14));
  const plantStage=visual.standing&&visual.sown?`${kind}:${Math.ceil(visual.growth*6)}`:'empty';
  const density=visual.sown*visual.standing;
  if(plantStage!==record.plantStage||density!==record.plantDensity){
   if(plantStage==='empty'){
    replaceFieldParts(record,'plants',[]);record.stand=null;
   }else if(cards){
    if(plantStage!==record.plantStage){
     record.stand=cropAssets.createStanding(b,state);
     replaceFieldParts(record,'plants',record.stand?[record.stand.mesh]:[]);
    }
    record.stand?.update(visual);
   }else{
    const layout=bankFieldLayout(b,state);
    replaceFieldParts(record,'plants',districtFieldParts(b,state,'plants').filter(mesh=>clipField(mesh,b,state,layout)));
    record.stand=null;
   }
   record.plantStage=plantStage;record.plantDensity=density;
  }
  if(count!==record.sheafCount){
   let parts=[];
   if(count){
    let sources=sheafTemplates.get(count);
    if(!sources){
     sources=districtFieldParts(b,state,'sheaves');
     for(const source of sources){source.isVisible=false;source.isPickable=false;}
     sheafTemplates.set(count,sources);
    }
    const layout=bankFieldLayout(b,state);
    parts=sources.map(mesh=>mesh.clone(mesh.name,null,true)).filter(mesh=>clipField(mesh,b,state,layout));
   }
   replaceFieldParts(record,'sheaves',parts);record.sheafCount=count;
  }
 }
 function release(key){const t=templates.get(key);if(t&&!--t.users){t.root.dispose();templates.delete(key);}}
 function remove(key){const record=active.get(key);if(!record)return;if(record.litWindows)homeLightSpill.invalidate();for(const m of record.meshes){const i=meshes.indexOf(m);if(i>=0)meshes.splice(i,1);}watchHouseFire.remove(key);ovenFires.remove(key);record.removeWalkway?.();record.root.dispose();release(record.signature);active.delete(key);
  if(record.lampOrigin&&lampSources?.every(source=>source.instances.length===0)){
   for(const source of lampSources)source.dispose();
   lampSources=null;
  }
 }
 function placeRoot(root,b){
  const angle=rotationOf(b)*Math.PI/2,offset=(footprintSize(b)-1)*3,c=Math.cos(angle),s=Math.sin(angle);
  root.rotation.y=angle;root.position.set(b.x*6+offset-(c+s)*offset,0,b.y*6+offset-(-s+c)*offset);
 }
 function ghostMaterial(base,allowed){
  let pair=ghostMaterials.get(base);if(!pair){pair=new Map();ghostMaterials.set(base,pair);}if(pair.has(allowed))return pair.get(allowed);
  const mat=finish(`preview-${allowed?'allowed':'blocked'}-${base.name}`,allowed?'#9cd0ac':'#e37465',base);
  mat.alpha=.34;mat.transparencyMode=B.PBRMaterial.PBRMATERIAL_ALPHABLEND;mat.emissiveColor=B.Color3.FromHexString(allowed?'#35634a':'#772e24');mat.backFaceCulling=base.backFaceCulling;mat.sideOrientation=base.sideOrientation;mat.useAlphaFromAlbedoTexture=!!base.useAlphaFromAlbedoTexture;mat.twoSidedLighting=base.twoSidedLighting;mat.disableDepthWrite=true;
  pair.set(allowed,mat);return mat;
 }
 function clearPreview(){if(previewRecord){previewRecord.root.dispose();previewRecord=null;}}
 function preview(input,state,options={}){
  if(disposed)return null;if(!input){clearPreview();return null;}
  fieldBedContext(state);
  const b={...input,level:1,construction:undefined};
  if(isHouse(b)||b.type==='communalHouse')sacredModels.request(b,state);
  const shoreContext=foundationContext(state),signature=visualSignature(b,state,shoreContext),allowed=options.allowed!==false;
  if(!previewRecord||previewRecord.signature!==signature){
   clearPreview();let template=previewTemplates.get(signature);
   if(template){previewTemplates.delete(signature);previewTemplates.set(signature,template);}else{template=acquire(b,signature,state,shoreContext);previewTemplates.set(signature,template);}
   // A small LRU retains nearby shore clips and all three house variants without
   // turning a long mouse sweep into an unbounded cache of templates.
   while(previewTemplates.size>8){const oldest=previewTemplates.keys().next().value;previewTemplates.delete(oldest);release(oldest);}
   const root=new B.TransformNode('game-building-preview',scene),parts=[];placeRoot(root,b);root.metadata={preview:true,tile:{x:b.x,y:b.y},type:b.type};
   for(const source of template.sources){
    const mesh=source.clone(`preview-${source.name}`,null,true);mesh.parent=root;mesh.material=ghostMaterial(source.material,allowed);mesh.overrideMaterialSideOrientation=source.overrideMaterialSideOrientation;mesh.isVisible=true;mesh.isPickable=false;mesh.checkCollisions=false;mesh.receiveShadows=false;mesh.metadata={preview:true};if(source.metadata?.fishRackPart)mesh.setEnabled(false);mesh.computeWorldMatrix(true);parts.push(mesh);
   }
   previewRecord={root,meshes:parts,signature,x:b.x,y:b.y,rotation:rotationOf(b),allowed};
  }else{
   if(previewRecord.x!==b.x||previewRecord.y!==b.y||previewRecord.rotation!==rotationOf(b)){
    placeRoot(previewRecord.root,b);previewRecord.root.metadata.tile={x:b.x,y:b.y};for(const mesh of previewRecord.meshes)mesh.computeWorldMatrix(true);
    previewRecord.x=b.x;previewRecord.y=b.y;previewRecord.rotation=rotationOf(b);
   }
   if(previewRecord.allowed!==allowed){
    const {sources}=previewTemplates.get(signature);
    for(let i=0;i<sources.length;i++){previewRecord.meshes[i].material=ghostMaterial(sources[i].material,allowed);previewRecord.meshes[i].overrideMaterialSideOrientation=sources[i].overrideMaterialSideOrientation;}
    previewRecord.allowed=allowed;
   }
  }
  return previewRecord;
 }
 let finishCrops,cropsReady;
 function sync(state){
  syncSteps(state).next();
 }
 // Keep one set of occupancy, footprint and field contexts across startup slices.
 function* syncSteps(state,budget=Infinity){
  let start=performance.now();
  if(disposed)return;if(options.deferAssets&&state.buildings.some(b=>b.type==='field'))loadDetails();
  // Keep the existing sprouts until their detailed replacements fit.
  const cropBudget=20;
  let cropCost=0,deferred=false;
  fieldBedContext(state);
  const shoreContext=foundationContext(state),patches=fieldPatches(state.buildings),stationContext=workstationContext(state),seen=new Set(),occupied=new Map();
  if(patches.size){shoreContext.occupied=new Set();for(const b of state.buildings){const n=footprintSize(b);for(let x=b.x;x<b.x+n;x++)for(let y=b.y;y<b.y+n;y++)shoreContext.occupied.add(`${x},${y}`);}}for(const c of state.citizens||[])if(c.home!=null)occupied.set(c.home,(occupied.get(c.home)||0)+1);
  for(const b of state.buildings||[]){
   if(budget!==Infinity&&performance.now()-start>=budget){
    yield;
    if(disposed)return;
    start=performance.now();
   }
   // Landscape owns connected canal beds, wetness, banks and construction.
   // The legacy standalone side walls would span across those real channels.
   if(b.type==='canal')continue;
   sacredModels.request(b,state);
   const patch=patches.get(b),view=patch?.group.plots.length>1?{...b,rotation:patch.group.rotation,fieldPatch:patch}:b;
   const splitField=b.type==='field'&&b.construction?.kind!=='new';
   const key=buildingKey(b),signature=visualSignature(b,state,shoreContext,patch||null,stationContext,!splitField);seen.add(key);
   let record=active.get(key);
   if(record&&(record.signature!==signature||record.x!==b.x||record.y!==b.y||splitField&&record.fieldState!==state)){remove(key);record=null;}
   if(!record){
    const template=acquire(view,signature,state,shoreContext,splitField),root=new B.TransformNode(`game-building-${key}`,scene),parts=[];
    placeRoot(root,view);root.metadata={tile:{x:b.x,y:b.y},buildingKey:key,type:b.type};
    for(const source of template.sources){
     // Buildings with torches receive local lights while sharing their geometry.
     const localLighting=b.type==='cityGate'&&b.construction?.kind!=='new'||b.type==='watchHouse'&&b.construction?.kind!=='new'&&(isStrictSumer(state)||sacredModels.ready(b,state));
     const mesh=localLighting?source.clone(`${key}-${source.name}`,null,true):source.createInstance(`${key}-${source.name}`);mesh.parent=root;mesh.isVisible=true;mesh.isPickable=true;mesh.checkCollisions=false;if(localLighting){mesh.receiveShadows=true;mesh.overrideMaterialSideOrientation=source.overrideMaterialSideOrientation;}
     mesh.metadata={...root.metadata,potterWheel:!!source.metadata?.potterWheel,formingClay:!!source.metadata?.formingClay,fishRackPart:source.metadata?.fishRackPart};mesh.computeWorldMatrix(true);mesh.freezeWorldMatrix();parts.push(mesh);
    }
    const platform=template.sources.find(mesh=>mesh.metadata?.lift)?.metadata;
    record={root,meshes:parts,signature,x:b.x,y:b.y,rotation:rotationOf(view),platform,removeWalkway:walkways.add(view,platform),lampOrigin:template.lampOrigin,lampStart:parts.length};active.set(key,record);meshes.push(...parts);
    if(splitField)record.fieldState=state;
    if(b.type==='fishing')record.rackMeshes=parts.filter(m=>m.metadata.fishRackPart);
    if(ovenChambers[b.type])ovenFires.add(key,b,root,platform?.lift||0,workstationBuilding(b,state,stationContext).workCorner);
    if(b.type==='watchHouse'||b.type==='cityGate')watchHouseFire.add(key,root,parts);
   }
   if(record.rotation!==rotationOf(view)){
    if(record.litWindows)homeLightSpill.invalidate();
    for(const mesh of record.meshes)mesh.unfreezeWorldMatrix();placeRoot(record.root,view);for(const mesh of record.meshes){mesh.computeWorldMatrix(true);mesh.freezeWorldMatrix();}record.rotation=rotationOf(view);
   }
   if(splitField){
    if(finishCrops&&!record.cropReady){
     if(cropCost>=cropBudget)deferred=true;
     else{
      const start=performance.now();
      syncField(record,view,state);
      cropCost+=performance.now()-start;
      record.cropReady=true;
     }
    }else syncField(record,view,state);
   }
   if(ovenChambers[b.type])ovenFires.sync(key,b);
   if(record.rackMeshes){
    const frame=!!(b.fishRack?.enabled||b.fishRack?.batch||b.dryFishLots?.length),hanging=!!b.fishRack?.batch?.amount,ready=!!b.dryFishLots?.length;
    const stage=Number(frame)+Number(hanging)*2+Number(ready)*4;
    if(record.rackStage!==stage){for(const part of record.rackMeshes)part.setEnabled(({frame,hanging,ready})[part.metadata.fishRackPart]);record.rackStage=stage;}
   }
   if(record.lampOrigin)syncHomeLamps(record,b,occupied.get(key)||0);
   // The courtyard architecture keeps its three shared templates. A tiny garden
   // owns its terrain-dependent geometry separately, so plant variety never
   // duplicates the entire high-detail house or fragments preview caches.
   if(cropAssets&&isHouse(b)&&finishCrops&&!record.gardenMeshes&&cropCost>=cropBudget)deferred=true;
   else if(cropAssets&&isHouse(b)){
    const start=finishCrops?performance.now():0;
    const gardenSignature=`${cropSeed(b)%5}:${b.x},${b.y}:${rotationOf(b)}:${shoreContext.signature}`;
    if(record.gardenSignature!==gardenSignature){
     for(const mesh of record.gardenMeshes||[]){const a=record.meshes.indexOf(mesh),c=meshes.indexOf(mesh);if(a>=0)record.meshes.splice(a,1);if(c>=0)meshes.splice(c,1);mesh.dispose();}
     record.gardenMeshes=cropAssets.createGarden(b,state);record.gardenSignature=gardenSignature;
     for(const mesh of record.gardenMeshes){mesh.parent=record.root;mesh.isVisible=true;mesh.isPickable=true;mesh.receiveShadows=true;mesh.metadata={...mesh.metadata,...record.root.metadata};mesh.computeWorldMatrix(true);mesh.freezeWorldMatrix();record.meshes.push(mesh);meshes.push(mesh);}
    }
    if(finishCrops)cropCost+=performance.now()-start;
   }
   if(b.type==='pottery'){
    const view=potterWheelView(b);
    for(const mesh of record.meshes){
     if(mesh.metadata.formingClay)mesh.isVisible=view.forming;
     if(mesh.metadata.potterWheel&&mesh.rotation.y!==view.angle){mesh.unfreezeWorldMatrix();mesh.rotation.y=view.angle;mesh.computeWorldMatrix(true);mesh.freezeWorldMatrix();}
    }
   }
  }
  if(finishCrops&&!deferred){finishCrops();finishCrops=null;}
  for(const key of active.keys())if(!seen.has(key))remove(key);
  ovenFires.update((state.simTime||0)/BASE_TIME_RATE);
  const fieldSites=new Set((state.buildings||[]).filter(b=>b.type==='field').map(b=>`${b.x},${b.y}`));
  for(const [key,entry]of fieldBeds)if(!fieldSites.has(`${entry.x},${entry.y}`)&&!(previewRecord?.x===entry.x&&previewRecord?.y===entry.y)){entry.owner.dispose();fieldBeds.delete(key);}
 }
 function loadDetails(){if(cropPromise||cropAssets||disposed)return cropPromise;cropPromise=loadFieldCrops(B,scene).then(value=>{if(disposed){value?.dispose?.();return;}cropAssets=value;if(value&&options.stageCrops)cropsReady=new Promise(resolve=>{finishCrops=resolve;});return value;});return cropPromise;}
 return {sync,syncSteps,meshes,loadDetails,cropsReady:()=>cropsReady,homeCatalogue:(b,s)=>sacredModels.catalogue(b,s),homePlatform:b=>active.get(buildingKey(b))?.platform,floorHeight:walkways.heightAt,sacredReady:()=>sacredModels.idle(),refreshMaterials(){for(const m of ownedMaterials)if(/home-plaster|house-\d-finish|plaster-trim/.test(m.name))m.bumpTexture=materials.plaster.bumpTexture;},preview,clearPreview,highlight,light(night,seconds,camera){watchHouseFire.update(night,seconds,camera);const n=Math.max(0,Math.min(1,night||0));homeLightSpill.update(n,active);warm.emissiveColor.set(.065+.72*n,.035+.38*n,.012+.11*n);},dispose(){if(disposed)return;finishCrops?.();finishCrops=null;clearHighlights();clearPreview();for(const key of previewTemplates.keys())release(key);previewTemplates.clear();ghostMaterials.clear();for(const key of active.keys())remove(key);clearFieldBeds();fieldBedState=null;for(const parts of sheafTemplates.values())for(const mesh of parts)mesh.dispose();sheafTemplates.clear();for(const source of lampSources||[])source.dispose();watchHouseFire.dispose();ovenFires.dispose();homeLightSpill.dispose();sacredModels.dispose();cropAssets?.dispose();for(const m of ownedMaterials)m.dispose(false,false);disposed=true;}};
}
