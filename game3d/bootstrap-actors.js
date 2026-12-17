import {visibleCitizens} from '../workforce.js';
import {surfaceElevation} from '../district3d/terrain.js';
import {WATER_HEIGHT} from './water.js';
// Recognizable low-cost silhouettes keep all person IDs selectable until the rig arrives.
export function createBootstrapActors(B,scene,floorHeight=(x,y,ground)=>ground){
 const meshes=[],actors=new Map(),cloth=new B.StandardMaterial('quick-linen',scene),skin=new B.StandardMaterial('quick-skin',scene);cloth.diffuseColor=B.Color3.FromHexString('#cdbf9e');skin.diffuseColor=B.Color3.FromHexString('#99623f');let disposed=false;
 // Share the two immutable geometries while retaining a separate pick target per citizen.
 const sources=new Map();
 function part(kind){
  let source=sources.get(kind);
  if(!source){
   source=kind==='robe'
    ?B.MeshBuilder.CreateCylinder('quick-robe-source',{height:.96,diameterTop:.35,diameterBottom:.56,tessellation:7},scene)
    :B.MeshBuilder.CreateSphere('quick-head-source',{diameter:.30,segments:6},scene);
   source.material=kind==='robe'?cloth:skin;
   source.isVisible=false;source.isPickable=false;
   sources.set(kind,source);
  }
  return source.createInstance('quick-'+kind);
 }
 function remove(a){for(const m of a.root.getChildMeshes()){const i=meshes.indexOf(m);if(i>=0)meshes.splice(i,1);}a.root.dispose();}
 function update(s){if(disposed)return;const seen=new Set();for(const c of visibleCitizens(s)){seen.add(c.id);let a=actors.get(c.id);if(!a){const root=new B.TransformNode(`quick-citizen-${c.id}`,scene),body=part('robe'),head=part('head');body.position.y=.70;head.position.y=1.37;for(const m of[body,head]){m.parent=root;m.metadata={citizenId:c.id,bootstrap:true};m.isPickable=true;meshes.push(m);}root.scaling.setAll(c.age<16?.62:1);a={root};actors.set(c.id,a);}a.root.scaling.setAll(c.age<16?.62:1);a.root.position.set(c.x*6,c.swimming?WATER_HEIGHT-.48:floorHeight(c.x,c.y,surfaceElevation(c.x,c.y,s)),c.y*6);a.root.rotation.x=c.swimming?1.12:0;a.root.metadata={...a.root.metadata,swimming:!!c.swimming};}for(const[id,a]of actors)if(!seen.has(id)){remove(a);actors.delete(id);}}
 return {meshes,update,rootFor(s){return actors.get(s?.citizenId)?.root;},dispose(){if(disposed)return;disposed=true;for(const a of actors.values())a.root.dispose();actors.clear();meshes.length=0;for(const m of sources.values())m.dispose();sources.clear();cloth.dispose();skin.dispose();}};
}
