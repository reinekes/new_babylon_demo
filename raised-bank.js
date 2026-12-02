import {riverLeveeCell,riverLocal,signedRiverDistance,worldFromRiver} from './world.js';
import {RIVER_HALF_WIDTH,riverProfileCenter} from './district3d/river-profile.js';

const bankSection=(b,state)=>{
 const anchor=riverLocal(b.x??0,b.y??0,state);
 const shore=!!state?.world&&riverLeveeCell(b.x,b.y,state);
 return {anchor,shore,side:shore?Math.sign(signedRiverDistance(b.x,b.y,state)):1};
};

export function raisedBankIndex(state){
 const rows=new Map(),sections=new Map();
 for(const b of state?.buildings||[]){
  if(b.type!=='levee'||b.construction?.kind==='new')continue;
  const section=bankSection(b,state),row=section.anchor.along;
  if(!rows.has(row))rows.set(row,[]);
  rows.get(row).push(section);
  sections.set(b,section);
 }
 return {rows,sections};
}

export function raisedBankLayout(building,state,index=raisedBankIndex(state)){
 const {anchor,shore,side}=index.sections.get(building)||bankSection(building,state);
 const joins=[-1,1].map(delta=>index.rows.get(anchor.along+delta)?.some(other=>
  shore?other.shore&&other.side===side:other.anchor.across===anchor.across)||false);
 return {anchor,shore,side,joins};
}

// along and offset are in tiles; lift is in scene metres. Shared ends sample
// the same world coordinates even when the next water tile lies diagonally.
export function raisedBankRow(layout,t,state){
 const {anchor,shore,side,joins}=layout,along=anchor.along+t;
 const center=shore?riverProfileCenter(along,state)+side*RIVER_HALF_WIDTH:anchor.across;
 const fade=Math.min(1,joins[0]?1:(t+.5)/.29,joins[1]?1:(.5-t)/.29);
 const strength=fade*fade*(3-2*fade);
 const width=1+.07*Math.sin(along*1.63+side);
 return {strength,point:offset=>worldFromRiver(center+side*offset*width,along,state)};
}
