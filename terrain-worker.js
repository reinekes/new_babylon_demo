import {riverbankGeometry,lakebankGeometry} from './game3d/nature.js';
import {terrainBuffers,withTerrainElevationIndex} from './district3d/terrain.js';

self.onmessage=({data})=>{
 const start=performance.now();
 const buffers=terrainBuffers(data);
 withTerrainElevationIndex(data,()=>{
  buffers.riverbank=riverbankGeometry(data);
  buffers.lakebank=lakebankGeometry(data);
  for(const grid of [buffers.riverbank,buffers.lakebank]){
   for(const key of Object.keys(grid))grid[key]=key==='indices'?new Uint32Array(grid[key]):new Float64Array(grid[key]);
  }
 });
 const transfer=[buffers.alpha.buffer];
 for(const grid of [buffers.ground,buffers.background,buffers.bed,buffers.riverbank,buffers.lakebank])
  if(grid)for(const array of Object.values(grid))transfer.push(array.buffer);
 self.postMessage({buffers,computeMs:performance.now()-start},transfer);
};
