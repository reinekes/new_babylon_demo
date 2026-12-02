// Trail segments have independent vertices. Reuse their world-space attributes
// and normals when neighbouring wear changes, retaining one draw in path order.
export function createFootpathBatch(B){
 const prepared=new WeakMap();
 function prepare(part,reverse){
  let copies=prepared.get(part);
  if(!copies){copies=[];prepared.set(part,copies);}
  const slot=Number(reverse);
  if(copies[slot])return copies[slot];
  const positions=part.positions.slice(),indices=part.indices.slice();
  for(let i=0;i<positions.length;i+=3){positions[i]+=part.origin.x;positions[i+2]+=part.origin.z;}
  if(reverse)for(let i=0;i<indices.length;i+=3)[indices[i+1],indices[i+2]]=[indices[i+2],indices[i+1]];
  const normals=[];
  B.VertexData.ComputeNormals(positions,indices,normals);
  const data={positions:new Float32Array(positions),normals:new Float32Array(normals),indices:new Uint32Array(indices),
   colors:new Float32Array(part.colors),uvs:new Float32Array(part.uvs),firstVertical:normals.find((n,i)=>i%3===1&&Math.abs(n)>.01)};
  copies[slot]=data;
  return data;
 }
 return function merge(parts){
  let vertices=0,indexCount=0,firstVertical;
  for(const part of parts){
   vertices+=part.positions.length/3;indexCount+=part.indices.length;
   if(firstVertical===undefined&&part.indices.length)firstVertical=prepare(part,false).firstVertical;
  }
  if(!indexCount)return null;
  const data=new B.VertexData();
  data.positions=new Float32Array(vertices*3);data.normals=new Float32Array(vertices*3);
  data.colors=new Float32Array(vertices*4);data.uvs=new Float32Array(vertices*2);
  data.indices=vertices>65536?new Uint32Array(indexCount):new Uint16Array(indexCount);
  let vertex=0,index=0;
  for(const part of parts){
   const cached=prepare(part,firstVertical<0);
   data.positions.set(cached.positions,vertex*3);data.normals.set(cached.normals,vertex*3);
   data.colors.set(cached.colors,vertex*4);data.uvs.set(cached.uvs,vertex*2);
   for(const local of cached.indices)data.indices[index++]=vertex+local;
   vertex+=cached.positions.length/3;
  }
  return data;
 };
}
