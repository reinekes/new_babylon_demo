import {BASE_TIME_RATE} from '../calendar.js';
import {createLampPool} from './home-light-spill.js';
import {isStrictSumer} from '../scenario-profiles.js';
import {buildingKey,isResidence} from '../definitions.js';
import {houseLightCount} from '../households.js';
import {footprintSize} from '../footprints.js';
import {roofAccessLayout} from './roof-access.js';
import {fishingLampSeats} from './reference-yards.js';
import {surfaceElevation} from '../district3d/terrain.js';

export const HOUSE_LIGHT_LIMIT=6;
export const isNightLightsFestival=state=>state.festival?.stage==='celebrating'&&state.festival.occasion!=='firstBeer';

const litFestivalBuildings=state=>(state.buildings||[]).filter(b=>b.construction?.kind!=='new'&&!['field','canal','bridge'].includes(b.type));
function festivalBuildings(state,focus,limit){
 const x=Number.isFinite(focus?.x)?focus.x:0,z=Number.isFinite(focus?.z)?focus.z:0;
 return litFestivalBuildings(state).map(b=>{const center=(footprintSize(b)-1)*3,px=b.x*6+center,pz=b.y*6+center;return {key:buildingKey(b),count:2,x:px,z:pz,distance:(px-x)**2+(pz-z)**2};}).sort((a,b)=>a.distance-b.distance||(a.key<b.key?-1:a.key>b.key?1:0)).slice(0,limit);
}

