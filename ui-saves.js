import {MAX_SAVE_BYTES,parseSaveFile,saveMetadata} from './save-library.js';

const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function saveLibraryHTML({entries=[],current,autosaveStatus='',tab='all',busy=false,message='',error='',confirmDelete=null,renameId=null,language='ru'}={}){
 const tr=(ru,en)=>language==='en'?en:ru;
 const seasons=tr(['Весна','Лето','Осень','Зима'],['Spring','Summer','Autumn','Winter']);
 const modes=tr({awakening:'Пробуждение',mature:'Взрослый бог',legacy:'Прежний город'},{awakening:'Awakening',mature:'Mature God',legacy:'Legacy City'});
 const facts=entry=>`${tr('Год','Year')} ${esc(entry.year)} · ${seasons[entry.season]||'—'} · ${esc(entry.population)} ${tr('жителей','residents')} · ${esc(entry.buildings)} ${tr('построек','buildings')}`;
 const mapInfo=entry=>entry.generated?`${tr('Долина №','Valley No.')} ${esc(entry.seed)}`:tr('Первоначальная долина','Original Valley');
 const filtered=entries.filter(e=>tab==='all'||e.kind===tab);
 return `<div class="save-library"><header class="save-heading"><span class="eyebrow">${tr('ТВОИ ГОРОДА И ИСТОРИИ','YOUR CITIES AND STORIES')}</span><h2>${tr('Сохранения','Saves')}</h2><button class="management-close" data-save-action="close" aria-label="${tr('Закрыть сохранения','Close saves')}" ${busy?'disabled':''}>×</button></header>
 <p class="save-help">${tr('Хранятся в этом браузере. Для переноса на другой компьютер или защиты от очистки браузера скачай файл.','Saves are stored in this browser. Download a copy to move them to another computer or keep a backup.')}</p>
 <section class="save-current"><h3>${tr('Текущий город','Current city')}</h3><p>${facts(current)}<br><small>${mapInfo(current)} · ${esc(modes[current.mode]||current.mode)}</small></p>
 <form data-save-form="create"><label>${tr('Название снимка','Snapshot name')}<input name="save-name" maxlength="80" required value="${tr('Год','Year')} ${esc(current.year)} · ${seasons[current.season]}" ${busy?'disabled':''}></label><button class="primary" ${busy?'disabled':''}>${tr('Сохранить снимок','Save snapshot')}</button></form>
 <div class="save-actions"><button data-save-action="export-current" ${busy?'disabled':''}>${tr('Скачать текущий город','Download current city')}</button><label class="save-import">${tr('Импорт из файла','Import file')}<input type="file" accept=".json,application/json" data-save-import ${busy?'disabled':''}></label><button data-save-action="new" ${busy?'disabled':''}>${tr('Новая игра','New game')}</button></div>
 <small><output data-autosave-state>${esc(autosaveStatus)}</output> Перед загрузкой другого города или началом новой игры текущий город попадёт в архив.</small></section>
 <div class="save-tabs" role="tablist" aria-label="${tr('Тип сохранений','Save category')}">${[['all',tr('Все','All')],['manual',tr('Снимки','Snapshots')],['archive',tr('Архивы','Archives')]].map(([id,label])=>`<button role="tab" aria-selected="${tab===id}" data-save-tab="${id}" ${busy?'disabled':''}>${label} · ${id==='all'?entries.length:entries.filter(e=>e.kind===id).length}</button>`).join('')}</div>
 <p class="save-status" role="status">${esc(busy?tr('Подожди, работаем с сохранением…','Working with your save…'):message)}</p>${error?`<p class="save-error" role="alert">${esc(error)}</p>`:''}
 <div class="save-grid">${filtered.map(e=>`<article class="save-card"><h3 data-keep-language>${esc(e.name)}</h3><p>${facts(e)}</p><p><small>${mapInfo(e)} · ${esc(modes[e.mode]||e.mode)}<br>${esc(new Date(e.createdAt).toLocaleString(tr('ru-RU','en')))} · ${e.kind==='archive'?tr('Архив','Archive'):tr('Снимок','Snapshot')}</small></p>
 ${renameId===e.id?`<form data-save-form="rename" data-id="${esc(e.id)}"><label>${tr('Новое название','New name')}<input name="save-name" value="${esc(e.name)}" maxlength="80" required></label><button>${tr('Сохранить имя','Save name')}</button></form>`:''}
 ${confirmDelete===e.id?`<p>${tr('Удалить только этот снимок? Текущий город останется.','Delete this snapshot? Your current city will be kept.')}</p><div class="save-actions"><button class="danger" data-save-action="confirm-delete" data-id="${esc(e.id)}" ${busy?'disabled':''}>${tr('Удалить снимок','Delete snapshot')}</button><button data-save-action="cancel" ${busy?'disabled':''}>${tr('Отмена','Cancel')}</button></div>`:`<div class="save-actions">${[['load',tr('Загрузить','Load')],['export',tr('Скачать','Download')],['rename',tr('Имя','Rename')],['delete',tr('Удалить','Delete')]].map(([action,label])=>`<button data-save-action="${action}" data-id="${esc(e.id)}" ${busy?'disabled':''}>${label}</button>`).join('')}</div>`}</article>`).join('')||`<p class="save-empty">${tr('Здесь пока пусто. Сохрани первый снимок города.','No snapshots yet. Save your first city snapshot.')}</p>`}</div></div>`;
}

