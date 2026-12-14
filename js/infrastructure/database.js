const NAME='fonomundi-local', VERSION=1;
let opening;
export function openDatabase(){
 if(!globalThis.indexedDB)return Promise.reject(new Error('IndexedDB unavailable'));
 if(!opening)opening=new Promise((resolve,reject)=>{
  const request=indexedDB.open(NAME,VERSION);
  request.onupgradeneeded=()=>{const db=request.result;for(const name of ['preferences','progress','outbox'])if(!db.objectStoreNames.contains(name))db.createObjectStore(name);};
  request.onerror=()=>reject(request.error);
  request.onblocked=()=>reject(new Error('Database upgrade blocked'));
  request.onsuccess=()=>{const db=request.result;db.onversionchange=()=>{db.close();opening=undefined;};resolve(db);};
 }).catch(error=>{opening=undefined;throw error;});
 return opening;
}
async function transaction(store,mode,operation){
 const db=await openDatabase();
 return new Promise((resolve,reject)=>{
  const tx=db.transaction(store,mode);let request;
  tx.oncomplete=()=>resolve(request.result);
  tx.onabort=()=>reject(tx.error||new Error('Transaction aborted'));
  tx.onerror=()=>reject(tx.error);
  try{request=operation(tx.objectStore(store));}catch(error){tx.abort();reject(error);}
 });
}
export const localDatabase=Object.freeze({
 get:(store,key)=>transaction(store,'readonly',s=>s.get(key)),
 put:(store,key,value)=>transaction(store,'readwrite',s=>s.put(value,key)),
 remove:(store,key)=>transaction(store,'readwrite',s=>s.delete(key))
});
