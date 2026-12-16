import {clayPolicy} from './clay-policy.js';
import {buildingPlacement} from './engine.js';
import {mineralRemaining} from './mineral-stock.js';
import {availableExtractionSources,extractionStock} from './extraction-stock.js';
import {manualGatheringView} from './manual-gathering.js';
import {resourceIcon} from './resource-icons.js';
import {BUILDINGS,buildingKey,isOperational,isResidence} from './definitions.js';
import {workplaceLookup,connectedStock} from './city-diagnostics.js';
import {inputNeeds,productionOutputFits} from './building-inventory.js';
import {toolResource,workTool} from './axe-kit.js';
import {dryFishAmount} from './fish-drying.js';
import {craftLoad} from './textiles.js';
import {resourceLabel} from './resource-display.js';
import {buildingLabel,englishResources} from './ui-game-terms.js';

import {productionHistory} from './building-production-history.js';
import {MONTH_SECONDS} from './calendar.js';
import {constructionProgress} from './construction.js';
import {isStrictSumer} from './scenario-profiles.js';
import {artisanSummary} from './artisan.js';
import {weatherAt} from './environment.js';

// Use actual pit output across two previous seasons and the current one.
// Only existing deposits count. A transfer or a pottery delivery is not extraction.
export function clayForecast(s,pits=s.buildings){
 let stock=0,rate=0,unknown=false;
 const seen=new Set();
 for(const b of pits){
  if(b.type!=='clay'||b.construction?.kind==='new')continue;
  const before=stock;
  for(const d of availableExtractionSources(s,b)){
   const key=buildingKey(d);
   if(seen.has(key))continue;
   seen.add(key);
   stock+=extractionStock(s,d,'clay').stock;
  }
  if(stock===before)continue;
  const history=productionHistory(s,b).filter(r=>r.known);
  const start=b.productionAnnual?.started,first=history[0];
  const offset=start&&start.year===first?.year&&start.season===first.season?start.elapsed:0;
  const days=((history.length-1)*3+((s.seasonElapsed||0)-offset)/MONTH_SECONDS)*(s.calendarDaysPerMonth||30);
  if(!history.length||days<1){unknown=true;continue;}
  rate+=history.reduce((n,r)=>n+(r.resources.clay||0),0)/days;
 }
 if(unknown||!Number.isFinite(stock))return {stock,rate:null,days:null};
 return {stock,rate,days:stock===0?0:rate>0?stock/rate:null};
}

export function clayDays(days,t){
 return (days<.1?'<0.1':'≈ '+fmt(days))+t(' дн.',' d');
}

function potteryStatus(s,b,info,t){
 const v=artisanSummary(b);
 if(!v)return null;
 const names={forming:t('Формовка','Shaping'),drying:t('Сушка','Drying'),firing:t('Обжиг','Firing'),cooling:t('Остывание','Cooling'),ready:t('Ждёт вывоза','Awaiting pickup')};
 const rain=!b.coveredDryer&&v.stage==='drying'&&weatherAt(s).type==='rain';
 const full=['idle','forming'].includes(v.stage)&&!productionOutputFits(s,b);
 const active=['cooling','firing'].includes(v.stage)||v.stage==='drying'&&!rain||v.stage==='forming'&&info.working>0&&!full;
 const needs=missing(b);
 const issue=rain?'rain':v.stage==='ready'||full?'storage':active?null:info.why.code;
 const reason=rain?t('Пауза из-за дождя','Paused by rain'):full?t('Нужен вывоз','Pickup needed'):
  v.stage==='idle'&&needs.length?needs.map(([r,n])=>resources(r,t)+' × '+fmt(n)).join(' · '):
  t(info.why.label,english[info.why.code]||'Inspect building');
 const progress=v.duration?' · '+Math.floor(100*v.elapsed/v.duration)+'%':'';
 const stage=names[v.stage]||t('Ожидание','Waiting');
 const text=stage+progress+(b.coveredDryer?t(' · под навесом',' · covered'):'')+(active||v.stage==='ready'?'':' · '+reason);
 return {text,active,issue,urgent:blockers.has(issue),stage:v.stage,working:info.working,assigned:info.assigned};
}

