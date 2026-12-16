import {neighborhoodLookup} from './city-diagnostics.js';
import {buildingKey} from './definitions.js';
import {waterDemand} from './water.js';
import {wardOrder} from './council-policies.js';
import {uiIcon} from './ui-icons.js';

export function wardReport(s,houses){
 const nearest=neighborhoodLookup(s),groups=new Map(),sites=new Map(s.buildings.map(b=>[buildingKey(b),b]));
 for(const h of houses){
  if(!h.residents.length)continue;
  const store=nearest(h),focus=store?buildingKey(store):h.key;
  if(!groups.has(focus))groups.set(focus,{focus,store,homes:[],people:0,food:0,water:0,hungry:0,thirsty:0,peak:-1});
  const g=groups.get(focus);
  g.homes.push(h.key);
  g.people+=h.residents.length;
  g.hungry+=h.hungry;
  const daily=h.residents.reduce((n,c)=>n+waterDemand(c),0);
  const stock=sites.get(h.key)?.water||0;
  if(stock+1e-7>=daily)g.water++;
  if(h.food+1e-7>=h.need)g.food++;
  if(!g.foodHome)g.foodHome=h.key; // foodWarnings puts severe cases first.
  g.thirsty+=h.residents.filter(c=>c.thirst>=30).length;
  const urgency=Math.max(...h.residents.map(c=>c.thirst||0))+Math.max(0,1-stock/daily);
  if(urgency>g.peak){g.peak=urgency;g.waterHome=h.key;}
 }
 const risk=g=>(g.hungry+g.thirsty)/g.people+1-(g.water+g.food)/(2*g.homes.length);
 return [...groups.values()].sort((a,b)=>risk(b)-risk(a)||b.people-a.people);
}

export function wardTablet(s,groups,chosen,t,button,sort){
 const sortable=(key,name)=>button('sort-'+key,name+(sort===key?(key==='risk'?' ↓':' ↑'):''),sort===key?'sorted':'');
 if(sort!=='risk')groups.sort((a,b)=>a[sort]/a.homes.length-b[sort]/b.homes.length);
 if(!groups.length)return '<p>'+t('Пока нет заселённых домов','No occupied homes yet')+'</p>';
 const label=g=>(g.store?t('Склад','Store'):t('Без склада','Isolated'))+' '+g.focus;
 const bar=(g,k,active)=>{
  const pct=Math.floor(100*g[k]/g.homes.length);
  return `<span class="ward-meter ${k}"><b>${active?'✓ ':''}${pct}%</b><i><em style="width:${pct}%"></em></i></span>`;
 };
 const keys=['food','water'];
 const names=[t('Еда','Food'),t('Вода','Water')];
 const orders=keys.map(k=>wardOrder(s,k+'Ward'));
 const row=g=>`<button data-order="ward-${g.focus}" aria-pressed="${g===chosen}" class="ward-line"><span><b>${label(g)}</b><small>${g.people} ${t('жит.','people')} · ${g.homes.length} ${t('дом.','homes')}</small></span>${keys.map((k,i)=>bar(g,k,orders[i]?.focus===g.focus)).join('')}</button>`;
 const actions=keys.map((k,i)=>{
  const active=orders[i]?.focus===chosen.focus;
  const count=i?chosen.thirsty:chosen.hungry;
  const status=i?t('Жажда','Thirsty'):t('Голод','Hungry');
  return `<div><button data-order="visit-${k}">${uiIcon(i?'rain':'granary')}  ${status} · ${count} ↗</button>
   <button data-order="send-${k}" aria-pressed="${active}">${active?'✓ '+t('Отменить','Cancel'):t('Приоритет','Prioritize')} · ${names[i]}</button></div>`;
 }).join('');
 const pending=orders.map((o,i)=>o&&o.focus!==chosen.focus?button('stop-'+keys[i],names[i]+' → '+o.focus+' ×'):'').join('');
 return `<section class="ward-detail"><strong>${label(chosen)}</strong> · ${chosen.people} ${t('жит.','people')} · ${chosen.homes.length} ${t('дом.','homes')}
 <div class="ward-actions">${actions}</div>
 <small>${t('До конца сезона · только новые рейсы.','Until season end. Priority affects new trips.')} ${pending?t('Новый выбор заменит прежний.','Replaces previous choice.'):''}</small>${pending}
 </section><div class="ward-help">${t('Доля домов с запасом · нажми для сортировки','Homes stocked · tap to sort')}</div><div class="ward-line ward-head">${sortable('risk',t('Районы','Districts')+' · '+groups.length)}${sortable('food',t('Ужин','Dinner'))}${sortable('water',t('Вода · сутки','Water · day'))}</div>${groups.map(row).join('')}`;
}
