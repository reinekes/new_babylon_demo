import {createLoadingPanel} from './loading-panel.js';
import {cityFuneral} from '../ceremony-time.js';
import {livingValley,valleyAir} from './living-valley.js';
import {createRenderableMeshCandidates} from './renderable-mesh-candidates.js';
import {createOverviewShadowCadence,shadowCasterInside} from './shadow-casters.js?v=city500-fauna-courts-20261113';
import {pickResourceDeposit} from './deposit-picking.js';
import {miracleCelebrationView} from '../miracle-celebration.js';
import {bindDetailFrames,bindModelView,createBackgroundQueue,createLazyFeature} from './asset-loading.js';
import {loadBabylonVendors} from './vendor-loading.js';
import {createBootstrapActors} from './bootstrap-actors.js';
import {createBootstrapLandscape} from './bootstrap-landscape.js';
import {cityCameraTarget,foundingCameraTarget} from '../starter-settlement.js';
import {createBuildingReach,nearbySimilar} from './building-reach.js';
import {bindMapControls,orbitCamera} from './map-controls.js';
import {Renderer as CanvasRenderer} from '../renderer.js';
import {buildingPlacement} from '../engine.js';
import {worldWidth,worldHeight,terrain} from '../world.js';
import {celestialAt,createSkyHorizon} from './sky-horizon.js';
import {createHouseLights} from './house-lights.js';
import {createDistrictMaterials} from '../district3d/materials.js';
import {startTerrainJob} from './terrain-job.js?v=terrain-20261217';
import {withTerrainElevationIndex,setTerrainJob} from '../district3d/terrain.js';
import {createMiracleGarden} from './miracle-garden.js';
import {vegetationBankDistance} from './valley-vegetation.js';
import {visualSurfaceElevation} from './lake-shore.js';
import {sceneryClear} from './nature.js';
import {weatherAt} from '../environment.js';
import {createRelicScene} from './relic-scene.js';
import {createSacredEffects} from './sacred-effects.js';
import {newFootprint} from '../footprints.js';
import {roadTopologyRevision} from '../road-revisions.js';
import {footpathRibbonPoint,streetCurveLookup} from '../footpaths.js';
import {roadNear} from '../street-picking.js';
export {roadNear};

export const GAME3D_RELEASE='city-render-lod-bundle-20261109-1';
// Keep atmospheric visibility comparable when viewing an enlarged valley.
export const valleyFogDensity=radius=>.0018*Math.min(1,240/Math.max(1,radius));
// At street level keep moving shadows closer to the simulation update rate.
export function cityShadowInterval(population,radius,speed){
 if(population<450)return 0;
 if(population>=750&&radius>=45&&speed>=4)return .48;
 if(speed>=4)return radius>=30 ? .25 : .14;
 return radius>=45 ? .15 : 0;
}
export function worldCell(point,state){if(!Number.isFinite(point?.x)||!Number.isFinite(point?.z))return null;const x=Math.floor(point.x/6+.5),y=Math.floor(point.z/6+.5);return x>=0&&y>=0&&x<worldWidth(state)&&y<worldHeight(state)?{x,y}:null;}
export function pickedEntity(mesh,thinIndex){
 const ids=mesh?.metadata?.thinResidentIds;
 if(ids){if(thinIndex===undefined)return mesh.metadata;return ids[thinIndex]===undefined?null:{citizenId:ids[thinIndex]};}
 for(let n=mesh;n;n=n.parent)if(n.metadata&&(n.metadata.tile||n.metadata.citizenId!==undefined||n.metadata.animalId))return n.metadata;return null;}
export function previewFor(state,type,cell,rotation=0){if(!type||!cell)return null;const placement=buildingPlacement(state,type,cell.x,cell.y,false,rotation);return {...placement,allowed:!placement.reason};}
const citySkyURL='assets/art-courtyard/textures/kiara_1_dawn_1k.hdr';

// Start the existing 128px prefiltered reflection cube alongside scene setup.
// A failed or delayed download must never hold up city creation.
export function prepareCitySky(B,scene){
 try{
  const hdr=new B.HDRCubeTexture(citySkyURL,scene,128,false,true,false,true);
  const applySky=()=>{if(!scene.isDisposed)scene.environmentTexture=hdr;};
  if(hdr.isReady())applySky();else hdr.onLoadObservable.addOnce(applySky);
 }catch(error){console.warn('Optional sky reflections unavailable',error);}
}

