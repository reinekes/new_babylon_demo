import {createProductionMap} from './production-map.js';
import {createGrainMap,chainFields} from './grain-chain.js';
import {createAtlas} from './supply-atlas.js';
import {wardReport,wardTablet} from './council-wards.js';
import {foodWarnings} from './food-planning.js';
import {wardOrder} from './council-policies.js';
import {uiIcon} from './ui-icons.js';
import {buildingKey} from './definitions.js';
import {councilReport} from './council-report.js';
import {ordered,policies} from './council-policies.js';

const seal='<svg class="council-seal" viewBox="0 0 64 64" fill="none" stroke="currentColor" aria-hidden="true"><circle cx="32" cy="32" r="30"/><circle cx="32" cy="32" r="26" stroke-dasharray="2 3"/>'+Array.from({length:8},(_,i)=>'<path transform="rotate('+45*i+' 32 32)" d="M32 9 Q41 20 32 27 Q23 20 32 9Z" fill="currentColor"/>').join('')+'<circle cx="32" cy="32" r="4"/></svg>';
const icons=['granary','rain','field','pottery','depot','house'];

export function createCouncil(world,tr,state,command,inspect,overview,renderer){
 const production=renderer&&createProductionMap(world,renderer,tr);
 const grain=renderer&&createGrainMap(world,renderer,tr);
 const atlas=renderer&&createAtlas(world,renderer);
 let layer='all',trips=true,home,previousView;
 function leaveAtlas(){
  atlas?.hide();grain?.hide();production?.hide();
  if(previousView&&owner===state()){
   renderer.restoreView(previousView);
   renderer.mapOverview=previousView.overview;
  }
  previousView=null;
 }
 const launcher=document.createElement('button'),panel=document.createElement('aside');
 launcher.id='council-open';launcher.innerHTML=seal+tr('Совет','Council');
 launcher.setAttribute('aria-controls','city-council');launcher.setAttribute('aria-expanded','false');
 world.querySelector('.city-pulse').append(launcher);
 panel.id='city-council';panel.hidden=true;panel.setAttribute('aria-label',tr('Городской совет','City Council'));
 world.append(panel);
 let groups=[],chosen,sort='risk',tab=0,selected=-1,last=-Infinity,owner,report,base,watch;
 const number=n=>Number(n||0).toLocaleString(tr('ru','en'),{maximumFractionDigits:1});
 const button=(id,label,cls='')=>`<button class="${cls}" data-order="${id}">${label}</button>`;
 const close=()=>{leaveAtlas();panel.hidden=true;launcher.setAttribute('aria-expanded','false');};
 const key=b=>b&&buildingKey(b);
 function render(food){
  const s=state();
  if(tab<4)food??=foodWarnings(s);
  last=performance.now();
  if(owner!==s){owner=s;chosen=null;base=null;selected=-1;watch=null;}
  const t=tr;
  const active=policies.filter(k=>ordered(s,k)).length;
  if(tab===5)production.refresh(s);
  if(tab===4){grain.update(s);if(!chainFields(s).length){leaveAtlas();tab=2;food??=foodWarnings(s);}}
  if(tab===2||tab===3){
   groups=wardReport(s,food.houses);
   chosen=(home&&groups.find(g=>g.homes.includes(home)))||groups.find(g=>g.focus===chosen?.focus)||groups[0];
   if(home&&!chosen?.homes.includes(home))home=null;
   if(!chosen&&tab===3){leaveAtlas();tab=2;}
  }
  const mapping=tab===3&&chosen;
  panel.classList.toggle('atlas-mode',!!mapping||tab>=4);
  if(mapping)atlas.refresh(s,groups,food.houses,chosen,layer,trips,home);
  else atlas?.hide();
  const html=tab===5?production.controls(s):tab===4?grain.controls():mapping?mapControls(t,food.houses):`<header>${seal}<div><small>${t('Год','Year')} ${s.year} · ${t(['Весна','Лето','Осень','Зима'],['Spring','Summer','Autumn','Winter'])[s.season]} · ${s.population} ${t('жителей','residents')}</small><h2>${t('Городской совет','City Council')}</h2></div><button data-order="close" aria-label="${t('Закрыть','Close')}">×</button></header>
   <nav>${button('report',t('Положение дел','City report'),!tab?'current':'')}${button('policies',t('Распоряжения','Orders')+(active?' · '+active:''),tab===1?'current':'')}${button('wards',t('Районы','Districts'),tab===2?'current':'')}</nav>
   <div class="cc-body">${tab===2?'<div class="chain-links">'+(atlas&&chosen?button('atlas',t('Снабжение ↗','Supply map ↗'),'atlas-open'):'')+(grain&&chainFields(s).length?button('chain',t('Путь зерна ↗','Grain trail ↗'),'atlas-open'):'')+(production?button('production',t('Цепочки ↗','Chains ↗'),'atlas-open'):'')+'</div>'+wardTablet(s,groups,chosen,t,button,sort):cityContent(s,food)}</div>`;
  if(html!==panel.source){
   const focusId=panel.contains(document.activeElement)&&document.activeElement.dataset.order;
   const top=panel.querySelector('.cc-body')?.scrollTop||0;
   panel.innerHTML=html;panel.source=html;panel.querySelector('.cc-body').scrollTop=top;
   if(focusId)panel.querySelector('[data-order="'+focusId+'"]')?.focus({preventScroll:true});
  }
 }
 function mapControls(t,houses){
  const h=houses.find(x=>x.key===home);
  const filters=['all','food','water'].map((k,i)=>button('layer-'+k,[t('Всё','All'),t('Еда','Food'),t('Вода','Water')][i],k===layer?'on':'')).join('');
  return `<div class="cc-body"><div class="atlas-title"><strong>${t('Карта снабжения','Supply map')}</strong>${button('wards',t('Районы','Districts'))}${button('close','×')}</div>
  <div class="atlas-options">${filters}${button('trips',t('Рейсы','Trips')+(trips?' ✓':''),trips?'on':'')}</div>
  <div class="atlas-key"><span>● ${t('В норме','Stocked')}</span><span>● ${t('Мало','Low')}</span><span>! ${t('Срочно','Urgent')}</span></div>
  ${trips?'<small>'+t('Пунктир · <b>еда</b> и <i>вода</i> в пути','Dashes · <b>food</b> and <i>water</i> in transit')+'</small>':''}
  <div class="atlas-location">${h?t('Дом ','Home ')+home:t('Район ','District ')+chosen.focus} · ${h?h.residents.length:chosen.people} ${t('жит.','people')}</div>
  <div class="atlas-options">${button('atlas-food',t('Голод','Hungry')+' · '+(h?h.hungry:chosen.hungry)+' ↗')}${button('atlas-water',t('Жажда','Thirst')+' · '+(h?h.residents.filter(c=>c.thirst>=30).length:chosen.thirsty)+' ↗')}${button('locate',t('Найти','Find'))}</div>
  <small>${t('Выбери дом на карте · приоритеты в «Районах»','Pick a home · set priorities in Districts')}</small></div>`;
 }
 function cityContent(s,food){
  const r=report=councilReport(s,food),t=tr;
  if(!base||s.simTime<base.time)base={time:s.simTime,ready:r.ready,daily:r.daily,short:r.short,wet:r.wet};
  const elapsed=(s.simTime-base.time)/60;
  const delta=r.ready-(base.ready-elapsed*base.daily);
  const rows=[
   [t('Еда','Food'),r.days==null?'—':number(r.days)+t(' дн.',' days'),r.short?t('Без ужина · ','Short · ')+r.short:t('На ужин хватает','Dinner covered'),r.short||r.days<1,r.foodKey,
    t('Доступно ','Ready ')+number(r.ready)+t(' при расходе ',' at ')+number(r.daily)+t(' в сутки. Семена отдельно · ',' per day. Seeds held · ')+number(r.seeds)+'. '+(r.short?t('Дому не хватает ','Home short by ')+number(r.missing)+t('. На доступных складах ','. Reachable stores ')+number(r.local)+t(', в пути ',', in transit ')+number(r.foodLoad)+'.':t('Дома с полным запасом на ужин · ','Homes stocked for dinner · ')+r.covered+'/'+r.total+'.')],
   [t('Вода','Water'),r.total?Math.floor(r.wet/r.total*100)+'%':'—',t('Жажда · ','Thirsty · ')+r.thirsty,r.thirsty||r.wet<r.total,r.water?.key,
    t('На сутки обеспечено домов · ','Homes with one day in stock · ')+r.wet+'/'+r.total+'. '+(r.water?t('У выбранной семьи ','Selected family has ')+number(r.water.stock)+t(' из ',' of ')+number(r.water.need)+t(' на сутки. Жажда до ',' needed daily. Peak thirst ')+Math.round(r.water.thirst)+'%.':'')],
   [t('Жатва','Harvest'),r.crop?number(100*r.risk/r.crop)+'%':'—',r.crop?t('Риск потерь','At risk'):t('Вне сезона','Off season'),r.risk>0,r.field?.key,
    r.field?t('Под риском ','At risk ')+number(r.risk)+t(' из ',' of ')+number(r.crop)+t('. На худшем поле успеют срезать ','. Worst field can cut ')+number(r.field.cut)+' / '+number(r.field.crop)+t('. Работников · ','. Crew · ')+r.field.workers+t('. Без учёта дороги.','. Travel excluded.'):t('Нет созревающих посевов.','No maturing crops.')],
   [t('Серпы','Sickles'),r.blunt,t('Затупились','Blunt'),r.blunt,key(r.tool),
    t('На исходе · ','Worn · ')+r.worn+t('. На ремонт нужны один сосуд и рабочий цикл. ','. A repair takes one vessel and a work cycle. ')+(r.tool?(r.tool.sickle.pottery>=1?t('Сосуд на поле.','Vessel on site.'):t('На поле нет запасного сосуда.','No spare vessel on site.')):'')],
   [t('Перевозки','Freight'),r.jobs,t('Ждут погрузки · ','Awaiting pickup · ')+r.waiting,0,r.freight?.target,
    r.freight?t('Заказ №','Order #')+r.freight.id+' · '+r.freight.source+' → '+r.freight.target+t('. Доставлено ','. Delivered ')+number(r.freight.delivered)+' / '+number(r.freight.amount)+t('. Только районные заказы.','. District jobs only.'):t('Нет открытых районных заказов.','No open district jobs.')],
   [t('Жильё','Housing'),r.vacancies,t('Свободных мест','Free beds'),!r.vacancies,key(r.house),
    t('Жителей ','Residents ')+s.population+' / '+r.beds+'. '+(r.house?t('В выбранном доме свободно · ','Free in this home · ')+r.empty:t('Свободного жилья нет.','No vacancies.'))]
  ];
  if(selected<0)selected=r.thirsty?1:Math.max(0,rows.findIndex(x=>x[3]));
  const row=rows[selected];
  const cards=rows.map(([label,value,note,warn],i)=>`<button data-order="row-${i}" aria-pressed="${selected===i}" class="cc-cell ${warn?'warn':''}">${uiIcon(icons[i])}<span>${label}</span><b>${value}</b><small>${note}</small></button>`).join('');
  const watched=watch&&s.buildings.find(b=>key(b)===watch.key);
  const delivery=watched?Math.max(0,(watched.waterDelivered||0)-watch.delivered):0;
  const follow=watched?`<p class="cc-trace">${t('Дом','Home')} ${watch.key} · ${t('Получено воды','Water received')} ${number(delivery)} · ${t('Жажда','Thirst')} ${Math.round(watch.thirst)} → ${Math.round(Math.max(0,...s.citizens.filter(c=>c.home===watch.key).map(c=>c.thirst||0)))}</p>`:'';
  const change=elapsed>.01?`<p class="cc-compare">${t('С открытия · ','Since opened · ')}${number(elapsed)} ${t('сут.','days')} · ${t('Вода','Water')} ${base.wet} → ${r.wet} · ${t('Нехватка ужина','Short dinners')} ${base.short} → ${r.short}</p>`:'';
  const actions=row[4]?button('inspect',t('Показать','Inspect')+' · '+row[4]+' ↗','cc-main'):button('overview',t('Открыть сводку','City ledger'),'cc-main');
  const quickIndex=[1,null,0,4,null,null][selected];
  const quickName=[t('Приоритет семей','Families first'),'',t('Помощь на жатве','Harvest help'),t('Ранний ремонт','Early repair')][selected];
  const quick=quickIndex==null?button('policies',t('Распоряжения','Orders')):button('rule-'+quickIndex,
   (ordered(s,policies[quickIndex])?'✓ ':'')+quickName,ordered(s,policies[quickIndex])?'cc-active':'');
  const focus=`<section class="cc-focus"><strong>${row[0]} · ${row[3]?t('Нужно внимание','Needs attention'):t('Сводка','Details')}</strong><p>${row[5]}</p>
   ${selected===0&&elapsed>.01?'<p>'+t('Разница с прогнозом без пополнения · ','Stock vs. constant consumption · ')+(delta>0?'+':'')+number(delta)+t('. Поставки, потери и время ужина меняют остаток.','. Deliveries, losses and meal timing affect stock.')+'</p>':''}
   ${quickIndex!=null?'<small>'+t('До конца сезона · ','Until season end · ')+[t('Сначала семьи с пропущенными ужинами','Missed dinners first'),'',t('Сейчас можно привлечь до ','Up to ')+r.helpers+t(' чел.',' workers now'),t('Один сосуд на замену кромки','One vessel per repair')][selected]+'</small>':''}
   <div>${actions}${selected===1&&s.calendarDaysPerMonth===1?button('aid',s.neighborWaterAid?t('Отключить помощь соседей','Stop neighbour aid'):t('Включить помощь соседей','Enable neighbour aid')):quick}</div></section>`;
  const rules=[
   [t('Свободные руки на жатву','Seasonal harvest crew'),r.helpers?t('До ','Up to ')+r.helpers+t(' чел. сейчас. Другие работы замедлятся.',' now. Other work may slow.'):t('Сейчас нет свободных рук или мест на жатве.','No spare hands or open harvest slots right now.')],
   [t('Сначала голодные семьи','Hungry households first'),t('Пропустили ужин и ждут еду · ','Missed meals and waiting · ')+r.missed+t('. Остальные подождут.','. Others wait longer.')],
   [t('Резерв на ужин','Dinner reserve'),t('Не продавать последние ','Keep the last ')+number(r.daily)+t(' ед. еды сверх семян.',' food beyond seeds off the market.')],
   [t('Ограничить вывоз','Restrict exports'),t('Сохранить еду и молоко на два ужина. Меньше серебра.','Keep food and milk for two dinners. Less silver.')],
   [t('Ранний ремонт серпов','Repair sickles early'),t('Изношено · ','Worn · ')+r.worn+t('. Заменять кромку перед последним срезом.','. Use a vessel before the final cut.')],
   [t('Отложить новые стройки','Defer optional construction'),t('Обычных площадок · ','Optional sites · ')+r.sites+t('. Жильё и снабжение продолжат работу.','. Housing and supply continue.')]
  ];
  const orders=rules.map(([name,detail],i)=>`<button class="cc-rule" data-order="rule-${i}" role="switch" aria-checked="${ordered(s,policies[i])}"><span><b>${name}</b><small>${detail}</small></span><i></i></button>`).join('');
  return tab?'<p>'+t('До конца сезона. Нажми ещё раз для отмены. Грузы в пути сохраняются.','Until season end. Tap again to cancel. Active shipments continue.')+'</p>'+orders:'<div class="cc-grid">'+cards+'</div>'+focus+follow+change;
 }
 launcher.onclick=()=>{
  if(!panel.hidden){close();return;}
  panel.hidden=false;launcher.setAttribute('aria-expanded','true');tab=0;render();
  panel.querySelector('[data-order=close]').focus({preventScroll:true});
 };
 function openProduction(line=0,key){
  if(renderer.captureView)previousView={...renderer.captureView(),overview:renderer.mapOverview};
  panel.hidden=false;launcher.setAttribute('aria-expanded','true');
  tab=5;production.start(state(),line,key);render();
  panel.querySelector('[data-order=wards]').focus({preventScroll:true});
 }
 function openChain(key){
  if(!chainFields(state()).length)return;
  if(renderer.captureView)previousView={...renderer.captureView(),overview:renderer.mapOverview};
  panel.hidden=false;launcher.setAttribute('aria-expanded','true');
  tab=4;grain.update(state(),key);grain.focus(true);render();
  panel.querySelector('[data-order=wards]').focus({preventScroll:true});
 }
 panel.onclick=e=>{
  const id=e.target.closest('button')?.dataset.order;
  if(!id)return;
  if(id==='production'){openProduction();return;}
  if(id==='prod-build'||id==='prod-gather'){
   const site=production.site();
   if(site&&command(id,site))production.action(state(),'back');
   render();return;
  }
  if(id==='prod-dryer'){command(id,production.key());render();return;}
  if(id==='prod-inspect'){
   const k=production.key();close();inspect(k,null,'production');return;
  }
  if(id.startsWith('prod-'))production.action(state(),id.slice(5));
  if(id==='chain'){openChain();return;}
  if(id.startsWith('grain-'))grain.action(state(),id.slice(6));
  if(id==='wards'){leaveAtlas();tab=2;home=null;}
  if(id==='atlas'){
   tab=3;home=null;
   if(renderer.captureView)previousView={...renderer.captureView(),overview:renderer.mapOverview};
  }
  if(id==='trips')trips=!trips;
  if(id.startsWith('layer-'))layer=id.slice(6);
  if(id==='locate'||id==='atlas'){
   const k=home||(layer==='food'||layer==='all'&&chosen.hungry?chosen.foodHome:chosen.waterHome);
   renderer.focusOn(...k.split(',').map(Number));
   if(renderer.camera){
    renderer.camera.radius=id==='atlas'?88:58;
    renderer.camera.beta=.72;
   }
  }
  if(id==='atlas-food'||id==='atlas-water'){
   const k=id.slice(6);close();inspect(home||chosen[k+'Home'],k);return;
  }
  if(id.startsWith('sort-')){sort=id.slice(5);panel.querySelector('.cc-body').scrollTop=0;}
  if(id.startsWith('ward-'))chosen=groups.find(g=>g.focus===id.slice(5));
  if(id.startsWith('visit-')&&chosen){
   const kind=id.slice(6);close();inspect(chosen[kind+'Home'],kind);return;
  }
  if(id.startsWith('send-')||id.startsWith('stop-')){
   const key=id.slice(5)+'Ward';
   command(key,id.startsWith('stop-')||wardOrder(state(),key)?.focus===chosen.focus?null:chosen);
  }
  if(id==='report'||id==='policies'||id==='wards'||id.startsWith('ward-'))panel.querySelector('.cc-body').scrollTop=0;
  if(id==='atlas'||id==='wards')panel.querySelector('.cc-body').scrollTop=0;
  if(id==='close'){close();launcher.focus();return;}
  if(id==='report'||id==='policies')tab=Number(id==='policies');
  if(id.startsWith('row-'))selected=Number(id.slice(4));
  if(id.startsWith('rule-'))command(policies[Number(id.slice(5))]);
  if(id==='aid'){
   if(!state().neighborWaterAid&&report.water)watch={...report.water,delivered:state().buildings.find(b=>key(b)===report.water.key)?.waterDelivered||0};
   command('aid');
  }
  if(id==='overview'){close();overview();return;}
  if(id==='inspect'){
   const r=report,k=[r.foodKey,r.water?.key,r.field?.key,key(r.tool),r.freight?.target,key(r.house)][selected];
   close();inspect(k,['food','water'][selected]);return;
  }
  render();
  if(id==='atlas')panel.querySelector('[data-order=wards]').focus({preventScroll:true});
  if(id.startsWith('row-'))panel.querySelector('.cc-focus').scrollIntoView({block:'nearest'});
 };
 document.addEventListener('keydown',e=>{if(!panel.hidden&&e.key==='Escape'){e.stopPropagation();close();launcher.focus();}},true);
 const refresh=food=>{
  if(panel.hidden)return;
  if(owner!==state()||!launcher.getClientRects().length||document.querySelector('dialog[open]')){close();return;}
  if(performance.now()-last>(tab===4?850:2200)&&!panel.matches(':active'))render(food);
 };
 refresh.openProduction=openProduction;
 refresh.openChain=openChain;
 refresh.paint=s=>{if(tab===5&&!panel.hidden)production.paint(s);if(tab===4&&!panel.hidden)grain.paint(s);if(tab===3&&!panel.hidden)atlas.paint(s);};
 refresh.pick=tile=>{
  if(tab===5&&!panel.hidden){production.pick(tile.x+','+tile.y);render();return true;}
  if(tab===4&&!panel.hidden){grain.pick(state(),tile);render();return true;}
  if(tab!==3||panel.hidden)return false;
  const cell=atlas.pick(tile.x,tile.y);
  if(cell){
   home=cell.key;chosen=groups.find(g=>g.focus===cell.focus);render();
  }
  return true;
 };
 return refresh;
}
