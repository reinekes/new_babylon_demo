import {build} from 'esbuild';
import {readFile,writeFile} from 'node:fs/promises';
import {optimizeClone, optimizeShaders} from './optimize.mjs';
import {fileURLToPath} from 'node:url';

const file=new URL('../../assets/vendor/babylon-runtime-9.31.0.js',import.meta.url);
const result=await build({
 absWorkingDir:fileURLToPath(new URL('.',import.meta.url)),entryPoints:['entry.mjs'],
 bundle:true,minify:true,format:'iife',globalName:'BABYLON',legalComments:'eof',write:false,
 banner:{js:'// Babylon 9.31.0 modified for New Babylon. See scripts/babylon-runtime/optimize.mjs.'},
 plugins:[{name:'city-runtime',setup(builder){
  builder.onLoad({filter:/\/(deepCopier|shaderProcessor)\.js$/},async({path})=>{
   const transform=path.endsWith('/deepCopier.js')?optimizeClone:optimizeShaders;
   return {contents:transform(await readFile(path,'utf8')),loader:'js'};
  });
 }}]
});
const bytes=result.outputFiles[0].contents;
if(process.argv.includes('--check')){
 if(!Buffer.from(bytes).equals(await readFile(file)))throw Error('Rebuild Babylon runtime');
}else await writeFile(file,bytes);
