import {createConfirmedMotion} from './confirmed-resident-motion.js';
import {createResidentBatches} from './distant-resident-batches.js';

// A far resident still has an individual world transform and pickable ID. Each
// robe or skin colour uses one shared mesh, so the whole group draws as instances.
export function useDistantResident(pixels,alreadyDistant,important,planes=null,x=0,y=0,z=0,crowd=false){
 if(important)return false;
 if(pixels<(crowd?(alreadyDistant?42:36):(alreadyDistant?4:3)))return true;
 // Fully detailed bodies are restored well before their silhouettes enter the view.
 // The off-camera group keeps moving and can still cast shadows into the picture.
 const margin=alreadyDistant?10:18;
 return !!planes?.some(({normal,d})=>normal.x*x+normal.y*y+normal.z*z+d < -margin);
}

export const skinTones=['#855234','#a26a43','#b98155','#c69365','#70462f'];
const clothTones=['#e0cda4','#77523d','#c8af8a','#c7baa1','#76856b','#995f50','#d7d0bb'];
export function residentRobeColor(c,look){
 return c.phase==='mourning'?'#c7c9ae':look.wear==='new'&&!look.craft?clothTones[look.identity.cloth]:look.robe;
}

export function scaleResident(scaling,look,native){
 const {scale,motion}=look;
 const width=native?.97+(motion.width-.80)*.15:motion.width;
 const height=native?.97+(motion.height-.89)*.27:motion.height;
 const x=scale*width,y=scale*height,z=scale*(native?1:.96+motion.width*.04);
 if(x!==scaling.x||y!==scaling.y||z!==scaling.z)scaling.set(x,y,z);
}

export function createDistantResidents(B,scene){
 const people=new Map(),sources=new Map(),bases=new Map();
 function shape(part){
  if(bases.has(part))return bases.get(part);
  // Bake the offsets into the geometry so an instance's origin remains at its feet.
  function raise(mesh,height,x=0){mesh.position.set(x,height,0);mesh.bakeCurrentTransformIntoVertices();return mesh;}
  let mesh;
  if(part==='robe'){
   mesh=raise(B.MeshBuilder.CreateCylinder('distant-resident-robe',{height:1.06,diameterTop:.42,diameterBottom:.59,tessellation:7},scene),.84);
  }else{
   const parts=[raise(B.MeshBuilder.CreateSphere('distant-resident-head',{diameter:.32,segments:6},scene),1.50)];
   for(const side of [-1,1]){
    parts.push(raise(B.MeshBuilder.CreateCylinder('distant-resident-leg',{height:.36,diameter:.13,tessellation:5},scene),.18,side*.105));
    parts.push(raise(B.MeshBuilder.CreateCylinder('distant-resident-arm',{height:.47,diameter:.13,tessellation:5},scene),1.09,side*.23));
   }
   mesh=B.Mesh.MergeMeshes(parts,true);
  }
  mesh.name='distant-resident-'+part;mesh.isVisible=false;mesh.isPickable=false;
  bases.set(part,mesh);return mesh;
 }
 function source(part,color){
  const key=part+color;if(sources.has(key))return sources.get(key);
  const mesh=shape(part).clone('distant-'+key,null,true),material=new B.StandardMaterial('distant-'+key,scene);
  material.diffuseColor=B.Color3.FromHexString(color);material.specularColor=B.Color3.Black();
  material.emissiveColor=material.diffuseColor.scale(.28);
  mesh.material=material;mesh.isPickable=false;mesh.isVisible=false;mesh.receiveShadows=true;
  sources.set(key,mesh);return mesh;
 }
 function instance(part,color,id){
  const mesh=source(part,color).createInstance('distant-'+part+'-'+id);
  mesh.metadata={citizenId:id,distantResident:part};mesh.isVisible=true;mesh.isPickable=true;return mesh;
 }
 const batches=createResidentBatches(B,source),motion=createConfirmedMotion();let trackPositions=false;
 function anchor(id){
  const position=B.Vector3.Zero();let disposed=false;
  return {position,rotation:B.Vector3.Zero(),scaling:B.Vector3.One(),metadata:{citizenId:id,distantResident:'robe'},isPickable:true,
   getAbsolutePosition:()=>position,isEnabled:()=>!disposed,isDisposed:()=>disposed,dispose(){disposed=true;}};
 }
 function remove(id){const p=people.get(id);if(p){p.root.dispose();people.delete(id);}return p;}
 return {
  people,motionStats:motion.stats,
  reserve(c,look,x,z){
   batches.reserve(look.profession?.color||residentRobeColor(c,look),skinTones[look.identity.skin],x,z);
  },
  beginFrame(state,now,paused){
   trackPositions=!!state&&Number.isFinite(now)&&!paused;
   batches.prepare();motion.begin(trackPositions?state:null,now);
  },
  endFrame:batches.flush,
  interpolate:(now,planes,pending)=>motion.present(now,planes,batches.move,batches.uploadMotion,pending),
  update(c,look,x,height,z,yaw,native=false,batched=false){
   let p=people.get(c.id);
   if(look){
    const robe=look.profession?.color||residentRobeColor(c,look),skin=skinTones[look.identity.skin];
    if(!p||p.robe!==robe||p.skin!==skin||p.batched!==batched){
     const previous=remove(c.id);const root=batched?anchor(c.id):instance('robe',robe,c.id);
     if(!batched)instance('skin',skin,c.id).parent=root;
     root.rotation.y=previous?.yaw||0;p={id:c.id,root,skin,robe,batched,yaw:root.rotation.y};people.set(c.id,p);
    }
    // Potters and brickmakers share a dye but wear different garments.
    const meta=p.root.metadata;
    meta.workClothing=look.profession?.id||null;
    meta.clothShape=look.profession?.shape||null;
    meta.clothColor=look.profession?.color||null;
    scaleResident(p.root.scaling,look,native);
   }
   const root=p.root;
   if(Number.isFinite(yaw))p.yaw=yaw;
   else if(p.x!==undefined&&Math.hypot(x-p.x,z-p.z)>.0001)p.yaw=Math.atan2(x-p.x,z-p.z);
   p.x=x;p.z=z;
   // Babylon marks transforms dirty even when a setter receives its current value.
   if(root.rotation.y!==p.yaw)root.rotation.y=p.yaw;
   if(batched&&trackPositions)motion.prepare(p,c,x,height,z);
   else if(p.confirmed){p.confirmed=null;p.segment=null;}
   if(!p.segment&&(root.position.x!==x||root.position.y!==height||root.position.z!==z))root.position.set(x,height,z);
   if(batched)batches.add(p);
   return root;
  },
  remove,
  shadowMeshes(){return [...Array.from(people.values()).filter(p=>!p.batched).map(p=>p.root),...batches.shadowMeshes()];},
  dispose(){batches.dispose();for(const id of people.keys())remove(id);for(const mesh of sources.values())mesh.dispose(false,true);for(const mesh of bases.values())mesh.dispose();sources.clear();bases.clear();}
 };
}
