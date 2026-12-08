import {englishResources} from './ui-game-terms.js';
import {RESOURCE_NAMES} from './definitions.js';

const cyrillic=/[А-Яа-яЁё]/;
const word='[А-Яа-яЁё]+(?:[-‑][А-Яа-яЁё]+)*';
const phrase=new RegExp(word+'(?:[ ,:;–—«»]+(?:'+word+'))*','g');
const words=new RegExp(word,'g');
const attributes=['aria-label','aria-description','title','alt','placeholder'];
const excluded='script,style,textarea,[contenteditable="true"],[data-keep-language]';
const officialTerms={
 'амал':'Amal','нин-ая':'Nin-Aya','илду':'Ildu','энлил':'Enlil','шуба':'Shuba','тари':'Tari',
 'ишме':'Ishme','нанна':'Nanna','лугаль':'Lugal','сила':'Sila','уту':'Utu','белет':'Belet',
 'эриду':'Eridu','э р и д у':'E R I D U','инанна':'Inanna','шумер':'Sumer',
 'бара-заг-гар':'Bara-zag-gar','гу-си-су':'Gu-si-su','сиг-га':'Sig-ga','шу-нумун':'Shu-numun',
 'не-не-гар':'Ne-ne-gar','кин-инанна':'Kin-Inanna','ду-ку':'Du-ku','апин-ду-а':'Apin-du-a',
 'ган-ган-э':'Gan-gan-e','аб-э':'Ab-e','зиз-а':'Ziz-a','ше-саг-ку':'She-sag-ku',
 'покровитель долины':'Patron of the Valley','безымянный дух':'Nameless Spirit',
 'авто':'Auto','настроить и подробнее':'Settings and details','настройки и камера':'Settings and camera',
 'жителей':'residents','на службе':'working','с грузом':'carrying cargo','нужна помощь':'need help',
 'дом':'House','двор':'Household','склад':'Warehouse','амбар и склад':'Granary and warehouse',
 'строительство':'Construction','чудеса':'Miracles','торговля':'Trade','глина':'Clay',
 'вера':'Faith','престиж':'Prestige','вдохновение':'Inspiration','призвание':'Calling',
 'взрослый бог':'Established God','не назначена':'Unassigned','по профессии':'Working in their profession',
 'не по профессии':'Working outside their profession','счастливый':'happy','счастливая':'happy',
 'склонность с рождения':'Innate calling','летопись жителей':'Resident chronicle','великий зиккурат':'Great Ziggurat','в порядке':'Doing well','домашние припасы':'Household supplies','снабжение дворов':'Household supplies',
 'до жатвы нужны поставки':'Supplies needed before harvest','пусто':'Empty',
 'поймала':'Caught it','прогнал':'Chased it away'
};

const glossary=Object.fromEntries(Object.entries(RESOURCE_NAMES).map(([id,label])=>[label,englishResources[id]]));
function caseOf(source,target){
 if(source===source.toUpperCase()&&source.length>1)return target.toUpperCase();
 if(source[0]===source[0].toUpperCase())return target[0].toUpperCase()+target.slice(1);
 return target;
}

export function createEnglishText(catalog){
 const lookup=new Map(Object.entries({...catalog,...glossary,...officialTerms}));
 const cached=new Map();
 return value=>{
  if(typeof value!=='string'||!cyrillic.test(value))return value;
  if(cached.has(value))return cached.get(value);
  const result=value.replace(phrase,chunk=>{
   const translated=lookup.get(chunk.toLowerCase());
   if(translated)return caseOf(chunk,translated);
   // Interpolated UI text can join phrases from different messages. Reuse
   // the longest known segment, retaining the original separators.
   const tokens=[...chunk.matchAll(words)];
   let result='',start=0;
   for(let i=0;i<tokens.length;){
    const begin=tokens[i].index;
    result+=chunk.slice(start,begin);
    let end=i+1,match;
    for(let j=Math.min(i+10,tokens.length);j>i;j--){
     const finish=tokens[j-1].index+tokens[j-1][0].length;
     const source=chunk.slice(begin,finish),translation=lookup.get(source.toLowerCase());
     if(translation){end=j;match=caseOf(source,translation);break;}
    }
    start=tokens[end-1].index+tokens[end-1][0].length;
    result+=match??chunk.slice(begin,start);
    i=end;
   }
   return result+chunk.slice(start);
  });
  if(value.length<=320){
   if(cached.size>=2048)cached.delete(cached.keys().next().value);
   cached.set(value,result);
  }
  return result;
 };
}

export function localizeEnglishDocument(document,translate){
 const isExcluded=element=>element?.closest?.(excluded);
 function localizeText(node){
  if(node.nodeType!==3||!cyrillic.test(node.data)||isExcluded(node.parentElement))return;
  const option=node.parentElement?.closest('option');
  if(option&&!option.hasAttribute('value'))option.value=option.value;
  const localized=translate(node.data);
  if(localized!==node.data)node.data=localized;
 }
 function localizeAttribute(element,name){
  const source=element.getAttribute(name);
  if(!cyrillic.test(source||'')||isExcluded(element))return;
  const localized=translate(source);
  if(localized!==source)element.setAttribute(name,localized);
 }
 function localizeTree(node){
  if(node.nodeType===3){localizeText(node);return;}
  if(node.nodeType!==1||isExcluded(node))return;
  const walker=document.createTreeWalker(node,5);
  do{
   const current=walker.currentNode;
   if(current.nodeType===3)localizeText(current);
   else for(const name of attributes)localizeAttribute(current,name);
  }while(walker.nextNode());
 }
 localizeTree(document.documentElement);
 const observer=new document.defaultView.MutationObserver(records=>{
  for(const record of records){
   if(record.type==='characterData')localizeText(record.target);
   else if(record.type==='attributes')localizeAttribute(record.target,record.attributeName);
   else for(const node of record.addedNodes)if(node.isConnected)localizeTree(node);
  }
 });
 observer.observe(document.documentElement,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:attributes});
 return ()=>observer.disconnect();
}
