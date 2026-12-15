import {cityProduction,productionHistory} from './building-production-history.js';
import {RESOURCE_NAMES} from './definitions.js';
import {resourceIcon} from './resource-icons.js';
import {worldHeight,worldWidth,riverLength,riverPoint} from './world.js';
import {residentLinkHTML} from './ui-resident-links.js';
import {workplaceInsight} from './city-diagnostics.js';

const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=new Intl.NumberFormat('ru',{maximumFractionDigits:1});
const qty=n=>fmt.format(n||0);
const names={food:'Food',clay:'Clay',reed:'Reeds',wood:'Wood',brick:'Mudbrick',pottery:'Pottery'};
const goods=row=>Object.entries(row||{}).filter(([,n])=>n>0).map(([k,n])=>esc(RESOURCE_NAMES[k]||k)+' '+qty(n)).join(' · ')||'0';

export function workplaceCard(s,b,inventory,tr){
 const info=workplaceInsight(s,b);
 if(!info)return '';
 const {why,working,assigned}=info;
 const row=productionHistory(s,b).at(-1);
 const metric=(name,value)=>`<div><small>${name}</small><b>${value}</b></div>`;
 const combined={};
 for(const part of [inventory.storage,inventory.input,inventory.output]){
  for(const [k,n] of Object.entries(part||{}))combined[k]=(combined[k]||0)+n;
 }
 const stock=b.type==='waterpoint'?qty(b.waterReserve):goods(combined);
 return `<section class="ledger-work" data-blocked="${!['working','night','season','delivery','drying','firing'].includes(why.code)}">
 <strong>${esc(why.label)}</strong><p>${esc(why.detail)}</p><div>
 ${metric(tr('Работают / назначено','Working / assigned'),working+' / '+assigned)}
 ${metric(tr('Выпуск за сезон','Season output'),row?.known?goods(row.resources):tr('Нет данных','Untracked'))}
 ${metric(tr('Запас','Stock'),stock)}
 </div></section>`;
}

export function kinCard(s,c,tr){
 const children=s.citizens.filter(p=>p.parents?.includes(c.id));
 const links=[...(c.partner==null?[]:[c.partner]),...children.map(p=>p.id)];
 const family=links.slice(0,2).map(id=>residentLinkHTML(s,id)).join(' · ');
 return `<div class="ledger-kin"><div><small>${tr('Семья','Family')} · ${tr('детей в городе','children in town')} ${children.length}</small>
 ${family||tr('Открыть родословную','View family tree')}</div>
 <button type="button" data-kin-tree>${tr('Род','Tree')} ↗</button>
 <button type="button" data-kin-memory>${tr('История','History')} ↓</button></div>`;
}

export function issueLayers(s,model){
 const levels=new Map();
 for(const c of s.citizens)levels.set(c.home,Math.max(levels.get(c.home)||0,c.thirst||0));
 const food=[],water=[],labor=[],blocked=[];
 for(const h of model.homes){
  if(!h.population)continue;
  const thirst=levels.get(h.key)||0;
  if(h.hungry||h.foodStatus==='shortage'||h.foodStatus==='helper')food.push({...h,rank:h.hungry,amount:qty(h.food)+' / '+qty(h.demand)});
  if(thirst>30||h.water+h.waterInTransit<h.waterDemand)water.push({...h,rank:thirst,amount:qty(h.water)+' / '+qty(h.waterDemand)});
 }
 for(const w of model.workshops){
  if(w.reason.code!=='depleted'&&w.staffing&&w.staffing.count<w.staffing.capacity)labor.push({...w,rank:w.staffing.capacity-w.staffing.count,amount:w.staffing.count+' / '+w.staffing.capacity});
  if(['storage','path','depleted'].includes(w.reason.code))blocked.push({...w,rank:1,amount:esc(w.reason.label)});
 }
 for(const rows of [food,water,labor,blocked])rows.sort((a,b)=>b.rank-a.rank||a.y-b.y||a.x-b.x);
 return {food,water,labor,blocked};
}

