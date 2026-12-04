import {palmLodIndices,palmLodSourceHash} from './palm-lod-indices.js';
import {MODEL_VERSIONS} from './model-versions.js';

const reducedByGeometry=new WeakMap();

// Merging an imported mesh may reverse triangle winding under the glTF
// coordinate conversion. Keep the final batch's exact winding and material.
function reduction(source){
 const data=palmLodIndices[source.material?.name];
 if(!data||MODEL_VERSIONS['valley-date-palm.glb']!==palmLodSourceHash||
    source.getTotalVertices()!==data.vertices||source.getTotalIndices()!==data.count)return null;
 if(reducedByGeometry.has(source.geometry))return reducedByGeometry.get(source.geometry);
 const actual=source.getIndices();
 const order=[[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]].find(triple=>
  data.first.every((_,i)=>actual[i]===data.first[i-i%3+triple[i%3]]));
 if(!order)return null;
 const encoded=atob(data.bytes),indices=new Uint16Array(encoded.length/2);
 for(let i=0;i<indices.length;i+=3){
  for(let n=0;n<3;n++){
   const j=2*(i+order[n]);
   indices[i+n]=encoded.charCodeAt(j)|(encoded.charCodeAt(j+1)<<8);
  }
 }
 const result={indices,error:data.error};reducedByGeometry.set(source.geometry,result);return result;
}

// Split a material into at most two draws. Both groups use the same poses,
// lights and wind, full group bounds, and the original high-resolution artwork.
export function createPalmDetailSplit(B,scene,meshes,source,full,parts,fullMatrices){
 const reduced=reduction(source);if(!reduced)return null;
 const low=full.clone(full.name+'-distant',null,true);
 low.makeGeometryUnique();low.setIndices(reduced.indices,source.getTotalVertices());
 low.isPickable=false;low.receiveShadows=full.receiveShadows;low.overrideMaterialSideOrientation=full.overrideMaterialSideOrientation;
 const lowMatrices=new Float32Array(fullMatrices.length),membership=new Uint8Array(parts.length);
 low.thinInstanceSetBuffer('matrix',lowMatrices,16,false);
 const bounds=full.getBoundingInfo().boundingBox;
 low.setBoundingInfo(new B.BoundingInfo(bounds.minimum.clone(),bounds.maximum.clone()));
 low.doNotSyncBoundingInfo=true;low.freezeWorldMatrix();
 low.metadata={palmBatch:{...full.metadata.palmBatch,parts:[],distant:true}};
 low.thinInstanceCount=0;low.setEnabled(false);meshes.push(low);
 function update(camera,windChanged){
  const perspective=camera?.mode===B.ArcRotateCamera.PERSPECTIVE_CAMERA&&camera.fovMode===B.ArcRotateCamera.FOVMODE_VERTICAL_FIXED;
  const view=perspective?camera.getViewMatrix().m:null;
  const pixels=view?scene.getEngine().getRenderHeight()/(2*Math.tan(camera.fov/2)):0;
  let changed=false,farCount=0;
  for(let i=0;i<parts.length;i++){
   const pose=parts[i].pose,p=pose.position,scale=pose.scale.x;
   // The imported palm, including the crown, fits inside an eight-unit
   // sphere about its foot for all yaw and wind rotations.
   const depth=view?Math.abs(p.x*view[2]+p.y*view[6]+p.z*view[10]+view[14])-8*scale:0;
   const distant=Number(depth>25&&reduced.error*scale*pixels<depth*(membership[i] ? .70 : .45));
   farCount+=distant;
   if(distant!==membership[i]){membership[i]=distant;changed=true;}
  }
  if(!changed&&!windChanged)return;
  const fullIds=full.metadata.palmBatch.parts,lowIds=low.metadata.palmBatch.parts;
  if(changed){full.thinInstanceCount=parts.length-farCount;low.thinInstanceCount=farCount;}
  let hi=0,lo=0;
  for(let i=0;i<parts.length;i++){
   const {part,pose}=parts[i];
   if(membership[i]){if(changed)lowIds[lo]=part.uniqueId;low.thinInstanceSetMatrixAt(lo++,pose.matrix,false);}
   else{if(changed)fullIds[hi]=part.uniqueId;full.thinInstanceSetMatrixAt(hi++,pose.matrix,false);}
  }
  if(changed){
   fullIds.length=hi;lowIds.length=lo;
   full.setEnabled(hi>0);low.setEnabled(lo>0);
  }
  if(hi)full.thinInstanceBufferUpdated('matrix');
  if(lo)low.thinInstanceBufferUpdated('matrix');
 }
 function dispose(){const i=meshes.indexOf(low);if(i>=0)meshes.splice(i,1);low.dispose(false,false);}
 return {update,dispose};
}
