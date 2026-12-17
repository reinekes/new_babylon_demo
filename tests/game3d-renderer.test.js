import test from 'node:test';
import assert from 'node:assert/strict';
import {worldCell,pickedEntity,roadNear,previewFor,createGameRenderer,GameRenderer3D,prepareCitySky} from '../game3d/renderer.js';
import {createGame} from '../engine.js';
import {createRoadGround} from '../district3d/road-ground.js';
import {alluvialTerrainGeometry} from '../district3d/terrain.js';
test('3D world picking agrees with logical tile centers and rejects map exterior',()=>{
 for(let y=0;y<32;y++)for(let x=0;x<40;x++)assert.deepEqual(worldCell({x:x*6,z:y*6}),{x,y});
 assert.equal(worldCell({x:-4,z:0}),null);assert.equal(worldCell({x:240,z:0}),null);assert.equal(worldCell({x:NaN,z:2}),null);
});
test('picking retrieves actual citizen ID through mesh parents and selects only nearby roads',()=>{
 const root={metadata:{citizenId:17}},child={parent:root};assert.deepEqual(pickedEntity(child),{citizenId:17});
 const road={id:'a',a:{x:3,y:4},b:{x:4,y:4}},state={roads:[road]};assert.equal(roadNear(state,{x:3.4,y:4.1}),road);assert.equal(roadNear(state,{x:8,y:8}),null);
});
test('the road editing guide and selected route stay above the rendered hill and refresh when the ground changes',async()=>{
 const {GameRenderer3D}=await import('../game3d/renderer.js');
 const road={id:'crest',a:{x:29.5,y:15.5},b:{x:29.5,y:16.5}};
 const state={buildings:[{type:'watchHouse',x:29,y:18}],roads:[road],world:{generationVersion:2,width:64,height:64,seed:137,lakes:[],river:{axis:'y',offset:15.757,slope:-.167,amplitude:.751,frequency:.239,phase:.884}}};
 const terrain=createRoadGround(alluvialTerrainGeometry(state)),guides=[],selections=[];
 const mesh=()=>({dispose(){},setEnabled(){}});
 const r=Object.assign(Object.create(GameRenderer3D.prototype),{
  state,selectedRoad:'crest',roadMode:true,landscape:{roadGround:terrain},
  B:{Vector3:class {constructor(x,y,z){Object.assign(this,{x,y,z});}},Color3:{FromHexString:v=>v},MeshBuilder:{
   CreateLineSystem(_,options){guides.push(options.lines[0]);return mesh();},
   CreateLines(_,options){selections.push(options.points);return mesh();}
  }},
  marker:{setEnabled(){},isEnabled:()=>false},buildings:{highlight(){},clearPreview(){}},reach:{update:()=>''},reachNote:{}
 });
 r.updateSelection();r.updateSelection();
 assert.equal(guides.length,1);assert.equal(selections.length,1);
 for(const line of [guides[0],selections[0]]){
  for(let j=1;j<line.length;j++)for(let t=0;t<=1;t+=.05){
   const a=line[j-1],b=line[j],at=k=>a[k]+t*(b[k]-a[k]);
   assert.ok(at('y')-terrain.heightAt(at('x'),at('z'))>.10,'a visible line over the crest');
  }
 }
 r.landscape.roadGround={heightAt:()=>2};r.updateSelection();
 assert.equal(guides.length,2);assert.equal(selections.length,2);
 assert.ok(guides[1].every(p=>p.y>2));assert.ok(selections[1].every(p=>p.y>2));
});
test('building preview reports actual placement rules and never modifies state',()=>{
 const s=createGame({start:'established'}),before=JSON.stringify(s),at=s.buildings[0];const p=previewFor(s,'house',{x:at.x,y:at.y});assert.equal(p.allowed,false);
 assert.equal(previewFor(s,null,{x:8,y:8}),null);assert.equal(JSON.stringify(s),before);
});
test('unavailable WebGL chooses working Canvas renderer before acquiring any graphics context',async()=>{
 const fake={};let constructed=0;const r=await createGameRenderer(fake,()=>{},{BABYLON:null,legacyFactory:(canvas)=>{constructed++;assert.equal(canvas,fake);return {mode:'2d'};}});assert.equal(r.mode,'2d');assert.equal(constructed,1);
});
test('zoom buttons retain native camera zoom direction after wheel or focus',async()=>{
 const {GameRenderer3D}=await import('../game3d/renderer.js');const r=Object.create(GameRenderer3D.prototype);r.camera={radius:30};assert.equal(r.zoom,104/30);r.zoomBy(.2);assert.ok(r.camera.radius<30);const near=r.camera.radius;r.zoomBy(-.2);assert.ok(r.camera.radius>near);r.camera.radius=9;r.zoomBy(.2);assert.equal(r.camera.radius,8);
});
test('orbit buttons move horizontal and vertical view without changing target, zoom or city state',async()=>{
 const {GameRenderer3D}=await import('../game3d/renderer.js');const r=Object.create(GameRenderer3D.prototype),state={people:[{id:81,name:'Амал'}]},before=JSON.stringify(state);r.state=state;r.camera={alpha:1,beta:1,radius:50,target:{x:23,y:0,z:42},lowerBetaLimit:.18,upperBetaLimit:1.48};
 r.orbitBy?.(.5,-.3);assert.equal(r.camera.alpha,1.5);assert.equal(r.camera.beta,.7);assert.deepEqual(r.camera.target,{x:23,y:0,z:42});assert.equal(r.camera.radius,50);
 r.orbitBy?.(0,10);assert.equal(r.camera.beta,1.48);r.orbitBy?.(0,-10);assert.equal(r.camera.beta,.18);assert.equal(JSON.stringify(state),before);
});
test('new monument selection reserves and previews all nine gate cells, centred on the actual footprint',async()=>{
 const {GameRenderer3D}=await import('../game3d/renderer.js'),r=Object.create(GameRenderer3D.prototype),s=createGame({start:'established'}),before=JSON.stringify(s),shown={};let enabled=false;
 Object.assign(r,{state:s,selection:'ishtarGate',hover:{x:2,y:2},B:{Color3:{FromHexString:v=>v}},canvas:{},marker:{material:{},setEnabled:v=>enabled=v,isEnabled:()=>enabled,scaling:{set:(...v)=>shown.scale=v},position:{set:(...v)=>shown.position=v}},buildings:{preview:b=>shown.preview=b,clearPreview(){},highlight(){}},reach:{update:()=>''},reachNote:{},routeSignature:'||'});
 r.updateSelection();assert.deepEqual(shown.scale,[3,1,3]);assert.deepEqual(shown.position,[18,.1,18]);assert.equal(shown.preview.footprint,3);assert.equal(JSON.stringify(s),before);
});

