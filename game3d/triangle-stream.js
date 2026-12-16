// Stream opaque and translucent triangles in separate batches so water spray
// can blend while the animals and plants still write depth.
export function triangleStream(B,scene,transparent,capacity=transparent?18000:33000,name='miracle-landscape-'){
 const pos=new Float32Array(capacity*3),colors=new Float32Array(capacity*4);
 const mesh=new B.Mesh(name+(transparent?'air':'solid'),scene);
 const mat=new B.StandardMaterial(mesh.name,scene);
 mat.disableLighting=true;mat.emissiveColor=B.Color3.White();mat.backFaceCulling=false;
 mesh.material=mat;mesh.isPickable=false;mesh.alwaysSelectAsActiveMesh=true;mesh.hasVertexAlpha=transparent;
 mesh.alphaIndex=transparent?200:100;
 mesh.setVerticesData('position',pos,true);mesh.setVerticesData('color',colors,true);
 mesh.setIndices(Uint16Array.from({length:capacity},(_,i)=>i));
 let n=0;
 function vertex(p,color,shade,alpha){
  const k=n*3,j=n*4;n++;
  pos[k]=p[0];pos[k+1]=p[1];pos[k+2]=p[2];
  colors[j]=(color>>16)*shade/255;colors[j+1]=(color>>8&255)*shade/255;
  colors[j+2]=(color&255)*shade/255;colors[j+3]=alpha;
 }
 return {mesh,mat,tri(a,b,c,color,shade=1,alpha=1){
  vertex(a,color,shade,alpha);vertex(b,color,shade,alpha);vertex(c,color,shade,alpha);
 },fan(a,b,c,color,alpha){vertex(a,color,1,alpha);vertex(b,color,1,0);vertex(c,color,1,0);},flush(){
  if(n>capacity)throw Error('Dynamic geometry exceeds batch');
  mesh.setEnabled(n>0);
  if(n){
   mesh.updateVerticesData('position',pos);mesh.updateVerticesData('color',colors);
   const part=mesh.subMeshes[0];
   part.indexCount=n;
   if(!part.getBoundingInfo())part.refreshBoundingInfo();
  }
  n=0;
 },dispose(){mesh.dispose();mat.dispose();}};
}
