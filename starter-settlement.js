import {MATERIALS,buildingKey} from './definitions.js';
// A founding-only dwelling flag, not a buildable catalogue type. Existing cities
// never pass through this initializer during migration.
export const STARTER_HOMES=Object.freeze([{x:6,y:7},{x:10,y:6},{x:6,y:11},{x:10,y:11},{x:3,y:9}]);
export const RIVER_START_HOMES=Object.freeze([{along:-3,across:-6},{along:-4,across:-3},{along:2,across:-6},{along:2,across:-3},{along:0,across:-9}]);
export function starterHomes(resources){return STARTER_HOMES.map((p,i)=>({type:'house',...p,level:1,starterHut:true,stock:Object.fromEntries(MATERIALS.map(k=>[k,(resources[k]||0)/5]))}));}
export function distributeFounders(s){
 const families=s.citizens.filter(c=>c.partner!=null&&c.id<c.partner);
 for(const [index,parent] of families.entries()){
  const b=s.buildings[index],home=buildingKey(b);
  for(const person of s.citizens){
   if(person.id!==parent.id&&person.id!==parent.partner&&!person.parents.some(id=>id===parent.id||id===parent.partner))continue;
   Object.assign(person,{home,x:b.x,y:b.y,route:[],routeIndex:0,phase:'home',walking:false});
  }
 }
}
// Keep all five founding homes inside the initial map view. Established cities
// retain their existing camera home; loading a save never recentres it here.
export function foundingCameraTarget(s){const homes=s?.buildings;if(!homes?.length||homes.length>5||!homes.every(b=>b.type==='house'&&b.starterHut&&b.level===1))return null;return {x:homes.reduce((n,b)=>n+b.x,0)/homes.length,y:homes.reduce((n,b)=>n+b.y,0)/homes.length,radius:78};}
export function cityCameraTarget(s){
 const center=s?.world?.foundingCenter;
 return foundingCameraTarget(s)||(center?{...center,radius:55}:null);
}