export async function createGameRenderer(canvas,onSelect,options={}){
 const tr=(ru,en)=>canvas.ownerDocument?.documentElement?.lang==='en'?en:ru;
 const injected=Object.hasOwn(options,'BABYLON');let B=injected?options.BABYLON:globalThis.BABYLON;
 const legacy=options.legacyFactory||((c,fn)=>new CanvasRenderer(c,fn,undefined,options.translateText));
 const manual=typeof location!=='undefined'&&new URLSearchParams(location.search).get('view')==='2d';
 const showLoading=()=>{const element=document.createElement('div');element.className='game3d-loading';element.setAttribute('role','status');element.innerHTML=`<span>${tr('НОВЫЙ ВАВИЛОН','NEW BABYLON')}</span><strong>${tr('Город обретает объём','Bringing the city to life')}</strong><small>${tr('Загружаем 3D-движок…','Loading the 3D engine…')}</small>`;canvas.parentNode.append(element);return element;};
 let loading=null,vendorError=null,terrainJob;
 if(!manual&&!injected&&typeof document!=='undefined'){loading=showLoading();
  terrainJob=startTerrainJob(options.initialState);
  const sky=document.createElement('link');
  sky.rel='preload';sky.as='fetch';sky.crossOrigin='anonymous';sky.href=citySkyURL;
  document.head.append(sky);
  try{B=await loadBabylonVendors();}catch(error){vendorError=error;console.error('3D vendor loading:',error);}}
 let supported=false;try{supported=!!B?.Engine.IsSupported;}catch{}
 if(manual||!supported||vendorError){terrainJob?.cancel();loading?.remove();const r=legacy(canvas,onSelect);if(typeof document!=='undefined'){document.body.dataset.renderer='2d';if(!manual){const note=document.createElement('div');note.className='game3d-fallback';note.textContent=vendorError?tr('3D не загрузился. Город открыт в 2D с прежним сохранением.','3D could not load. Your saved city is open in 2D.'):tr('WebGL недоступен. Город открыт в 2D с прежним сохранением.','WebGL is unavailable. Your saved city is open in 2D.');canvas.parentNode?.append(note);}const link=document.querySelector('.district-link');if(link){link.href='?view=3d';link.textContent=tr('Открыть 3D ↗','Open 3D ↗');}}return r;}
 loading??=showLoading();loading.innerHTML=`<span>${tr('НОВЫЙ ВАВИЛОН','NEW BABYLON')}</span><strong>${tr('Город обретает объём','Bringing the city to life')}</strong><small>${tr('Загружаем здания, жителей и долину…','Loading buildings, residents and the valley…')}</small>`;
 let r;
 try{
  r=new GameRenderer3D(B,canvas,onSelect);
  if(terrainJob){
   setTerrainJob(r.scene,terrainJob);
   r.geometryWorker=terrainJob.stats;
   r.scene.onDisposeObservable.addOnce(terrainJob.cancel);
  }
  await r.initialize(options.initialState);r.interactive=true;loading.remove();document.body.dataset.renderer='3d';return r;}
 catch(error){terrainJob?.cancel();console.error('Main 3D renderer:',error);r?.dispose();const replacement=canvas.cloneNode(false);canvas.replaceWith(replacement);loading.remove();const fallback=legacy(replacement,onSelect);document.body.dataset.renderer='2d';const note=document.createElement('div');note.className='game3d-fallback';note.textContent=tr('3D не загрузился. Город открыт в 2D, сохранение доступно.','3D could not load. The city is open in 2D and your save is available.');replacement.parentNode.append(note);return fallback;}
}