export function downloadSave(raw,name='Город'){
 const url=URL.createObjectURL(new Blob([raw],{type:'application/json'})),link=document.createElement('a');
 link.href=url;link.download=`${name.replace(/[\\/:*?"<>|\u0000-\u001f]/g,'-').slice(0,80)}.json`;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}

export function createSaveLibraryUI({root,library,getState,getAutosaveStatus=()=>'',encode,onLoad,onClose,onNew,download=downloadSave,language='ru'}){
 const tr=(ru,en)=>language==='en'?en:ru;
 let entries=[],tab='all',busy=false,message='',error='',confirmDelete=null,renameId=null,destroyed=false;
 const render=()=>{if(!destroyed)root.innerHTML=saveLibraryHTML({entries,current:saveMetadata(getState()),autosaveStatus:getAutosaveStatus(),tab,busy,message,error,confirmDelete,renameId,language});};
 async function run(action,success=''){
  if(busy||destroyed)return;busy=true;error='';render();
  try{await action();if(!destroyed){entries=await library.list();message=success;}}
  catch(e){error=e?.message||tr('Не удалось выполнить действие. Текущий город сохранён.','Could not complete the action. Your current city has been kept.');}
  finally{busy=false;render();}
 }
 const get=async id=>{const record=await library.read(id);if(!record)throw Error(tr('Снимок уже удалён. Обнови список.','This snapshot was deleted. Refresh the list.'));return record;};
 function click(event){
  const button=event.target.closest?.('[data-save-action],[data-save-tab]');if(!button||busy)return;
  if(button.dataset.saveTab){tab=button.dataset.saveTab;render();return;}
  const action=button.dataset.saveAction,id=button.dataset.id;
  if(action==='close'){onClose();return;}if(action==='new'){onNew();return;}
  if(action==='cancel'){confirmDelete=null;renameId=null;render();return;}
  if(action==='rename'){renameId=id;confirmDelete=null;render();root.querySelector('[data-save-form="rename"] input')?.focus();return;}
  if(action==='delete'){confirmDelete=id;renameId=null;render();return;}
  if(action==='export-current'){try{download(encode(getState()),tr('Новый Вавилон — текущий город','New Babylon — Current City'));message=tr('Файл подготовлен для скачивания.','File ready to download.');}catch(e){error=e.message;}render();return;}
  if(action==='export')run(async()=>{const record=await get(id);if(destroyed)return;download(record.raw,record.name);},tr('Файл подготовлен для скачивания.','File ready to download.'));
  if(action==='confirm-delete')run(async()=>{await library.remove(id);confirmDelete=null;},tr('Снимок удалён.','Snapshot deleted.'));
  if(action==='load')run(async()=>{const record=await get(id);if(destroyed)return;const parsed=parseSaveFile(record.raw);await onLoad(parsed.state,record.name);});
 }
 function submit(event){
  const form=event.target.closest?.('[data-save-form]');if(!form)return;event.preventDefault();
  const name=form.elements.namedItem('save-name').value;
  if(form.dataset.saveForm==='create'){const raw=encode(getState());run(()=>library.create(raw,name),tr('Снимок сохранён.','Snapshot saved.'));}
  else run(async()=>{if(!await library.rename(form.dataset.id,name))throw Error(tr('Снимок уже удалён.','This snapshot was deleted.'));renameId=null;},tr('Название сохранено.','Name saved.'));
 }
 function change(event){
  if(!event.target.matches?.('[data-save-import]'))return;const file=event.target.files?.[0];if(!file)return;
  run(async()=>{if(file.size>MAX_SAVE_BYTES)throw Error(tr('Файл слишком большой: максимум 16 МБ.','File too large. The limit is 16 MB.'));const parsed=parseSaveFile(await file.text());await library.create(parsed.raw,file.name.replace(/\.json$/i,''));},tr('Файл импортирован. Нажми «Загрузить» на его карточке.','File imported. Select Load on its card.'));
 }
 root.addEventListener('click',click);root.addEventListener('submit',submit);root.addEventListener('change',change);
 render();const ready=run(async()=>{},'');
 return {ready,refreshAutosave(){const label=root.querySelector('[data-autosave-state]');if(label)label.textContent=getAutosaveStatus();},destroy(){destroyed=true;root.removeEventListener('click',click);root.removeEventListener('submit',submit);root.removeEventListener('change',change);}};
}
