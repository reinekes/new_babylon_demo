import test from 'node:test';
import assert from 'node:assert/strict';
import {createNewCity} from '../new-game.js';
import {advanceTime,decode,encode} from '../engine.js';
import {inspireCitizen,inspirationSuccessChance,setCitizenRole} from '../management.js';
import {careerTemperament,enableCareerRules,innateProfession,inspirationCost} from '../professions.js';

test('paid inspiration doubles only the selected resident’s price across saves',()=>{
 const s=createNewCity({mode:'mature',seed:137});
 s.resources.faith=100;
 const [a,b]=s.citizens;
 for(const [person,price] of [[a,1],[a,2],[b,1]]){
  assert.equal(inspirationCost(s,person),price);
  const profession=person.calling==='musician'?'clayworker':'musician';
  const before=s.resources.faith,result=inspireCitizen(s,person.id,profession);
  assert.equal(result.ok,true,result.reason);
  assert.equal(s.resources.faith,before-price);
 }
 const restored=decode(encode(s));
 assert.equal(inspirationCost(restored,restored.citizens.find(c=>c.id===a.id)),4);
 assert.equal(inspirationCost(restored,restored.citizens.find(c=>c.id===b.id)),2);
});

test('temperament is stable and existing save identities keep their inclinations',async()=>{
 const {displayName}=await import('../citizen-epithets.js');
 const s=createNewCity({mode:'mature',seed:137});
 const people=Array.from({length:2000},(_,id)=>({id}));
 const neutral=people.filter(c=>careerTemperament(s,c)==='undecided');
 const stubborn=people.filter(c=>careerTemperament(s,c)==='stubborn');
 assert.ok(neutral.length>=160&&neutral.length<=240);
 assert.ok(stubborn.length>=20&&stubborn.length<=60);
 assert.equal(innateProfession(s,neutral[0]),null);
 assert.match(displayName(s,stubborn[0]),/Каменное Упрямство/);
 const resolved=decode(encode(s));
 assert.equal(careerTemperament(resolved,stubborn[0]),'stubborn');
 delete resolved.careerRules.traitsFromId;
 const before=resolved.citizens.map(c=>innateProfession(resolved,c));
 enableCareerRules(resolved);
 assert.deepEqual(resolved.citizens.map(c=>innateProfession(resolved,c)),before);
});

test('innate profession strongly improves the matching chance and a self-chosen career resists a change',()=>{
 const s=createNewCity({mode:'mature',seed:137}),c=s.citizens.find(p=>careerTemperament(s,p)==='inclined'),innate=innateProfession(s,c),different=innate==='musician'?'clayworker':'musician';
 assert.equal(innateProfession(decode(encode(s)),c),innate);
 assert.ok(inspirationSuccessChance(s,c,innate)>=.8);
 const baseline=inspirationSuccessChance(s,c,different);
 c.calling=innate;c.selfCalling=true;
 assert.ok(inspirationSuccessChance(s,c,different)<baseline);
 assert.equal(setCitizenRole(s,c.id,'carrier').ok,false);
});

test('adults take suitable permanent jobs without spending faith or changing identities',()=>{
 const s=createNewCity({mode:'mature',seed:137}),ids=s.citizens.map(c=>c.id);
 s.buildings.push({type:'pottery',x:7,y:9,level:1});
 for(let i=0;i<1300&&!s.citizens.some(c=>c.selfCalling&&c.workplace);i++){if(s.event)s.event=null;advanceTime(s,.5);}
 assert.ok(s.citizens.some(c=>c.selfCalling&&c.workplace));
 assert.deepEqual(s.citizens.slice(0,ids.length).map(c=>c.id),ids);
 assert.equal(s.divinity.inspirationAttempts,0);
 const saved=encode(s),loaded=decode(saved);assert.ok(loaded);assert.equal(encode(loaded),saved);
});

test('the resident register submits the innate profession shown with the current personal price',async()=>{
 const {JSDOM}=await import('jsdom'),{renderCityTools}=await import('../ui-city-tools.js');
 const s=createNewCity({mode:'mature',seed:137}),c=s.citizens.find(p=>careerTemperament(s,p)==='inclined');
 const {window}=new JSDOM('<main></main>'),root=window.document.querySelector('main');
 let submitted;
 renderCityTools(root,s,{tab:'citizens',residentView:{id:c.id},onInspire:(id,profession)=>{submitted=[id,profession];}});
 root.querySelector(`[data-city-inspect="${c.id}"]`)?.click();
 const button=root.querySelector(`[data-city-inspire="${c.id}"]`);
 assert.ok(button);
 assert.match(button.textContent,/1 вера/);
 button.click();
 assert.deepEqual(submitted,[c.id,innateProfession(s,c)]);
});