export class GameRenderer3D{
 constructor(B,canvas,onSelect){
  this.B=B;this.canvas=canvas;this.onSelect=onSelect;this.mode='3d';this.quality='high';this.effects=[];this.lightMode='auto';this.pan={x:0,y:0};this._zoom=2.5;this.hover=null;this.selected=null;this.ambient=0;this.mapOverview=false;this.state=null;this.lastTime=null;this.lastSim=null;this.layersReady=false;this.lamps=new Map();this.effectViews=[];
  this.engine=new B.Engine(canvas,true,{preserveDrawingBuffer:true,stencil:true,powerPreference:'high-performance'});
  // Babylon 9.31 can decode directly to an oriented bitmap before WebGL upload.
  if(typeof globalThis.createImageBitmap==='function'&&this.engine._features?.needsInvertingBitmap)
   this.engine._features.forceBitmapOverHTMLImageElement=true;
  this.engine.setHardwareScalingLevel(1/Math.min(globalThis.devicePixelRatio||1,1.5));
  this.scene=new B.Scene(this.engine);this.scene.getActiveMeshCandidates=createRenderableMeshCandidates(this.scene,()=>this.interpolating);this.scene.skipPointerMovePicking=true;this.scene.clearColor=B.Color4.FromHexString('#d0c8aeff');this.scene.fogMode=B.Scene.FOGMODE_EXP2;this.scene.fogDensity=.0018;
  prepareCitySky(B,this.scene);
  const ip=this.scene.imageProcessingConfiguration;ip.toneMappingEnabled=true;ip.toneMappingType=B.ImageProcessingConfiguration.TONEMAPPING_ACES;ip.exposure=1.1;ip.contrast=1.1;
  // Keep shared image processing fixed: changing exposure broadcasts PBR
  // dirtiness across the whole city. Sun, sky, fog and windows carry twilight.
  // .26 is the midpoint of the old .17–.35 environment range.
  this.scene.environmentIntensity=.26;
  this.camera=new B.ArcRotateCamera('city-camera',Math.PI/3,.96,62,new B.Vector3(53,0,55),this.scene);this.camera.attachControl(canvas,true);this.camera.inputs.removeByType('ArcRotateCameraPointersInput');this.camera.minZ=.1;this.camera.maxZ=20000;this.camera.lowerRadiusLimit=8;this.camera.upperRadiusLimit=360;this.camera.lowerBetaLimit=.18;this.camera.upperBetaLimit=1.48;this.camera.panningSensibility=70;this.camera.inertia=.58;this.camera.wheelDeltaPercentage=.0105;
  this.sun=new B.DirectionalLight('city-sun',new B.Vector3(-.6,-.85,-.5),this.scene);this.sun.shadowMinZ=.1;this.sun.shadowMaxZ=350;this.sun.shadowFrustumSize=90;
  this.fill=new B.HemisphericLight('city-sky',new B.Vector3(0,1,0),this.scene);this.fill.intensity=.35;
  this.shadow=new B.ShadowGenerator(2048,this.sun);this.shadow.usePercentageCloserFiltering=true;this.shadow.filteringQuality=B.ShadowGenerator.QUALITY_MEDIUM;this.shadow.bias=.0004;this.shadow.normalBias=.025;
  this.renderOverviewShadow=createOverviewShadowCadence();this.refreshShadow=true;
  this.scene.onBeforeRenderTargetsRenderObservable.add(()=>{
   const map=this.shadow.getShadowMap();
   if(!this.refreshShadow||!this.scene.shadowsEnabled||!map?.renderList?.length)return;
   const planes=B.Frustum.GetPlanes(this.shadow.getTransformMatrix());
   const minimum=this.fastOverview?this.sun.shadowFrustumSize/640:0;
   map.renderList=map.renderList.filter(mesh=>shadowCasterInside(mesh,planes)&&
    (!minimum||!mesh.isWorldMatrixFrozen||mesh.hasThinInstances||mesh.getBoundingInfo().boundingSphere.radiusWorld>=minimum));
  });
  this.materials=createDistrictMaterials(B,this.scene,{deferPhotos:true});this.skyHorizon=createSkyHorizon(B,this.scene,{soil:this.materials.soil});this.reach=createBuildingReach(B,this.scene);
  this.reachNote=document.createElement('output');this.reachNote.className='building-reach-note';this.reachNote.hidden=true;canvas.parentNode.append(this.reachNote);
  this.marker=B.MeshBuilder.CreateGround('placement-cell',{width:5.75,height:5.75},this.scene);this.marker.position.y=.10;this.marker.isPickable=false;this.marker.material=new B.StandardMaterial('placement-glow',this.scene);this.marker.material.disableLighting=true;this.marker.material.alpha=.47;this.marker.setEnabled(false);
  this.engine.runRenderLoop(()=>this.scene.render());this.createControls();this.bindInput();this.observer=new ResizeObserver(()=>this.resize());this.observer.observe(canvas);this.home();
 }
 async initialize(state){
  if(!state)throw Error('Нет состояния города для карты');
  bindModelView(this.scene,()=>this.state);
  this.assetProgress=createLoadingPanel(this);this.detailNote=this.assetProgress.panel;
  const {createGameBuildings}=await import('./buildings.js');
  this.state=state;this.buildings=await createGameBuildings(this.B,this.scene,this.materials,{deferAssets:true,stageCrops:typeof requestAnimationFrame==='function'});
  const floorHeight=(x,y,land)=>this.buildings.floorHeight(x,y,this.landscape?.mineralHeightAt(x,y,land)??land);
  // Keep the loading overlay until all initial buildings are consistent.
  this.engine.stopRenderLoop();
  const staged=state.buildings.length>=100&&typeof requestAnimationFrame==='function';
  const yieldStartup=()=>globalThis.scheduler?.yield?.()??new Promise(resolve=>setTimeout(resolve,0));
  if(staged)await yieldStartup();
  this.actors=createBootstrapActors(this.B,this.scene,floorHeight);this.landscape=withTerrainElevationIndex(state,()=>createBootstrapLandscape(this.B,this.scene,state,this.materials));this.relicScene=createRelicScene(this.B,this.scene);this.relicScene.update(state);this.sacredEffects=createSacredEffects(this.B,this.scene);this.sacredEffects.update(state,0,{paused:true});
  if(staged){
   const steps=this.buildings.syncSteps(state,32);
   do{
    await yieldStartup();
    if(this.disposed)throw Error('Scene disposed during building setup');
   }while(!withTerrainElevationIndex(state,()=>steps.next().done));
   await yieldStartup();
  }else withTerrainElevationIndex(state,()=>this.buildings.sync(state));
  withTerrainElevationIndex(state,()=>this.actors.update(state));
  this.layersReady=true;this.resize();if(cityCameraTarget(state))this.home();
  if(this.camera&&this.scene.activeCamera===this.camera)this.scene.updateTransformMatrix(true);
  const nextDetailFrame=typeof requestAnimationFrame==='function'?bindDetailFrames(this.scene):undefined;
  this.detailQueue=createBackgroundQueue(2,{onError:error=>{
   console.warn('Optional 3D detail unavailable:',error);
   if(!this.disposed)this.assetProgress.failed();
  }});
  const layerStart={};
  const actorView=()=>({paused:true,speed:this.viewSpeed??1,camera:this.camera,
   viewportHeight:this.engine.getRenderHeight(),focusId:this.focusCitizenId??this.inspected?.citizenId});
  const replace=(name,value)=>{
   if(this.disposed){value.dispose();return;}
   const previous=this[name],start=performance.now();
   try{
    // Use the real projection on the first update too. Without it every
    // resident gets a full articulated rig, including those outside the view.
    withTerrainElevationIndex(this.state,()=>{
     if(name==='actors')value.update(this.state,0,actorView());
     else value.update(this.state,this.state.simTime);
    });
    value.setQuality?.(this.quality);
   }catch(error){value.dispose();throw error;}
   this[name]=value;previous.dispose();
   this.assetProgress.applied(name,performance.now()-layerStart[name],performance.now()-start);
  };
  if(state.buildings.some(b=>b.type==='field'))this.detailQueue.add(()=>this.buildings.loadDetails(),()=>{});
  this.detailQueue.add(async()=>{
   layerStart.actors=performance.now();
   const {createGameActors}=await import('./actors.js');
   let release;
   const activated=new Promise(resolve=>{release=resolve;});
   const beforeFaunaInstall=async()=>{
    await activated;
    if(!this.disposed)await nextDetailFrame();
   };
   const actors=await createGameActors(this.B,this.scene,this.materials,{deferFauna:true,beforeFaunaInstall:nextDetailFrame?beforeFaunaInstall:null,warmHiddenResidents:true,homeCatalogue:(b,s)=>this.buildings.homeCatalogue(b,s),homePlatform:b=>this.buildings.homePlatform(b),floorHeight});
   try{
    if(!this.disposed&&this.state.citizens.length>=450&&nextDetailFrame){
     await nextDetailFrame();
     if(!this.disposed)await actors.prepareResidents(this.state,actorView(),()=>this.disposed,nextDetailFrame);
     if(!this.disposed)await nextDetailFrame();
    }
    return actors;
   }catch(error){actors.dispose();throw error;}finally{release();}
  },value=>replace('actors',value));
  this.detailQueue.add(async()=>{layerStart.landscape=performance.now();const {createGameLandscape}=await import('./landscape.js');return createGameLandscape(this.B,this.scene,this.state,this.materials,{tier:this.quality,deferOptional:true,stageGeometry:true,nextDetailFrame});},value=>replace('landscape',value));
  // A miracle and its vegetation are loaded on first invocation, not before playing.
  this.miracleGarden=createLazyFeature(()=>createMiracleGarden(this.B,this.scene,{groundHeight:(x,y)=>visualSurfaceElevation(x,y,this.state),canPlant:(x,y)=>x>0&&y>0&&x<worldWidth(this.state)-1&&y<worldHeight(this.state)-1&&vegetationBankDistance(x,y,this.state)>.08&&sceneryClear(this.state,{x,y},.16)}),{required:(_dt,options)=>!!options?.celebration,onError:error=>console.warn('Miracle plants unavailable',error)});
  this.detailsReady=this.detailQueue.idle().then(()=>Promise.all([
   this.buildings.cropsReady?.(),this.actors.faunaReady,this.actors.residentDetailsReady?.(),this.buildings.sacredReady?.()
  ])).then(()=>{if(!this.disposed)this.assetProgress.finishLayers();});
  // Finish creating house material variants before applying photographic textures.
  setTimeout(()=>{
   if(this.disposed)return;
    this.materials.loadPhotos().then(()=>{
     if(!this.disposed)this.buildings?.refreshMaterials?.();
    }).catch(error=>{
     console.warn(error);this.assetProgress.failed();
    }).finally(()=>{if(!this.disposed)this.assetProgress.finishPhotos();});
  },250);
 }
 createControls(){
  const tr=(ru,en)=>document.documentElement?.lang==='en'?en:ru;
  const panel=document.createElement('div');panel.className='game3d-options';panel.title=tr('Перетаскивание — перемещение карты; средняя кнопка мыши — вращение и наклон; колесо — масштаб','Drag to pan. Use the middle mouse button to orbit and the wheel to zoom.');panel.innerHTML=`<span>${tr('3D · ЖИВОЙ ГОРОД','3D · LIVING CITY')}</span><div class="game3d-orbit" role="group" aria-label="${tr('Направление и наклон камеры','Camera direction and tilt')}"><button type="button" data-turn="-1" aria-label="${tr('Повернуть камеру влево','Rotate camera left')}" title="${tr('Повернуть камеру влево','Rotate camera left')}">↶</button><button type="button" data-turn="1" aria-label="${tr('Повернуть камеру вправо','Rotate camera right')}" title="${tr('Повернуть камеру вправо','Rotate camera right')}">↷</button><button type="button" data-tilt="-1" aria-label="${tr('Поднять камеру: вид сверху','Tilt up for a top-down view')}" title="${tr('Поднять камеру: вид сверху','Tilt up for a top-down view')}">↑</button><button type="button" data-tilt="1" aria-label="${tr('Опустить камеру: вид к горизонту','Tilt down toward the horizon')}" title="${tr('Опустить камеру: вид к горизонту','Tilt down toward the horizon')}">↓</button><button type="button" data-camera-home aria-label="${tr('Вернуть исходный наклон и вид города','Reset camera')}" title="${tr('Вернуть исходный наклон и вид города','Reset camera')}">⌂</button></div><select aria-label="${tr('Качество 3D','3D quality')}"><option value="high">${tr('Высокая','High')}</option><option value="low">${tr('Лёгкая','Low')}</option></select><a href="?view=2d" title="${tr('Открыть прежнюю графику с тем же сохранением','Open the 2D view with the same save')}">2D</a><a href="assets/art-courtyard/CREDITS.html" target="_blank" rel="noopener" title="${tr('Модели и авторы','Models and credits')}">${tr('Авторы ↗','Credits ↗')}</a>`;
  this.canvas.parentNode.append(panel);this.controls=panel;for(const b of panel.querySelectorAll('[data-turn]'))b.onclick=()=>this.orbitBy(Number(b.dataset.turn)*Math.PI/4,0);for(const b of panel.querySelectorAll('[data-tilt]'))b.onclick=()=>this.orbitBy(0,Number(b.dataset.tilt)*.18);panel.querySelector('[data-camera-home]').onclick=()=>this.home();panel.querySelector('select').onchange=e=>{const low=e.target.value==='low';this.quality=low?'low':'high';this.scene.shadowsEnabled=!low;this.landscape?.setQuality?.(low?'low':'high');this.engine.setHardwareScalingLevel(1/Math.min(globalThis.devicePixelRatio||1,low?1:1.5));this.resize();};
  const metrics=document.createElement('output');metrics.className='game3d-metrics';metrics.setAttribute('aria-label',tr('Производительность 3D','3D performance'));this.canvas.parentNode.append(metrics);this.metrics=metrics;this.samples=[];this.frameCount=0;this.windowStart=0;
 }
 bindInput(){
  const c=this.canvas;this.inputHandlers=[];const on=(name,fn)=>{c.addEventListener(name,fn);this.inputHandlers.push([name,fn]);};
  this.unbindMap=bindMapControls(c,{camera:this.camera,groundAt:(x,y)=>this.groundPoint(x,y),onHover:(x,y)=>{this.hover=x===null?null:this.pick(x,y);this.keyboardHover=false;},onNavigate:()=>{this.mapOverview=false;this._zoom=104/this.camera.radius;},onClick:(x,y,touch)=>{const cell=this.pick(x,y,true,touch);if(cell)this.selectPoint(cell,this.onSelect);},isPhoto:()=>this.photoMode});
  on('keydown',e=>{if(this.photoMode)return;const moves={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]};if(moves[e.key]){e.preventDefault();const p=this.hover||{x:9,y:9},d=moves[e.key];this.hover={x:Math.max(0,Math.min(worldWidth(this.state)-1,p.x+d[0])),y:Math.max(0,Math.min(worldHeight(this.state)-1,p.y+d[1]))};this.keyboardHover=true;}if(e.key==='Enter'){e.preventDefault();this.hover||={x:9,y:9};this.selectPoint(this.hover,this.onSelect);}if(this.hover)c.setAttribute('aria-description',`Выбрана клетка ${this.hover.x}, ${this.hover.y}`);});
 }
 groundPoint(clientX,clientY){const r=this.canvas.getBoundingClientRect(),B=this.B,ray=this.scene.createPickingRay(clientX-r.left,clientY-r.top,B.Matrix.Identity(),this.camera),d=ray.intersectsPlane(new B.Plane(0,1,0,0));return d!==null&&d>=0?ray.origin.add(ray.direction.scale(d)):null;}
 pick(clientX,clientY,entity=false,touch=false){
  if(!this.state)return null;
  const rect=this.canvas.getBoundingClientRect(),x=clientX-rect.left,y=clientY-rect.top;
  if(x<0||y<0||x>rect.width||y>rect.height)return null;
  const B=this.B,identity=B.Matrix.Identity(),rayAt=(px,py)=>this.scene.createPickingRay(px,py,identity,this.camera),ray=rayAt(x,y);
  if(entity&&!this.selection&&!this.roadMode){
   const hitAt=ray=>this.scene.pickWithRay(ray,m=>m.isPickable&&m.isEnabled()&&!!pickedEntity(m));
   const hit=hitAt(ray);
   if(!this.roadDrawMode){
    const deposit=pickResourceDeposit(this.state,ray,hit?.hit?{maxDistance:Number.isFinite(hit.distance)?hit.distance:0}:undefined);
    if(deposit)return deposit;
   }
   const meta=hit?.hit?pickedEntity(hit.pickedMesh,hit.thinInstanceIndex):null;
   if(meta?.tile)return {...meta.tile};
   if(meta?.animalId)return {...worldCell(hit.pickedPoint,this.state),animalId:meta.animalId,animalKind:meta.animalKind};
   const citizen=meta?.citizenId!==undefined?this.state.citizens.find(c=>c.id===meta.citizenId):
    touch&&!meta&&!this.roadDrawMode?this.nearbyTouchCitizen(x,y,rect,identity,rayAt,hitAt):null;
   if(citizen)return {...worldCell({x:citizen.x*6,z:citizen.y*6},this.state),citizenId:citizen.id};
  }
  if(this.roadMode&&!this.roadDrawMode){
   const hit=this.scene.getMeshByName('alluvial-valley')?.intersects(ray);
   if(hit?.hit){const p=hit.pickedPoint,cell=worldCell(p,this.state);return cell?{...cell,roadPoint:{x:p.x/6,y:p.z/6}}:null;}
  }
  const d=ray.intersectsPlane(new B.Plane(0,1,0,0));return d!==null&&d>=0?worldCell(ray.origin.add(ray.direction.scale(d)),this.state):null;
 }
 nearbyTouchCitizen(x,y,rect,identity,rayAt,hitAt){
  const B=this.B,viewport=this.camera.viewport.toGlobal(rect.width,rect.height),transform=this.scene.getTransformMatrix();
  const candidates=[];
  for(const citizen of this.state.citizens){
   const root=this.actors.rootFor({citizenId:citizen.id});
   if(!root?.isEnabled())continue;
   const position=root.getAbsolutePosition();
   const center=B.Vector3.Project(position,identity,transform,viewport);
   const upper=B.Vector3.Project(new B.Vector3(position.x,position.y+1.7*root.scaling.y,position.z),identity,transform,viewport);
   if(center.z<0||center.z>1)continue;
   for(const height of [.35,.6,.85]){
    const point=B.Vector3.Lerp(center,upper,height),distance=Math.hypot(point.x-x,point.y-y);
    if(distance<=12)candidates.push({citizen,point,distance});
   }
  }
  candidates.sort((a,b)=>a.distance-b.distance);
  for(const {citizen,point} of candidates){
   // Confirm the visible figure at its projected position, including occlusion.
   const hit=hitAt(rayAt(point.x,point.y));
   if(hit?.hit&&pickedEntity(hit.pickedMesh,hit.thinInstanceIndex)?.citizenId===citizen.id)return citizen;
  }
  return null;
 }
 setRoadMode(enabled){this.roadMode=!!enabled;if(!enabled)this.roadDrawMode=false;}
 roadNear(point){return roadNear(this.state,point);}
 selectPoint(point,onSelect){if(this.roadDrawMode){this.onRoadGround?.(point);return;}if(!this.interactive)return;if(this.roadMode){const road=this.roadNear(point);if(road)this.onRoadSelect?.(road);}else onSelect(point);}
 get zoom(){return this.camera?104/this.camera.radius:this._zoom;}
 zoomBy(amount){this.mapOverview=false;this.camera.radius=Math.max(8,Math.min(this.camera.upperRadiusLimit||Math.max(360,this.overviewRadius()*1.25),this.camera.radius*Math.exp(-amount)));this._zoom=104/this.camera.radius;}
 orbitBy(alpha,beta=0){orbitCamera(this.camera,alpha,beta);}
 set zoom(value){this._zoom=Math.max(.3,Math.min(4,value));if(this.camera){this.mapOverview=false;this.camera.radius=104/this._zoom;}}
 overviewRadius(){const w=worldWidth(this.state),h=worldHeight(this.state);if(w<=40&&h<=32)return 240;const half=(this.camera?.fov||.8)/2,aspect=Math.max(.2,(this.w||1.5)/(this.h||1));return Math.hypot(w*3,h*3)*1.06/Math.sin(Math.min(half,Math.atan(Math.tan(half)*aspect)));}
 layout(){if(this.camera)this.camera.radius=this.mapOverview?this.overviewRadius():104/this._zoom;}
 resize(){if(!this.engine)return;this.engine.resize();const r=this.canvas.getBoundingClientRect();this.w=r.width;this.h=r.height;this.camera.upperRadiusLimit=Math.max(360,this.overviewRadius()*1.25);this.camera.maxZ=Math.max(20000,this.camera.upperRadiusLimit+650);if(this.mapOverview)this.layout();}
 home(){const founding=cityCameraTarget(this.state);this.mapOverview=false;this._zoom=founding?104/founding.radius:2.5;this.pan={x:0,y:0};this.camera?.setTarget(new this.B.Vector3(founding?founding.x*6:53,0,founding?founding.y*6:55));if(this.camera){this.camera.alpha=Math.PI/3;this.camera.beta=.96;this.camera.radius=104/this._zoom;}}
 overview(){this.mapOverview=true;this.camera.setTarget(new this.B.Vector3((worldWidth(this.state)-1)*3,0,(worldHeight(this.state)-1)*3));this.camera.beta=.68;this.camera.radius=this.overviewRadius();}
 focusOn(x,y){this.mapOverview=false;this.camera.setTarget(new this.B.Vector3(x*6,1,y*6));this.camera.radius=30;this.hover={x,y};}
 projectWindPoint({x,y}){
  if(!this.scene||!this.w||!this.h)return null;
  const B=this.B,position=new B.Vector3(x*6,visualSurfaceElevation(x,y,this.state)+.32,y*6);
  const p=B.Vector3.Project(position,B.Matrix.IdentityReadOnly,this.scene.getTransformMatrix(),new B.Viewport(0,0,this.w,this.h));
  return Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.z>=0&&p.z<=1?p:null;
 }
 captureView(){return {target:this.camera.target.clone(),alpha:this.camera.alpha,beta:this.camera.beta,radius:this.camera.radius};}
 restoreView(v){if(v){this.camera.setTarget(v.target);this.camera.alpha=v.alpha;this.camera.beta=v.beta;this.camera.radius=v.radius;}}
 resetPresentation(){this.landGift?.dispose();this.resize();this.miracleGarden?.clear?.();this.sacredEffects?.reset(this.state);if(this.state){if(this.actors?.resetPresentation)this.actors.resetPresentation(this.state);else this.actors?.update(this.state,0,{paused:true});}this.effects=[];for(const v of this.effectViews){v.mesh.dispose();v.mat.dispose();}this.effectViews=[];this.lastSim=null;this.lastTime=null;}
 addEffect(id,at){this.effects.push({id,born:this.state?.simTime||0,at:at?{...at}:this.hover?{...this.hover}:{x:9,y:9}});}
 updateEffects(state,dt){
  const B=this.B;while(this.effects.length){const effect=this.effects.shift(),m=B.MeshBuilder.CreateTorus(`miracle-${effect.id}`,{diameter:3,thickness:.08,tessellation:48},this.scene),mat=new B.StandardMaterial('divine-light',this.scene);mat.emissiveColor=B.Color3.FromHexString(['rain','richCatch'].includes(effect.id)?'#88c7df':effect.id==='festival'?'#ffc86c':'#f7dc8c');mat.disableLighting=true;mat.alpha=.8;m.material=mat;m.isPickable=false;const p=effect.at||{x:9,y:9};m.position.set(p.x*6,.35,p.y*6);this.effectViews.push({mesh:m,mat,age:0});}
  for(const v of [...this.effectViews]){v.age+=dt;v.mesh.scaling.setAll(1+v.age*3);v.mat.alpha=Math.max(0,.8-v.age*.3);if(v.age>2.7){v.mesh.dispose();v.mat.dispose();this.effectViews.splice(this.effectViews.indexOf(v),1);}}
 }
 updateLight(state,refreshShadow=true,weather=weatherAt(state)){
  const B=this.B,clock=celestialAt(state.simTime,this.lightMode),n=clock.night;
  this.scene.metadata??={};this.scene.metadata.nightWindows=n>.01;
  const air=valleyAir(clock,weather,state.simTime);
  this.motionPreference??=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  if(this.motionPreference?.matches)air.storm=0;
  const close=1-Math.min(1,this.camera.radius/130);
  this.scene.fogDensity=valleyFogDensity(this.camera.radius)*(1+close*(air.mist*2.35+air.dust*1.25+air.rain*.48));
  const cloud=weather.type==='rain'?.7:weather.type==='clouds'?.85:1;
  if(refreshShadow){this.sun.direction.set(clock.light.direction.x,clock.light.direction.y,clock.light.direction.z);this.sun.position=this.camera.target.subtract(this.sun.direction.normalizeToNew().scale(140));this.sun.shadowFrustumSize=Math.max(42,Math.min(260,this.camera.radius*1.5));}
  this.sun.intensity=clock.light.intensity*cloud;this.sun.diffuse=B.Color3.Lerp(B.Color3.Lerp(B.Color3.FromHexString('#fff0da'),B.Color3.FromHexString('#ffb16b'),clock.warm*.65).toLinearSpace(),B.Color3.FromHexString('#a3b2d8').toLinearSpace(),n);
  // Cool skylight separates shaded facades from the warm soil bounce.
  this.fill.intensity=.56-.33*n+air.storm*.17;
  this.fill.diffuse=B.Color3.Lerp(new B.Color3(.81,.91,1),new B.Color3(.35,.46,.65),n);
  this.fill.groundColor=B.Color3.Lerp(new B.Color3(.55,.38,.24),new B.Color3(.38,.30,.19),n);
  this.scene.fogColor=B.Color3.Lerp(B.Color3.FromHexString('#d7c6a9'),B.Color3.FromHexString('#252f42'),n);
  this.scene.fogColor=B.Color3.Lerp(this.scene.fogColor,new B.Color3(.99,.52,.33),air.sunset*.52);
  this.scene.fogColor=B.Color3.Lerp(this.scene.fogColor,new B.Color3(.82,.83,.82),air.mist*.44);
  this.scene.fogColor=B.Color3.Lerp(this.scene.fogColor,new B.Color3(.89,.68,.44),air.dust*.48);
  this.scene.clearColor=new B.Color4(this.scene.fogColor.r,this.scene.fogColor.g,this.scene.fogColor.b,1);this.landscape.light(n);this.buildings.light?.(n,(this.lastTime??0)/1000,this.camera.position);
  this.skyHorizon?.update(state,this.camera,this.lightMode,this.landscape?.waterMaterial,air);
  this.houseLights??=createHouseLights(B,this.scene,{lamps:this.lamps});this.houseLights.update(state,n,this.camera.target);
  this.valleyLife??=livingValley(B,this.scene);
  this.valleyLife.update(state,this.camera,clock,air,!!this.landGift||this.mapOverview,!!this.motionPreference?.matches);
  const water=this.landscape.waterMaterial;
  if(water?.setColor4){
   this.bankLamps??=Array.from({length:4},()=>new B.Color4());
   water.setFloat('amberSky',air.sunset);
   let i=0;
   if(n>.1)for(const p of this.valleyLife.wharves){
    this.bankLamps[i].set(p.x,p.y,p.z,n*1.35);
    if(++i===4)break;
   }
   if(i<4)for(const lamp of this.lamps.values()){
    const p=lamp.position;
    this.bankLamps[i].set(p.x,p.y,p.z,Math.min(1,lamp.intensity/4));
    if(++i===4)break;
   }
   for(;i<4;i++)this.bankLamps[i].set(0,0,0,0);
   for(let j=0;j<4;j++)water.setColor4('bankLamp'+j,this.bankLamps[j]);
  }
 }
 setSupplyRoute(points){
  this.supplyLine?.dispose();this.supplyLine=null;
  if(!points||points.length<2)return;
  const B=this.B;
  this.supplyLine=B.MeshBuilder.CreateLines('household-supply-route',{points:points.map(p=>new B.Vector3(p.x*6,visualSurfaceElevation(p.x,p.y,this.state)+.42,p.y*6))},this.scene);
  this.supplyLine.isPickable=false;this.supplyLine.color=new B.Color3(.48,.96,.94);
 }
 roadLinePoints({a,b,id},clearance,curve){
  const ground=this.landscape?.roadGround,dx=(b.x-a.x)*6,dz=(b.y-a.y)*6;
  const control=curve(a,b,id),steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.30)),points=[];
  for(let i=0;i<=steps;i++){
   const p=footpathRibbonPoint(a,b,control,i/steps),x=p.x*6,z=p.y*6;
   const h=ground?ground.heightAt(x,z):visualSurfaceElevation(x/6,z/6,this.state);
   points.push(new this.B.Vector3(x,h+clearance,z));
  }
  return points;
 }
 updateRoadGuide(){
  const enabled=this.roadMode&&!this.photoMode,roads=this.state.roads||[];
  this.roadGuide?.setEnabled(enabled);
  if(!enabled)return;
  const revision=roadTopologyRevision(this.state),ground=this.landscape?.roadGround,curve=streetCurveLookup(this.state);
  if(this.roadGuideState===this.state&&this.roadGuideRoads===roads&&this.roadGuideCount===roads.length&&this.roadGuideRevision===revision&&this.roadGuideGround===ground&&this.guideCurveRevision===curve.revision)return;
  this.roadGuideState=this.state;this.roadGuideRoads=roads;this.roadGuideCount=roads.length;this.roadGuideRevision=revision;this.roadGuideGround=ground;this.guideCurveRevision=curve.revision;
  this.roadGuide?.dispose();this.roadGuide=null;
  if(!roads.length)return;
  const B=this.B;
  this.roadGuide=B.MeshBuilder.CreateLineSystem('road-editing-network',{lines:roads.map(r=>this.roadLinePoints(r,.18,curve))},this.scene);
  this.roadGuide.color=B.Color3.FromHexString('#e9d891');this.roadGuide.alpha=.55;this.roadGuide.isPickable=false;
 }
 updateSelection(){
  this.updateRoadGuide();
  this.supplyLine?.setEnabled(!this.photoMode);
  if(this.photoMode){this.reach.clear();this.reachNote.hidden=true;this.buildings.highlight([]);this.buildings.clearPreview();this.marker.setEnabled(false);for(const m of this.routeMarkers||[])m.setEnabled(false);return;}for(const m of this.routeMarkers||[])m.setEnabled(true);
  const B=this.B,p=previewFor(this.state,this.selection,this.hover,this.placementRotation||0),size=newFootprint(this.selection);this.marker.setEnabled(!!p||!!this.hover&&!!this.roadMode||!!this.keyboardHover&&!!this.hover);if(this.marker.isEnabled()){const at=p||this.hover,n=this.selection?size:1;this.marker.scaling.set(n,1,n);this.marker.position.set((at.x+(n-1)/2)*6,.10,(at.y+(n-1)/2)*6);this.marker.material.emissiveColor=B.Color3.FromHexString(p&&!p.allowed?'#e27857':'#dcdda0');this.marker.material.diffuseColor=this.marker.material.emissiveColor;if(p)this.canvas.title=p.allowed?'Нажми, чтобы заложить строительство':p.reason;}
  if(p)this.buildings.preview({type:this.selection,x:p.x,y:p.y,deposit:p.deposit,level:1,rotation:this.placementRotation||0,...(size>1?{footprint:size}:{})},this.state,{allowed:p.allowed});else this.buildings.clearPreview();
  const selected=this.selection&&this.hover?{type:this.selection,...this.hover,...(size>1?{footprint:size}:{})}:this.inspected&&this.state.buildings.find(b=>b.x===this.inspected.x&&b.y===this.inspected.y);
  this.buildings.highlight(this.selection&&selected?nearbySimilar(this.state,selected):[]);this.reachNote.textContent=this.reach.update(this.state,selected);this.reachNote.hidden=!this.reachNote.textContent;
  const ids=this.routeRoads,planned=this.plannedRoads||[],showRoute=ids?.size||this.selectedRoad||planned.length;
  const ground=showRoute?this.landscape?.roadGround:null,curve=showRoute?streetCurveLookup(this.state):null;
  const signature=[...(ids||[])].join('|')+'|'+(this.selectedRoad||'')+'|'+planned.map(r=>r.id).join('|');
  if(signature!==this.routeSignature||ground!==this.routeGround||curve?.revision!==this.routeCurveRevision){
   for(const m of this.routeMarkers||[])m.dispose();
   this.routeMarkers=[];
   if(showRoute)for(const r of [...this.state.roads||[],...planned]){
    if(!ids?.has(r.id)&&r.id!==this.selectedRoad&&!planned.includes(r))continue;
    const line=B.MeshBuilder.CreateLines('road-route',{points:this.roadLinePoints(r,.24,curve)},this.scene);
    line.color=B.Color3.FromHexString('#e9d891');line.isPickable=false;this.routeMarkers.push(line);
   }
   this.routeSignature=signature;this.routeGround=ground;this.routeCurveRevision=curve?.revision;
  }
 }
 measureWorldFrame(milliseconds){
  this.worldFrameCost=(this.worldFrameCost??milliseconds)*.85+milliseconds*.15;
 }
 get orbitUpdateInterval(){
  // Leave enough of a 33 ms frame budget for orbit-only draws. Bound the
  // interval so doors, jobs and footsteps continue to change during a drag.
  const cameraCost=this.orbitCost??16,worldCost=this.worldFrameCost??65;
  const available=Math.max(.15,1-cameraCost/(1000/32));
  if(this.fastOverview)return Math.min(215,Math.max(198,(worldCost-cameraCost)/available));
  return Math.min(165,Math.max(108,(worldCost-cameraCost)/available));
 }
 rememberOrbit(){
  const {alpha,beta,radius,target}=this.camera;
  this.presentedOrbit={alpha,beta,radius,x:target.x,y:target.y,z:target.z};
 }
 drawOrbitFrame(now,epoch,pending=false){
  const previous=this.presentedOrbit,camera=this.camera;
  if(!this.layersReady||!previous||!this.state||this.photoMode||this.state.citizens.length<450)return;
  // Pan and zoom need new shadow coverage and LODs. A pure orbit uses the
  // same world-space light projection while viewing the actual scene anew.
  if(previous.radius!==camera.radius||previous.x!==camera.target.x||previous.y!==camera.target.y||previous.z!==camera.target.z)return;
  const sameOrbit=previous.alpha===camera.alpha&&previous.beta===camera.beta;
  const start=performance.now();
  const changed=epoch!==undefined&&epoch===this.interpolationEpoch&&this.actors.interpolate?.(now,this.scene.frustumPlanes,pending&&this.fastOverview);
  if(sameOrbit&&!changed)return;
  this.refreshShadow=false;
  this.interpolating=sameOrbit;
  try{this.scene.render(true,true);}finally{this.interpolating=false;}
  const cost=performance.now()-start;
  this.orbitCost=(this.orbitCost??cost)*.85+cost*.15;
  this.rememberOrbit();
  this.recordFrame(now,start,this.state,false);
  return true;
 }
 recordFrame(now,start,state,paused){
  this.samples.push(performance.now()-start);this.frameCount++;if(!this.windowStart)this.windowStart=now;if(now-this.windowStart>=2000){this.samples.sort((a,b)=>a-b);this.metrics.textContent=`${Math.round(this.frameCount*1000/(now-this.windowStart))} FPS · CPU p95 ${(this.samples[Math.floor(this.samples.length*.95)]||0).toFixed(1)} мс`;this.metrics.dataset.simTime=state.simTime.toFixed(2);this.metrics.dataset.citizens=state.citizens.length;this.metrics.dataset.buildings=state.buildings.length;this.metrics.dataset.paused=String(paused);this.samples=[];this.frameCount=0;this.windowStart=now;}
 }
 draw(state,selection,now,options={}){
  if(!this.layersReady)return;
  this.viewSpeed=options.speed??1;
  const start=performance.now();
  return withTerrainElevationIndex(state,()=>{
   if(state!==this.state)this.landGift?.dispose();
   const changedState=state!==this.state,dt=this.lastTime===null?0:Math.max(0,Math.min(.25,(now-this.lastTime)/1000)),simDelta=this.lastSim===null?0:state.simTime-this.lastSim;this.lastTime=now;this.lastSim=state.simTime;this.state=state;this.selection=selection;if(changedState)this.resize();if(changedState&&foundingCameraTarget(state))this.home();
   const paused=options.paused??simDelta<=0,shadowMap=this.shadow.getShadowMap();
   // Reuse the matching light projection and shadow map between full city
   // updates. Moving the target or zooming invalidates the projection.
   const interval=cityShadowInterval(state.citizens.length,this.camera.radius,options.speed),largeCityView=interval>0;
   this.fastOverview=state.citizens.length>=750&&options.speed>=4&&this.camera.radius>=45&&!this.photoMode&&!paused&&!selection&&!this.inspected;
   this.scene.metadata??={};
   this.scene.metadata.fastOverview=this.fastOverview;
   // The HUD and overlays keep their CSS resolution. Restore the selected
   // render scale on inspection, at normal speed and for photography.
   const pixelRatio=this.fastOverview?Math.max(.75,Math.min(1,900/this.w)):Math.min(globalThis.devicePixelRatio||1,this.quality==='low'?1:1.5);
   if(this.engine.getHardwareScalingLevel()!==1/pixelRatio)this.engine.setHardwareScalingLevel(1/pixelRatio);
   const overviewCadence=(this.mapOverview||largeCityView)&&!this.photoMode&&this.scene.shadowsEnabled&&state.citizens.length>=300&&!cityFuneral(state)&&!state.festival&&!state.miracleCelebration;
   this.refreshShadow=this.renderOverviewShadow?.(state,this.lightMode,this.camera,overviewCadence,paused,dt,largeCityView ? .25 : undefined,interval)??true;
   if(shadowMap.refreshRate!==0)shadowMap.refreshRate=0;
   if(this.refreshShadow)shadowMap.resetRefreshCounter();
   const weather=weatherAt(state);
   const interpolationTime=options.interpolationEpoch!==undefined&&options.interpolationEpoch===this.interpolationEpoch?now:undefined;
   this.interpolationEpoch=options.interpolationEpoch;
   this.buildings.sync(state);this.landscape.update(state,state.simTime,selection);this.actors.update(state,dt,{paused,interpolationTime,speed:options.speed??1,camera:this.camera,viewportHeight:this.engine.getRenderHeight(),weather:weather.type,rainReaction:options.rainReaction,blessingApproach:options.blessingApproach,focusAnimalId:this.inspected?.animalId,focusId:this.focusCitizenId??this.inspected?.citizenId});this.relicScene?.update(state);this.sacredEffects?.update(state,dt,{paused});this.updateLight(state,this.refreshShadow,weather);this.updateSelection();this.updateEffects(state,state.event?dt:paused?0:dt);this.miracleGarden?.update(0,{paused,celebration:miracleCelebrationView(state)});
   if(this.refreshShadow)shadowMap.renderList=[...this.buildings.meshes,...(this.actors.shadowMeshes?.()||this.actors.meshes),...this.landscape.meshes.filter(m=>/palm/.test(m.name))].filter(m=>!m.isDisposed()&&m.isEnabled());
   this.scene.render();
   this.rememberOrbit();this.recordFrame(now,start,state,paused);
  });
 }
 dispose(){this.valleyLife?.dispose();this.landGift?.dispose();this.disposed=true;this.detailQueue?.dispose();this.assetProgress?.dispose();this.unbindMap?.();this.observer?.disconnect();for(const [name,fn]of this.inputHandlers||[])this.canvas.removeEventListener(name,fn);this.controls?.remove();this.metrics?.remove();this.reachNote?.remove();this.reach?.dispose();this.buildings?.dispose();this.actors?.dispose();this.landscape?.dispose();this.miracleGarden?.dispose();this.relicScene?.dispose();this.sacredEffects?.dispose();this.houseLights?.dispose();this.skyHorizon?.dispose();this.scene?.dispose();this.engine?.dispose();}
}
