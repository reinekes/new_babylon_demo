import {attachAnimalGeometry} from './animal-geometry-lod.js';
import {startAnimalClip,stopAnimalClip,stopAnimalTemplate} from './animal-clip-clock.js';
import {ambientTravelRateFor} from '../fauna.js';
import {groundHeading,groundStep} from './ground-turn.js';
import {createTestLivestock} from './test-livestock.js';
import {planRegionalFauna,regionalFauna} from './regional-fauna-routes.js?v=natural-motion-20261123';
import {dairyHerd,dairyPose} from './dairy-herd.js';
import {loadModel} from './asset-loading.js';
import {acquireDonkey,DONKEY_MODELS} from './donkey.js';
import {motionTimeFor} from '../calendar.js';
import {ecologyCount} from '../ecology.js';
import {skyFlightPose,SKY_BIRD_MODEL} from './sky-flight.js';
import {worldWidth,worldHeight,riverPoint,riverLocal,riverLength,signedRiverDistance,onBridge} from '../world.js';
import {loopMotion} from '../local-motion.js';
import {footprintSize} from '../footprints.js';
import {nearbyTerrainPlots,shoreDistance,surfaceElevation} from '../district3d/terrain.js';
import {createMallardRig,mallardRoute,mallardPose,poseMallardRig} from './mallard-motion.js?v=natural-motion-20261123';
import {WATER_HEIGHT,waterDepth} from './water.js';
import {createPloughTeams} from './plough-teams.js';
export const AMBIENT_MODELS=Object.freeze({
 'orange-bird':{file:'imported-orange-bird.glb',count:3,stride:.14,pace:.18},
 fox:{file:'imported-fox.glb',count:1,stride:.23,pace:.24},
 boar:{file:'imported-boar.glb',count:1,stride:.32,pace:.26},
 lioness:{file:'imported-lioness.glb',count:1,stride:.42,pace:.3},
 dog:{file:'ambient-dog.glb',count:1,stride:.36,pace:.32},
 duck:{file:'ambient-duck.glb',count:2,stride:.17,pace:.16},
 donkey:{...DONKEY_MODELS.pasture,count:1,pace:.48},
 bull:{file:'ambient-bull.glb',count:1,stride:1.23,pace:.46},
 'sheep-kenchoo':{file:'ambient-sheep-kenchoo.glb',count:1,stride:.31,pace:.2}
});
const SHORE_MODELS={
 seagull:{file:'shore-seagull.glb',role:'female',scale:.07},
 mallard:{file:'shore-mallard.glb',role:'male',scale:.6},
 'mallard-female':{file:'shore-mallard-female.glb',role:'female',scale:1,motion:'authored shore idle'}
};
// Ambient actors are deliberately absent from saves, hunting, stocks and selection.
function dryGround(state,x,y,margin){
 return Number.isFinite(x)&&Number.isFinite(y)&&x>=1&&y>=1&&x<=worldWidth(state)-2&&y<=worldHeight(state)-2&&shoreDistance(x,y,state)>=margin;
}
function obstructs(b,x,y){
 const r=b.type==='canal'?.36:.72,n=footprintSize(b);
 return x>b.x-r&&x<b.x+n-1+r&&y>b.y-r&&y<b.y+n-1+r;
}
export function ambientDryPoint(state,x,y,margin=.18){
 return dryGround(state,x,y,margin)&&!nearbyTerrainPlots(x,y,state).some(b=>obstructs(b,x,y));
}
function clearSegment(state,a,b,dry){
 const n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/.06));
 for(let i=0;i<=n;i++)if(!dry(state,a.x+(b.x-a.x)*i/n,a.y+(b.y-a.y)*i/n))return false;
 return true;
}
export function ambientClearSegment(state,a,b){return clearSegment(state,a,b,ambientDryPoint);}

