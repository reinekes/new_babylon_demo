import {buildingKey,isOperational} from './definitions.js';
import {fieldCalendar} from './crop-calendar.js';
import {shouldThresh} from './agriculture.js';
import {outputRoom} from './building-inventory.js';
import {cargoTrip} from './supply-atlas.js';

const amount=(queue,key)=>queue?.reduce((n,p)=>n+(p.field===key?p.amount:0),0)||0;
export const chainFields=s=>s.buildings.filter(b=>b.type==='field'&&isOperational(b));
export function grainChain(s,field){
 const key=buildingKey(field),stores=[],homes=[],trips=[],meals=[];
 const cycle=Math.floor((s.simTime-30+1e-8)/60);
 for(const b of s.buildings){
  const stock=amount(b.grainStock,key),pantry=amount(b.grainPantry,key);
  const dinner=b.grainDinner?.day===cycle?amount(b.grainDinner.fields,key):0;
  if(stock)stores.push({site:b,amount:stock});
  if(pantry)homes.push({site:b,amount:pantry});
  if(dinner)meals.push({site:b,amount:dinner});
 }
 for(const c of s.citizens){
  const carried=amount(c.grainCargo,key)+amount(c.grainPantry,key);
  if(carried){
   const trip=cargoTrip(c);
   const job=c.districtJob&&s.district?.jobs.find(q=>q.id===c.districtJob);
   const source=job?.source||c.pantryOrigin;
   trips.push({site:c,amount:carried,source,target:trip?.target});
  }
 }
 const byAmount=(a,b)=>b.amount-a.amount;
 const output=field.workshopStock?.output?.food||0;
 const room=outputRoom(field,'food');
 const threshing=field.crop?.sheaves>0&&shouldThresh(s,field,room);
 return {field,key,room,threshing,harvest:s.season===fieldCalendar(s,field).harvest,sheaves:field.crop?.sheaves||0,standing:field.crop?.remaining||0,output,
  workers:s.citizens.filter(c=>c.work===key||c.workplace===key).length,
  stores:stores.sort(byAmount),homes:homes.sort(byAmount),trips:trips.sort(byAmount),meals:meals.sort(byAmount)};
}

// Select an example with several observable stages. No inferred freight legs.
export function exampleField(s,fields){
 const scores=new Map();
 function add(parts,bits){
  for(const p of parts||[])scores.set(p.field,(scores.get(p.field)||0)|bits);
 }
 for(const b of s.buildings){add(b.grainStock,4);add(b.grainPantry,8);add(b.grainOutput,2);}
 for(const c of s.citizens){add(c.grainCargo,16);add(c.grainPantry,16);}
 const score=f=>(scores.get(buildingKey(f))||0)+(f.crop?.sheaves>0?1:0);
 return fields.reduce((a,b)=>!a||score(b)>score(a)?b:a,null);
}

const colors={field:'#ffda79',stores:'#99d7ff',trips:'#ffb45c',homes:'#68efbb',meals:'#fdbadf'};
const total=rows=>rows.reduce((n,r)=>n+r.amount,0);
const names=t=>({field:t('Поле','Field'),stores:t('Склады','Stores'),trips:t('В пути','Transit'),homes:t('В домах','Homes'),meals:t('Ужин','Dinner')});

