// Root movement, gait distance and collision tests still run every frame.
// Only small joint/morph poses get separate slots in a large settlement.
export function createAnimalPoseSchedule(){
 const history=new WeakMap();
 let city,eye,planes,focus,frame=0,nextSlot=0,nearDistance=0;
 function begin(state,camera,viewportHeight,frustum,focusAnimalId){
  city=state;
  eye=camera?.globalPosition||camera?.position;
  nearDistance=viewportHeight/(2*Math.tan((camera?.fov||0)/2)*24);
  planes=frustum;
  focus=focusAnimalId;
  frame++;
  return state.citizens?.length>=450&&eye&&Number.isFinite(nearDistance)&&nearDistance>0?sample:null;
 }
 function sample(root,height=1){
  const p=root.position,dx=p.x-eye.x,dy=p.y-eye.y,dz=p.z-eye.z;
  let period=1;
  if(focus==null||root.metadata?.animalId!==focus){
   // The margin includes wings, tails and a head above the root at ground level.
   const margin=height*2+1;
   if(planes?.some(({normal,d})=>normal.x*p.x+normal.y*p.y+normal.z*p.z+d < -margin))period=4;
   else if(dx*dx+dy*dy+dz*dz>(nearDistance*height)**2)period=2;
  }
  let last=history.get(root);
  if(!last){last={slot:nextSlot++,period:0,city:null};history.set(root,last);}
  const due=last.city!==city||last.period===0||period<last.period||(frame+last.slot)%period===0;
  last.city=city;
  last.period=period;
  return due;
 }
 return {begin};
}