function productionLoad(s,group,row,t){
 if(group.k==='clay'&&row&&!row.b.construction&&s.calendarDaysPerMonth===1){
  const f=clayForecast(s,[row.b]);
  if(!f.stock)return '';
  const label=f.rate===null?t('Собираем данные о добыче','Collecting output data'):!f.rate?t('Нет недавней добычи','No recent extraction'):
   t('До истощения ','Until depleted ')+clayDays(f.days,t)+' · '+(f.rate<.1?'<0.1':fmt(f.rate))+t(' в день',' per day');
  return `<div class="prod-load">${label}</div>`;
 }
 if(group.k!=='pottery'||!row)return '';
 const counts=new Map();
 for(const r of group.rows)if(!r.active){
  const label=({rain:t('Дождь','Rain'),storage:t('Вывоз','Pickup'),input:t('Сырьё','Inputs'),water:t('Вода','Water'),worker:t('Работники','Staff'),delivery:t('В пути','Travel'),path:t('Дорога','Road')})[r.issue]||t('Прочее','Other');
  counts.set(label,(counts.get(label)||0)+1);
 }
 const reasons=[...counts].map(([label,n])=>label+' '+n).join(' · ');
 const busy=group.rows.filter(r=>r.active).length,total=group.rows.length;
 return `<div class="prod-load">${t('В работе','Active')} <b>${busy}/${total}</b> · ${t('Пауза','Paused')} ${total-busy}
 <meter min="0" max="${total}" value="${busy}" aria-label="${t('Дворы в работе','Active yards')}"></meter></div>${reasons?`<small>${reasons}</small>`:""}`;
}

const lines=[
 ['Керамика','Pottery',['clay','pottery','sickles'],['clay','reed','water','pottery']],
 ['Кирпич','Bricks',['clay','brickyard','kiln','sites'],['clay','reed','water','brick','firedBrick']],
 ['Одежда','Clothes',['sheepfold','weaver','tailor','clothing'],['wool','cloth','clothing']],
 ['Рыба','Fish',['fishing','racks','reserve'],['food']],
 ['Пиво','Beer',['field','brewery','beer'],['food','pottery','water','beer']],
 ['Инструменты','Tools',['market','coppersmith','tools'],['copper','axe','chisel','blade']]
];
const labels={
 clay:['Глина','Clay'],pottery:['Гончары','Potters'],sickles:['Серпы','Sickles'],
 brickyard:['Сырец','Raw brick'],kiln:['Обжиг','Kiln'],sites:['Стройки','Sites'],
 sheepfold:['Шерсть','Wool'],weaver:['Ткань','Cloth'],tailor:['Пошив','Tailor'],
 clothing:['Дома','Homes'],fishing:['Улов','Catch'],racks:['Сушка','Racks'],reserve:['Амбары','Stores'],
 field:['Поля','Fields'],brewery:['Варка','Brew'],beer:['Дома','Homes'],
 market:['Ввоз','Imports'],coppersmith:['Медь','Copper'],tools:['В работе','Tools']
};
const blockers=new Set(['worker','input','water','storage','path','kilnFire','kilnRepair','kilnBanked','depleted']);
const fmt=n=>String(Math.round(n*10)/10);
const english={worker:'No worker here',input:'Waiting for supplies',water:'Water needed',storage:'Storage full',path:'Check road access',kilnFire:'Fire',kilnRepair:'Repair required',kilnBanked:'Kiln stopped',depleted:'Deposit exhausted',night:'Night rest',season:'Between seasons',drying:'Drying',firing:'Firing',delivery:'In transit',working:'Working',away:'Worker away'};
const resources=(k,t)=>t(resourceLabel(k),englishResources[k]||k);
const missing=b=>Object.entries(inputNeeds(b)).filter(([k,n])=>
 n>1e-7&&!['axe','chisel','blade'].includes(k)&&(k!=='copper'||b.type==='coppersmith'));
