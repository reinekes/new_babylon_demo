import {buildingKey,BUILDINGS,outputMultiplier} from './definitions.js';
import {borderingFields,yardRoom} from './threshing-yard.js';
import {networkFor} from './workforce.js';

const fmt=n=>Number(n.toFixed(2));
export function yardPanel(s,b,language){
 if(b.type!=='granary')return '';
 const tr=(ru,en)=>language==='en'?en:ru;
 const fields=borderingFields(b,new Map(s.buildings.map(f=>[buildingKey(f),f])));
 const {ports,components}=networkFor(s,{materializeRoads:false});
 const component=components.get(ports.find(p=>p.building===b)?.key);
 const connected=fields.filter(f=>component!==undefined&&components.get(ports.find(p=>p.building===f)?.key)===component);
 const pinned=s.citizens.some(c=>c.workplace===buildingKey(b));
 const label=b.threshingYard?tr('Вернуть место писца','Restore scribe desk'):tr('Открыть молотильный двор','Open threshing yard');
 const help=tr('Один работник вместо писца. Снопы с соседних полей обмолачивают на общей границе. Зерно сразу остаётся в амбаре.','One worker replaces the scribe. Sheaves are threshed at the shared field boundary. Grain stays in this granary.');
 const status=!fields.length?tr('Нужно поле с общей стороной.','A field must share an edge.'):!connected.length?tr('Соедини поле и амбар дорогой.','Connect the field and granary by road.'):
  connected.map(f=>`<li>${tr('Поле','Field')} ${buildingKey(f)} · ${fmt(f.crop?.sheaves||0)} ${tr('снопов','sheaves')}</li>`).join('');
 const output=b.productionAnnual?.rows.find(r=>r.year===s.year)?.resources.food||0;
 return `<section class="staffing-panel" data-yard-panel><h4>${tr('Молотильный двор','Threshing yard')} · ${b.threshingYard?tr('открыт','open'):tr('закрыт','closed')}</h4>
 <p>${help}</p>${connected.length?`<ul>${status}</ul>`:`<p>${status}</p>`}
 <p>${tr('За цикл до','Per cycle up to')} ${fmt(BUILDINGS.field.output.food*outputMultiplier(b))} · ${tr('Свободно с учётом поставок','Free after reservations')} ${fmt(yardRoom(s,b))}<br>${tr('Обмолочено за год','Threshed this year')} · ${fmt(output)}</p>
 ${pinned?`<small>${tr('Для смены режима освободи работника.','Release the worker before switching modes.')}</small>`:b.threshingYard?`<small>${tr('Закрепи работника ниже. Земледелец работает быстрее.','Assign a worker below. Farmers work faster.')}</small>`:''}
 <button class="management-button" data-yard-toggle ${pinned?'disabled':''}>${label}</button></section>`;
}
