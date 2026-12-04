import {animalLodIndices} from './animal-lod-indices.js';
import {MODEL_VERSIONS} from './model-versions.js';

const records=new WeakMap(),scenes=new WeakMap();
function cityScene(scene){
 let view=scenes.get(scene);
 if(!view){view={groups:new Set(),distance:Infinity,focus:null};scenes.set(scene,view);}
 return view;
}
function threshold(view,group){
 const distance=view.focus!=null&&view.focus===group.root.metadata?.animalId?Infinity:view.distance*group.height;
 for(const level of group.levels)level.distanceOrScreenCoverage=distance;
}
export function cameraAnimalGeometry(scene,state,camera,viewportHeight,focus){
 const view=cityScene(scene);
 const distance=state.citizens?.length>=450&&viewportHeight>0&&camera?.fov>0&&camera.mode!==1
  ?viewportHeight/(2*Math.tan(camera.fov/2)*32):Infinity;
 if(view.distance===distance&&view.focus===focus)return;
 view.distance=distance;view.focus=focus;
 for(const group of view.groups)threshold(view,group);
}

function reducedGeometry(source,spec){
 let geometry=records.get(source);
 if(geometry&&!geometry.isDisposed())return geometry;
 const bytes=atob(spec[2]),indices=new Uint16Array(bytes.length/2);
 for(let i=0;i<indices.length;i++)indices[i]=bytes.charCodeAt(2*i)|(bytes.charCodeAt(2*i+1)<<8);
 geometry=source.copy(source.id+'-distant-animal');
 geometry.setIndices(indices);
 records.set(source,geometry);
 return geometry;
}

// Babylon renders the chosen LOD with the original mesh's world matrix.
// The pickable full mesh, skeleton, material and selection ID remain in place.
export function attachAnimalGeometry(source,file,root,meshes,height){
 const spec=animalLodIndices[file?.replace(/\.glb$/,'')];
 if(!spec||MODEL_VERSIONS[file]!==spec.hash)return;
 const originals=new Map();
 for(const mesh of source.meshes){
  const indices=spec.meshes[mesh.name];
  if(indices&&mesh.geometry&&mesh.subMeshes.length===1&&mesh.getTotalVertices()===indices[0]&&mesh.getTotalIndices()===indices[1])originals.set(mesh.geometry,indices);
 }
 const view=cityScene(root.getScene()),group={root,height,levels:[]};
 for(const mesh of meshes){
  const indices=originals.get(mesh.geometry);
  if(!indices||mesh.isAnInstance||mesh.getLODLevels().length)continue;
  const reduced=reducedGeometry(mesh.geometry,indices);
  const low=mesh.clone(mesh.name+'-distant',null,true,false);
  low.parent=null;low.isPickable=false;
  low.releaseSubMeshes();reduced.applyToMesh(low);
  mesh.addLODLevel(Infinity,low);
  group.levels.push(mesh.getLODLevels()[0]);
  mesh.onDisposeObservable.addOnce(()=>{
   mesh.removeLODLevel(low);
   if(!low.isDisposed())low.dispose(false,false);
  });
 }
 if(!group.levels.length)return;
 view.groups.add(group);threshold(view,group);
 root.onDisposeObservable.addOnce(()=>view.groups.delete(group));
}
