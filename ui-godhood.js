import {isStrictSumer} from './scenario-profiles.js';
import {CITY_STAGE_POPULATION,MONUMENT_VICTORY_YEAR,MONUMENT_VICTORY_POPULATION} from './monument-chapter.js';
import {catDiscoveryHTML} from './ui-cat-discovery.js';
import {godhoodView,gameMode,builderLevel,builderExperience,firstBuilderInspiration,firstWaterHelpChoices,knowsPresence,namelessEndingReason} from './godhood.js';
import {relicControlActive,RELIC_FAITH_COST} from './relic-quest.js';
import {BUILDINGS,buildingKey,citizenName,isOperational} from './definitions.js';
import {canStaffBuilding,inspirationCost,inspirationPriceLabel} from './professions.js';
import {residentLinkHTML} from './ui-resident-links.js';
export function modeChooserHTML({replace=false}={}){
 return `<span class="eyebrow">НОВАЯ ИСТОРИЯ · ЮЖНЫЙ ШУМЕР</span><h2>Каким богом ты придёшь?</h2><p>${replace?'Выбор заменит текущий город и его сохранение.':'Вымышленное поселение Южного Шумера III тысячелетия до н. э. Пять домов стоят на берегу, и люди ещё не знают, кто рядом с ними.'}</p><div class="god-mode-grid"><article><span class="dialog-emblem">◌</span><h3>Пробуждение</h3><p>0 веры. Подай знак у источника или помоги соседям с водой. Только признанная вера позволит вдохновлять.</p><small>Вдохновлённые строители учатся на завершённых работах: простые дворы → мастерские → великие храмы. Первый дар кошки откроется через настоящие уловы и призвание рыбака.</small><button class="primary" data-new-mode="awakening">Пробудиться · 0 веры</button></article><article><span class="dialog-emblem">✺</span><h3>Взрослый бог</h3><p>1000 веры и 250 престижа. Профессии, обычные чудеса и большинство построек доступны сразу. Чтобы открыть Великий зиккурат, доведи население до ${CITY_STAGE_POPULATION} жителей, дождись смены сезона и обеспечь работу святилища.</p><small>Для победы нужны готовый зиккурат и не менее ${MONUMENT_VICTORY_POPULATION} жителей в ${MONUMENT_VICTORY_YEAR}-м году или позже. Синие дары открываются по отдельным условиям, например после доставки реликвии.</small><button class="primary" data-new-mode="mature">Стать покровителем</button></article></div>${replace?'<button class="secondary" id="cancel-mode">Остаться в городе</button>':''}<p class="keyboard-note">Каждая новая игра создаёт другую долину 64 × 64: новое русло реки и озёра. Текущий город сохраняется в архиве; вернуться к нему можно в «Сохранениях».</p>`;
}
export function awakeningHTML(s){
 const cat=catDiscoveryHTML(s),phase=s.catDiscovery?.phase,active=phase==='offering'||phase==='eyes'||phase==='opened'&&s.catDiscovery.trial==='ready';
 return awakeningBaseHTML(s)+(cat?`<details class="awakening-side-story" data-awakening-side-story="${active?'active':'optional'}"${active?' open':''}><summary>История рыбака и кошки</summary>${cat}</details>`:'');
}
function awakeningBaseHTML(s){
 const v=godhoodView(s);if(v.mode!=='awakening')return '';
 const c=s.citizens.find(c=>c.id===v.witnessId),link=c?residentLinkHTML(s,c):'',first=c&&firstBuilderInspiration(s,c,'builder');
 const recovery=isStrictSumer(s)&&v.recognitionAt!==null;
 if(v.stage==='unseen'){
  if(v.namelessEndingAt!==undefined)return '<span class="eyebrow">ИСТОРИЯ ЗАВЕРШЕНА</span><h3>Город жил дальше без этого имени</h3><p>Дворы продолжают жить. Можно наблюдать за городом или начать новую историю.</p><button data-nameless-new>Новая история</button>';
  if(recovery)return `<span class="eyebrow">ЗАБЫТЫЙ БОГ</span><h3>Город живёт дальше</h3><p>Никто из живых больше не признаёт твоё присутствие. Подай знак взрослому у его двора. Связь вернётся, когда он откликнется.</p><button data-first-sign>Подать знак у дома</button><small>Знак бесплатен. Вера снова поступит от обычных молитв.</small>${namelessEndingReason(s)?'':'<button data-nameless-ending>Открыть финал</button>'}`;
  const offers=firstWaterHelpChoices(s).map(choice=>`<button type="button" data-first-water-helper="${choice.helperId}" data-first-water-recipient="${choice.recipientId}">${citizenName(choice.helperId)} принесёт воду во двор ${citizenName(choice.recipientId)}</button>`).join('');
  const waterHelp=offers
   ?`<small>Или помоги соседнему двору водой. Вера появится после доставки.</small>${offers}`
   :isStrictSumer(s)?'<small>Помощь водой сейчас недоступна. Дождись, когда свободный взрослый будет дома и соседний двор сможет принять воду.</small>':'';
  return `<span class="eyebrow">ПРОБУЖДЕНИЕ · ${Math.floor(s.resources.faith)} ВЕРЫ</span><h3>Пусть кто-то заметит тебя</h3><p>Позови свободного взрослого к источнику. Он должен сам дойти до воды.</p><button data-first-sign>Подать первый знак</button>${waterHelp}<small>Первый шаг бесплатен.</small>`;
 }
 if(v.stage==='help')return `<span class="eyebrow">ПЕРВАЯ ПОМОЩЬ</span><h3>${link} несёт помощь соседям</h3><p>Двор ${residentLinkHTML(s,v.firstWaterHelp.recipientId)} ждёт воду. Продолжи время до доставки.</p><button data-focus-witness>Показать человека</button>`;
 if(v.stage==='sign'&&recovery)return `<span class="eyebrow">ВОЗВРАЩЕНИЕ СВЯЗИ</span><h3>${link} идёт к месту знака</h3><p>Продолжи время, чтобы житель завершил путь.</p><button data-focus-witness>Показать человека</button>`;
 if(v.stage==='sign')return `<span class="eyebrow">ПЕРВЫЙ СВИДЕТЕЛЬ</span><h3>${link} идёт к источнику</h3><p>Вера появится после прибытия. Продолжи время, чтобы человек завершил путь.</p><button data-focus-witness>Показать человека</button>`;
 const master=s.citizens.filter(person=>person.age>=16&&person.role==='builder'&&person.calling==='builder'&&knowsPresence(s,person)).sort((a,b)=>builderLevel(b)-builderLevel(a)||(b.builderSkill?.projects||0)-(a.builderSkill?.projects||0)||a.id-b.id)[0];
 return `<span class="eyebrow">ПРОБУЖДЕНИЕ · ВЕРЯТ ${v.believers}</span><h3>${v.builderLevel?`Мастерство строителей · ${['','I','II','III'][v.builderLevel]}`:'Тебя услышали'}</h3>${first?`<p>${link} ${v.firstWaterHelp?.helperId===c.id?'признал тебя после доставки воды':'признал твой знак'}. Первое вдохновение строителя обязательно удастся.</p><button data-first-builder="${c.id}" ${s.resources.faith<inspirationCost(s,c)?'disabled':''}>Вдохновить строителем · ${inspirationPriceLabel(s,c)}</button>`:nextAwakeningStep(s,master)}${master?`<small>${residentLinkHTML(s,master)} · проектов ${master.builderSkill?.projects||0} · уровень ${builderLevel(master)}</small>`:''}<button class="godhood-dismiss" data-hide-awakening aria-label="Свернуть подсказку">Свернуть</button>`;
}
function nextAwakeningStep(s,master){
 if(!master)return '<p>Нет действующего вдохновлённого строителя. Верни строителю работу «Строитель» в карточке жителя или вдохнови другого верящего взрослого.</p>';
 const level=builderLevel(master),experience=builderExperience(master.builderSkill);
 if(level<3)return `<p>До ${level===1?'II':'III'} уровня осталось набрать опыта: ${Math.max(0,(level===1?2:5)-experience)} проекта. ${level===1?'Строй простые дворы и дома.':'Теперь доступны мастерские; строй их и улучшай здания до II уровня.'} Помощники и соседи увидят результат и начнут верить.</p>`;
 const mastery='<p>Высшее мастерство достигнуто: доступны храмы и строительство III уровня.</p>',temples=s.buildings.filter(b=>['shrine','ziggurat'].includes(b.type)),ready=temples.filter(b=>isOperational(b)&&!b.construction);
 if(!ready.length)return mastery+(temples.length?'<p>Дострой храм: нужны доставленные материалы и работа мастера. После завершения назначь туда работников для накопления веры и престижа.</p>':`<p>Построй святилище: ${BUILDINGS.shrine.clay} глины и ${BUILDINGS.shrine.reed} тростника. Затем назначь туда двух работников — храм будет приносить веру и престиж.</p><button data-awakening-build="shrine">Построить святилище</button>`);
 const quests=[s.relicQuest,s.landRelicQuest].filter(Boolean);
 if(quests.length&&quests.every(q=>q.phase==='completed'))return mastery+'<p>Обе реликвии уже в храме. Развивай город, строй великий зиккурат и открывай чудеса. Нового уровня мастерства выше III нет.</p>';
 if(s.resources.faith>=RELIC_FAITH_COST)return mastery+'<p>Открой «Реликвии долины»: выбери здорового свободного взрослого до 55 лет, дома и без груза. Веди его к артефакту и верни находку в доступный готовый храм — получишь новое имя и синее чудо.</p><button data-awakening-relics>Искать реликвию</button>';
 const staffed=ready.some(b=>s.citizens.some(person=>canStaffBuilding(person,b)&&(person.workplace===buildingKey(b)||person.work===buildingKey(b))));
 if(!staffed)return mastery+'<p>Назначь работников в готовый храм через вкладку «Работа». Вдохновение жрецом повышает их отдачу. Для следующего пути к реликвии понадобится 250 веры.</p><button data-awakening-work>Назначить работников</button>';
 return mastery+`<p>Накопи ${RELIC_FAITH_COST} веры для поиска реликвии. Храм и верящие жители приносят её со временем; следи за едой, водой и работой храма.</p><small>Вера: ${Math.floor(s.resources.faith)} из ${RELIC_FAITH_COST}</small><button data-awakening-work>Проверить работу храма</button>`;

}
export function gameModeLabel(s){return {awakening:'Пробуждение',mature:'Взрослый бог',legacy:'Прежняя история'}[gameMode(s)];}
export function createGodhoodControls({root,getState,onSign,onNamelessEnding,onNamelessNew,onWaterHelp,onInspire,onFocus,onBuild,onWork,onRelics,onFisher,onCat,onCatFocus,document=globalThis.document}={}){
 const hud=document.createElement('section');hud.className='godhood-hud';hud.setAttribute('aria-label','Пробуждение бога');root.append(hud);let collapsed=false,lastState,wasForgotten=false,lastHTML,sideStory;
 hud.addEventListener('click',e=>{const b=e.target.closest?.('button');if(!b||b.disabled)return;if(b.hasAttribute('data-cat-fisher'))onFisher?.(Number(b.dataset.catFisher));if(b.hasAttribute('data-cat-cast'))onCat?.();if(b.hasAttribute('data-cat-focus'))onCatFocus?.();if(b.hasAttribute('data-first-sign'))onSign?.();if(b.hasAttribute('data-nameless-ending'))onNamelessEnding?.();if(b.hasAttribute('data-nameless-new'))onNamelessNew?.();if(b.hasAttribute('data-first-water-helper'))onWaterHelp?.(Number(b.dataset.firstWaterHelper),Number(b.dataset.firstWaterRecipient));if(b.hasAttribute('data-first-builder'))onInspire?.(Number(b.dataset.firstBuilder));if(b.hasAttribute('data-focus-witness'))onFocus?.();if(b.hasAttribute('data-awakening-build'))onBuild?.(b.dataset.awakeningBuild);if(b.hasAttribute('data-awakening-work'))onWork?.();if(b.hasAttribute('data-awakening-relics'))onRelics?.();if(b.hasAttribute('data-hide-awakening')){collapsed=true;refresh();}if(b.hasAttribute('data-show-awakening')){collapsed=false;refresh();}});
 function refresh(){const s=getState(),forgotten=isStrictSumer(s)&&s.godhood?.mode==='awakening'&&s.godhood.stage==='unseen'&&s.godhood.recognitionAt!==null;if(lastState!==s||forgotten&&!wasForgotten){lastState=s;collapsed=false;sideStory=undefined;hud.replaceChildren();lastHTML=undefined;}wasForgotten=forgotten;hud.hidden=gameMode(s)!=='awakening'||relicControlActive(s);const html=collapsed?'<button data-show-awakening>◌ Путь пробуждения</button>':awakeningHTML(s);if(lastHTML!==html){
  const previous=hud.querySelector('[data-awakening-side-story]');
  if(previous)sideStory={kind:previous.dataset.awakeningSideStory,open:previous.open};
  lastHTML=html;hud.innerHTML=html;
  const current=hud.querySelector('[data-awakening-side-story]');
  if(current&&sideStory?.kind===current.dataset.awakeningSideStory)current.open=sideStory.open;
 }}
 refresh();return {refresh,dispose:()=>hud.remove()};
}