export function createGrainMap(world,renderer,t){
 const canvas=document.createElement('canvas');
 canvas.id='grain-map';canvas.hidden=true;canvas.setAttribute('aria-hidden','true');world.append(canvas);
 let model,fields,stage='field',id,dirty=true,time,view;
 const fmt=n=>n>0&&n<.1?'<0.1':Number(n).toLocaleString(t('ru','en'),{maximumFractionDigits:1});
 const button=(key,label,attrs='')=>`<button data-order="grain-${key}" ${attrs}>${label}</button>`;
 const identity=row=>stage==='trips'?row.site.id:buildingKey(row.site);
 const rows=()=>stage==='field'?[{site:model.field,amount:model.output}]:model[stage];
 const selected=()=>rows().find(r=>identity(r)===id)||rows()[0];
 function update(s,key){
  fields=chainFields(s);
  const field=fields.find(b=>buildingKey(b)===(key||model?.key))||exampleField(s,fields);
  if(!field){model=null;canvas.hidden=true;return;}
  if(key||model?.key!==buildingKey(field)){stage='field';id=undefined;}
  model=grainChain(s,field);
  if(!rows().length)stage='field';
  id=identity(selected());dirty=true;canvas.hidden=false;
 }
 function focus(wide=false){
  if(!model)return;
  const site=selected().site;
  renderer.focusOn(site.x,site.y);
  if(renderer.camera){renderer.camera.radius=wide?96:47;renderer.camera.beta=.67;}
 }
 function controls(){
  if(!model)return '';
  const m=model,labels=names(t),row=selected(),point=row.site;
  const label=stage==='trips'?t('Носильщик №','Carrier #')+point.id:labels[stage]+' · '+buildingKey(point);
  let tip=t('Снопы · ','Sheaves · ')+fmt(m.sheaves);
  if(m.sheaves>0){
   if(m.room<1e-7)tip+=t(' · вывези зерно с поля',' · clear field output');
   else if(!m.workers)tip+=t(' · нет работников на поле',' · no field workers');
   else if(!m.threshing&&m.harvest&&m.standing>0)tip+=t(' · сначала жатва',' · harvest first');
   else if(!m.threshing)tip+=t(' · обмолот отложен',' · threshing deferred');
   else tip+=t(' · к обмолоту',' · ready to thresh');
  }else if(m.standing>0)tip=t('Осталось срезать · ','Standing crop · ')+fmt(m.standing);
  const route=stage==='trips'&&row.target?(row.source||'…')+' → '+row.target:'';
  const details=stage==='field'?t('Выбери поле на карте или этап выше.','Pick a field or stage above.'):
   fmt(row.amount)+t(' ед. с этого поля',' units from this field')+(stage==='meals'?t(' · последний ужин',' · last dinner'):route?' · '+route:'');
  const stages=Object.keys(labels).map(k=>{
   const n=k==='field'?m.output:total(m[k]);
   return button(k,`<b>${fmt(n)}</b>${k==='field'?t('Готово','Ready'):labels[k]}`,`style="--tone:${colors[k]}" aria-pressed="${stage===k}" ${k!=='field'&&!n?'disabled':''}`);
  }).join('');
  const count=stage==='field'?fields.length:rows().length;
  const i=stage==='field'?fields.indexOf(m.field):rows().indexOf(row);
  return `<div class="cc-body grain-card"><div class="atlas-title"><strong>${t('Путь зерна','Grain trail')}</strong><button data-order="wards">${t('Районы','Districts')}</button><button data-order="close" aria-label="${t('Закрыть','Close')}">×</button></div>
  <div class="grain-source">${button('source',t('Поле ','Field ')+m.key+' ↗')}<span>${tip}</span></div>
  <div class="grain-stages">${stages}</div>
  <div class="grain-step">${button('prev','‹','aria-label="'+t('Назад','Previous')+'"')} ${button('focus',label+' · '+(i+1)+'/'+count+' ⌖')}${button('next','›','aria-label="'+t('Далее','Next')+'"')}</div>
  <small>${details}</small>
  <small>${t('Пунктир — связь с полем · линия — рейс','Dots show origin · lines show trips')}</small></div>`;
 }
 function action(s,k){
  if(!model)return;
  if(k==='source'||k==='field'){stage='field';id=model.key;}
  if(['stores','trips','homes','meals'].includes(k)&&model[k].length){stage=k;id=identity(rows()[0]);}
  if(k==='prev'||k==='next'){
   const d=k==='prev'?-1:1;
   if(stage==='field')update(s,buildingKey(fields[(fields.indexOf(model.field)+d+fields.length)%fields.length]));
   else {const a=rows();id=identity(a[(a.indexOf(selected())+d+a.length)%a.length]);}
  }
  focus(stage==='field');
 }
 function pick(s,tile){
  const key=tile.x+','+tile.y;
  if(fields.some(b=>buildingKey(b)===key)){update(s,key);return;}
  for(const k of ['trips','homes','stores','meals']){
   const row=model[k].find(r=>k==='trips'?r.site.id===tile.citizenId:buildingKey(r.site)===key);
   if(row){stage=k;id=identity(row);return;}
  }
 }
 function paint(s){
  if(!model||canvas.hidden)return;
  const w=Math.round(renderer.w),h=Math.round(renderer.h),d=Math.min(1.5,devicePixelRatio||1);
  if(!w||!h)return;
  const ctx=canvas.getContext('2d');
  if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){
   canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);ctx.scale(d,d);dirty=true;
  }
  const camera=renderer.scene?.getTransformMatrix().m.join(',')||[renderer.zoom,renderer.pan.x,renderer.pan.y].join(',');
  if(!dirty&&time===s.simTime&&view===camera)return;
  dirty=false;time=s.simTime;view=camera;
  const project=p=>renderer.ctx?renderer.point(p.x+.5,p.y+.5,0):renderer.projectWindPoint(p);
  ctx.clearRect(0,0,w,h);ctx.fillStyle='#061d3158';ctx.fillRect(0,0,w,h);
  const from=project(model.field),pins=[];
  const labels=names(t);
  ctx.lineCap='round';ctx.lineJoin='round';
  for(const field of fields){
   const p=project(field);if(!p)continue;
   ctx.fillStyle='#ffe2a0a6';ctx.fillRect(p.x-2,p.y-2,4,4);
  }
  function link(p,color){
   if(!from||!p)return;
   const lift=Math.min(60,Math.hypot(p.x-from.x,p.y-from.y)*.18);
   ctx.beginPath();ctx.moveTo(from.x,from.y);ctx.quadraticCurveTo((from.x+p.x)/2,(from.y+p.y)/2-lift,p.x,p.y);
   ctx.strokeStyle=color+'c0';ctx.lineWidth=2;ctx.setLineDash([1,6]);ctx.stroke();ctx.setLineDash([]);
  }
  for(const k of ['stores','homes','meals']){
   if(k==='meals'&&stage!=='meals')continue;
   for(const [rank,r] of model[k].entries()){
    const p=project(r.site);if(!p)continue;
    const active=k===stage&&id===buildingKey(r.site);
    if(active||stage==='field'&&rank<5)link(p,colors[k]);
    pins.push({p,k,active,n:r.amount});
   }
  }
  for(const c of s.citizens){
   if(!c.grainPantry&&!c.grainCargo)continue;
   const n=amount(c.grainCargo,model.key)+amount(c.grainPantry,model.key);
   if(!n)continue;
   const p=project(c);if(!p)continue;
   const trip=cargoTrip(c);
   if(trip?.kind==='food'){
    if(stage==='trips'&&id===c.id){
     const site=s.buildings.find(b=>buildingKey(b)===trip.target);
     const target=site&&project(site);
     if(target){
      ctx.beginPath();ctx.arc(target.x,target.y,12,0,Math.PI*2);
      ctx.strokeStyle=colors.trips;ctx.lineWidth=3;ctx.stroke();
     }
    }
    ctx.beginPath();ctx.moveTo(p.x,p.y);
    for(const point of trip.route.slice(trip.index)){
     const q=project(point);if(!q)break;ctx.lineTo(q.x,q.y);
    }
    ctx.lineWidth=5;ctx.strokeStyle='#142332bb';ctx.stroke();ctx.lineWidth=2.5;ctx.strokeStyle=colors.trips;ctx.stroke();
   }
   pins.push({p,k:'trips',active:stage==='trips'&&id===c.id,n});
  }
  if(from)pins.push({p:from,k:'field',active:stage==='field',n:model.output});
  for(const {p,k,active,n} of pins.sort((a,b)=>Number(a.active)-Number(b.active))){
   const {x,y}=p,r=active?10:k==='field'?8:6;
   ctx.globalAlpha=stage==='field'||stage===k||k==='field'?1:.45;
   ctx.beginPath();
   if(k==='stores')ctx.rect(x-r,y-r,2*r,2*r);
   else if(k==='trips'){ctx.moveTo(x,y-r-2);ctx.lineTo(x+r+2,y);ctx.lineTo(x,y+r+2);ctx.lineTo(x-r-2,y);ctx.closePath();}
   else ctx.arc(x,y,r,0,Math.PI*2);
   ctx.fillStyle=colors[k];ctx.fill();ctx.strokeStyle='#092537';ctx.lineWidth=2;ctx.stroke();
   if(!active)continue;
   ctx.beginPath();ctx.arc(x,y,16,0,Math.PI*2);ctx.lineWidth=2;ctx.strokeStyle='#fff3c6';ctx.stroke();
   const label=(k==='field'?labels.field+' '+model.key:labels[k]+' · '+fmt(n));
   ctx.font='600 13px system-ui';ctx.textAlign='center';
   const width=ctx.measureText(label).width+22;
   ctx.fillStyle='#092737f5';ctx.beginPath();ctx.roundRect(x-width/2,y-51,width,26,8);ctx.fill();ctx.strokeStyle=colors[k];ctx.lineWidth=1;ctx.stroke();
   ctx.fillStyle='#fff4d8';ctx.fillText(label,x,y-33);
  }
  ctx.globalAlpha=1;
 }
 return {update,controls,focus,action,pick,paint,hide(){canvas.hidden=true;model=null;}};
}