test('road picking uses the street visible around a stone, including subcell pointer coordinates',async()=>{
 const {streetCurveLookup,footpathRibbonPoint}=await import('../footpaths.js');
 const a={x:9.5,y:9.5},b={x:10.5,y:10.5},road={id:'main',a,b},c={x:9.5,y:10.5};
 const town={buildings:[],world:{seed:73129,lakes:[],deposits:[{kind:'stone',x:10,y:10}]}};
 const lookup=streetCurveLookup(town),middle=footpathRibbonPoint(a,b,lookup(a,b,road.id),.5);
 const side=Math.sign(middle.x-10);
 const neighbour={id:'beside',a:side>0?{x:10.5,y:9.5}:c,b:side>0?b:a};
 town.roads=[neighbour,road];
 assert.ok(Math.hypot(middle.x-10,middle.y-10)>.5);
 assert.equal(roadNear(town,{x:Math.round(middle.x),y:Math.round(middle.y),roadPoint:middle}),road);
});

test('an intermediate orbit redraw uses the current world only for a new view',()=>{
 const r=Object.create(GameRenderer3D.prototype),draws=[];
 Object.assign(r,{camera:{alpha:0,beta:1,radius:55,target:{x:4,y:0,z:8}},layersReady:true,
  state:{citizens:Array(500)},scene:{render(...args){draws.push(args);}},recordFrame(){}});
 r.rememberOrbit();
 assert.equal(r.drawOrbitFrame(0),undefined);
 r.camera.alpha+=.1;
 assert.equal(r.drawOrbitFrame(20),true);
 assert.deepEqual(draws,[[true,true]]);
 assert.equal(r.drawOrbitFrame(35),undefined);
 r.camera.target.z++;
 assert.equal(r.drawOrbitFrame(50),undefined);
 r.rememberOrbit();r.camera.radius--;r.camera.beta+=.1;
 assert.equal(r.drawOrbitFrame(65),undefined);
 assert.equal(draws.length,1);
});

test('city sky keeps the prefiltered HDR settings and binds only a ready cube',()=>{
 for(const cached of [false,true]){
  const scene={};let finish,cube;
  const B={HDRCubeTexture:class{
   constructor(path,target,...options){
    cube=this;this.path=path;this.target=target;this.options=options;
    this.onLoadObservable={addOnce:fn=>{finish=fn;}};
   }
   isReady(){return cached;}
  }};
  prepareCitySky(B,scene);
  assert.equal(cube.path,'assets/art-courtyard/textures/kiara_1_dawn_1k.hdr');
  assert.equal(cube.target,scene);assert.deepEqual(cube.options,[128,false,true,false,true]);
  if(!cached){assert.equal(scene.environmentTexture,undefined);finish();}
  assert.equal(scene.environmentTexture,cube);
 }
});
test('late HDR responses cannot change a disposed city or prevent offline play',t=>{
 const scene={};let finish;
 prepareCitySky({HDRCubeTexture:class{
  isReady(){return false;}
  onLoadObservable={addOnce:fn=>{finish=fn;}};
 }},scene);
 scene.isDisposed=true;finish();
 assert.equal(scene.environmentTexture,undefined);
 t.mock.method(console,'warn',()=>{});
 assert.doesNotThrow(()=>prepareCitySky({HDRCubeTexture:class{constructor(){throw Error('offline');}}},{}));
 assert.equal(console.warn.mock.callCount(),1);
});
