// The same robe and skin as the individually instanced version. A spatial block
// bounds culling and ray picking without changing a resident's own world coordinates.
const blockWidth=96;

export function createResidentBatches(B,source){
 const batches=new Map(),initialCapacity=16;
 function batchFor(part,color,col,row){
  const key=part+color+':'+col+','+row;
  let batch=batches.get(key);
  if(batch)return batch;
  const mesh=source(part,color).clone('distant-block-'+key,null,true);
  mesh.makeGeometryUnique();
  mesh.position.set(col*blockWidth,0,row*blockWidth);
  mesh.isVisible=true;mesh.isPickable=true;mesh.receiveShadows=true;
  mesh.thinInstanceEnablePicking=true;
  mesh.freezeWorldMatrix();
  const ids=[];mesh.metadata={distantResident:part,thinResidentIds:ids};
  batch={mesh,part,ids,matrices:new Float32Array(initialCapacity*16),capacity:initialCapacity,count:0,previous:0,resize:true,dirty:false,min:B.Vector3.Zero(),max:B.Vector3.Zero()};
  batches.set(key,batch);return batch;
 }
 // Allocate only geometry. No picking IDs, motion history or shadows until flush.
 function reserve(robe,skin,x,z){
  const col=Math.floor(x/blockWidth),row=Math.floor(z/blockWidth);
  for(const batch of [batchFor('robe',robe,col,row),batchFor('skin',skin,col,row)]){
   if(!batch.previous&&batch.mesh.isEnabled())batch.mesh.setEnabled(false);
  }
 }
 function prepare(){for(const b of batches.values()){b.count=0;b.dirty=false;}}
 function write(batch,id,x,y,z,cos,sin,scale){
  const index=batch.count++,offset=16*index;
  if(index===batch.capacity){
   batch.capacity*=2;const next=new Float32Array(batch.capacity*16);
   next.set(batch.matrices);batch.matrices=next;batch.resize=true;
  }
  batch.ids[index]=id;
  const radius=.5*Math.max(scale.x,scale.z),top=y+2*scale.y;
  if(index===0){batch.min.set(x-radius,y,z-radius);batch.max.set(x+radius,top,z+radius);}
  else{
   batch.min.minimizeInPlaceFromFloats(x-radius,y,z-radius);
   batch.max.maximizeInPlaceFromFloats(x+radius,top,z+radius);
  }
  const data=batch.matrices;
  // Babylon composes positive yaw around the vertical axis using column-major storage.
  const xx=Math.fround(scale.x*cos),xz=Math.fround(-scale.x*sin),zx=Math.fround(scale.z*sin),zz=Math.fround(scale.z*cos);
  const sx=Math.fround(x),sy=Math.fround(y),sz=Math.fround(z),yy=Math.fround(scale.y);
  if(data[offset]===xx&&data[offset+2]===xz&&data[offset+5]===yy&&data[offset+8]===zx&&data[offset+10]===zz&&data[offset+12]===sx&&data[offset+13]===sy&&data[offset+14]===sz&&data[offset+15]===1)return;
  data[offset]=xx;data[offset+2]=xz;data[offset+5]=yy;data[offset+8]=zx;data[offset+10]=zz;
  data[offset+12]=sx;data[offset+13]=sy;data[offset+14]=sz;data[offset+15]=1;batch.dirty=true;
 }
 function add(person){
  const {root,robe,skin}=person,{x,y,z}=root.position,scale=root.scaling;
  const col=Math.floor(x/blockWidth),row=Math.floor(z/blockWidth),localX=x-col*blockWidth,localZ=z-row*blockWidth;
  const cos=Math.cos(person.yaw),sin=Math.sin(person.yaw);
  const clothing=batchFor('robe',robe,col,row),body=batchFor('skin',skin,col,row);
  if(person.segment){
   const slots=person.slots??=[{},{}];
   slots[0].batch=clothing;slots[0].index=clothing.count;
   slots[1].batch=body;slots[1].index=body.count;
  }
  write(clothing,person.id,localX,y,localZ,cos,sin,scale);write(body,person.id,localX,y,localZ,cos,sin,scale);
  if(person.segment){
   const q=person.confirmed,r=.5*Math.max(scale.x,scale.z);
   for(const batch of [clothing,body]){
    const xx=q.x-batch.mesh.position.x,zz=q.z-batch.mesh.position.z;
    batch.min.minimizeInPlaceFromFloats(xx-r,q.y,zz-r);batch.max.maximizeInPlaceFromFloats(xx+r,q.y+2*scale.y,zz+r);
    // An early confirmation can add a short turn before the latest endpoint.
    if(person.segment.lead){
     const x=person.segment.x-batch.mesh.position.x,z=person.segment.z-batch.mesh.position.z,y=person.segment.y;
     batch.min.minimizeInPlaceFromFloats(x-r,y,z-r);batch.max.maximizeInPlaceFromFloats(x+r,y+2*scale.y,z+r);
    }
    batch.motionBounds=true;
   }
  }
 }
 const changed=new Set();
 function move(person){
  const {x,y,z}=person.root.position;
  for(const {batch,index} of person.slots){
   const offset=index*16+12;
   batch.matrices[offset]=x-batch.mesh.position.x;batch.matrices[offset+1]=y;batch.matrices[offset+2]=z-batch.mesh.position.z;
   batch.first=Math.min(batch.first??index,index);batch.last=Math.max(batch.last??index,index);changed.add(batch);
  }
 }
 function uploadMotion(){
  for(const b of changed){
   b.mesh.thinInstancePartialBufferUpdate('matrix',b.last-b.first+1,b.first);
   b.first=b.last=undefined;
  }
  changed.clear();
 }
 function flush(){
  for(const b of batches.values()){
   const m=b.mesh;
   if(!b.count){if(b.previous){m.setEnabled(false);m.thinInstanceCount=0;b.ids.length=0;}b.previous=0;continue;}
   if(!b.previous)m.setEnabled(true);
   // Populate the entire buffer, then limit both rendering and picking to active slots.
   if(b.resize){m.thinInstanceSetBuffer('matrix',b.matrices,16,false);b.resize=false;}
   m.thinInstanceCount=b.count;b.ids.length=b.count;
   if(b.dirty)m.thinInstanceBufferUpdated('matrix');
   if(b.dirty||b.motionBounds||b.previous!==b.count)m.getBoundingInfo().reConstruct(b.min,b.max,m.getWorldMatrix());
   m.doNotSyncBoundingInfo=true;
   b.previous=b.count;b.motionBounds=false;
  }
 }
 return {reserve,prepare,add,flush,move,uploadMotion,shadowMeshes:()=>Array.from(batches.values()).filter(b=>b.part==='robe'&&b.count).map(b=>b.mesh),dispose(){for(const b of batches.values())b.mesh.dispose();batches.clear();}};
}