// One synchronous search may sample thousands of points on the way to a pen.
// Index only this search so edits to a building or the shoreline apply on the next one.
export function penClearance(state){
 const columns=new Map();
 for(const b of state.buildings||[]){
  const r=b.type==='canal'?.36:.72,n=footprintSize(b);
  for(let x=Math.floor(b.x-r);x<=Math.floor(b.x+n-1+r);x++){
   let rows=columns.get(x);
   if(!rows){rows=new Map();columns.set(x,rows);}
   for(let y=Math.floor(b.y-r);y<=Math.floor(b.y+n-1+r);y++){
    let cell=rows.get(y);
    if(!cell){cell=[];rows.set(y,cell);}
    cell.push(b);
   }
  }
 }
 const dry=(world,x,y)=>dryGround(world,x,y,.18)&&!columns.get(Math.floor(x))?.get(Math.floor(y))?.some(b=>obstructs(b,x,y));
 return (world,a,b)=>clearSegment(world,a,b,dry);
}
export function ambientAnchor(state,species,index=0,occupied=[]){
 const kinds=Object.keys(AMBIENT_MODELS),id=kinds.indexOf(species),houses=(state.buildings||[]).filter(b=>b.type==='house'),home=houses[(Math.max(0,id)*2+index*3)%Math.max(1,houses.length)]||{x:8,y:8};
 const wild={goose:{x:27,y:10},duck:{x:29,y:21},fox:{x:4,y:24},boar:{x:28,y:17},lioness:{x:34,y:27},onager:{x:31,y:19},bull:{x:22,y:12},'sheep-kenchoo':{x:5,y:15},donkey:{x:home.x+2,y:home.y+2}};
 const wildBase=wild[species],base=wildBase&&species!=='donkey'?{x:wildBase.x*worldWidth(state)/40,y:wildBase.y*worldHeight(state)/32}:wildBase||home,seed={x:base.x+(index%2)*4.5-Math.floor(index/2)*2,y:base.y+Math.floor(index/2)*4-(index%2)*2};
 for(let ring=0;ring<32;ring++)for(let j=0;j<16;j++){const angle=(j+index*.73+id*1.37)*Math.PI/8,r=.9+ring*.28,x=seed.x+Math.cos(angle)*r,y=seed.y+Math.sin(angle)*r;if(ambientDryPoint(state,x,y,.3)&&occupied.every(p=>Math.hypot(p.x-x,p.y-y)>2.2)&&(!['fox','boar','lioness','onager'].includes(species)||!(state.buildings||[]).some(b=>Math.hypot(b.x-x,b.y-y)<3)))return {x,y};}
 return null;
}
const YARD_PIG_MODEL={file:'ambient-yard-pig.glb',scale:.12};
const PIG_SCALES=[1,.86,.94,.72,.80];
const MALLARD_PHASES={mallard:[0,5.15,10.85],'mallard-female':[2.1,8.0,13.6]};
const MALLARD_SCALES={mallard:[1,.94,.88],'mallard-female':[1,.87,.94]};
function yardPigRoutes(state,origin){
 if(!origin)return [];
 const anchors=[origin],seed=origin.x*.77+origin.y*.33;
 for(const radius of [.63,.85,1.10,1.38])for(let i=0;i<13&&anchors.length<PIG_SCALES.length;i++){
  const angle=seed+i*2.399+radius*.91,p={x:origin.x+Math.cos(angle)*radius,y:origin.y+Math.sin(angle)*radius};
  if(anchors.every(q=>Math.hypot(p.x-q.x,p.y-q.y)>.59)&&ambientClearSegment(state,origin,p))anchors.push(p);
 }
 return anchors.map((start,i)=>{
  const rest=2.1+[1.35,.15,2.70,.62,3.5][i],pace=[.085,.112,.068,.102,.077][i];
  const neighbors=anchors.filter(p=>p!==start);
  const safe=(a,b)=>ambientClearSegment(state,a,b)&&neighbors.every(p=>{
   const dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1)));
   return Math.hypot(p.x-a.x-dx*t,p.y-a.y-dy*t)>.50;
  });
  const sites=Array.from({length:12},(_,j)=>{
   const angle=seed+i*1.7+j*2.399,radius=.14+(j%3)*.045;
   return {x:start.x+Math.cos(angle)*radius,y:start.y+Math.sin(angle)*radius};
  }).filter(p=>safe(start,p));
  const first=sites[0],second=first&&sites.find(p=>Math.hypot(p.x-first.x,p.y-first.y)>.17&&safe(first,p));
  const route=first?[start,{...first,pigBehavior:'foraging'},...(second?[{...second,pigBehavior:'foraging'}]:[]),{...start,pigBehavior:'resting'}]:[start];
  let distance=0;for(let j=1;j<route.length;j++)distance+=Math.hypot(route[j].x-route[j-1].x,route[j].y-route[j-1].y);
  const cycle=distance/pace+(route.length-1)*rest;
  return {route,pace,rest,offset:Math.max(0,cycle-[.2,1.2,1.9,2.6,3.4][i])};
 });
}
const courtyardPlans=new WeakMap();
const otterPoint=(state,center,angle)=>riverPoint(center+Math.cos(angle)*1.05,state,.34+Math.sin(angle)*.24);
function findOtterPool(state,along){
 for(const shift of [-5,5,-8,8,0]){
  const center=along+shift;
  if(center<3||center>riverLength(state)-4)continue;
  let clear=true;
  for(let i=0;i<32;i++){
   const p=otterPoint(state,center,i*Math.PI/16);
   if(waterDepth(p.x,p.y,state)<.48||onBridge(state.buildings,p.x,p.y,state)||!ambientDryPoint(state,p.x,p.y,-Infinity)){
    clear=false;
    break;
   }
  }
  if(clear)return center;
 }
 return null;
}
function courtyardPlan(state){
 let plan=courtyardPlans.get(state);
 if(plan?.buildings!==state.buildings||plan?.count!==state.buildings.length){
  const routes=[],home=state.buildings.find(b=>b.type==='house');
  const add=(kind,anchor,reach,speed,pause)=>{
   if(!anchor)return;
   const end=[[reach,0],[0,reach],[-reach,0],[0,-reach]].map(([dx,dy])=>({x:anchor.x+dx,y:anchor.y+dy}))
    .find(p=>ambientClearSegment(state,anchor,p));
   routes.push({kind,route:end?[anchor,end,anchor]:[anchor],speed,pause});
  };
  let egret,regional,otterPool=null;
  if(home){
   add('pig',ambientAnchor(state,'pig'),.55,.22,2.5);
   const along=riverLocal(home.x,home.y,state).along;
   const shore=[0,2,-2,4,-4].flatMap(delta=>[1.65,-1.65].map(offset=>riverPoint(
    Math.max(2,Math.min(riverLength(state)-3,along+delta)),state,offset
   ))).find(p=>ambientDryPoint(state,p.x,p.y,.22));
   add('turtle',shore,.25,.08,3.5);
   otterPool=findOtterPool(state,along);
   const steppeland=ambientAnchor(state,'onager');
   regional=planRegionalFauna(state,along,ambientDryPoint,ambientClearSegment,steppeland,Math.sign(signedRiverDistance(home.x,home.y,state))||1);
   for(const shift of [6,-6,9,-9,3,-3]){
    const bank=along+shift;
    if(bank<2||bank>riverLength(state)-3)continue;
    const point=[1.11,-1.11,1.08,-1.08].map(offset=>riverPoint(bank,state,offset)).find(p=>{
     const depth=waterDepth(p.x,p.y,state);
     return depth>.13&&depth<.24&&ambientDryPoint(state,p.x,p.y,-Infinity)&&!onBridge(state.buildings,p.x,p.y,state);
    });
    if(point){
     const river=riverPoint(bank,state);
     egret={...point,yaw:Math.atan2(river.x-point.x,river.y-point.y)};
     break;
    }
   }
  }
  plan={buildings:state.buildings,count:state.buildings.length,routes,egret,otterPool,regional};courtyardPlans.set(state,plan);
 }
 return plan;
}
export function courtyardFauna(state,time=motionTimeFor(state)){
 const plan=courtyardPlan(state);
 const animals=plan.routes.map(({kind,route,speed,pause})=>{
  const motion=loopMotion(route,time,speed,pause);
  return {id:`ambient-${kind}`,kind,decorative:true,...motion,behavior:motion.walking?'walking':'looking'};
 });
 if(plan.otterPool!==null){
  const angle=time*Math.PI/12;
  const point=otterPoint(state,plan.otterPool,angle),next=otterPoint(state,plan.otterPool,angle+.001);
  const dive=Math.max(0,-Math.cos(angle*2))**2;
  animals.push({id:'ambient-otter',kind:'otter',decorative:true,...point,dive,
   yaw:Math.atan2(next.x-point.x,next.y-point.y),elevation:WATER_HEIGHT+.026-.27*dive});
 }
 if(plan.egret)animals.push({id:'ambient-egret',kind:'egret',decorative:true,...plan.egret});
 if(plan.regional)animals.push(...regionalFauna(state,plan.regional,time));
 return animals;
}

