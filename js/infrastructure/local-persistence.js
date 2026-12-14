import { localDatabase } from './database.js?v=57';
// Legacy storage remains a synchronous recovery source during migration.
const writes=new Map();
export function persistLocal(store,key,value){
 const snapshot=JSON.parse(JSON.stringify(value));
 const id=store+':'+key;
 const previous=writes.get(id)||Promise.resolve();
 const next=previous.catch(()=>{}).then(()=>localDatabase.put(store,key,snapshot));
 writes.set(id,next);
 next.finally(()=>{if(writes.get(id)===next)writes.delete(id);}).catch(()=>{});
 return next;
}
export async function hydrateLocal(store,key,legacy,apply,isCurrent){
 const id=store+':'+key;
 if(legacy!==null){await persistLocal(store,key,legacy);return;}
 if(writes.has(id))await writes.get(id);
 const value=await localDatabase.get(store,key);
 if(value!==undefined&&isCurrent())apply(value);
}
