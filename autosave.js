// A committed IndexedDB autosave is the active city, independently of the dates
// and names on the player's manual snapshots. Small existing cities stay local.
const databaseMarker='@indexeddb';
const legacyKey='new-babylon-backup-before-valley';
export function createAutosave({key,local,library}){
 let databaseActive=false,pendingWrites=0;
 return {
  async read(){
   let previous=null,localError;
   try{previous=local().getItem(key);}catch(error){localError=error;}
   try{
    const active=await library.readAutosave();
    if(active!==null){databaseActive=true;return active;}
   }catch(error){if(previous===databaseMarker||localError)throw error;}
   if(previous===databaseMarker)throw Error('Автосохранение города недоступно.');
   return previous;
  },
  observeStorage(event){if(event.key===key&&event.newValue===databaseMarker)databaseActive=true;},
  async write(raw,legacyRaw=null,signal=null){
   signal?.throwIfAborted();
   if(!databaseActive&&!pendingWrites){
    try{
     const storage=local();
     if(legacyRaw)storage.setItem(legacyKey,legacyRaw);
     storage.setItem(key,raw);return 'localStorage';
    }catch{/* The active slot commits before the previous local city is replaced. */}
   }
   pendingWrites++;
   try{
    await library.writeAutosave(raw,legacyRaw,signal);
    if(!databaseActive){
     databaseActive=true;
     try{local().setItem(key,databaseMarker);}catch{/* The active slot is read first even when local storage is blocked. */}
    }
    return 'IndexedDB';
   }finally{pendingWrites--;}
  }
 };
}