function createFeedingRipple(B,scene,id){
 const rings=Array.from({length:2},(_,index)=>{
  const mesh=B.MeshBuilder.CreateTorus(id+'-feeding-ripple-'+index,{diameter:1,thickness:.035,tessellation:24},scene);
  const material=new B.StandardMaterial(mesh.name,scene);
  material.disableLighting=true;
  material.emissiveColor=new B.Color3(.73,.82,.75);
  mesh.material=material;
  mesh.isPickable=false;
  mesh.setEnabled(false);
  return mesh;
 });
 let start=-Infinity,contact=false;
 return {
  update(clock,beak){
   const touching=beak&&beak.y<=WATER_HEIGHT+.025;
   if(touching&&!contact){
    start=clock;
    for(const mesh of rings)mesh.position.set(beak.x,WATER_HEIGHT+.013,beak.z);
   }
   contact=!!touching;
   for(const [index,mesh] of rings.entries()){
    const age=clock-start-index*.19;
    const visible=age>=0&&age<.95;
    mesh.setEnabled(visible);
    if(!visible)continue;
    const progress=age/.95;
    const size=.095+.63*progress;
    mesh.scaling.set(size,.08,size);
    mesh.material.alpha=.44*Math.min(1,age/.07)*(1-progress)**2;
   }
  },
  reset(){start=-Infinity;contact=false;for(const mesh of rings)mesh.setEnabled(false);},
  dispose(){for(const mesh of rings)mesh.dispose(false,true);}
 };
}

