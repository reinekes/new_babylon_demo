export function armSolver(B){
 const vec=(x=0,y=0,z=0)=>new B.Vector3(x,y,z);
 // Solve the authored y-axis upper/lower arm bones toward a palm target in world space.
 // This uses the real glTF joints, keeping skin, hands and attached tools connected.
 function aimJoint(node,child,end){
  const origin=node.getAbsolutePosition(),inverse=node.parent.getWorldMatrix().clone().invert();
  const vector=B.Vector3.TransformNormal(end.subtract(origin),inverse).normalize(),base=node.rotationQuaternion||B.Quaternion.FromEulerVector(node.rotation),axis=vec();child.position.normalizeToNew().rotateByQuaternionToRef(base,axis);node.rotationQuaternion=B.Quaternion.FromUnitVectorsToRef(axis,vector,new B.Quaternion()).multiply(base);node.computeWorldMatrix();
 }
 function poseArm(a,side,local){
  const {upper,lower}=a.arms[side],hand=a.hands[side];if(!upper||!lower||!hand)return;
  // Forcing the palm updates the full GLB ancestry, including helper/twist nodes.
  // The changed joint itself is dirty; only refresh the chain again at the elbow.
  hand.computeWorldMatrix(true);
  const shoulder=upper.getAbsolutePosition(),elbow=lower.getAbsolutePosition(),palm=hand.getAbsolutePosition();
  const l1=B.Vector3.Distance(shoulder,elbow),l2=B.Vector3.Distance(elbow,palm),goal=B.Vector3.TransformCoordinates(local,a.root.getWorldMatrix());
  const ray=goal.subtract(shoulder),length=Math.max(.001,Math.max(Math.abs(l1-l2)+.005,Math.min(ray.length(),l1+l2-.005))),direction=ray.normalize();
  const along=(l1*l1-l2*l2+length*length)/(2*length),height=Math.sqrt(Math.max(0,l1*l1-along*along));
  let bend=B.Vector3.TransformNormal(vec(side==='l'?-1:1,-.7,-.35),a.root.getWorldMatrix());bend=bend.subtract(direction.scale(B.Vector3.Dot(bend,direction))).normalize();
  const joint=shoulder.add(direction.scale(along)).add(bend.scale(height));
  aimJoint(upper,lower,joint);lower.computeWorldMatrix(true);aimJoint(lower,hand,shoulder.add(direction.scale(length)));
 }
 return {aimJoint,poseArm};
}