// Small oil bowls illuminate doors, courtyards and flat roof edges. Four shared
// thin-instance batches keep even a large city's celebration to four draws;
// emissive flames and soft pools do not allocate a light for every wick.
function createFestivalLamps(B,scene,domestic=false){
 const prefix=domestic?'communal-evening':'festival';
 const meshes=[],materials=[];let signature='',lampCount=0,buildingCount=0;
 const makeMaterial=(name,color,alpha=1)=>{const m=new B.StandardMaterial(name,scene);m.diffuseColor=B.Color3.FromHexString(color);m.emissiveColor=m.diffuseColor.clone();m.disableLighting=true;m.alpha=alpha;m.specularColor=B.Color3.Black();if(alpha<1){m.disableDepthWrite=true;m.backFaceCulling=false;}materials.push(m);return m;};
 function create(){
  const bowl=B.MeshBuilder.CreateCylinder(prefix+'-oil-bowls',{height:.12,diameterTop:.34,diameterBottom:.22,tessellation:8},scene);
  const flame=B.MeshBuilder.CreateCylinder(prefix+'-oil-flames',{height:.33,diameterTop:0,diameterBottom:.13,tessellation:6},scene);
  const core=B.MeshBuilder.CreateCylinder(prefix+'-oil-cores',{height:.20,diameterTop:0,diameterBottom:.075,tessellation:6},scene);
  const pool=createLampPool(B,scene,prefix+'-oil-light-pools',[[.18,.54],[.43,.18],[.78,0]],.72);
  const finishes=[makeMaterial(prefix+'-baked-clay','#b46f3d'),makeMaterial(prefix+'-amber-flame','#ff982f'),makeMaterial(prefix+'-warm-wick','#fff2b4'),makeMaterial(prefix+'-soft-lamplight','#ec9b44',.19)];
  for(const [i,mesh]of [bowl,flame,core,pool].entries()){mesh.material=finishes[i];mesh.isPickable=false;mesh.checkCollisions=false;mesh.receiveShadows=false;mesh.metadata=domestic?{communalLamp:true}:{festivalLamp:true,festivalBatch:i};mesh.setEnabled(false);meshes.push(mesh);}
 }
 function update(state,active,occupiedCourts){
  if(!active){lampCount=0;buildingCount=0;signature='';for(const mesh of meshes)if(mesh.isEnabled())mesh.setEnabled(false);return;}
  const buildings=occupiedCourts||litFestivalBuildings(state),sig=(isStrictSumer(state)?'sumer:':'legacy:')+buildings.map(b=>[b.type,b.x,b.y,b.level||1,b.rotation||0,footprintSize(b),!!b.starterHut].join(':')).join('|');
  if(sig!==signature){
   signature=sig;const positions=[];buildingCount=buildings.length;
   for(const b of buildings){
    const size=footprintSize(b),center=(size-1)*3,edge=size*3-.18,angle=(b.rotation||0)*Math.PI/2,c=Math.cos(angle),s=Math.sin(angle);
    const at=(x,y,z,ground=false)=>{const X=b.x*6+center+c*(x-center)+s*(z-center),Z=b.y*6+center-s*(x-center)+c*(z-center);positions.push({x:X,y:y+(ground?Math.max(0,surfaceElevation(X/6,Z/6,state)):0),z:Z});};
    if(domestic){
     // One wick just inside the hall, two more on the courtyard paving, clear of the stair and bench.
     for(const [x,z] of [[-.43,-2.40],[2.56,1.04],[-1.90,2.14]])at(center+x,.145,center+z,true);
     continue;
    }
    for(const [x,z]of [[-edge,-edge],[edge,-edge],[-edge,edge],[edge,edge],[-.85,edge],[.85,edge]])at(center+x,.14,center+z,true);
    if(b.type==='fishing'){
     for(const [x,height,z]of fishingLampSeats)at(x,height+.06,z);
    }else{
     const roof=roofAccessLayout(b,state);
     if(roof)for(const dz of [-.37,.37]){
      const yaw=roof.angle||0,dx=-roof.side*.22;
      at(roof.x+dx*Math.cos(yaw)+dz*Math.sin(yaw),roof.height+.19,roof.z-dx*Math.sin(yaw)+dz*Math.cos(yaw));
     }
    }
   }
   lampCount=positions.length;if(lampCount&&!meshes.length)create();
   const offsets=[0,.23,.19,-.065];
   for(const [i,mesh]of meshes.entries()){
    const matrices=new Float32Array(lampCount*16);for(const [j,p]of positions.entries())B.Matrix.Translation(p.x,p.y+offsets[i],p.z).copyToArray(matrices,j*16);
    mesh.thinInstanceSetBuffer('matrix',matrices,16,true);mesh.thinInstanceRefreshBoundingInfo();mesh.metadata.lampCount=lampCount;if(mesh.isEnabled()!==!!lampCount)mesh.setEnabled(!!lampCount);
   }
  }
  if(meshes.length){const pulse=1+.07*Math.sin((domestic?(state.simTime||0)/BASE_TIME_RATE:state.festival.elapsed||0)*8.1);materials[1].emissiveColor.set(pulse,.34*pulse,.035*pulse);materials[2].emissiveColor.set(1,.87,.48);}
 }
 function dispose(){for(const mesh of meshes)mesh.dispose();for(const material of materials)material.dispose();lampCount=0;buildingCount=0;signature='';}
 return {update,dispose,meshes,get lampCount(){return lampCount;},get buildingCount(){return buildingCount;}};
}

// Only presentation data: household identities, buildings and simulation time
// remain untouched. Count residents once before choosing the nearest homes.
function nearestOccupiedHomes(state,focus,limit,courts){
 const occupancy=new Map();for(const c of state.citizens||[]){const home=c.home;occupancy.set(home,(occupancy.get(home)||0)+1);}
 const x=Number.isFinite(focus?.x)?focus.x:0,z=Number.isFinite(focus?.z)?focus.z:0,homes=[];
 for(const b of state.buildings||[]){
  if(!isResidence(b)||b.construction?.kind==='new')continue;
  const key=buildingKey(b),count=houseLightCount(b,occupancy.get(key)||0);if(!count)continue;
  const communal=b.type==='communalHouse';
  if(communal)courts.push(b);
  let px=b.x*6,pz=b.y*6+1.2;
  if(communal){
   const center=(footprintSize(b)-1)*3,angle=(b.rotation||0)*Math.PI/2,cs=Math.cos(angle),sn=Math.sin(angle);
   px=b.x*6+center+2.56*cs+1.04*sn;pz=b.y*6+center-2.56*sn+1.04*cs;
  }homes.push({key,count,x:px,z:pz,h:communal?.49:1.5,distance:(px-x)**2+(pz-z)**2});
 }
 homes.sort((a,b)=>a.distance-b.distance||(a.key<b.key?-1:a.key>b.key?1:0));return homes.slice(0,limit);
}

