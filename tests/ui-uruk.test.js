import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';
import {createUrukInterface} from '../ui-uruk.js';
function setup(prepare=()=>{}){const dom=new JSDOM(readFileSync(new URL('../index.html',import.meta.url),'utf8'),{url:'http://localhost'}),document=dom.window.document;let resizes=0;prepare(document);const ui=createUrukInterface({document,onResize:()=>resizes++,getState:()=>({name:'Имя бога'})});return {dom,document,ui,get resizes(){return resizes;}};}
test('dock reuses all existing command controls and exposes a mutually exclusive construction/menu shell',()=>{const {dom,document:d,ui}=setup();assert.ok(d.body.classList.contains('uruk-ui'));for(const id of ['open-saves','test-resources','open-trade','open-life','lay-roads','open-residents'])assert.equal(d.querySelectorAll('#'+id).length,1);ui.open('build');assert.equal(d.body.dataset.urukPanel,'build');d.querySelector('[data-uruk-action="menu"]').click();assert.equal(d.body.dataset.urukPanel,'menu');assert.ok(d.querySelector('.uruk-menu #open-saves'));assert.ok(d.querySelector('.uruk-menu #open-trade'));let people=0;d.querySelector('#open-residents').onclick=()=>people++;d.querySelector('[data-uruk-action="people"]').click();assert.equal(people,1);assert.equal(d.body.dataset.urukPanel,'');ui.dispose();dom.window.close();});
test('Escape closes the drawer with focus restored, but yields to an existing dialog',()=>{const {dom,document:d,ui}=setup(),opener=d.querySelector('[data-uruk-action="build"]');opener.click();d.dispatchEvent(new dom.window.KeyboardEvent('keydown',{key:'Escape',bubbles:true}));assert.equal(d.body.dataset.urukPanel,'');assert.equal(d.activeElement,opener);opener.click();d.querySelector('#dialog').setAttribute('open','');d.dispatchEvent(new dom.window.KeyboardEvent('keydown',{key:'Escape',bubbles:true}));assert.equal(d.body.dataset.urukPanel,'build');ui.dispose();dom.window.close();});
test('complete resource ledger and deity history can be opened without cloning any authoritative fields',()=>{const {dom,document:d,ui}=setup();d.querySelector('[data-uruk-action="resources"]').click();assert.ok(d.body.classList.contains('uruk-resources-open'));assert.equal(d.querySelector('[data-uruk-action="resources"]').getAttribute('aria-expanded'),'true');ui.refresh({name:'Хранящий память земли'});assert.equal(d.querySelector('.uruk-god-name').textContent,'Хранящий память земли');d.querySelector('.uruk-god').click();assert.equal(d.body.dataset.urukPanel,'story');assert.equal(d.querySelectorAll('#resources').length,1);assert.equal(d.querySelectorAll('#date').length,1);assert.ok(d.querySelector('.uruk-dock #pause'));assert.ok(d.querySelector('.uruk-header-clock #day-cycle'));ui.dispose();dom.window.close();});

test('2D fallback panel controls remain inside the visible menu',()=>{const {dom,document:d,ui}=setup(d=>{const fallback=d.createElement('div');fallback.className='panel-dock-2d';fallback.innerHTML='<button>Панели</button>';d.querySelector('.world-top').append(fallback);});ui.open('menu');assert.ok(d.querySelector('.uruk-menu .panel-dock-2d'));ui.dispose();dom.window.close();});
test('drawers receive keyboard focus, construction returns to canvas, menu dialogs return to dock',()=>{const {dom,document:d,ui}=setup(),build=d.querySelector('[data-uruk-action="build"]');build.click();assert.equal(d.activeElement,d.querySelector('[data-uruk-close="build"]'));const card=d.createElement('button');card.className='building-card';d.querySelector('#buildings').append(card);card.click();assert.equal(d.activeElement,d.querySelector('#city'));const opener=d.querySelector('[data-uruk-action="menu"]');opener.click();const dialog=d.querySelector('#dialog');d.querySelector('#open-saves').onclick=()=>{dialog.setAttribute('open','');dialog.focus();};d.querySelector('#open-saves').click();dialog.removeAttribute('open');dialog.dispatchEvent(new dom.window.Event('close'));assert.equal(d.activeElement,opener);ui.dispose();dom.window.close();});
test('compact construction category chooser keeps every original group reachable',()=>{const {dom,document:d,ui}=setup(d=>{for(const [id,name]of [['life','Жители'],['food','Пища']]){const section=d.createElement('details');section.className='building-accordion';section.dataset.buildGroup=id;section.innerHTML=`<summary><span>${name}</span></summary><button>${name}</button>`;d.querySelector('#buildings').append(section);}}),select=d.querySelector('[data-uruk-build-category]');assert.ok(select);select.value='food';select.dispatchEvent(new dom.window.Event('change'));assert.equal(d.querySelector('[data-build-group="life"]').hidden,true);assert.equal(d.querySelector('[data-build-group="food"]').hidden,false);ui.selectBuildGroup('life');assert.equal(select.value,'life');assert.equal(d.querySelector('[data-build-group="life"]').open,true);ui.dispose();dom.window.close();});
test('building information closes the drawer so its detail stays visible and receives focus',()=>{
 const {dom,document:d,ui}=setup(),info=d.createElement('button'),detail=d.querySelector('#tile-detail');info.className='building-info';info.textContent='?';d.querySelector('#buildings').append(info);detail.hidden=true;info.onclick=()=>{detail.hidden=false;detail.innerHTML='<button class="detail-close">Закрыть описание</button><h3>Врата Инанны</h3>';};
 ui.open('build');info.click();assert.equal(d.body.dataset.urukPanel,'');assert.equal(detail.hidden,false);assert.equal(d.activeElement,detail.querySelector('.detail-close'));ui.dispose();dom.window.close();
});

