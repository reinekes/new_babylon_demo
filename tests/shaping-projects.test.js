import assert from 'node:assert/strict';
import test from 'node:test';
import {decode,encode} from '../engine.js';
import {createNewCity} from '../new-game.js';
import {recordBuildingProduction} from '../building-production-history.js';
import {recordShapingProject,recordShapingUse,shapingProjectView} from '../shaping-projects.js';

test('five used buildings must share a builder and include a brickyard and public service',()=>{
 const s=createNewCity({mode:'awakening',seed:1}),[master,other]=s.citizens;
 const types=['brickyard','waterpoint','house','clay','reed'];
 for(const [i,type] of types.entries()){
  const b={type,x:20+i,y:20,level:1,construction:{kind:'new'}};
  recordShapingProject(s,b,[i===4?other:master]);
  recordShapingUse(s,b);
  assert.equal(shapingProjectView(s).count,i);
  delete b.construction;
  recordShapingUse(s,b);recordShapingUse(s,b);
 }
 assert.equal(shapingProjectView(s).count,4);
 const project={type:'clay',x:26,y:20,level:1,construction:{kind:'new'}};
 recordShapingProject(s,project,[master]);
 delete project.construction;
 recordBuildingProduction(s,project,'clay',1);
 const view=shapingProjectView(s);
 assert.equal(view.masterId,master.id);
 assert.equal(view.count,5);
 assert.ok(view.brickyard&&view.publicService);
 const raw=encode(s);
 assert.equal(encode(decode(raw)),raw);
 const corrupted=JSON.parse(raw);
 corrupted.shapingProjects.used[0].builders=[master.id,master.id];
 assert.equal(decode(JSON.stringify(corrupted)),null);
});

test('a requested brickyard records its actual builder and first use once as clay becomes bricks',async()=>{
 const {build,advanceTime}=await import('../engine.js');
 const {buildingKey}=await import('../definitions.js');
 const {inspireCitizen,assignWorkplace}=await import('../management.js');
 const s=createNewCity({mode:'awakening',seed:1}),builder=s.citizens[0];
 const maker=s.citizens.find(c=>c.age>=16&&c.home!==builder.home);
 Object.assign(s.godhood,{stage:'recognized',recognitionAt:0,witnessId:builder.id,believerIds:[builder.id,maker.id]});
 s.resources.faith=30;
 assert.ok(inspireCitizen(s,builder.id,'builder').success);
 s.rngState=634785765;
 assert.ok(inspireCitizen(s,maker.id,'brickmaker').success);
 assert.match(build(s,'brickyard',7,9).reason,/просьба мастера/);
 for(let i=0;i<650&&!s.godhood.craftRequests.brickmaker.heard;i++)advanceTime(s,.1);
 assert.ok(s.godhood.craftRequests.brickmaker.heard);
 const result=build(s,'brickyard',7,9);
 assert.ok(result.ok,result.reason);
 const site=s.buildings.at(-1);
 for(let i=0;i<1800&&site.construction;i++){s.event=null;advanceTime(s,.1);}
 assert.ok(!site.construction);
 assert.deepEqual(site.shapingProject.builders,[builder.id]);
 assert.equal(shapingProjectView(s).count,0);
 assert.ok(assignWorkplace(s,maker.id,buildingKey(site)).ok);
 const bricks=()=>site.productionHistory?.reduce((n,row)=>n+(row.resources.brick||0),0)||0;
 for(let i=0;i<2400&&!bricks();i++){s.event=null;advanceTime(s,.1);}
 assert.equal(bricks(),4);
 assert.equal(shapingProjectView(s).count,1);
 const saved=encode(s),loaded=decode(saved);assert.ok(loaded);assert.equal(encode(loaded),saved);
});
