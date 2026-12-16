import {modelProgress} from './asset-loading.js';

export function createLoadingPanel(renderer){
 const {scene,engine,canvas}=renderer;
 const panel=document.createElement('details');
 panel.className='game3d-detail-status';
 const summary=document.createElement('summary'),body=document.createElement('div');
 panel.append(summary,body);canvas.parentNode.append(panel);
 const tr=(ru,en)=>document.documentElement.lang==='en'?en:ru;
 const seconds=ms=>(ms/1000).toFixed(1)+tr(' с',' s');
 let layers=false,photos=false,shaderErrors=0,layerErrors=0,shadersReady=false,dirty=true;
 const listeners=[],applyMs={},layerMs={};
 function watch(event,fn){if(event)listeners.push([event,event.add(fn)]);}
 watch(engine.onBeforeShaderCompilationObservable,()=>{dirty=true;});
 watch(engine.onEffectErrorObservable,()=>{shaderErrors++;dirty=true;});
 function snapshot(){
  // Program submission can precede asynchronous linking on WebGL.
  if(dirty||!shadersReady){
   shadersReady=engine.areAllEffectsReady();
   dirty=false;
  }
  return {...modelProgress(scene),applyMs,layerMs,layers,photos,shadersReady,shaderErrors,layerErrors};
 }
 function paint(){
  const p=snapshot(),failed=p.failed.length+shaderErrors+layerErrors;
  const done=layers&&photos&&shadersReady&&!p.active.length&&!p.queued;
  const phase=!shadersReady?tr('Шейдеры','Shaders'):!photos?tr('Текстуры','Textures'):!layers?tr('Сборка','Preparing'):'';
  const label=tr('Модели ','Models ')+p.loaded+'/'+p.total+' · '+p.percent+'%'+(phase?' · '+phase:'')+
   (failed?tr(' · Ошибки ',' · Errors ')+failed:'');
  if(summary.textContent!==label){
   summary.textContent=label;summary.style.setProperty('--ready',p.percent+'%');
  }
  const status=failed?'error':done?'ready':'busy';
  if(panel.dataset.state!==status)panel.dataset.state=status;
  if(panel.dataset.complete!==String(done))panel.dataset.complete=String(done);
  if(!panel.open)return;
  const lines=[
   tr('Загружается ','Loading ')+p.active.length+tr('   ·   В очереди ','   ·   Queued ')+p.queued,
   ...p.active.map(j=>'› '+j.name+'  '+seconds(j.ms)),
   tr('Шейдеры','Shaders')+' · '+(shadersReady?tr('готовы','ready'):tr('компиляция','compiling')),
   tr('Текстуры материалов','Material textures')+' · '+(photos?tr('обработаны','processed'):tr('загрузка','loading')),
   tr('Слои города','City layers')+' · '+(layers?tr('обработаны','processed'):tr('сборка','preparing')),
   ...Object.entries(layerMs).map(([name,ms])=>(name==='actors'?tr('Персонажи','Actors'):tr('Ландшафт','Terrain'))+' · '+seconds(ms)),
   ...p.failed.map(name=>'⚠ '+name),
   ...(shaderErrors||layerErrors?[tr('Ошибки шейдеров / слоёв ','Shader / layer errors ')+shaderErrors+' / '+layerErrors]:[]),
   ...(p.slow.length?[tr('Дольше всего · загрузка + разбор','Slowest · load + parse'),
    ...p.slow.map(j=>j.name+'  '+seconds(j.ms)+tr('   очередь ','   queued ')+seconds(j.wait))]:[]),
   tr('Процент от числа запрошенных моделей. При открытии новых объектов список растёт.',
      'Percentage of requested models. New objects can add requests.')
  ];
  const text=lines.join('\n');
  if(body.textContent!==text)body.textContent=text;
 }
 panel.ontoggle=paint;
 panel.onkeydown=e=>{if(e.key==='Escape'&&panel.open){panel.open=false;e.stopPropagation();summary.focus();}};
 paint();
 const timer=setInterval(paint,350);
 return {panel,snapshot,applied(name,total,ms){layerMs[name]=Math.round(total);applyMs[name]=Math.round(ms);},finishLayers(){layers=true;paint();},finishPhotos(){photos=true;paint();},
  failed(){layerErrors++;},dispose(){clearInterval(timer);for(const [event,key] of listeners)event.remove(key);panel.remove();}};
}
