import {hasEpilogueKey,setEpilogueKey} from './settlement-epilogue.js';
// Presentation only: existing controls, listeners and authoritative game fields survive.
const icon=name=>`<img src="assets/ui/icons/${name}.svg" alt="" aria-hidden="true">`;
export function createUrukInterface({document=globalThis.document,onResize=()=>{},getState=()=>({}),getEventAutoPause=()=>true,onEventAutoPause=()=>{}}={}){
 const d=document,body=d.body,$=id=>d.getElementById(id),listeners=[];
 const listen=(target,type,fn)=>{target.addEventListener(type,fn);listeners.push(()=>target.removeEventListener(type,fn));};
 body.classList.add('uruk-ui');body.dataset.urukPanel='';
 const dock=d.createElement('nav');dock.className='uruk-dock';dock.setAttribute('aria-label','Действия города');
 dock.innerHTML=[['build','hammer','Строить'],['people','users','Жители'],['city','buildings','Город'],['miracles','sun','Чудеса'],['menu','list','Меню']].map(([id,image,title])=>`<button type="button" data-uruk-action="${id}"${['build','miracles','menu'].includes(id)?' aria-expanded="false"':''}>${icon(image)}<span>${title}</span></button>`).join('')+'<div class="uruk-transport"></div>';
 body.append(dock);dock.querySelector('.uruk-transport').append(d.querySelector('.time-controls'));
 const menu=d.createElement('section');menu.className='uruk-menu';menu.setAttribute('aria-label','Меню города');menu.innerHTML='<div class="uruk-drawer-heading"><h2>Меню</h2></div>';const management=d.querySelector('.management-nav'),header=d.querySelector('.header-actions');
 const groupsInMenu=[
  ['Хозяйство',['open-construction','open-supply','open-production-chains','open-trade']],
  ['Дороги',['open-roads','lay-roads']],
  ['Жизнь города',['open-festival','open-relic','open-life','open-song-library','open-civic-order']],
 ];
 for(const [title,ids] of groupsInMenu){
  const section=d.createElement('section'),heading=d.createElement('h3');
  section.className='uruk-menu-group';heading.textContent=title;section.append(heading);
  for(const id of ids){const control=$(id);if(control?.parentElement===management)section.append(control);}
  management.append(section);
 }
 $('open-roads').textContent='Улучшить дорогу';
 for(const id of ['open-residents','open-city-tools'])if($(id)?.parentElement===management)$(id).hidden=true;
 if(header.querySelector('.district-link'))header.querySelector('.district-link').hidden=true;
 if($('save-status'))$('save-status').hidden=true;
 const quick=d.createElement('button');quick.type='button';quick.className='quick-build-indicator';quick.textContent='Быстрое строительство · вкл.';
 d.querySelector('.build-panel .section-label').after(quick);
 listen(quick,'click',()=>{close();$('test-resources').click();});

 const sound=$('toggle-sound');
 sound.setAttribute('aria-label','Звук');sound.title='Звук';
 menu.querySelector('.uruk-drawer-heading').append(sound);
 const settings=d.createElement('details');settings.className='uruk-menu-settings';
 const settingsLabel=d.createElement('summary');settingsLabel.innerHTML=icon('gear')+'<span>Настройки и камера</span>';
 const eventSetting=d.createElement('label');
 eventSetting.className='event-pause-setting';
 eventSetting.innerHTML='<input id="event-auto-pause" type="checkbox" aria-describedby="event-pause-hint"><span>Останавливать игру при событиях<small id="event-pause-hint">Без паузы решение можно принять в течение игровых суток.</small></span>';
 const eventToggle=eventSetting.querySelector('input');
 listen(eventToggle,'change',()=>onEventAutoPause(eventToggle.checked));
 settings.append(settingsLabel,eventSetting);
 const deepseek=d.createElement('section');
 deepseek.className='uruk-deepseek-settings';
 deepseek.innerHTML='<label for="deepseek-key">Личный ключ DeepSeek</label><input id="deepseek-key" type="password" maxlength="256" autocomplete="off" spellcheck="false" aria-describedby="deepseek-key-hint"><div><button type="button" data-deepseek-save>Включить</button> <button type="button" data-deepseek-clear>Удалить ключ</button></div><small id="deepseek-key-hint">До перезагрузки вкладки. При финале летопись уйдёт напрямую в DeepSeek. Запрос оплачивается по тарифу твоего аккаунта.</small><small role="status" data-deepseek-status></small>';
 const keyInput=deepseek.querySelector('input'),keyStatus=deepseek.querySelector('[data-deepseek-status]'),clearKey=deepseek.querySelector('[data-deepseek-clear]');
 const keyRefresh=()=>{clearKey.disabled=!hasEpilogueKey();keyStatus.textContent=hasEpilogueKey()?'Ключ введён. Эпилог включён.':'Личный ключ не введён.';};
 listen(deepseek.querySelector('[data-deepseek-save]'),'click',()=>{
  if(!keyInput.value.trim()||!setEpilogueKey(keyInput.value)){keyStatus.textContent='Введи непустой ключ без пробелов.';return;}
  keyInput.value='';keyRefresh();
 });
 listen(clearKey,'click',()=>{setEpilogueKey('');keyInput.value='';keyRefresh();});
 keyRefresh();settings.append(deepseek);
 const viewOptions=d.querySelector('.game3d-options,.panel-dock-2d');
 const qualityLabel=viewOptions?.querySelector(':scope > span:first-child');
 if(qualityLabel&&viewOptions.classList.contains('game3d-options'))qualityLabel.textContent='Качество 3D';
 if(viewOptions)settings.append(viewOptions);
 const tools=d.createElement('div');tools.className='uruk-menu-tools';
 tools.append($('test-resources'),$('reset'));settings.append(tools);
 header.prepend($('open-save-library'));
 menu.append(management,header,settings);body.append(menu);
 // The management grid already contains these two destinations.
 for(const id of ['open-saves','open-encyclopedia'])if($(id))$(id).hidden=true;
 if($('help'))$('help').textContent='Как играть';
 if($('reset'))$('reset').textContent='Новая игра';
 for(const [key,panel,title]of [['build',d.querySelector('.build-panel'),'Закрыть строительство'],['miracles',d.querySelector('.miraclebar'),'Закрыть чудеса'],['story',d.querySelector('.story-panel'),'Закрыть историю'],['menu',menu,'Закрыть меню']]){
  const closeButton=d.createElement('button');closeButton.type='button';closeButton.className='uruk-close';closeButton.dataset.urukClose=key;closeButton.setAttribute('aria-label',title);closeButton.innerHTML=icon('x');panel.prepend(closeButton);panel.dataset.urukDrawer=key;
 }
 const panelOptions=d.querySelector('.panel-options');if(panelOptions){for(const label of panelOptions.querySelectorAll('label'))label.hidden=true;const note=panelOptions.querySelector('small');if(note)note.textContent='H — оставить только город или вернуть интерфейс. Окна открываются с нижней панели.';}
 const resources=d.createElement('button');resources.type='button';resources.className='uruk-resource-toggle';resources.dataset.urukAction='resources';resources.setAttribute('aria-label','Все ресурсы');resources.setAttribute('aria-controls','resources');resources.setAttribute('aria-expanded','false');resources.innerHTML=icon('dots-three')+icon('x');d.querySelector('.resourcebar').append(resources);
 const groups=[...d.querySelectorAll('[data-build-group]')],category=d.createElement('select');category.dataset.urukBuildCategory='';category.setAttribute('aria-label','Категория построек');
 for(const group of groups){const option=d.createElement('option');option.value=group.dataset.buildGroup;option.textContent=group.querySelector('summary span')?.textContent||group.querySelector('summary')?.textContent;category.append(option);}
 function selectBuildGroup(id){if(!groups.some(g=>g.dataset.buildGroup===id))return;category.value=id;for(const group of groups){const selected=group.dataset.buildGroup===id;group.hidden=!selected;group.open=selected;}}
 if(groups.length){d.querySelector('.build-panel .section-label').after(category);selectBuildGroup(groups.find(g=>g.open)?.dataset.buildGroup||groups[0].dataset.buildGroup);listen(category,'change',()=>selectBuildGroup(category.value));}
 const clock=d.createElement('div');clock.className='uruk-header-clock';const track=$('season-track');track.setAttribute('role','group');track.setAttribute('aria-label','Месяцы года');clock.append($('day-cycle'),$('date'),track);d.querySelector('.topbar').append(clock);
 const identity=d.createElement('div'),wordmark=d.querySelector('.topbar .brand'),population=$('population').closest('.citizens');identity.className='uruk-header-identity';population.classList.add('uruk-header-population');wordmark.before(identity);identity.append(wordmark,population);
 const badge=d.createElement('button');badge.type='button';badge.className='uruk-god';badge.setAttribute('aria-label','Имя бога и летопись');badge.innerHTML=icon('sun')+'<span><small>ИМЯ, КОТОРОЕ ДАЛИ ЛЮДИ</small><span class="uruk-god-name"></span></span>';d.querySelector('.world').append(badge);
 const brand=d.querySelector('.brandmark');brand.textContent='';const seal=d.createElement('img');seal.src='assets/ui/uruk-seal.webp';seal.alt='';brand.append(seal);
 let opener=null,dialogReturnTarget=null;
 function close({restoreFocus=false}={}){body.dataset.urukPanel='';body.classList.remove('uruk-resources-open');resources.setAttribute('aria-expanded','false');resources.setAttribute('aria-label','Все ресурсы');for(const button of dock.querySelectorAll('[aria-expanded]'))button.setAttribute('aria-expanded','false');badge.setAttribute('aria-expanded','false');if(restoreFocus)opener?.focus();onResize();}
 function open(key,source){const current=body.dataset.urukPanel;close();if(current===key)return;opener=source||dock.querySelector(`[data-uruk-action="${key}"]`)||badge;body.dataset.urukPanel=key;opener?.setAttribute('aria-expanded','true');d.querySelector(`[data-uruk-drawer="${key}"] [data-uruk-close]`)?.focus();onResize();}
 function refresh(state=getState()){eventToggle.checked=getEventAutoPause(state);const name=state.name||'Безымянный дух',el=badge.querySelector('.uruk-god-name');if(el.textContent!==name)el.textContent=name;}
 listen(dock,'click',event=>{const button=event.target.closest('[data-uruk-action]');if(!button)return;const key=button.dataset.urukAction;if(key==='people'||key==='city'){close();$(key==='people'?'open-residents':'open-city-tools').click();if(d.querySelector('dialog[open]'))dialogReturnTarget=button;}else open(key,button);});
 for(const button of d.querySelectorAll('[data-uruk-close]'))listen(button,'click',()=>close({restoreFocus:true}));
 listen(resources,'click',()=>{const expanded=!body.classList.contains('uruk-resources-open');close();opener=resources;body.classList.toggle('uruk-resources-open',expanded);resources.setAttribute('aria-expanded',String(expanded));resources.setAttribute('aria-label',expanded?'Закрыть запасы города':'Все ресурсы');});
 listen(badge,'click',()=>open('story',badge));
 listen(d,'keydown',event=>{if(event.key==='Escape'&&!d.querySelector('dialog[open]'))close({restoreFocus:true});});
 listen(d.querySelector('#buildings'),'click',event=>{if(event.target.closest('.building-info')){close();$('tile-detail')?.querySelector('.detail-close')?.focus();return;}const card=event.target.closest('.building-card');if(card&&!card.disabled){close();$('city').focus();}});
 listen(menu,'click',event=>{if(event.target.closest('.management-nav button,.header-actions button,.header-actions a,.uruk-menu-tools button')){const dialog=d.querySelector('dialog[open]');if(dialog)dialogReturnTarget=opener;close({restoreFocus:!dialog});}});
 listen($('dialog'),'close',()=>{dialogReturnTarget?.focus();dialogReturnTarget=null;});
 refresh();return {open,close,refresh,selectBuildGroup,dispose(){for(const remove of listeners)remove();}};
}