export function ledgerHTML(s,model,selected,tr){
 const layers=issueLayers(s,model);
 const labels={food:tr('Еда','Food'),water:tr('Вода','Water'),labor:tr('Вакансии','Vacancies'),blocked:tr('Заторы','Bottlenecks')};
 const notes={food:tr('Еда дома / нужно к ужину','Food at home / dinner need'),water:tr('Вода дома / нужно на сутки','Water at home / daily need'),labor:tr('Назначено / рабочих мест','Assigned / capacity'),blocked:tr('Дороги, склады и исчерпанные залежи','Routes, storage and depleted deposits')};
 const layer=Object.hasOwn(layers,selected)?selected:(Object.keys(layers).find(k=>layers[k].length)||'water'),rows=layers[layer];
 const w=worldWidth(s),h=worldHeight(s);
 const river=Array.from({length:riverLength(s)},(_,i)=>{const p=riverPoint(i,s);return p.x+','+p.y}).join(' ');
 const action=r=>`data-ledger-site="${esc(r.key)}" data-layer="${layer}"`;
 const dots=s.buildings.map(b=>`<rect x="${b.x}" y="${b.y}" width=".84" height=".84"/>`).join('');
 const mark=rows.map(r=>`<circle cx="${r.x+.43}" cy="${r.y+.43}" r=".72"/>`).join('');
 const pins=[];
 for(const [i,r] of rows.entries()){
  if(pins.some(p=>Math.hypot(p.x-r.x,p.y-r.y)/Math.max(w,h)<.145))continue;
  pins.push({...r,i});if(pins.length>=8)break;
 }
 const markers=pins.map(r=>`<button ${action(r)} style="left:${(r.x+.43)*100/w}%;top:${(r.y+.43)*100/h}%" aria-label="${labels[layer]} · ${esc(r.key)}">${r.i+1}</button>`).join('');
 const address=r=>{
  const cargo=layer==='water'?r.waterInTransit:layer==='food'?r.foodInTransit:0;
  const delivery=cargo>0?`<small>${tr('В пути','In transit')} · ${qty(cargo)}</small>`:'';
  return `${esc(r.name||tr('Дом','Home'))} · ${esc(r.key)}${delivery}`;
 };
 const report=cityProduction(s),totals=new Map(report.resources.map(r=>[r.key,r.total]));
 const keys=Object.keys(names),max=Math.max(1,...keys.map(k=>totals.get(k)||0));
 const bars=keys.map(k=>`<div class="ledger-row"><span>${resourceIcon(k,{decorative:true})}${tr(RESOURCE_NAMES[k],names[k])}</span><b>${qty(s.resources?.[k])}</b><span><i style="width:${100*(totals.get(k)||0)/max}%"></i>${report.coverage==='unknown'?'—':qty(totals.get(k))}</span></div>`).join('');
 return `<div class="city-ledger" data-layer="${layer}"><section>
 <h3>${tr('Карта проблем','Problem map')}</h3>
 <div class="ledger-filters">${Object.keys(labels).map(k=>`<button data-ledger-layer="${k}" aria-pressed="${layer===k}">${labels[k]} <b>${layers[k].length}</b></button>`).join('')}</div>
 <div class="ledger-map"><div style="aspect-ratio:${w}/${h}"><svg viewBox="0 0 ${w} ${h}" aria-hidden="true"><polyline points="${river}" fill="none" stroke="#36768c" stroke-width="4"/><g fill="#c7b18b88">${dots}</g><g fill="currentColor">${mark}</g></svg>${markers}</div></div>
 <small>${tr('Выбери номер на карте или адрес в списке.','Choose a map pin or an address below.')}</small>
 <h4>${notes[layer]}</h4><div class="ledger-list">${rows.map((r,i)=>`<button ${action(r)}><b>${i+1}</b><span>${address(r)}</span><strong>${r.amount} ↗</strong></button>`).join('')||tr('Здесь всё в порядке','No issues here')}</div></section>
 <section><h3>${tr('Хозяйство','Economy')} · ${report.year}</h3>
 <div class="ledger-row"><span>${tr('Ресурс','Resource')}</span><span>${tr('Запас','Stock')}</span><span>${tr('Выпуск с начала года','Year to date')}</span></div>${bars}
 <small>${report.coverage==='tracked'?tr('Полосы показывают объём выпуска в единицах ресурса.','Bars show output in resource units.'):tr('Учёт за год неполный.','Yearly records are incomplete.')}</small>
 <button class="ledger-more" data-city-tab="production">${tr('Все ресурсы и источники','All resources and sources')} →</button></section></div>`;
}