const icons=['pottery','brick','clothing','food','beer','copper'];
export function claySites(s){
 const yards=s.buildings.filter(b=>b.type==='pottery'&&isOperational(b));
 const distance=d=>Math.min(Infinity,...yards.map(b=>Math.hypot(b.x-d.x,b.y-d.y)));
 return (s.world?.deposits||[]).filter(d=>d.kind==='clay'&&mineralRemaining(s,'clay',d.x,d.y)>1e-8&&
  !buildingPlacement(s,'clay',d.x,d.y,true).reason).sort((a,b)=>distance(a)-distance(b));
}
export function productionLineFor(b){
 return ({clay:0,pottery:0,brickyard:1,kiln:1,sheepfold:2,weaver:2,tailor:2,fishing:3,brewery:4,coppersmith:5})[b.type];
}
function matches(b,k){
 if(k==='sites')return !!(b.construction?.required?.brick||b.construction?.required?.firedBrick);
 if(!isOperational(b))return false;
 switch(k){
  case 'sickles':return b.type==='field'&&!!b.sickle;
  case 'tools':return !!workTool(b);
  case 'clothing':case 'beer':return isResidence(b)&&b.householdStock?.[k]>0;
  case 'racks':return b.type==='fishing'&&(b.fishRack?.enabled||b.fishRack?.batch||dryFishAmount(b)>0);
  case 'reserve':return b.type==='granary'&&(b.fishReserveOpen||dryFishAmount(b)>0);
  case 'market':return b.type==='market'||b.type==='harbor';
  default:return b.type===k;
 }
}
function status(s,b,k,lookup,t){
 const row=(text,urgent=false)=>({b,key:buildingKey(b),text,urgent});
 if(k==='sickles'){
  const v=b.sickle;
  return row(v.edge>0?t('Кромка серпа · ','Sickle edge · ')+fmt(v.edge):v.pottery>=1?t('Сосуд на месте · нужен цикл ремонта','Vessel ready · repair pending'):t('Серп затупился · нужен 1 сосуд','Blunt sickle · needs 1 vessel'),!v.edge);
 }
 if(k==='sites'){
  const q=b.construction;
  const waiting=['brick','firedBrick'].filter(r=>q.required[r]>(q.delivered?.[r]||0)+1e-7);
  return row(waiting.length?t('Осталось доставить · ','Still needed · ')+waiting.map(r=>resources(r,t)+' '+fmt(q.required[r]-(q.delivered?.[r]||0))).join(' · '):t('Кирпич доставлен','Bricks delivered'),!!waiting.length);
 }
 if(k==='tools')return row(resources(toolResource(b),t)+' · '+t('кромка ','edge ')+fmt(workTool(b).edge||0),!workTool(b).edge);
 if(k==='clothing'||k==='beer')return row(t('Дома · ','At home · ')+fmt(b.householdStock[k]));
 if(k==='reserve'||k==='racks')return row(t('Сухая рыба · ','Dried fish · ')+fmt(dryFishAmount(b))+(b.fishRack?.batch?t(' · сушится ',' · drying ')+fmt(b.fishRack.batch.amount):''));
 if(k==='market')return row(t('Медь к выдаче · ','Copper awaiting pickup · ')+fmt((s.trade?.deliveries||[]).filter(q=>q.market===buildingKey(b)&&q.resource==='copper').reduce((n,q)=>n+q.remaining,0)));
 if(k==='pottery'&&b.construction?.kind==='dryer')return row(t('Строим навес','Building shelter')+' · '+Math.floor(100*constructionProgress(b).ratio)+'%');
 const info=lookup(b),why=info?.why;
 if(!why)return row(t('Проверь карточку здания','Inspect building'));
 if(k==='pottery'){
  const detail=potteryStatus(s,b,info,t);
  if(detail)return {...row(detail.text),...detail};
 }
 const needs=['input','water'].includes(why.code)?missing(b):[];
 const note=needs.length?needs.map(([r,n])=>resources(r,t)+' × '+fmt(n)).join(' · '):'';
 return {...row(t(why.label,english[why.code]||'Inspect building')+(note?' · '+note:'')+' · '+t('на месте ','working ')+info.working,blockers.has(why.code)),issue:why.code};
}
export function productionReport(s,line,t=(a,b)=>a){
 const lookup=workplaceLookup(s);
 return lines[line][2].map(k=>{
  const rows=s.buildings.filter(b=>matches(b,k)).map(b=>status(s,b,k,lookup,t));
  rows.sort((a,b)=>Number(b.urgent)-Number(a.urgent));
  return {k,rows,alerts:rows.filter(r=>r.urgent).length};
 });
}

