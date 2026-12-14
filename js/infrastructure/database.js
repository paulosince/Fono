const NAME='fonomundi-local', VERSION=2;
let opening;
export function openDatabase(){
 if(!globalThis.indexedDB)return Promise.reject(new Error('IndexedDB unavailable'));
 if(!opening)opening=new Promise((resolve,reject)=>{
  const request=indexedDB.open(NAME,VERSION);
  request.onupgradeneeded=()=>{const db=request.result;for(const name of ['preferences','progress','outbox'])if(!db.objectStoreNames.contains(name))db.createObjectStore(name);const outbox=request.transaction.objectStore('outbox');if(!outbox.indexNames.contains('owner'))outbox.createIndex('owner','owner');};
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

export async function enqueueProgress(owner,progress,operation){
 if(typeof owner!=='string'||!owner||operation.owner!==owner)throw new Error('Invalid owner');
 const db=await openDatabase();
 return new Promise((resolve,reject)=>{
  const tx=db.transaction(['progress','outbox'],'readwrite');
  tx.oncomplete=()=>resolve();
  tx.onabort=()=>reject(tx.error||new Error('Transaction aborted'));
  try{
   tx.objectStore('progress').put(progress,'fonomundi.deviceProgress.v1.'+owner);
   tx.objectStore('outbox').add(operation,operation.id);
  }catch(error){tx.abort();reject(error);}
 });
}
export async function pendingOperations(owner){
 const db=await openDatabase();
 return new Promise((resolve,reject)=>{
  const tx=db.transaction('outbox','readonly'),request=tx.objectStore('outbox').index('owner').getAll(IDBKeyRange.only(owner));
  tx.oncomplete=()=>resolve(request.result);
  tx.onabort=()=>reject(tx.error||new Error('Transaction aborted'));
 });
}

export async function acknowledgeOperation(owner,id){
 const db=await openDatabase();
 return new Promise((resolve,reject)=>{
  const tx=db.transaction('outbox','readwrite'),store=tx.objectStore('outbox'),request=store.get(id);
  let mismatch=false;
  request.onsuccess=()=>{if(!request.result)return;if(request.result.owner!==owner){mismatch=true;tx.abort();return;}store.delete(id);};
  tx.oncomplete=()=>resolve();
  tx.onabort=()=>reject(mismatch?Error('Operation owner mismatch'):tx.error||Error('Transaction aborted'));
 });
}
