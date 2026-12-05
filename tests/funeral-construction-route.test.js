import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,canBuild,build,encode,decode} from '../engine.js';
import {startFuneral,validateFuneral,advanceFuneral} from '../funerals.js';

function ceremony(){
 const s=createGame({start:'established'});s.event=null;s.resources.clay=1000;s.resources.reed=1000;
 const relative=s.citizens.find(c=>c.age>=16);
 assert.equal(startFuneral(s,[{id:999,name:'Родственник',x:relative.x,y:relative.y,partner:relative.id}],{family:true}),true);
 assert.equal(s.funeral.scope,'family');assert.equal(validateFuneral(s),true);
 return s;
}
function obstructingSite(s){
 for(const p of s.funeral.procession){const x=Math.round(p.x),y=Math.round(p.y);const funeral=s.funeral;s.funeral=null;const reason=canBuild(s,'house',x,y);s.funeral=funeral;if(reason)continue;
  const b={type:'house',x,y,level:1,construction:{kind:'new'}};s.buildings.push(b);const blocked=!validateFuneral(s);s.buildings.pop();
  if(blocked)return {x,y};
 }
 assert.fail('fixture needs a buildable tile on the funeral route');
}

test('ordinary construction cannot invalidate an active family procession',()=>{
 const s=ceremony(),site=obstructingSite(s),before=encode(s);
 assert.equal(build(s,'house',site.x,site.y).ok,false);
 assert.equal(encode(s),before);
 assert.equal(validateFuneral(s),true);assert.ok(decode(encode(s)));
});

test('a family ceremony permits construction away from its routes',()=>{
 const s=ceremony();let chosen;
 for(let y=1;y<20&&!chosen;y++)for(let x=1;x<20&&!chosen;x++){
  if(canBuild(s,'house',x,y))continue;
  const b={type:'house',x,y,level:1,construction:{kind:'new'}};s.buildings.push(b);const valid=validateFuneral(s);s.buildings.pop();if(valid)chosen={x,y};
 }
 assert.ok(chosen);assert.equal(build(s,'house',chosen.x,chosen.y).ok,true);
 assert.equal(validateFuneral(s),true);
 for(let i=0;i<3000&&s.funeral;i++){advanceFuneral(s,.1);if(s.funeral)assert.equal(validateFuneral(s),true,`stage ${s.funeral.stage}`);}
 assert.equal(s.funeral,null);
});