// Only an owned load and a real leg may draw a route.
export function productionTrips(s,line,keys){
 const jobs=new Map((s.district?.jobs||[]).map(q=>[q.id,q])),out=[];
 for(const c of s.citizens){
  let resource,target,source,route=c.route,index=c.routeIndex;
  const job=jobs.get(c.districtJob);
  if(job&&c.phase==='toDistrictStore'&&c.cargo?.[job.resource]>0){
   resource=job.resource;target=job.target;source=job.source;
   if(line===3&&!job.fishLot&&!c.fishCargo?.some(n=>n>0)&&!s.buildings.some(b=>b.type==='fishing'&&buildingKey(b)===source))continue;
  }else if(c.craftSite&&craftLoad(c)>0&&c.phase==='toWork'){
   resource=c.craftMaterial||(c.craftCloth?'cloth':'wool');target=c.craftSite;
  }else if(c.waterTrip?.phase==='deliver'&&c.waterTrip.load>0){
   resource='water';target=c.waterTrip.target;route=c.waterTrip.route;index=c.waterTrip.index;
  }else if(c.site&&c.phase==='toSite'&&(c.buildCargo?.brick||c.buildCargo?.firedBrick)){
   resource=c.buildCargo.brick?'brick':'firedBrick';target=c.site;
  }
  // A field also ships ordinary food. Count only brewery inputs and beer
  // deliveries here, never a family's unrelated water or dinner trips.
  if(line===4&&resource!=='beer'&&!s.buildings.some(b=>b.type==='brewery'&&buildingKey(b)===target))continue;
  if(lines[line][3].includes(resource)&&(keys.has(source)||keys.has(target))&&route?.length)
   out.push({carrier:c,resource,route,index,target,source});
 }
 return out;
}

function advice(row,k,t){
 if(!row)return ({
  racks:t('Включи сушку в рыболовном дворе.','Enable drying at a fishing hut.'),
  reserve:t('Открой рыбный резерв в амбаре.','Open a fish reserve in a granary.'),
  sites:t('Сейчас нет строек, которым нужен кирпич.','No current sites require bricks.'),
  clothing:t('В домах нет запаса одежды.','No clothing stored at home.'),
  beer:t('В домах нет запаса пива.','No beer stored at home.'),
  tools:t('Нет мастерских с комплектом инструментов.','No workplaces with tool kits.'),
  sickles:t('Нет полей с серпами.','No fields with sickles.')
 })[k]||t('Нет готовых построек этого этапа.','No completed buildings for this stage.');
 if(k==='sickles'&&row.urgent)return t('Проверь сосуды в гончарнях и на складах.','Check pottery yards and stores for vessels.');
 if(k==='fishing'&&!row.b.fishRack?.enabled)return t('Сушку можно включить в карточке двора.','Enable drying in the fishing hut.');
 if(k==='clay'&&row.issue==='depleted')return t('Добыча закончена. Выбери другую залежь.','Pit exhausted. Find another deposit.');
 if(row.issue==='depleted')return t('Переведи работников на другую залежь.','Move workers to another deposit.');
 if(row.issue==='worker')return t('Проверь назначения и занятость жителей.','Check assignments and availability.');
 if(row.issue==='water')return t('Проверь подвоз воды.','Check water deliveries.');
 if(row.issue==='storage')return t('Освободи место на доступном складе.','Free space at a connected store.');
 if(row.issue==='path')return t('Проверь дорогу к складу и жилью.','Check roads to storage and homes.');
 if(row.issue==='input')return t('Проверь запас сырья и подвоз.','Check supplies and deliveries.');
 return t('Выбери постройку на карте или стрелками.','Select a site on the map or use the arrows.');
}