export function createHouseLights(B,scene,{limit=HOUSE_LIGHT_LIMIT,lamps=new Map()}={}){
 const pool=[],daylightSlots=[],festival=createFestivalLamps(B,scene),domestic=createFestivalLamps(B,scene,true);let disposed=false;
 function disable(lamp){
  // Babylon Light.setEnabled calls _resyncMeshes even if its value is unchanged.
  // Guard transitions so daylight never adds a repeated full-scene pass.
  if(lamp.isEnabled())lamp.setEnabled(false);if(lamp.intensity!==0)lamp.intensity=0;
 }
 // Dense scenes have already drawn thousands of parts by the first dusk.
 // The sun and sky occupy the first two shader slots. Reuse the same four-
 // light variant in daylight with zero energy in the remaining two slots.
 function updateDaylightSlots(state,day){
  const active=day&&limit>=2&&state.citizens?.length>=500&&
   !scene.lights.some(light=>light instanceof B.PointLight&&!daylightSlots.includes(light)&&light.isEnabled());
  if(active&&!daylightSlots.length){
   for(let i=0;i<2;i++){
    const light=new B.PointLight('daylight-shader-slot-'+i,new B.Vector3(0,-100,0),scene);
    light.intensity=0;light.range=7;daylightSlots.push(light);
   }
  }
  // Babylon appends newly enabled lights to existing meshes. Leave actual
  // fire, oil lamps and ceremony lights their original order and full budget.
  for(const light of daylightSlots)if(light.isEnabled()!==active)light.setEnabled(active);
 }
 function update(state,night,focus){
  if(disposed)return;
  const celebrating=isNightLightsFestival(state);festival.update(state,celebrating);
  lamps.clear();if(!(night>0)&&!celebrating){domestic.update(state,false);for(const lamp of pool)disable(lamp);updateDaylightSlots(state,true);return;}
  updateDaylightSlots(state,false);
  const courts=[],homes=celebrating?festivalBuildings(state,focus,limit):nearestOccupiedHomes(state,focus,limit,courts),used=new Set(),assigned=new Map();
  domestic.update(state,night>.08&&courts.length>0,courts);
  // Keep each retained home on its existing light. Camera pans only move the
  // free slots; the pool never grows beyond the original six-light budget.
  for(const home of homes){const lamp=pool.find(l=>l.metadata?.houseKey===home.key);if(lamp){assigned.set(home.key,lamp);used.add(lamp);}}
  for(const home of homes){
   let lamp=assigned.get(home.key)||pool.find(l=>!used.has(l));
   if(!lamp){lamp=new B.PointLight(`occupied-house-pool-${pool.length}`,new B.Vector3(home.x,1.5,home.z),scene);lamp.diffuse=new B.Color3(1,.60,.22);lamp.range=7;pool.push(lamp);}
   used.add(lamp);lamp.metadata={houseKey:home.key};
   const height=home.h??1.5;
   if(lamp.position.x!==home.x||lamp.position.y!==height||lamp.position.z!==home.z)lamp.position.set(home.x,height,home.z);
   const intensity=(celebrating?Math.max(.75,night):night)*home.count*3.5;if(lamp.intensity!==intensity)lamp.intensity=intensity;if(!lamp.isEnabled())lamp.setEnabled(true);lamps.set(home.key,lamp);
  }
  for(const lamp of pool)if(!used.has(lamp))disable(lamp);
 }
 function dispose(){if(disposed)return;disposed=true;for(const lamp of pool)lamp.dispose();for(const light of daylightSlots)light.dispose();pool.length=daylightSlots.length=0;lamps.clear();festival.dispose();domestic.dispose();}
 return {update,dispose,lamps,festivalMeshes:festival.meshes,get festivalLampCount(){return festival.lampCount;},get festivalBuildingCount(){return festival.buildingCount;}};
}
