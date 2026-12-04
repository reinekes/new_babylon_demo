// These clips are driven by world distance or presentation time via goToFrame.
// Babylon leaves every paused joint channel on the scene clock. Keep each
// clip's channels for manual sampling and return them before Babylon stops it.
const parked=new WeakSet();

export function startAnimalClip(group,loop=true){
 group.start(loop,1,group.from,group.to,false);
 group.pause();
 const channels=group.animatables;
 if(!channels?.length||parked.has(group))return;
 const active=group.getScene().animatables;
 const offset=active.length-channels.length;
 if(offset>=0&&channels.every((channel,i)=>active[offset+i]===channel)){
  active.length=offset;
 }else{
  const owned=new Set(channels);
  let length=0;
  for(const channel of active)if(!owned.has(channel))active[length++]=channel;
  active.length=length;
 }
 parked.add(group);
}

export function stopAnimalClip(group){
 if(!group)return;
 if(parked.delete(group)){
  const active=group.getScene().animatables;
  for(const channel of group.animatables)active.push(channel);
 }
 group.stop();
}

// The glTF loader starts the first animation even for an off-scene asset
// container. Its copies own the visible animation. Stop the hidden template.
export function stopAnimalTemplate(container){
 for(const group of container.animationGroups??[])if(group.isStarted)group.stop();
 return container;
}
