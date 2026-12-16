// Display coordinates are tiles. Pair only nearby free hands, once per frame.
export function streetLife(people,positions,target,caravan,observer){
 const scenes=new Map(),near=[];
 if(!target)return scenes;
 for(const c of people){
  const p=positions.get(c.id)||c;
  if(Math.abs(p.x*6-target.x)>24||Math.abs(p.y*6-target.z)>24||
    c.id===observer||c.controlled||c.carrying||c.activity||c.freightCart||c.freightHandoff||
    c.miracleContact||c.eventContact||c.festivalContact||c.funeralContact||c.guardPost||
    c.phase==='working'||c.phase==='constructing'||c.phase==='treatment'||c.swimming||c.herding||c.nightWatch||c.clinicPlace||c.waterTrip||c.ill||c.relic||p.plough)continue;
  if(c.phase==='templeLesson'){
   const peer=positions.get(c.lessonPeer)||people.find(a=>a.id===c.lessonPeer);
   if(peer)scenes.set(c.id,{kind:'lesson',peer,second:!c.demonstrating});
   continue;
  }
  const h=c.homeVisit;
  if(h){
   if(h.morning&&h.stage==='courtyard'&&c.age>=16)scenes.set(c.id,{kind:'stretch'});
   if(h.stage==='bench'&&h.companion===undefined&&!h.activity&&c.age>=16)scenes.set(c.id,{kind:'rest'});
   continue;
  }
  const child=c.age<16;
  if(child&&(!c.playing||c.walking))continue;
  if(!child&&caravan?.phase==='trading'&&caravan.transport!=='river'&&
     Math.hypot(p.x-caravan.x,p.y-caravan.y)<.48){
   scenes.set(c.id,{kind:'trade',peer:caravan});continue;
  }
  near.push({c,p,child});
 }
 for(let i=0;i<near.length;i++){
  const {c,p,child}=near[i];
  if(scenes.has(c.id))continue;
  let match,limit=child?1.85:2.1;
  for(let j=i+1;j<near.length;j++){
   const other=near[j];
   if(other.child!==child||scenes.has(other.c.id))continue;
   const d=Math.hypot(p.x-other.p.x,p.y-other.p.y)*6;
   if(d>(child?.55:.64)&&d<limit){match=other;limit=d;}
  }
  if(match){
   const kind=child?'clap':'chat';
   scenes.set(c.id,{kind,peer:match.p,second:false});
   scenes.set(match.c.id,{kind,peer:p,second:true});
  }
 }
 return scenes;
}
