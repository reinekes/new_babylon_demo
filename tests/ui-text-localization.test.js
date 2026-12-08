import assert from 'node:assert/strict';
import test from 'node:test';
import {JSDOM} from 'jsdom';
import catalog from '../game-english-catalog.js';
import {createEnglishText,localizeEnglishDocument} from '../ui-text-localization.js';

test('English localizes live controls and accessible map labels without changing saved names or option values',async()=>{
 const {window}=new JSDOM('<body><select><option>Глина</option></select><h3 data-keep-language>Мой Эриду</h3><svg><title>Вера</title></svg><button title="Снабжение дворов">Склад</button></body>');
 const {document}=window,stop=localizeEnglishDocument(document,createEnglishText(catalog));
 try{
  assert.equal(document.querySelector('select').value,'Глина');
  assert.equal(document.querySelector('option').textContent,'Clay');
  assert.equal(document.querySelector('h3').textContent,'Мой Эриду');
  assert.equal(document.querySelector('svg title').textContent,'Faith');
  assert.equal(document.querySelector('button').title,'Household supplies');
  document.querySelector('button').textContent='Амбар и склад';
  document.querySelector('button').setAttribute('aria-label','Покровитель долины');
  document.body.insertAdjacentHTML('beforeend','<p>Амал 12</p>');
  await Promise.resolve();
  assert.equal(document.querySelector('button').textContent,'Granary and warehouse');
  assert.equal(document.querySelector('button').getAttribute('aria-label'),'Patron of the Valley');
  assert.equal(document.querySelector('p').textContent,'Amal 12');
 }finally{stop();window.close();}
});

test('English catalog entries contain English text for all catalogued source phrases',()=>{
 const entries=Object.entries(catalog);
 assert.ok(entries.length>10000);
 for(const [source,target] of entries){
  assert.ok(target.trim(),source);
  assert.doesNotMatch(target,/[А-Яа-яЁё]/,source);
 }
});
