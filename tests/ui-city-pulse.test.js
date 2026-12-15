import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {waterPressure,createCityPulse,addBuildSearch} from '../ui-city-pulse.js';

test('city pulse counts affected people, links the thirstiest home, and preserves residents',()=>{
 const citizens=Object.freeze([{thirst:29,home:'a'},{thirst:30,home:'b'},{thirst:91,home:'c'}].map(Object.freeze));
 assert.deepEqual(waterPressure(citizens),{home:'c',count:2,peak:91});
 const {document:d}=new JSDOM('').window;
 let hit='';
 const render=createCityPulse(d.body,(ru,en)=>en,()=>hit='food',()=>hit='water');
 render({citizens},{dinner:{covered:5,total:7}});
 const [food,water]=d.querySelectorAll('button');
 assert.match(food.textContent,/5 \/ 7/);
 assert.match(water.textContent,/2 people/);
 assert.ok(water.classList.contains('urgent'));
 food.click();assert.equal(hit,'food');
 water.click();assert.equal(hit,'water');
 render({citizens:[]},{dinner:{covered:0,total:0}});
 assert.ok(!water.classList.contains('urgent'));
 assert.match(water.textContent,/None/);
});

test('construction search spans groups, handles ё, restores category and keeps original buttons',()=>{
 const {document:d,KeyboardEvent}=new JSDOM('<select><option>first</option></select>'+['Дом','Ткацкий двор','Плетёные корзины'].map(name=>'<details hidden><div class="building-choice"><button><strong>'+name+'</strong></button></div></details>').join('')).window;
 const groups=[...d.querySelectorAll('details')],button=groups[2].querySelector('button');
 addBuildSearch(d.querySelector('select'),groups,()=>groups.forEach((g,i)=>g.hidden=i!==0),s=>s);
 const field=d.querySelector('input');
 field.value=' ПЛЕТЕНЫЕ ';field.oninput();
 assert.deepEqual(groups.map(g=>g.hidden),[true,true,false]);
 assert.equal(groups[2].querySelector('button'),button);
 field.value='zzz';field.oninput();
 assert.ok(!d.querySelector('p').hidden);
 field.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));
 assert.deepEqual(groups.map(g=>g.hidden),[false,true,true]);
 assert.equal(field.value,'');
});