export function createProductionMap(world,renderer,t){
 const canvas=document.createElement('canvas');
 canvas.id='production-map';canvas.hidden=true;canvas.setAttribute('aria-hidden','true');world.append(canvas);
 let prospect=null;
 let line=0,stage=1,selected,report,keys,dirty=true,stamp,time;
 const current=()=>report[stage].rows.find(r=>r.key===selected);
 const name=r=>buildingLabel(r.b.type,BUILDINGS[r.b.type]?.name||r.b.type,t('ru','en'));
 function refresh(s){
  report=productionReport(s,line,t);
  keys=new Set(report.flatMap(a=>a.rows.map(r=>r.key)));
  if(!current())selected=report[stage].rows[0]?.key;
  canvas.hidden=false;dirty=true;
 }
 function focus(){
  const site=prospect||current()?.b;if(!site)return;
  renderer.focusOn(site.x,site.y);
  if(renderer.camera){
   const camera=renderer.camera;
   camera.radius=80;camera.beta=.72;
   // On a narrow map the bottom sheet covers the centre. Move the
   // target toward the camera so the selected yard sits above it.
   if(renderer.w<=600){
    const shift=camera.radius*Math.tan(camera.fov/2)*.42;
    const distance=shift/(Math.cos(camera.beta)-Math.sin(camera.beta)*shift/camera.radius);
    camera.target.x+=Math.cos(camera.alpha)*distance;
    camera.target.z+=Math.sin(camera.alpha)*distance;
   }
  }
 }
 function start(s,n,key){
  prospect=null;line=n;stage=[1,1,1,0,1,1][line];selected=key;
  refresh(s);
  if(key)pick(key);
  focus();
 }
 function pick(key){
  prospect=null;
  const i=report[stage].rows.some(r=>r.key===key)?stage:report.findIndex(a=>a.rows.some(r=>r.key===key));
  if(i>=0){stage=i;selected=key;dirty=true;}
 }
 function action(s,id){
  if(id==='find'){
   const sites=claySites(s);
   prospect=sites[(sites.indexOf(prospect)+1)%sites.length]||null;
   dirty=true;focus();return;
  }
  prospect=null;
  if(id.startsWith('line-'))return start(s,Number(id.slice(5)));
  if(id.startsWith('step-')){stage=Number(id.slice(5));selected=report[stage].rows[0]?.key;}
  const a=report[stage].rows;
  if((id==='next'||id==='prev')&&a.length)selected=a[(a.indexOf(current())+a.length+(id==='next'?1:-1))%a.length].key;
  if(id==='alert'){
   const alerts=a.filter(r=>r.urgent);
   if(alerts.length)selected=alerts[(alerts.indexOf(current())+1)%alerts.length].key;
  }
  dirty=true;focus();
 }
 function controls(s){
  const btn=(k,label,on=false,attr='')=>`<button data-order="prod-${k}" aria-pressed="${on}" ${attr}>${label}</button>`;
  const group=report[stage],row=current(),rows=group.rows;
  const cargo=productionTrips(s,line,keys);
  const local=row?cargo.filter(x=>x.target===selected||x.source===selected):[];
  const deficit=row&&group.k==='sickles'&&row.urgent&&row.b.sickle.pottery<1?'pottery':
   row?.issue==='input'?missing(row.b).find(([k])=>k!=='water')?.[0]:null;
  const stock=deficit?resources(deficit,t)+t(' на связанных складах · ',' at connected stores · ')+fmt(connectedStock(s,row.b,deficit)):'';
  const risk=line===0&&clayPolicy(s);
  const clay=group.k==='clay';
  const notice=clay&&row&&row.issue!=='depleted'?t('В залежи · ','In deposit · ')+fmt(availableExtractionSources(s,row.b).reduce((n,d)=>n+extractionStock(s,d,'clay').stock,0)):stock||advice(row,group.k,t);
  const sites=clay?claySites(s):[];
  if(prospect&&!sites.includes(prospect))prospect=null;
  let search='';
  if(clay){
   search=sites.length?btn('find',prospect?t('Другая залежь','Next deposit'):t('Найти залежь','Find deposit')):'';
   if(!sites.length)search='<small>'+t('Нет свободной площадки 2 × 2. Проверь торговлю.','No available 2 × 2 site. Check trade.')+'</small>';
  }
  const plan=prospect&&buildingPlacement(s,'clay',prospect.x,prospect.y);
  const manual=prospect&&manualGatheringView(s,prospect.x,prospect.y);
  const preview=prospect?`<div class="prod-note">${t('Глина','Clay')} ${buildingKey(prospect)} · ${fmt(manual.remaining)} · ${sites.indexOf(prospect)+1}/${sites.length}</div>
   <small>${t('На складе · ','Stored · ')}${fmt(s.resources.clay)} / ${BUILDINGS.clay.clay} ${t('глины','clay')} · ${fmt(s.resources.reed)} / ${BUILDINGS.clay.reed} ${t('тростника','reeds')}</small>
   <div class="atlas-options">${search}${btn('build',t('Построить карьер','Build pit'),false,plan.reason?'disabled':'')}</div>
   <div class="atlas-options">${btn('back',t('К карьерам','Back to pits'))}${btn('gather',manual.active?t('Сбор назначен','Gathering ordered'):t('Собирать вручную','Gather by hand'),false,manual.active||manual.reason?'disabled':'')}</div>`:'';

  const deliveries=local.length?t('Рейсы у здания · ','Site trips · ')+local.length+' · '+[...new Set(local.map(x=>resources(x.resource,t)))].join(', '):'';
  return `<div class="cc-body prod-card"><div class="atlas-title"><strong>${t('Производство','Production')}</strong><button data-order="wards">${t('Районы','Districts')}</button><button data-order="close" aria-label="${t('Закрыть','Close')}">×</button></div>
  <div class="prod-lines">${lines.map(([ru,en],i)=>btn('line-'+i,resourceIcon(icons[i],{decorative:true})+t(ru,en),line===i)).join('')}</div>
  <div class="prod-steps">${report.map((g,i)=>btn('step-'+i,t(...labels[g.k])+'<b>'+g.rows.length+(g.alerts?' <em>! '+g.alerts+'</em>':'')+'</b>',stage===i,'title="'+t('Всего · ','Total · ')+g.rows.length+t(' · требуют внимания · ',' · need attention · ')+g.alerts+'"')).join('')}</div>
  ${risk&&!risk.reserve?`<div class="prod-note issue">${t('Свободных залежей нет. Проверь торговлю.','No spare deposits. Check trade.')}</div>`:risk?`<div class="prod-note issue">${t('В карьерах','In pits')} · ${fmt(risk.remaining)} &nbsp; ${t('Запас на карьер','Pit reserve')} · ${fmt(Math.min(risk.reserve,s.resources.clay))}/${risk.reserve}</div><small>${t('Излишки идут гончарам для ремонта серпов.','Surplus goes to potters for sickle repairs.')}</small>`:''}
  ${!preview?productionLoad(s,group,row,t):''}
  ${preview||`
  ${row?`<div class="grain-step">${btn('prev','‹',false,'aria-label="'+t('Назад','Previous')+'"')}${btn('focus',name(row)+' '+row.key+' · '+(rows.indexOf(row)+1)+'/'+rows.length)}${btn('next','›',false,'aria-label="'+t('Далее','Next')+'"')}</div>
  <div class="prod-note ${row.urgent?'issue':''}">${row.text}</div>`:''}
  <small>${row?.stage?t('На месте ','Working ')+row.working+t(' · назначено ',' · assigned ')+row.assigned+' · '+t('к вывозу ','for pickup ')+fmt((row.b.workshopStock?.output?.pottery||0)+row.b.artisan.ready):notice}</small>${deliveries?'<small>'+deliveries+'</small>':''}<div class="atlas-options">${search}${row?.stage&&isStrictSumer(s)&&!row.b.coveredDryer&&!row.b.construction?btn('dryer',t('Навес · 4 дерева + 8 тростника','Cover · 4 wood + 8 reeds')):''}${group.alerts?btn('alert',t('! Проверить · ','! Check · ')+group.alerts):''}${row?btn('inspect',t('Открыть ↗','Inspect ↗')):''}</div>
  `}
  <small>${t('Золотые линии · рейсы с грузом','Gold lines · loaded trips')} · ${cargo.length}</small></div>`;
 }
 function paint(s){
  if(canvas.hidden)return;
  const w=Math.round(renderer.w),h=Math.round(renderer.h),d=Math.min(1.5,devicePixelRatio||1);
  if(!w||!h)return;
  const ctx=canvas.getContext('2d');
  if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){
   canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);ctx.scale(d,d);dirty=true;
  }
  const view=renderer.scene?.getTransformMatrix().m.join(',')||[renderer.zoom,renderer.pan.x,renderer.pan.y].join(',');
  if(!dirty&&time===s.simTime&&stamp===view)return;
  dirty=false;time=s.simTime;stamp=view;
  const project=p=>renderer.ctx?renderer.point(p.x+.5,p.y+.5,0):renderer.projectWindPoint(p);
  ctx.clearRect(0,0,w,h);ctx.fillStyle='#061d3158';ctx.fillRect(0,0,w,h);
  ctx.lineCap='round';ctx.lineJoin='round';
  for(const trip of productionTrips(s,line,keys)){
   const p=project(trip.carrier);if(!p)continue;
   ctx.beginPath();ctx.moveTo(p.x,p.y);
   for(let i=trip.index;i<trip.route.length;i++){
    const q=project(trip.route[i]);if(!q)break;ctx.lineTo(q.x,q.y);
   }
   ctx.lineWidth=5;ctx.strokeStyle='#132533be';ctx.stroke();
   ctx.lineWidth=2;ctx.strokeStyle='#ffdc78';ctx.stroke();
   ctx.beginPath();ctx.arc(p.x,p.y,5,0,Math.PI*2);ctx.fillStyle='#ffdc78';ctx.fill();ctx.strokeStyle='#092537';ctx.stroke();
  }
  ctx.textAlign='center';ctx.font='bold 13px system-ui';
  for(let i=0;i<report.length;i++)for(const r of report[i].rows){
   const p=project(r.b);if(!p)continue;
   const active=i===stage,paused=r.active===false&&!r.urgent;
   ctx.beginPath();ctx.arc(p.x,p.y,active?10:4,0,Math.PI*2);
   ctx.fillStyle=active?r.urgent?'#bd4227':paused?'#245880':'#136d65':'#c3d8df';ctx.fill();
   ctx.strokeStyle=active?r.urgent?'#ffcd96':paused?'#a1dfff':'#84efc9':'#153448';ctx.lineWidth=2;ctx.stroke();
   if(active){ctx.fillStyle='#fff4dd';ctx.fillText(r.urgent?'!':paused?'Ⅱ':'·',p.x,p.y+4);}
  }
  if(prospect){
   const p=project(prospect);if(!p)return;
   ctx.beginPath();ctx.arc(p.x,p.y,16,0,Math.PI*2);ctx.strokeStyle='#ffde91';ctx.lineWidth=3;ctx.stroke();
   ctx.fillStyle='#15394b';ctx.fillRect(p.x-55,p.y-52,110,26);
   ctx.fillStyle='#ffe29f';ctx.fillText(t('Глина ','Clay ')+buildingKey(prospect),p.x,p.y-34);
   return;
  }
  const r=current(),p=r&&project(r.b);if(!p)return;
  const label=name(r)+' '+r.key,width=ctx.measureText(label).width+22;
  ctx.strokeStyle='#ffda91';ctx.beginPath();ctx.arc(p.x,p.y,16,0,Math.PI*2);ctx.stroke();
  ctx.beginPath();ctx.roundRect(p.x-width/2,p.y-52,width,27,9);ctx.fillStyle='#0a2838';ctx.fill();ctx.stroke();
  ctx.fillStyle='#ffe9b7';ctx.fillText(label,p.x,p.y-34);
 }
 return {start,pick,refresh,action,controls,paint,key:()=>selected,site:()=>prospect,hide(){prospect=null;canvas.hidden=true;}};
}
