import test from 'node:test';
import assert from 'node:assert/strict';
import {IDBFactory} from 'fake-indexeddb';
import {createSaveLibrary} from '../save-library.js';
import {createAutosave} from '../autosave.js';

const key='new-babylon-v1';
function storageWithLimit(limit){
 const values=new Map();return {getItem:key=>values.get(key)??null,setItem(key,raw){if(raw.length>limit)throw new DOMException('Full','QuotaExceededError');values.set(key,raw);}};
}
const create=(storage,lib)=>createAutosave({key,local:()=>storage,library:lib});
test('small legacy city loads directly, quota switches to a durable independent active slot and later cities supersede it',async()=>{
 const factory=new IDBFactory(),library=createSaveLibrary({indexedDB:factory}),storage=storageWithLimit(25);
 storage.setItem(key,'previous');const small=create(storage,library);assert.equal(await small.read(),'previous');
 const large='city with more than 25 characters';await Promise.all([small.write('other city with more than 25 characters'),small.write(large,'old state before migration')]);
 assert.equal(await create(storage,library).read(),large);assert.deepEqual(await library.list(),[]);
 assert.equal(await library.readAutosave('before-valley'),'old state before migration');
 await small.write('new city');assert.equal(await create(storage,library).read(),'new city');library.close();
});
test('a failed fallback keeps the previously saved city and never claims the new state was committed',async()=>{
 const storage=storageWithLimit(7),library=createSaveLibrary({indexedDB:null}),save=create(storage,library);
 storage.setItem(key,'old');assert.equal(await save.read(),'old');await assert.rejects(save.write('x'.repeat(40)));assert.equal(await create(storage,library).read(),'old');
});
test('blocked local storage can save and reopen directly through IndexedDB',async()=>{
 const storage={getItem(){throw Error('Access denied');},setItem(){throw Error('Access denied');}},library=createSaveLibrary({indexedDB:new IDBFactory()});
 const save=create(storage,library);assert.equal(await save.read(),null);await save.write('active city');assert.equal(await create(storage,library).read(),'active city');library.close();
});
test('a version one profile keeps its original named snapshot after the active slot is added',async()=>{
 const factory=new IDBFactory();await new Promise((resolve,reject)=>{const req=factory.open('new-babylon-save-library',1);req.onupgradeneeded=()=>req.result.createObjectStore('cities',{keyPath:'id'}).add({id:'old',name:'old snapshot',createdAt:1,raw:'previous'});req.onsuccess=()=>{req.result.close();resolve();};req.onerror=()=>reject(req.error);});
 const lib=createSaveLibrary({indexedDB:factory});await lib.writeAutosave('new active');assert.deepEqual((await lib.list()).map(s=>s.id),['old']);assert.equal((await lib.read('old')).raw,'previous');assert.equal(await lib.readAutosave(),'new active');lib.close();
});

test('an aborted active write preserves the last committed city and migration backup together',async()=>{
 const factory=new IDBFactory(),library=createSaveLibrary({indexedDB:factory});await library.writeAutosave('city one','old backup');
 const db=await new Promise((resolve,reject)=>{const req=factory.open('new-babylon-save-library');req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});
 const original=db.constructor.prototype.transaction;db.constructor.prototype.transaction=function(...args){const tx=original.apply(this,args);if(args[1]==='readwrite')queueMicrotask(()=>tx.abort());return tx;};
 try{await assert.rejects(library.writeAutosave('city two','replaced backup'));assert.equal(await library.readAutosave(),'city one');assert.equal(await library.readAutosave('before-valley'),'old backup');}finally{db.constructor.prototype.transaction=original;db.close();library.close();}
});

test('cancelling a city switch leaves the previous active slot selected',async()=>{
 const library=createSaveLibrary({indexedDB:new IDBFactory()}),save=create(storageWithLimit(5),library);
 await save.write('existing city');const controller=new AbortController();const switching=save.write('another city',null,controller.signal);controller.abort(Error('Город оставлен открытым'));
 await assert.rejects(switching,/оставлен/);assert.equal(await library.readAutosave(),'existing city');library.close();
});
