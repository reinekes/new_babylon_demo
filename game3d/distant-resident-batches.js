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
  write(clothing,person.id,localX,y,localZ,cos,sin,scale);write(body,person.id,localX,y,localZ,cos,sin,scale);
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
   if(b.dirty||b.previous!==b.count)m.getBoundingInfo().reConstruct(b.min,b.max,m.getWorldMatrix());
   m.doNotSyncBoundingInfo=true;
   b.previous=b.count;
  }
 }
 return {prepare,add,flush,shadowMeshes:()=>Array.from(batches.values()).filter(b=>b.part==='robe'&&b.count).map(b=>b.mesh),dispose(){for(const b of batches.values())b.mesh.dispose();batches.clear();}};
}
