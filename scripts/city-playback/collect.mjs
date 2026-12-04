import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';

const [directory, output, ...sequence] = process.argv.slice(2);
if (!directory || !output) throw Error('node scripts/city-playback/collect.mjs RUN_DIRECTORY OUTPUT.json');
const read = async name=>JSON.parse(await readFile(join(directory,name+'.json'),'utf8'));
let record;
try {record=await read('record');}
catch(error) {
  if (error.code !== 'ENOENT') throw error;
  const published = JSON.parse(await readFile(new URL('../../roadmap/evidence/2026-12-04/performance/city-playback/playback.json',import.meta.url),'utf8'));
  record = {...published.recordSetup, rows:published.runs[0].rows};
}
const labels = sequence.length ? sequence : ['replay1','live1','live2','replay2'];
const statistics = array => {
  const sorted = [...array].sort((a,b)=>a-b);
  return {mean:array.reduce((a,b)=>a+b,0)/array.length,
    p50:sorted[Math.ceil(sorted.length*.5)-1],p95:sorted[Math.ceil(sorted.length*.95)-1],max:sorted.at(-1)};
};
const runs = [];
for (const label of labels) {
  const run = await read(label);
  assert.deepEqual(run.rows.map(f=>[f.frame,f.pose,f.gameTime]),record.rows.map(f=>[f.frame,f.pose,f.gameTime]),label+' poses');
  assert.equal(run.hash,record.hash,label+' final save');
  for (const key of ['startGame','endGame','frames','population','buildings','cameraAngles','citizensMoved']) assert.equal(run[key],record[key]);
  for (const row of run.rows) {
    for (const key of ['draw','actors','scene','interval']) assert.ok(Number.isFinite(row[key]) && row[key]>0,label+' '+row.frame+' '+key);
    assert.equal(Number.isFinite(row.simulation),run.mode==='live');
    assert.equal(Number.isFinite(row.apply),run.mode==='replay');
  }
  const stages = {};
  for (const key of ['interval','simulation','apply','actors','buildings','scene','draw','meshes','active']) {
    const values=run.rows.map(row=>row[key]).filter(Number.isFinite);
    if(values.length) stages[key]=statistics(values);
  }
  const split = Math.ceil(run.frames/2);
  const meanFps=rows=>1000/statistics(rows.map(r=>r.interval)).mean;
  runs.push({...run,stages,stationaryFps:meanFps(run.rows.slice(0,split)),orbitFps:meanFps(run.rows.slice(split))});
}
const visualComparisons = [];
for (const [left,right] of [[runs[0],runs[1]],[runs[2],runs[3]],runs.filter(r=>r.mode==='live')]) {
  const comparison = {left:left.label,right:right.label};
  for (const key of ['active','meshes']) {
    const differences = left.rows.map((row,i)=>Math.abs(row[key]-right.rows[i][key]));
    comparison[key] = {differingFrames:differences.filter(d=>d!==0).length,...statistics(differences)};
  }
  visualComparisons.push(comparison);
}
const {rows,...recordSetup} = record;
delete recordSetup.fps; delete recordSetup.p50; delete recordSetup.p95; delete recordSetup.seconds;
const sha = data=>createHash('sha256').update(data).digest('hex');
const evidence = {recordSetup,
  fixture:'roadmap/evidence/2026-12-02/settlement/year202-pop1004.json',
  gameCommit:'82349c09', mode:'equal movement and identical sequence of game-clock inputs; real rAF intervals',
  order:labels, visualComparisons, camera:'first half at Home, second half orbits +/-0.15 radians at radius 55',
  tapeGzipSha256:sha(await readFile(join(directory,'tape.json.gz'))),
  comparedFrameFingerprints:runs.length*rows.length, uniqueFinalStateHashes:new Set([record.hash,...runs.map(r=>r.hash)]).size, runs};
await writeFile(output,JSON.stringify(evidence,null,2)+'\n');
for(const r of runs) console.log(r.label,r.fps.toFixed(2),r.p95.toFixed(1),r.stages.draw.mean.toFixed(1),
  (r.stages.simulation||r.stages.apply).mean.toFixed(1),r.stationaryFps.toFixed(2),r.orbitFps.toFixed(2));
