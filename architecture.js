import {raisedBankLayout,raisedBankRow} from './raised-bank.js';
import {mapQuarryFence} from './mineral-map-art.js';
import {constructionProgress} from './construction.js';
import {ovenHeat} from './kilns.js';
import {isExtractionCourt,extractionWorkArea} from './extraction-courts.js';
import {sheepfoldGateSide,sheepfoldLayout,sheepfoldWorldPoint} from './sheepfold-layout.js';
import {fieldCalendar} from './crop-calendar.js';
import {fieldPatchLimits} from './field-patches.js';
import {fortificationLayout,fortificationWorldPoint} from './fortification-layout.js';
import {isStrictSumer} from './scenario-profiles.js';
import {orchardPalms} from './orchard-layout.js';
import {drawArtisan} from './artisan-art.js';
import {drawCommunalHouse,drawCourtyardHouse,drawBuildingFinish,drawSumerSacred} from './map-art.js';
import {drawHarbor} from './waterfront-art.js';
import {masonryBox} from './masonry-art.js';
import {cropFor} from './agriculture.js';
import {fieldWater,drawCanal} from './irrigation.js';
import {levelOf} from './definitions.js';
import {footprintSize} from './footprints.js';
import {seed} from './city-life.js';

// All solid architecture is painted inside its depth-sorted scene entry.
// Details and windows therefore occlude residents exactly like the main walls.
export function drawBuilding(r, b, state, t) {
  if(isStrictSumer(state)&&['shrine','ziggurat','ishtarGate'].includes(b.type)){drawSumerSacred(r,b,state);return;}
  if(b.reedCamp){
    const p=r.point(b.x,b.y),q=r.s;
    if(b.campSalvage){
      if(b.campSalvage.reed>0)for(let i=0;i<5;i++)
        r.line([[p.x-8*q,p.y+i*q],[p.x+8*q,p.y+(i-4)*q]],'#a18550',1.5*q);
      return;
    }
    const draw=(points,fill)=>r.polygon(points.map(([x,y])=>[p.x+x*q,p.y+y*q]),fill);
    draw([[-24,6],[2,18],[27,5],[2,-7]],'#6c5237');
    draw([[-22,5],[-10,-18],[14,-7],[2,17]],'#be9c63');
    draw([[14,-7],[25,4],[2,17]],'#634731');
    draw([[13,-3],[19,6],[6,13]],'#33271f');
    for(let i=0;i<5;i++)r.line([[p.x+(-9+i*4.6)*q,p.y+(-17+i*2.1)*q],[p.x+(-21+i*4.6)*q,p.y+(5+i*2.1)*q]],'#8e6d46',q);
    return;
  }
  const fence=mapQuarryFence(r,b,state);fence?.(false);
  if(isExtractionCourt(b)){
    const progress=constructionProgress(b),work=extractionWorkArea({...b,rotation:0},state),q=r.s;
    const point=(x,y)=>r.point(b.x+x,b.y+y),near=point(-.46,-.46),east=point(1.46,-.46),far=point(1.46,1.46),west=point(-.46,1.46);
    if(!fence&&(!b.construction||progress.work>0))for(const [a,c]of [[near,east],[east,far],[near,west]])r.line([a,c],'#91784f',1.7*q);
    const workPoint=point(work.x/6,work.z/6);
    if(b.construction?.kind==='new'){
      for(let i=0;i<Math.floor(progress.materials*5);i++)r.box(workPoint.x+i*3*q,workPoint.y,4*q,2*q,2.5*q,'#b39065','#7e5c41','#9e7753');
    }else r.box(workPoint.x,workPoint.y,13*q,7*q,(9+levelOf(b))*q,'#bb9d68','#80623e','#9c794a');
    fence?.(true);return;
  }
  if(b.type==='communalHouse'){drawCommunalHouse(r,b);return;}
  if(b.type==='house'){drawCourtyardHouse(r,b,state);return;}
  if(['pottery','brewery','bakery','dairyStore','coppersmith'].includes(b.type)){drawArtisan(r,b,state,t);return;}
  if(b.type==='harbor'){drawHarbor(r,b,state);return;}
  if(b.type==='canal'){drawCanal(r,b,state);return;}
  if(b.type==='levee'){
    const layout=raisedBankLayout(b,state),wet=[],crest=[],dry=[];
    for(let i=0;i<=6;i++){
      const row=raisedBankRow(layout,i/6-.5,state);
      for(const [edge,width,height] of [[wet,-.12,0],[crest,0,1.8],[dry,.15,0]]){
        const p=row.point(width*row.strength);
        edge.push(r.point(p.x,p.y,height*row.strength));
      }
    }
    r.polygon([...wet,...crest.slice().reverse()],'#a4a67c');
    r.polygon([...crest,...dry.reverse()],state.drought?'#c2b685':'#b4bd8e');
    return;
  }
  if(b.type==='bridge'){r.bridge(b);return;}
  const level=levelOf(b);
  const marketSize=b.type==='market'?footprintSize(b):1, marketCenter=(marketSize-1)*.5;
  const p=r.point(b.x+marketCenter,b.y+marketCenter), c=r.ctx, q=r.s*marketSize, x=p.x, y=p.y;
  const night=r.lighting?.night||0;let windowIndex=1;const lit=Infinity;
  const poly=(points,fill)=>r.polygon(points.map(([a,z])=>[x+a*q,y+z*q]),fill);
  const line=(points,color,width=1)=>r.line(points.map(([a,z])=>[x+a*q,y+z*q]),color,width*q);
  const box=(a,z,w,d,h,top,left,right)=>r.box(x+a*q,y+z*q,w*q,d*q,h*q,top,left,right);
  const glow=(a,z,size=22)=>r.lights.push({x:x+a*q,y:y+z*q,size:size*q});
  const pot=(a,z,size=1)=>{
    c.fillStyle='#a96e46';c.beginPath();c.ellipse(x+a*q,y+(z-3*size)*q,3.1*size*q,4*size*q,0,0,7);c.fill();
    c.fillStyle='#d1a16c';c.beginPath();c.ellipse(x+a*q,y+(z-6.3*size)*q,2.2*size*q,1*size*q,0,0,7);c.fill();
    line([[a-1.5*size,z-6.4*size],[a+1.5*size,z-6.4*size]],'#715d40',.7);
  };
  const window=(a,z,face=1)=>{const on=night>.12&&windowIndex++<lit;
    poly([[a,z],[a+5,z+2.5*face],[a+5,z+10+2.5*face],[a,z+10]],'#94794f');
    poly([[a+.8,z+1.4],[a+4.2,z+1.4+1.7*face],[a+4.2,z+8.6+1.7*face],[a+.8,z+8.6]],on?'#f5c36c':'#736b53');
    line([[a+2.5,z+2],[a+2.5,z+9.5]],on?'#ad8046':'#baa77a',.8);
    if(on)glow(a+2.5,z+5,16);
  };
  c.save();
  c.fillStyle='#5a62452e';c.beginPath();c.ellipse(x+8*q,y+6*q,30*q,11*q,.1,0,7);c.fill();

  if(b.type==='cityWall'||b.type==='cityGate'){
    const turned=(b.rotation||0)%2;
    const pieces=fortificationLayout(b,state).map(p=>({...p,at:fortificationWorldPoint(b,p.x,p.z)}));
    const flat=(p,u,v,h)=>r.point(p.at.x+u/6,p.at.y+v/6,h);
    for(const p of pieces.sort((a,z)=>a.at.x+a.at.y-z.at.x-z.at.y||a.bottom-z.bottom)){
      const w=(turned?p.d:p.w)/2,d=(turned?p.w:p.d)/2,low=Math.max(0,p.bottom)*10,high=(p.bottom+p.h)*10;
      const polygon=(points,color)=>r.polygon(points.map(({x,y})=>[x,y]),color);
      const [top,left,right]=p.material==='wood'?['#795733','#644729','#846142']:p.material==='plaster'?['#e7d0a9','#b89c71','#d2b890']:['#d4b78b','#ad8d66','#bf9e72'];
      polygon([flat(p,-w,d,low),flat(p,w,d,low),flat(p,w,d,high),flat(p,-w,d,high)],left);
      polygon([flat(p,w,-d,low),flat(p,w,d,low),flat(p,w,d,high),flat(p,w,-d,high)],right);
      polygon([flat(p,-w,-d,high),flat(p,w,-d,high),flat(p,w,d,high),flat(p,-w,d,high)],top);
    }
    c.restore();return;
  }
  if(b.type==='musicHouse') {
    poly([[0,-15],[29,0],[0,15],[-29,0]],'#b9a17d');
    for(const [a,z] of [[-24,0],[0,-12],[24,0],[0,12]])line([[a,z],[a,z-27]],'#705136',1.5);
    poly([[-28,-27],[0,-41],[28,-27],[0,-13]],'#beaa78');
    for(let i=0;i<8;i++){const a=i*Math.PI/4,u=11+Math.sin(a)*7,v=4+Math.cos(a)*3.5;c.fillStyle=i%2?'#c3bcaa':'#a9a594';c.beginPath();c.ellipse(x+u*q,y+v*q,4.4*q,1.8*q,a*.25,0,Math.PI*2);c.fill();}
    pot(-15,3,.7);
  }
  if(b.type==='ishtarGate') {
    for(const a of [-19,19]){box(a,0,9,5,40,'#648b9b','#234c6f','#366c88');box(a,-40,10,5,4,'#9ab6b5','#426c87','#5b8a9d');for(let j=0;j<3;j++)line([[a-5,-9-j*11],[a+4,-5-j*11]],'#cbb47d',1.5);}
    box(0,-31,21,5,9,'#6a91a0','#315c7c','#3b718f');
  }

  if(b.type==='kiln') {
    const heat=ovenHeat(b),burning=heat?.flame||0;
    poly([[0,-15],[29,0],[0,15],[-29,0]],'#a99572');
    box(0,0,19,10,18,'#b68d65','#8b6448','#a47753');
    poly([[-19,-18],[-16,-31],[0,-39],[16,-31],[19,-18],[0,-9]],'#c69b6f');
    for(let i=0;i<4;i++)line([[-15+i*2,-21-i*4],[15-i*2,-21-i*4]],'#987354',.65);
    box(0,-19,5,3,25,'#ae7e56','#795440','#976647');
    poly([[-7,0],[-7,-8],[-4,-13],[2,-14],[7,-10],[7,-1]],'#4e4437');
    if(heat?.coal)poly([[-5,-1],[-5,-5],[0,-8],[5,-5],[5,-1]],burning?'#d97e38':'#a7643c');
    if(burning){
      const flicker=r.reduce?0:Math.sin((state.simTime||0)*8)*2;
      poly([[-4,-2],[-3,-2-5*burning],[0,-2-(10+flicker)*burning],[2,-2-4*burning],[5,-2]],'#f5b451');
      glow(0,-6,4+17*burning);
    }
    for(let i=0;i<4;i++)box(18+i%2*5,4+Math.floor(i/2)*3,4,2,3,b.firing?.ready?'#c47750':'#d1b38a','#8c674b','#ae8058');
    line([[-25,1],[-15,6],[-22,10]],'#a29b62',3);
    if(burning)for(let i=0;i<3;i++){const lift=((state.simTime||0)*3+i*7)%22;c.fillStyle='#746d5b35';c.beginPath();c.ellipse(x+(Math.sin(i+lift*.1)*3)*q,y+(-47-lift)*q,(2+lift*.12)*q,(2+lift*.18)*q,0,0,7);c.fill();}
  }
  if(b.type==='brickyard') {
    poly([[0,-14],[28,0],[0,14],[-28,0]],'#baa278');
    box(-14,-6,12,6,12,'#d4bc90','#a98b60','#bca176');
    pot(-22,2,.9);pot(-17,5,.7);
    const wet=b.brickmaking?.wet>0,ready=b.brickmaking?.ready>0;
    for(let i=0;i<8;i++){const a=(i%4)*7-5,z=Math.floor(i/4)*6;box(a,z,5,2.5,ready?4:2,wet?'#8a7154':'#d6b782',wet?'#745f47':'#a88a5d',wet?'#9e825c':'#c0a16e');}
    line([[1,-7],[11,-12],[20,-7],[10,-2],[1,-7]],'#705637',1.6);
  }
  if(b.type==='watchHouse') {
    poly([[0,-14],[28,0],[0,14],[-28,0]],'#ad906a');
    box(-8,-4,16,8,16,'#b89168','#866045','#a17853');
    box(-9,-20,16,8,2,'#d2b089','#966b48','#b38b64');
    poly([[-11,-6],[-11,-15],[-6,-13],[-6,-4]],'#503d2d');
    for(const [u,v]of [[-11,2],[7,11],[19,5]])line([[u,v],[u,v-20]],'#765637',1.4);
    poly([[-13,-18],[2,-25],[23,-15],[7,-8]],'#bb9b61');
    for(let k=0;k<6;k++)line([[-10+k*2.4,-18-k*1.1],[8+k*2.4,-9-k*1.1]],'#d1b17a',.65);
    box(-19,5,4,2,5,'#b68d64','#876044','#a57a54');
    box(18,5,4,2,5,'#b68d64','#876044','#a57a54');
    pot(-12,5,.58);
    line([[15,0],[15,-11]],'#796044',1.4);
    poly([[13,-10],[12,-14],[15,-16],[18,-14],[17,-10]],'#ab784d');
  }
  if(b.type==='waterpoint') {
    poly([[0,-14],[28,0],[0,14],[-28,0]],'#b7aa7c');
    box(-7,-4,18,9,3,'#d0bb8c','#9c885f','#bba071');
    for(let i=0;i<4;i++)pot(-13+i*8,3-i%2*5,1);
    line([[-20,-6],[-20,-24],[9,-10],[9,8]],'#8b714b',2);
    poly([[-23,-25],[0,-37],[24,-24],[1,-12]],'#bdaa76');
    line([[-18,-24],[1,-14],[18,-24]],'#d4c28e',1);
  }
  if(b.type==='sheepfold'||b.type==='cowshed'&&b.footprint===2) {
    if(b.type==='sheepfold'){
      const {halfWidth:w,gateHalfWidth:g}=sheepfoldLayout(b),side=sheepfoldGateSide(b,state);
      const world=(x,z)=>{const p=sheepfoldWorldPoint(b,side,x,z);return r.point(p.x,p.y);};
      r.polygon([[-w,-w],[w,-w],[w,w],[-w,w]].map(([x,z])=>{const p=world(x,z);return [p.x,p.y];}),'#a8ac75');
      for(const [x,z,u,v] of [[-w,-w,w,-w],[-w,w,w,w],[-w,-w,-w,w],[w,-w,w,-g],[w,g,w,w]]){
        const a=world(x,z),d=world(u,v);
        for(const height of [3,6])r.line([[a.x,a.y-height*q],[d.x,d.y-height*q]],'#a08b55',1.3*q);
        const count=Math.max(2,Math.ceil(Math.hypot(u-x,v-z)/1.5)+1);
        for(let i=0;i<count;i++){
          const t=i/(count-1),p=world(x+(u-x)*t,z+(v-z)*t);
          r.line([[p.x,p.y],[p.x,p.y-9*q]],'#8f7951',1.4*q);
        }
      }
    }else if(b.footprint===2){
      const points=[[b.x-.5,b.y-.5],[b.x+1.5,b.y-.5],[b.x+1.5,b.y+1.5],[b.x-.5,b.y+1.5]].map(([x,y])=>r.point(x,y));
      r.polygon(points.map(p=>[p.x,p.y]),'#a8ac75');
      for(let i=0;i<4;i++){
        const a=points[i],d=points[(i+1)%4];
        r.line([[a.x,a.y-6*q],[d.x,d.y-6*q]],'#a08b55',1.6*q);
        for(let j=0;j<8;j++){
          const f=j/8,x=a.x+(d.x-a.x)*f,y=a.y+(d.y-a.y)*f;
          r.line([[x,y],[x,y-9*q]],'#8f7951',1.4*q);
        }
      }
    }
    box(0,-8,11,5.5,16,'#d5c195','#a98e62','#c5ad7c');
    poly([[-13,-24],[-2,-30],[14,-22],[3,-16]],'#b5a273');
    for(let i=0;i<6;i++)line([[-11+i*3,-24+i*1.5],[-1+i*2,-28+i]],'#d7c38e',.7);
    poly([[3,-16],[8,-18.5],[8,-8],[3,-5.5]],'#74674b');
    box(22,2,4,2,3,'#c6b37e','#8e8056','#a69a65');
  }
  if(b.type==='tailor') {
    box(-8,-4,19,9.5,24,'#ddc69c','#b39972','#ccb48c');
    box(-8,-28,20,10,3,'#eeddb5','#c6af84','#d8c299');
    poly([[-13,-16],[-5,-12],[-5,1],[-13,-3]],'#786c50');
    box(14,7,12,6,7,'#d1b987','#8f7955','#b59b6c');
    poly([[2,-4],[15,-10],[25,-5],[12,2]],'#b98c70');
    for(let i=0;i<7;i++)line([[12+i*1.8,2-i*.9],[12+i*1.8,5-i*.9]],'#e2cba3',.65);
    line([[4,-17],[26,-28]],'#826d4f',1.5);
    poly([[7,-18],[17,-23],[17,-10],[7,-5]],'#e0cf9e');
    line([[7,-8],[17,-13]],'#a9825d',1);pot(-22,3,.8);
  }
  if(['basketry','matYard','joineryYard'].includes(b.type)){
    box(-7,-3,18,9,22,'#e2cda1','#b6986b','#cfb484');
    box(11,5,12,5,3,'#c3ab77','#a08758','#b89a65');
    if(b.type==='joineryYard')for(let i=0;i<4;i++)box(10+i*1.5,6-i,10,2,1.5,'#ad8961','#806348','#9d7c58');
    else if(b.type==='matYard')box(12,3,12,4,1.5,'#dfc58c','#ab915d','#c4a873');
    else for(const x of [2,11,20]){box(x,3,4,2.8,5,'#ba9d62','#947541','#a68850');line([[x-3,1],[x+3,1]],'#deca97',.8);}
  }
  if(['weaver','linenYard'].includes(b.type)) {
    box(-7,-3,18,9,25,'#e2cda1','#b6986b','#cfb484');
    box(-7,-28,19,9.5,3,'#ead9ae','#c1a87b','#d5bf94');
    poly([[-11,-15],[-3,-11],[-3,1],[-11,-3]],'#796a4d');
    // Wooden upright loom and hanging woven panel in the open courtyard.
    line([[5,8],[5,-20],[23,-29],[23,-1]],'#826c47',2);
    line([[5,-20],[23,-29]],'#b49a64',2);line([[5,5],[23,-4]],'#8b754d',1.8);
    poly([[7,-18],[21,-25],[21,-5],[7,2]],b.type==='linenYard'?'#ded0a8':'#92a58c');
    for(let i=0;i<7;i++)line([[8+i*1.8,-18-i*.9],[8+i*1.8,1-i*.9]],'#d5d2a5',.55);
    for(let i=0;i<5;i++)line([[7,-15+i*3.5],[21,-22+i*3.5]],'#6f8a79',.7);
    line([[4,-5],[24,-15]],'#bba575',1.5);pot(-21,3,.8);
    box(20,9,6,3,3,'#9cad91','#728c78','#8f9f83');
  }

  if(b.type==='healer') {
    const h=28+(level-1)*7;
    box(0,1,27,13.5,3,'#dccba7','#b29a74','#c5ae87');
    box(-5,-3,20,10,h,'#e8d9b6','#bda57e','#d2bd97');
    box(-5,-h-3,21,10.5,3,'#eee1bf','#c9b48c','#dcca9f');
    poly([[2,-7],[12,-12],[12,5],[2,10]],'#716950');
    line([[8,9],[8,-14]],'#8b7957',1.3);line([[27,0],[27,-23]],'#8b7957',1.3);
    poly([[0,-15],[22,-26],[28,-18],[6,-7]],'#72958b');
    for(let i=0;i<3;i++){pot(-24+i*5,3+i*2,.8);line([[-24+i*5,-4+i*2],[-27+i*5,-11+i*2]],'#65814d',2);}
    box(19,4,7,3.5,5,'#b5c4a1','#809575','#99ad89');pot(23,-5,1);
    window(-18,-h+11,1);if(level>1)window(-8,-h+16,1);
    poly([[-9,-h+2],[-2,-h+5],[-2,-h+11],[-9,-h+8]],'#72958b');
  }

  if(b.type==='market') {
    // An open court and two shaded stalls leave the central delivery passage clear.
    box(0,1,27,13.5,3,'#e2cda2','#b39a6d','#ccb584');
    for(let k=0;k<5;k++)line([[-24+k*10,-9+k*5],[-4+k*6,11-k*3]],'#c6b088',.65);
    box(-11,-4,13,6.5,17+(level-1)*4,'#ddc69b','#b29464','#c8ad7c');
    poly([[-20,-14],[-12,-10],[-12,-3],[-20,-7]],'#75654a');
    const canopy=(a,z,color)=>{
      for(const dx of [-11,11])line([[a+dx,z+8],[a+dx,z-22]],'#8a704b',1.6);
      poly([[a-13,z-23],[a+8,z-33],[a+14,z-20],[a-8,z-9]],color);
      for(let i=0;i<5;i++)line([[a-11+i*4,z-23-i*2],[a-7+i*4,z-10-i*2]],'#eddfb0',2);
      poly([[a-8,z-9],[a+14,z-20],[a+14,z-16],[a-8,z-5]],color);
      for(let i=0;i<6;i++)line([[a-7+i*4,z-9-i*2],[a-7+i*4,z-5-i*2]],'#e9d9a8',.7);
    };
    canopy(-11,-7,'#9ba98b');canopy(13,7,'#b78167');
    box(13,8,11,5.5,10,'#d5ba87','#9d8058','#b79a6a');
    for(let k=0;k<4;k++){pot(7+k*4,6-k*1.5,.5);box(-23+k*4,2+k*1.3,2,1,3,'#dbc27b','#ac9255','#c8ad69');}
    // Bales, scales and a clay tablet identify trade without relying on text.
    box(-17,8,5,2.5,7,'#c2b582','#8e865e','#aaa06e');
    line([[-17,1],[-17,8]],'#ded09f',.8);line([[-21,4],[-13,0]],'#ded09f',.8);
    line([[11,-8],[11,-19],[6,-21],[17,-16]],'#806d47',1.2);
    line([[6,-21],[4,-16],[8,-14]],'#dac483',.8);line([[17,-16],[15,-11],[19,-9]],'#dac483',.8);
    if(level>1){box(-11,-(22+(level-1)*4),14,7,3,'#ead5a9','#b99b69','#d1b786');pot(-10,-27,.65);}
    if(level>2){line([[-25,-17],[-25,-40]],'#8d7651',1.4);poly([[-25,-40],[-15,-35],[-25,-31]],'#788f82');}
    if(night>.12)glow(3,-13,34);
    r.marketCargo?.(b,state);
  }

  if(b.type==='field') {
    const crop=cropFor(state,b),{sow,grow,harvest}=fieldCalendar(state,b),water=fieldWater(state,b),dry=state.season===grow&&!water.canal&&!state.rain&&!(crop.legacyYear===state.year&&water.natural);
    const density=state.season===sow||state.season===grow?crop.sown:state.season===harvest?(crop.total?crop.sown*crop.remaining/crop.total:0):0,height=state.season===sow?2:state.season===grow?2+crop.growth*5:7;
    const patch=b.fieldPatch?.group.plots.length>1?b.fieldPatch:null,turned=patch?.group.rotation===1;
    const point=(side,forward)=>turned?r.point(b.x+forward,b.y-side):r.point(b.x+side,b.y+forward);
    const limits=patch?fieldPatchLimits(patch.joins,2.8):null;
    const fill=state.season===3||density===0?'#b69b6d':dry?'#ac935b':'#94a86a';
    if(limits){
      const {left,right,near,far}=limits;
      r.polygon([[left,near],[(left+right)/2,near+(patch.joins[0]?0:.13)],[right,near],[right,far],[(left+right)/2,far-(patch.joins[2]?0:.14)],[left,far]].map(([u,v])=>point(u/6,v/6)),fill);
    }else r.tile(b.x,b.y,fill);
    for(let k=0;k<(patch?8:7);k++){
      const yy=patch?-.4375+k/8:-.39+k*.13;
      r.line(limits?[point(yy,patch.joins[0]?-.5:-.40),point(yy,patch.joins[2]?.5:.40)]:[r.point(b.x-.42,b.y+yy),r.point(b.x+.42,b.y+yy)],dry?'#897447':'#688352',2*q);
      for(let j=0;j<7*density;j++){
        const a=patch?point(yy,-.43+j/7):r.point(b.x-.38+j*.12,b.y+yy),sway=r.reduce?0:Math.sin(t*1.5+k+j)*q;
        r.line([[a.x,a.y],[a.x+sway,a.y-height*q]],dry?'#c9b276':state.season===harvest?'#dfc77f':'#c1c87b',1.3*q);
        r.line([[a.x+sway,a.y-height*q],[a.x-2*q+sway,a.y-(height-2)*q]],'#d5ce87',.8*q);
      }
    }
    if(!patch||crop.sheaves>0){const floor=[r.point(b.x+.05,b.y+.1),r.point(b.x+.45,b.y+.1),r.point(b.x+.45,b.y+.45),r.point(b.x+.05,b.y+.45)];r.polygon(floor,'#c7af79','#9f8859');}
    if(crop.sheaves>0)for(let k=0;k<Math.min(5,Math.ceil(crop.sheaves/7));k++){const p=r.point(b.x+.12+k*.065,b.y+.3);for(let j=0;j<3;j++)r.line([[p.x+j*q,p.y],[p.x+(j+6)*q,p.y-5*q]],'#dbbe71',1.5*q);}
    if(crop.seedStock>0){const p=r.point(b.x-.28,b.y+.34);r.box(p.x,p.y,3*q,1.5*q,4*q,'#bb9b66','#92764c','#a98c5a');}
    if(!patch||!patch.joins[3]){
      const a=point(-.46,-.45),z=point(-.46,.45);
      r.line([a,z],dry?'#a6885b':'#79aaa0',2*q);
    }
  }

  if(b.type==='clay') {
    line([[-21,-5],[-21,-30],[8,-15],[8,3]],'#816a46',2);
    poly([[-24,-32],[-4,-42],[11,-33],[-9,-23]],'#c6b17a');
    for(let i=0;i<5;i++)line([[-21+i*4,-32-i*2],[-6+i*4,-23-i*2]],'#9e8c60',.7);
    pot(19,5,1.1);
  }

  if(b.type==='reed') {
    box(0,0,25,12.5,3,'#d4c18d','#aa9869','#baaa79');
    for(let k=0;k<6;k++){
      const a=-17+k*6,z=(k%2)*3;
      for(let j=0;j<3;j++)line([[a+j,z],[a+j-3,-25-j*2]],'#b5ad70',2);
      line([[a-3,-17],[a+2,-15]],'#826b49',1.5);
    }
    line([[-23,0],[-23,-33],[3,-20],[3,11]],'#8f7950',2);
    poly([[-26,-35],[-3,-46],[13,-37],[-10,-25]],'#bca770');
    for(let i=0;i<7;i++)line([[-25+i*3,-34-i*1.5],[-10+i*3,-26-i*1.5]],'#d6c58c',1);
    box(13,6,10,5,8,'#e2d098','#af9e6b','#c7b87d');
    pot(-11,13,.8);
  }

  if(['fishing','hunting','logging','quarry'].includes(b.type)) {
    const fishing=b.type==='fishing',hunting=b.type==='hunting',logging=b.type==='logging';
    if(b.type==='quarry') {
      line([[-19,2],[-19,-39],[7,-27]],'#7e694b',2.4);line([[-19,-37],[7,-25],[7,-8]],'#a38b5b',1.5);
      box(7,-3,5,2.5,8,'#bbb9a1','#8b9186','#a5ad9b');
    } else {
      box(0,0,25,12.5,3,'#c4b385','#9c8962','#b39e71');
      const h=23+(level-1)*5;
      box(-3,-1,16,8,h,'#c7b080','#99825a','#b49b6d');
      poly([[-24,-h-2],[-5,-h-24],[19,-h-3],[-2,-h+8]],fishing?'#b5ba92':hunting?'#a98259':'#8d9b73');
      for(let i=0;i<7;i++)line([[-22+i*5,-h-1+i*.4],[-5+i*3,-h-22+i*2.7]],'#d4c18c',.8);
      poly([[0,-12],[8,-16],[8,4],[0,8]],'#635b43');
      if(fishing){
        for(let i=0;i<5;i++)box(17-i*3,5+i*1.5,9,1.5,2,'#cbb382','#987e53','#b29b6c');
        line([[19,4],[24,-31]],'#816f4e',1.3);line([[24,-31],[29,-4]],'#d8d4b0',.7);
        for(let i=0;i<5;i++)line([[-21+i*4,-16],[-13+i*4,3]],'#c4c7a1',.7);
        for(let i=0;i<4;i++)line([[-20,-14+i*4],[-3,-5+i*4]],'#c4c7a1',.7);
        pot(-19,7,1);
      } else if(hunting){
        line([[12,8],[12,-20],[24,-26],[24,2]],'#7e6949',1.8);
        poly([[13,-18],[17,-17],[22,-22],[23,-7],[18,-2],[14,-5]],'#b88d5b');
        line([[-20,4],[-24,-20]],'#745f44',1.8);line([[-24,-20],[-16,-17]],'#b5ab8b',2);
        line([[18,-6],[18,-16]],'#8a6747',.8);
      } else {
        for(let i=0;i<5;i++){box(10+i*2,9-i*2,10,2,4,'#b79c66','#7d6848','#9f8254');line([[3+i*2,6-i*2],[18+i*2,-1-i*2]],'#dbc48c',1);}
        box(-20,7,6,3,10,'#c4ac78','#8c754e','#a68d5d');
        line([[-20,-2],[-14,-20]],'#796348',2);poly([[-16,-22],[-8,-21],[-10,-15],[-17,-17]],'#b5b9a8');
      }
      if(night>.12)glow(4,-5,22);
    }
  }

  if(b.type==='shrine'||b.type==='ziggurat') {
    const big=b.type==='ziggurat',levels=(big?4:2)+(level-1),step=big?13:11;
    for(let l=0;l<levels;l++){
      const w=(big?29:26)-l*(big?4.5:7);
      const kind=big||level>=3?'fired':level===2?'mud':null;
      if(kind)masonryBox(r,x,y-l*step*q,w*q,w*.5*q,step*q,kind,q);
      else box(0,-l*step,w,w*.5,step,l%2?'#e0c78f':'#ead3a2',l%2?'#b4925c':'#bea475',l%2?'#cfac73':'#dac18d');
      line([[-w,-(l+1)*step+3],[0,-(l+1)*step+w*.5+3],[w,-(l+1)*step+3]],'#f0ddaf',1);
      if(big&&l<3)for(let i=0;i<5-l;i++)box(-w+5+i*7,-l*step-2+(i*3.5),1.2,.6,6,'#d4a275','#8e5943','#b77a54');
    }
    const h=levels*step;
    box(0,-h,12,6,22,'#e7d3a2','#3e7a7f','#579290');
    for(let i=0;i<4;i++)poly([[-11+i*3,-h-20+i*1.5],[-9.5+i*3,-h-19.25+i*1.5],[-9.5+i*3,-h-2+i*1.5],[-11+i*3,-h-2.75+i*1.5]],'#c8bd87');
    box(0,-h-22,14,7,4,'#edce74','#bfa35e','#d6b96b');
    poly([[2,-h-13],[8,-h-16],[8,-h+1],[2,-h+4]],night>.12?'#f0bd61':'#354e4a');
    poly([[-5,14],[5,9],[5,-h+1],[-5,-h+6]],'#ead4a1');
    for(let i=0;i<h/3;i++)line([[-5,12-i*3],[5,7-i*3]],'#b39a67',1);
    line([[0,-h-26],[0,-h-40]],'#a2894e',1.6);
    c.fillStyle='#f1cc75';c.beginPath();c.arc(x,y-(h+43)*q,4*q,0,7);c.fill();
    for(const a of [-19,19]){
      box(a,6,3,1.5,10,'#d9bd7e','#aa8e56','#bfa46c');
      poly([[a-2,-5],[a,-12-(r.reduce?0:Math.sin(t*4+a)*1.5)],[a+2,-5]],'#efb753');
      glow(a,-8,27);
    }
    if(night>.12)glow(4,-h-7,big?40:30);
  }

  if(b.type==='garden') {
    r.tile(b.x,b.y,'#9eaf75');
    box(0,0,26,13,3,'#b8c08a','#9b9e69','#a9ad76');
    box(0,-2,11,5.5,2,'#9ec1af','#b3b78b','#bbc393');
    if(isStrictSumer(state))for(const p of orchardPalms(b,state).sort((a,d)=>a.x+a.y-d.x-d.y)){
      const dx=p.x-b.x,dy=p.y-b.y;r.palm(x+(dx-dy)*30*q,y+(dx+dy)*15*q,.72*p.growth,t);
    }else{r.palm(x-14*q,y-4*q,.85,t);r.palm(x+15*q,y-2*q,.95,t);r.palm(x-2*q,y+9*q,.72,t);}
    for(let k=0;k<7;k++){c.fillStyle=k%2?'#c9b970':'#d9cda0';c.beginPath();c.arc(x+(-19+seed(k,2)*38)*q,y+(-6+seed(k,3)*16)*q,1.3*q,0,7);c.fill();}
    box(-13,8,7,3.5,4,'#d9c795','#b9a677','#c9b888');
  }

  if(b.type==='depot') {
    box(0,0,27,13.5,3,'#d6c398','#ad966c','#c2ac81');
    box(-20,-2,4,2,13,'#d4bb87','#a18a61','#bea16d');
    box(21,-2,4,2,13,'#d4bb87','#a18a61','#bea16d');
    for(const a of [-18,18])line([[a,0],[a,-29]],'#806a43',2.2);
    poly([[-24,-26],[1,-37],[25,-25],[0,-13]],'#b2aa78');
    for(let i=0;i<5;i++)line([[-21+i*5,-27-i*2],[3+i*5,-15-i*2]],'#d0c699',1);
    for(let i=0;i<4;i++)pot(-13+i*8,5+(i%2)*3,.9);
    box(0,10,11,4,5,'#dbc78f','#ab925b','#c2ab73');
    if(night>.12)glow(0,-6,20);
  }

  if(b.type==='granary') {
    box(0,0,26,13,4,'#d6bf8e','#b49b68','#c5ac78');
    for(let i=-1;i<2;i++) {
      const a=i*13;
      box(a,-2,8,4,36+(level-1)*10,'#e1c99a','#b99b69','#d3b781');
      c.fillStyle='#cfb884';c.beginPath();c.ellipse(x+a*q,y-(38+(level-1)*10)*q,8*q,4*q,0,0,7);c.fill();
      c.fillStyle='#766b4b';c.beginPath();c.ellipse(x+a*q,y-(38+(level-1)*10)*q,3*q,1.6*q,0,0,7);c.fill();
      line([[a-7,-27],[a,-23.5],[a+7,-27]],'#b59664',1);
      poly([[a+1,-8],[a+5,-10],[a+5,-2],[a+1,0]],'#81724f');
    }
    box(0,8,18,6,4,'#e1c995','#b7a06b','#ccb381');
    for(let k=0;k<5;k++)box(-17+k*7,7+seed(k,2)*3,4,2,4+seed(k,3)*4,'#d1bf83','#ab9c68','#bfaf76');
    pot(23,4,1.1);
  }
  if(level>1){
    // Additional masonry and a readable tablet remain inside the tile footprint.
    if(!['house','field','garden'].includes(b.type))for(let i=0;i<level-1;i++)line([[-23,-8-i*5],[0,3.5-i*5],[23,-8-i*5]],'#eed9aa',1.6);
    if(b.type==='field')for(let i=0;i<level-1;i++)box(-18+i*8,3,3,1.5,9+i*2,'#d9c78b','#a18f59','#bba96a');
    if(b.type==='garden')box(14,-4,5,2.5,7+(level-1)*3,'#dac896','#a5a774','#c2bc89');
    box(0,11,6,3,7,'#e9d5a7','#ad8c59','#ceb17b');
    c.fillStyle='#665337';c.textAlign='center';c.font=`bold ${Math.max(6,7*q)}px Georgia`;c.fillText(level===2?'II':'III',x,y+9*q);
  }
  drawBuildingFinish(r,b,state);fence?.(true);
  c.restore();
}