export async function createAmbientFauna(B,scene,meshes=[],options={}){
 const farmMaterials=new Map(),assets=new Map(),actors=[],warn=options.warn||console.warn,load=options.loadAsset||(file=>loadModel(B,scene,'assets/art-courtyard/models/',`${file}?v=craft-and-fast-start-20261023-1`,scene,undefined,'.glb'));
 const roamingModels=Object.entries(AMBIENT_MODELS).filter(([kind])=>!options.includeTestLivestock||!['bull','sheep-kenchoo'].includes(kind));
 const groundModels=options.includeShoreBirds
  ?roamingModels.filter(([kind])=>kind!=='orange-bird'&&(!options.hidePlaceholderBirds||kind!=='duck'))
  :roamingModels;
 const entries=[...groundModels,...(options.includeShoreBirds?Object.entries(SHORE_MODELS).filter(([kind])=>!options.hidePlaceholderBirds||kind!=='seagull'):[])];if(options.includeSkyBirds!==false&&options.includeRestrictedBirds!==false)entries.push(['sky-birds',{file:SKY_BIRD_MODEL,count:2}]);
 if(options.includeTestLivestock)entries.push(['bull',AMBIENT_MODELS.bull],['draught-bull',{file:'pasture-bull.glb'}],['cow',{file:'pasture-cow.glb'}],['sheep-kenchoo',AMBIENT_MODELS['sheep-kenchoo']]);
 if(options.includeYardPig&&!options.includeTestLivestock)entries.push(['yard-pig',YARD_PIG_MODEL]);
 let donkeySource;
 const results=await Promise.allSettled(entries.map(async([species,c])=>{
  if(species!=='donkey')return {species,asset:await load(c.file)};
  donkeySource=await acquireDonkey(scene,load);
  return {species,asset:donkeySource.asset};
 }));
 for(const r of results)if(r.status==='fulfilled')assets.set(r.value.species,stopAnimalTemplate(r.value.asset));else warn('Ambient animal unavailable; remaining fauna continues.',r.reason);
 const draught=assets.get('draught-bull'),oxSource=draught||assets.get('bull');
 const ploughs=oxSource?createPloughTeams(B,scene,oxSource,meshes,!!draught):null;
 let disposed=false,clock=0,travelClock=0,lastState=null,samplePose=null;
 const foldSheep=new Map();
 const foldSheepAvailable=assets.get('sheep-kenchoo')?.animationGroups.some(g=>g.name==='Walk')&&assets.get('sheep-kenchoo')?.animationGroups.some(g=>g.name==='Idle');
 function register(a){a.owned=a.root.getChildMeshes().filter(mesh=>mesh!==a.wake);for(const m of a.owned){m.isPickable=false;if(!m.isAnInstance)m.receiveShadows=true;meshes.push(m);}actors.push(a);return a;}
 function imported(species,index,farm=null,foldId=null){const dairyCow=farm&&assets.get('cow');const source=dairyCow||assets.get(farm?'bull':species);if(!source)return null;const id=foldId||farm?.id||`ambient-${species}-${index}`,copy=source.instantiateModelsToScene(n=>`${id}-${n}`,false,{doNotInstantiate:true}),root=new B.TransformNode(id,scene),model=new B.TransformNode(`${id}-model`,scene);model.parent=root;for(const n of copy.rootNodes)n.parent=model;
  root.metadata={ambientId:id,ambientSpecies:species,...(farm?{dairyBuilding:farm.building.id||`${farm.building.x},${farm.building.y}`,calf:farm.calf}:{}),sourceMotion:['orange-bird','sky-birds'].includes(species)?'source clip':'articulated Walk / Idle; provenance embedded in GLB'};
  if(species==='donkey')root.metadata.modelFile=donkeySource.model.file;
  if(species==='yard-pig'){
   model.scaling.setAll(YARD_PIG_MODEL.scale*PIG_SCALES[index]);
   root.rotation.y=[0,-.9,1.25,2.1,-1.8][index];
   model.position.y=-model.getHierarchyBoundingVectors(true).min.y;
   root.metadata.sourceMotion='original clip synchronized to a dry route';
  }
  const shore=SHORE_MODELS[species];
  if(shore){
   model.scaling.setAll(shore.scale*(MALLARD_SCALES[species]?.[index]||1));
   root.metadata.shoreRole=shore.role;
   root.metadata.sourceMotion=shore.motion||'source clip';
  }
  const groups=new Map();for(const g of copy.animationGroups){g.stop();groups.set(g.name.startsWith(id+'-')?g.name.slice(id.length+1):g.name,g);}
  if(dairyCow){
   root.metadata.modelFile='pasture-cow.glb';
   const {min,max}=model.getHierarchyBoundingVectors(true),scale=(farm.calf?.73:1.27)/(max.y-min.y);
   model.scaling.setAll(scale);
   // Place the udder at the existing hand contact of the milking stool.
   model.position.set(-.024*scale,-min.y*scale,.217*scale-.34);
   if(farm.calf)for(const mesh of model.getChildMeshes())if(mesh.name.endsWith('Udder and four teats'))mesh.setEnabled(false);
  }else if(farm){model.scaling.setAll(farm.scale);if(!farm.calf){const udder=B.MeshBuilder.CreateSphere(`${id}-udder`,{diameter:1,segments:10},scene);udder.parent=root;udder.scaling.set(.19,.14,.23);udder.position.set(0,.45,-.34);const material=new B.StandardMaterial(`${id}-udder-clay`,scene);material.diffuseColor=new B.Color3(.61,.42,.31);udder.material=material;farmMaterials.set(root,material);}}
  const rig=shore&&species!=='seagull'?createMallardRig(B,root,species,id):null;
  let wake,ripple,beak;
  if(rig){
   beak=root.getChildTransformNodes().find(node=>/duck Mouth|Beak_nub/.test(node.name));
   if(beak&&index===0)ripple=createFeedingRipple(B,scene,id);
   const sides=[-1,1];
   wake=B.MeshBuilder.CreateLineSystem(id+'-wake',{
    lines:sides.map(side=>[[.09,-.12],[.12,-.22],[.18,-.38],[.31,-.65]]
     .map(([x,z])=>new B.Vector3(side*x,0,z))),
    colors:sides.map(()=>[.08,.42,.27,0].map(alpha=>new B.Color4(.68,.78,.68,alpha))),
    useVertexAlpha:true
   },scene);
   wake.parent=root;wake.isPickable=false;wake.isVisible=false;
  }
  if(foldId){
   root.metadata={animalId:foldId,animalKind:'sheep',sheepModel:'kenchoo'};
   model.scaling.setAll(.93+(index%5)*.036);
  }
  const actor=register({root,model,groups,rig,wake,ripple,beak,skeletons:copy.skeletons,farm,foldId,species,index,phase:index*.73,anchor:null,target:null,enabled:false,walkPhase:index*.31,clip:null,clipClock:0,restUntil:0,routeAttempt:0});
  const file=dairyCow?'pasture-cow.glb':species==='donkey'?donkeySource.model.file:AMBIENT_MODELS[farm?'bull':species]?.file;
  attachAnimalGeometry(source,file,root,actor.owned,farm||species==='donkey'?1.4:1);
  if(foldId)for(const mesh of actor.owned)mesh.isPickable=true;
  return actor;
 }
 function originalSky(index,shared){const root=new B.TransformNode(`ambient-sky-${index}`,scene);root.metadata={ambientId:`ambient-sky-${index}`,ambientSpecies:'sky-bird',sourceMotion:'original procedural wing flaps'};const body=shared.body.createInstance(`ambient-sky-${index}-body`),left=shared.wing.createInstance(`ambient-sky-${index}-left`),right=shared.wing.createInstance(`ambient-sky-${index}-right`);for(const m of [body,left,right])m.parent=root;body.scaling.set(.20,.13,.48);left.position.x=-.1;right.position.x=.1;right.rotation.z=Math.PI;return register({root,model:root,species:'original-sky',index,phase:index*.8,groups:new Map(),wings:[left,right],enabled:true});}
 const templates=[];let skyMaterial;
 if(options.includeSkyBirds!==false&&!assets.has('sky-birds')){
  skyMaterial=new B.StandardMaterial('ambient-sky-ochre',scene);skyMaterial.diffuseColor=new B.Color3(.27,.23,.18);const body=B.MeshBuilder.CreateSphere('ambient-sky-template-body',{diameter:1,segments:6},scene),wing=B.MeshBuilder.CreateBox('ambient-sky-template-wing',{width:.65,height:.026,depth:.17},scene);body.material=wing.material=skyMaterial;body.isVisible=wing.isVisible=false;body.isPickable=wing.isPickable=false;templates.push(body,wing);for(let i=0;i<2;i++)originalSky(i,{body,wing});
 }else if(options.includeSkyBirds!==false)for(let i=0;i<2;i++)imported('sky-birds',i);
 for(const [species]of groundModels)for(let i=0;i<2;i++)imported(species,i);
 if(options.includeShoreBirds)for(const species of Object.keys(SHORE_MODELS)){
  if(options.hidePlaceholderBirds&&species==='seagull')continue;
  const count=MALLARD_PHASES[species]?.length||1;
  for(let i=0;i<count;i++)imported(species,i);
 }
 const herdSources=new Map(entries.filter(([kind])=>assets.has(kind)).map(([kind,spec])=>[spec.file,assets.get(kind)]));
 if(options.herdGoat)herdSources.set('pasture-goat.glb',options.herdGoat);
 const testLivestock=options.includeTestLivestock?createTestLivestock(B,scene,meshes,ambientDryPoint,ambientClearSegment,herdSources,penClearance):null;
 const yardPigs=assets.has('yard-pig')&&!testLivestock?PIG_SCALES.map((_,i)=>imported('yard-pig',i)):[];
 let yardPlan,yardPlaces=[],yardAnchors=[];
 let route=null,routeBuildings=null,routeCount=-1;
 function shorePose(a,state){
  if(a.rig&&route){
   const individual=MALLARD_PHASES[a.species][a.index];
   const p=mallardPose(route,clock+route.start+individual+.32*Math.sin(clock*.24+individual*.94));
   a.root.setEnabled(true);
   a.root.position.set(p.x,p.y,p.z);
   a.root.rotation.y=p.yaw;
   a.model.rotation.set(p.pitch,0,p.roll);
   poseMallardRig(B,a.rig,p);
   const feeding=p.phase==='feeding'&&a.ripple&&a.beak;
   if(feeding)a.beak.computeWorldMatrix(true);
   a.ripple?.update(clock,feeding?a.beak.getAbsolutePosition():null);
   a.root.metadata.shorePhase=p.phase;
   a.root.metadata.clip=p.phase==='feeding'?'Feed':p.phase==='swimming'?'Swim':'Walk';
   a.wake.isVisible=p.floating>.38;
   a.wake.position.y=WATER_HEIGHT+.012-p.y;
   a.wake.scaling.z=(.62+.38*p.floating)*(1-.45*p.dip);
   return;
  }
  if(a.wake){a.wake.isVisible=false;a.model.rotation.setAll(0);}
  const home=state.buildings.find(b=>b.type==='house')??{x:8,y:8};
  const center=Math.max(4,Math.min(riverLength(state)-5,riverLocal(home.x,home.y,state).along));
  if(a.species!=='seagull'){
   const middle=riverPoint(center,state);
   const side=riverLocal(home.x,home.y,state).across>=riverLocal(middle.x,middle.y,state).across?1:-1;
   const candidates=[1,-1,2,-2,0,3,-3].flatMap(delta=>[1.5,1.9,2.3,2.7].map(offset=>
    riverPoint(center+delta,state,side*offset)
   ));
   const places=[];
   for(const p of candidates)if(places.every(q=>Math.hypot(p.x-q.x,p.y-q.y)>.28)&&ambientDryPoint(state,p.x,p.y,.24))places.push(p);
   const bank=places[a.index*2+Number(a.species==='mallard-female')];
   a.root.setEnabled(!!bank);
   a.root.metadata.shorePhase='resting';
   if(bank){
    const water=riverPoint(riverLocal(bank.x,bank.y,state).along,state);
    a.root.position.set(bank.x*6,surfaceElevation(bank.x,bank.y,state),bank.y*6);
    a.root.rotation.y=Math.atan2(water.x-bank.x,water.y-bank.y);
   }
   return;
  }
  const path=t=>riverPoint(center+3*Math.sin(t),state,.65*Math.cos(t));
  const t=travelClock*.15,point=path(t),next=path(t+.001);
  a.root.position.set(point.x*6,5+.45*Math.sin(t*2),point.y*6);
  a.root.rotation.y=Math.atan2(next.x-point.x,next.y-point.y);
  a.root.rotation.z=.12;
 }

 function seek(a,state){const p=ambientAnchor(state,a.species,a.index,actors.filter(other=>other!==a&&other.anchor&&other.enabled).map(other=>other.anchor));a.anchor=p;a.target=null;a.enabled=!!p;a.root.setEnabled(!!p);if(p)a.root.position.set(p.x*6,surfaceElevation(p.x,p.y,state),p.y*6);}
 function walkGround(a,state,time,stepTime){
   const x=a.root.position.x/6,y=a.root.position.z/6;
   const config=AMBIENT_MODELS[a.species];let moved=0;
   if(!a.target&&time>=a.restUntil){
    const angle=(a.routeAttempt++ + a.index*2.1)*2.4,radius=.38+(a.routeAttempt%3)*.16,candidate={x:a.anchor.x+Math.cos(angle)*radius,y:a.anchor.y+Math.sin(angle)*radius};
    if(ambientClearSegment(state,{x,y},candidate))a.target=candidate;else a.restUntil=time+.6;
   }
   if(a.target){
    const pace=config.pace*(a.species==='boar'?.9+(a.index%3)*.12:1);
    const stride=a.species==='donkey'?donkeySource.model.stride:config.stride;
    const next=groundStep({x,y},a.target,a.root.rotation.y,stepTime*pace/6,stride*.64/6);
    if(ambientClearSegment(state,{x,y},next)){
     moved=Math.hypot(next.x-x,next.y-y)*6;
     a.root.position.set(next.x*6,surfaceElevation(next.x,next.y,state),next.y*6);
     a.root.rotation.y=next.yaw;
     if(next.arrived){a.target=null;a.restUntil=time+1.2+a.index*.3+(a.species==='boar'?(a.routeAttempt+a.index)%3*.58:0);}
    }else{a.target=null;a.restUntil=time+.8;}
   }
   if(moved>0)a.walkPhase=(a.walkPhase+moved/(a.species==='donkey'?donkeySource.model.stride:config.stride))%1;
   return moved;
 }
 function animate(a,t,walking=false){
  const name=a.groups.has('Walk')?(walking?'Walk':'Idle'):a.groups.keys().next().value,g=a.groups.get(name);if(!g)return;
  const changed=a.clip!==name;
  if(changed){for(const other of a.groups.values())stopAnimalClip(other);startAnimalClip(g);a.clip=name;a.clipClock=t;}
  const duration=Math.max(.1,(g.to-g.from)/(g.targetedAnimations[0]?.animation.framePerSecond||30));
  const phase=name==='Walk'?a.walkPhase:((t-a.clipClock+a.phase)%duration)/duration;
  if(!samplePose||samplePose(a.root,a.farm?1.4:1)||changed)g.goToFrame(g.from+phase*(g.to-g.from));
  Object.assign(a.root.metadata,{clip:name,gaitPhase:a.walkPhase});
 }
 function removeActor(a){if(a.foldId)foldSheep.delete(a.foldId);a.ripple?.dispose();farmMaterials.get(a.root)?.dispose();farmMaterials.delete(a.root);for(const m of a.owned){const i=meshes.indexOf(m);if(i>=0)meshes.splice(i,1);}for(const g of a.groups.values()){stopAnimalClip(g);g.dispose();}a.root.dispose();for(const sk of a.skeletons||[])sk.dispose();const i=actors.indexOf(a);if(i>=0)actors.splice(i,1);}
 function update(state,dt=1/60,{paused=false,speed=1,sampleAnimal=null,ploughPoses,sheep=[]}={}){
  if(disposed)return;
  samplePose=sampleAnimal;
  ploughs?.update(state,ploughPoses);
  const stateChanged=state!==lastState;if(stateChanged){lastState=state;for(const a of actors){if(['sky-birds','original-sky'].includes(a.species)){a.skyPlaced=false;continue;}if(!a.farm){a.anchor=null;a.target=null;a.enabled=false;a.restUntil=clock+(a.species==='boar'?.45+a.index*.83:0);a.routeAttempt=0;}}}
  const fold=new Map();
  for(const animal of sheep)if(supportsFoldSheep(animal))fold.set(animal.id,animal);
  for(const [id,a] of foldSheep)if(!fold.has(id))removeActor(a);
  for(const id of fold.keys())if(!foldSheep.has(id))foldSheep.set(id,imported('sheep-kenchoo',Number(id.split('-').at(-1)),null,id));
  const farms=new Map(dairyHerd(state).filter(animal=>!testLivestock?.claims(animal.id)).map(f=>[f.id,f]));for(const a of [...actors]){if(a.foldId)continue;if(a.farm){if(!farms.has(a.farm.id)||farms.get(a.farm.id).calf!==a.farm.calf)removeActor(a);continue;}if(a.species==='yard-pig'||SHORE_MODELS[a.species])continue;const kind=['sky-birds','original-sky'].includes(a.species)?'sky-birds':a.species;if(a.index>=ecologyCount(state,kind,2))removeActor(a);}
  for(const [species]of groundModels){const desired=ecologyCount(state,species,2);for(let i=actors.filter(a=>!a.foldId&&a.species===species).length;i<desired;i++)imported(species,i);}
  for(const f of farms.values())if(!actors.some(a=>a.farm?.id===f.id))imported('cow',f.index,f);
  const skyKind=assets.has('sky-birds')?'sky-birds':'original-sky',skyDesired=options.includeSkyBirds===false?0:ecologyCount(state,'sky-birds',2);for(let i=actors.filter(a=>a.species===skyKind).length;i<skyDesired;i++){if(skyKind==='sky-birds')imported('sky-birds',i);else originalSky(i,{body:templates[0],wing:templates[1]});}
  dt=Number.isFinite(dt)?Math.max(0,Math.min(.1,dt)):0;speed=Number.isFinite(speed)?Math.max(0,Math.min(25,speed)):1;
  const elapsed=paused?0:dt*speed,advancing=elapsed>0;
  const travelRate=ambientTravelRateFor(state);
  clock+=elapsed;travelClock+=elapsed*travelRate;
  // Free-roaming animals steer and check obstacles along each short arc.
  // Keep the longest step they took at 4×; sampled swimming and flight use the full clock.
  const groundSteps=Math.max(1,Math.ceil(elapsed/.4)),groundStepTime=elapsed/groundSteps;
  const routeChanged=options.includeShoreBirds&&(stateChanged||routeBuildings!==state.buildings||routeCount!==state.buildings.length);
  if(routeChanged){
   routeBuildings=state.buildings;routeCount=routeBuildings.length;
   route=mallardRoute(state,p=>ambientDryPoint(state,p.x,p.y,-Infinity));
   if(route)route.start=Math.max(0,(route.stops.find(p=>p.kind==='feeding')?.time||0)-15);
   for(const a of actors)if(a.rig){
    a.root.metadata.shoreFocus=route?.focus;
    a.ripple?.reset();
    if(a.clip){for(const g of a.groups.values()){g.reset();stopAnimalClip(g);}a.clip=null;}
   }
  }
  if(yardPigs.length){
   const plan=courtyardPlan(state);
   const first=plan.routes.find(p=>p.kind==='pig')?.route[0];
   if(plan!==yardPlan){
    yardPlan=plan;
    yardPlaces=yardPigRoutes(state,first);
    yardAnchors=yardPlaces.map(place=>place.route[0]);
   }
  }

  for(const a of actors){
   if(a.foldId){
    const animal=fold.get(a.foldId),x=animal.x*6,z=animal.y*6;
    const dx=x-a.root.position.x,dz=z-a.root.position.z,distance=Math.hypot(dx,dz);
    a.root.position.set(x,surfaceElevation(animal.x,animal.y,state),z);
    if(advancing&&distance>1e-5&&distance<2){
     a.root.rotation.y=groundHeading(a.root.rotation.y,Math.atan2(dx,dz),distance,.32);
     a.walkPhase=(a.walkPhase+distance/AMBIENT_MODELS['sheep-kenchoo'].stride)%1;
    }
    if(!animal.walking&&Number.isFinite(animal.yaw)){
     if(!a.clip)a.root.rotation.y=animal.yaw;
    }
    if(advancing||!a.clip)animate(a,clock,animal.walking);
    continue;
   }
   if(a.species==='yard-pig'){
    const roam=yardPlaces[a.index];
    a.root.setEnabled(!!roam);
    if(roam){
     const time=clock+roam.offset,place=loopMotion(roam.route,time,roam.pace*travelRate,roam.rest);
     a.root.metadata.pigBehavior=place.walking?'walking':place.pigBehavior||'resting';
     const dx=place.x*6-a.root.position.x,dz=place.y*6-a.root.position.z;
     const distance=Math.hypot(dx,dz);
     a.root.position.set(place.x*6,surfaceElevation(place.x,place.y,state),place.y*6);
     if(advancing&&place.walking&&distance>1e-5&&distance<1){
      a.root.rotation.y=groundHeading(a.root.rotation.y,Math.atan2(dx,dz),distance,.23*PIG_SCALES[a.index]);
      a.walkPhase=(a.walkPhase+distance/((a.groups.has('Walk')?.42:.54)*PIG_SCALES[a.index]))%1;
     }
     if(advancing)a.model.rotation.x=a.root.metadata.pigBehavior==='foraging'?.065*(.6+.4*Math.sin(time*3)):0;
     const clipName=place.walking&&a.groups.has('Walk')?'Walk':'Animation';
     const clip=a.groups.get(clipName);
     if(clip){
      if(a.clip!==clipName){
       stopAnimalClip(a.groups.get(a.clip));
       startAnimalClip(clip);a.clip=clipName;
      }
      clip.goToFrame(clip.from+a.walkPhase*(clip.to-clip.from));
      a.root.metadata.clip=clipName;
     }
    }
    continue;
   }
   if(SHORE_MODELS[a.species]){
    if(stateChanged||routeChanged||(advancing&&(a.species==='seagull'||route)))shorePose(a,state);
    if((stateChanged||advancing||routeChanged)&&!(a.rig&&route))animate(a,clock);
    continue;
   }
   if(a.farm){a.farm=farms.get(a.farm.id);const p=dairyPose(a.farm,clock);a.root.position.set(p.x*6,surfaceElevation(p.x,p.y,state),p.y*6);a.root.rotation.y=p.yaw;a.root.metadata.herdAnimal=true;animate(a,clock);continue;}const sky=a.species==='sky-birds'||a.species==='original-sky';
   if(sky){if(!advancing&&a.skyPlaced)continue;const p=skyFlightPose(travelClock*.045,a.index,{state});a.root.position.set(p.x,p.y,p.z);a.root.rotation.y=p.yaw;a.root.rotation.z=p.bank;a.skyPlaced=true;if(a.wings){a.wings[0].rotation.z=.55*Math.sin(clock*7+a.phase);a.wings[1].rotation.z=Math.PI-.55*Math.sin(clock*7+a.phase);}animate(a,clock);continue;}
   if(!a.anchor)seek(a,state);
   if(stateChanged)animate(a,clock);
   if(!advancing||!a.anchor)continue;
   const x=a.root.position.x/6,y=a.root.position.z/6;
   if(!ambientDryPoint(state,x,y)){seek(a,state);continue;}
   if(!a.enabled)continue;
   let moved;
   for(let step=1;step<=groundSteps;step++){
    moved=walkGround(a,state,clock-(groundSteps-step)*groundStepTime,groundStepTime*travelRate);
   }
   animate(a,clock,moved>.00001);

  }
 }
 function dispose(){if(disposed)return;disposed=true;testLivestock?.dispose();ploughs?.dispose();for(const a of [...actors])removeActor(a);for(const t of templates)t.dispose();skyMaterial?.dispose();for(const m of farmMaterials.values())m.dispose();for(const [species,asset] of assets)if(species!=='donkey')asset.dispose();donkeySource?.release();assets.clear();}
 function supportsFoldSheep(animal){
  return foldSheepAvailable&&animal.kind==='sheep'&&!animal.young&&Number(animal.id.split('-').at(-1))%2===1;
 }
 const hasMilkingCow=key=>actors.some(a=>a.farm?.id==='dairy-'+key+'-0'&&!a.farm.calf&&a.root.isEnabled());
 return {update,dispose,herdsReady:testLivestock?.prepared,supportsFoldSheep,hasMilkingCow,updateHerds:(state,dt,paused,speed,sampleAnimal)=>testLivestock?.update(state,dt,paused,speed,yardAnchors,sampleAnimal),herdClaims:id=>testLivestock?.claims(id),herdSheepPose:animal=>testLivestock?.sheepPose(animal)??animal,rootForSheep:id=>foldSheep.get(id)?.root,get hasYardPig(){return yardPigs.length>0||!!testLivestock?.hasPigs();},hasPloughTeams:!!ploughs,roots:()=>actors.map(a=>a.root)};
}
