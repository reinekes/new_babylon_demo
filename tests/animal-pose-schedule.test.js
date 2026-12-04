import test from 'node:test';
import assert from 'node:assert/strict';
import {createAnimalPoseSchedule} from '../game3d/animal-pose-schedule.js';
import {ambientDryPoint,ambientClearSegment} from '../game3d/ambient-fauna.js';
import {withTerrainElevationIndex} from '../district3d/terrain.js';

test('distant animal joints have separate frame slots, entering view or changing world refreshes immediately',()=>{
 const schedule=createAnimalPoseSchedule(),city={citizens:Array(500)},camera={position:{x:0,y:0,z:0},fov:1};
 const animals=Array.from({length:8},(_,id)=>({metadata:{animalId:id},position:{x:100,y:1,z:0}}));
 const away=[{normal:{x:-1,y:0,z:0},d:0}];
 function sampled(state=city,planes=away,focus=null){
  const sample=schedule.begin(state,camera,720,planes,focus);
  return animals.map(root=>sample(root));
 }
 assert.ok(sampled().every(Boolean));
 const far=[sampled(),sampled(),sampled(),sampled()];
 for(const one of far)assert.equal(one.filter(Boolean).length,2);
 for(let i=0;i<8;i++)assert.equal(far.filter(x=>x[i]).length,1);
 assert.ok(sampled(city,[]).every(Boolean),'camera turn makes every newly visible animal current');
 assert.equal(sampled(city,[]).filter(Boolean).length,4);
 assert.ok(sampled(city,away,7)[7]);
 assert.ok(sampled({citizens:Array(500)}).every(Boolean),'a loaded city resets all old samples');
 camera.position.x=100;
 for(let i=0;i<4;i++)assert.ok(sampled(city,[]).every(Boolean),'close animals sample every frame');
 assert.equal(schedule.begin(city,null,720,null,null),null);
});

test('indexed animal collision probes match ordinary probes after edits in place',()=>{
 const b={type:'sheepfold',x:7,y:8,footprint:2},s={buildings:[b,{type:'house',x:4,y:4}]};
 const origin={x:b.x,y:b.y};
 const probe=()=>{
  const answers=[];
  for(let col=-5;col<6;col++)for(let row=-5;row<6;row++){
   const a={x:origin.x+col*.24,y:origin.y+row*.26};
   answers.push(ambientDryPoint(s,a.x,a.y),ambientClearSegment(s,a,{x:a.x+.08,y:a.y+.09}));
  }
  return answers;
 };
 const before=probe();
 assert.deepEqual(withTerrainElevationIndex(s,probe),before);
 b.x+=6;b.type='canal';
 assert.notDeepEqual(probe(),before);
 assert.deepEqual(withTerrainElevationIndex(s,probe),probe());
});