test('event auto-pause follows the active city and can be changed in an open settings drawer',()=>{
 const dom=new JSDOM(readFileSync(new URL('../index.html',import.meta.url),'utf8')),{document}=dom.window;
 let city={},changes=0;
 const ui=createUrukInterface({document,getState:()=>city,getEventAutoPause:s=>s.autoPauseEvents!==false,
  onEventAutoPause:enabled=>{changes++;city.autoPauseEvents=enabled;}});
 try{
  ui.open('menu');
  const settings=document.querySelector('.uruk-menu-settings'),toggle=settings.querySelector('#event-auto-pause');
  settings.open=true;
  assert.equal(toggle.checked,true);
  assert.ok(toggle.labels[0].textContent.includes('Останавливать игру при событиях'));
  toggle.click();assert.equal(changes,1);assert.equal(city.autoPauseEvents,false);
  assert.equal(document.body.dataset.urukPanel,'menu');
  city={autoPauseEvents:true};ui.refresh();
  assert.equal(toggle.checked,true);
  assert.equal(changes,1);
  assert.ok(document.getElementById('event-offer').hidden);
 }finally{ui.dispose();dom.window.close();}
});

test('personal DeepSeek key is hidden, kept in memory and sent only to DeepSeek',async t=>{
 const {hasEpilogueKey,requestEpilogue,setEpilogueKey}=await import('../settlement-epilogue.js');
 const {dom,document:d,ui}=setup();
 t.after(()=>{setEpilogueKey('');ui.dispose();dom.window.close();});
 ui.open('menu');
 const input=d.querySelector('#deepseek-key');
 assert.equal(input.type,'password');
 input.value='local-test-token';
 d.querySelector('[data-deepseek-save]').click();
 assert.equal(hasEpilogueKey(),true);
 assert.equal(input.value,'');
 assert.equal(dom.window.localStorage.length,0);
 assert.equal(dom.window.sessionStorage.length,0);
 const city={lost:true,year:3,news:[]};
 t.mock.method(globalThis,'fetch',async (url,options)=>{
  assert.equal(url,'https://api.deepseek.com/chat/completions');
  assert.equal(options.headers.Authorization,'Bearer local-test-token');
  assert.equal(options.redirect,'error');
  const body=JSON.parse(options.body);
  assert.equal(JSON.parse(body.messages[1].content).outcome,'fallen');
  assert.ok(!options.body.includes('local-test-token'));
  return {ok:true,json:async()=>({choices:[{message:{content:'Эпилог'}}]})};
 });
 assert.equal(await requestEpilogue(city),'Эпилог');
 d.querySelector('[data-deepseek-clear]').click();
 assert.equal(hasEpilogueKey(),false);
});

test('game language defaults to English, persists independently and can be switched in settings',async()=>{
 const {readGameLanguage,storeGameLanguage}=await import('../game-language.js');
 const {localizeGameShell}=await import('../game-shell-language.js');
 const dom=new JSDOM(readFileSync(new URL('../index.html',import.meta.url),'utf8'),{url:'http://localhost'});
 const {document,localStorage}=dom.window;
 const storage=()=>localStorage;
 localStorage.setItem('city-save-test','untouched');
 const language=readGameLanguage(storage);
 assert.equal(language,'en');
 localizeGameShell(document,language);
 assert.equal(document.documentElement.lang,'en');
 assert.equal(document.title,'New Babylon — Names of the Gods');
 let requested;
 const ui=createUrukInterface({document,language,onLanguageChange:async next=>{
  requested=next;
  return storeGameLanguage(storage,next);
 }});
 try{
  const control=document.querySelector('.uruk-menu-settings button');
  assert.equal(control.textContent,'Language · English');
  control.click();
  await Promise.resolve();
  assert.equal(requested,'ru');
  assert.equal(readGameLanguage(storage),'ru');
  assert.equal(localStorage.getItem('city-save-test'),'untouched');
  assert.equal(storeGameLanguage(storage,'de'),false);
  assert.equal(readGameLanguage(()=>{throw Error('storage unavailable');}),'en');
 }finally{ui.dispose();dom.window.close();}
});
