import {readFile} from 'node:fs/promises';
import test from 'node:test';
import assert from 'node:assert/strict';
import {optimizeClone, optimizeShaders} from './optimize.mjs';

async function transformed(path,transform){
 const url=new URL('./node_modules/@babylonjs/core/'+path+'.js',import.meta.url);
 const code=transform(await readFile(url,'utf8')).replace(/from "([.][^"]+)"/g,(_,p)=>'from "'+new URL(p,url).href+'"');
 return import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
}

test('cloning enumerates inherited names once in the original order',async()=>{
 const {names}=await transformed('Misc/deepCopier',src=>optimizeClone(src)+'\nexport {GetAllPropertyNames as names};');
 const base=Object.assign(Object.create(null),{arm:1,skin:2});
 assert.deepEqual(names(Object.assign(Object.create(base),{skin:3,head:4})),['skin','head','arm']);
});

test('nested shader includes invalidate on file, uniform mode and index changes',async()=>{
 const path='Engines/Processors/shaderProcessor';
 const original=await transformed(path,s=>s),optimized=await transformed(path,optimizeShaders);
 const options={includesShadersStore:{group:'#include<part>[0..count]',part:'light{X}.color'},indexParameters:{count:2},supportsUniformBuffers:true};
 const expand=module=>new Promise(resolve=>module.ProcessIncludes('#include<group>',options,resolve));
 for(const change of [()=>{},()=>{},()=>options.indexParameters.count=3,()=>options.supportsUniformBuffers=false,
  ()=>options.includesShadersStore.part='light{X}.shadow',()=>options.includesShadersStore.group='new']){
  change();
  assert.equal(await expand(optimized),await expand(original));
 }
});
