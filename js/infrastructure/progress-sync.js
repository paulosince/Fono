import { createProgressTransport } from './progress-api.js';
import { createSyncEngine } from './sync-engine.js';
import { mountSyncLifecycle } from './sync-lifecycle.js';
import { queueProgress, listPending } from './outbox.js';
// Explicit deployment gate: do not transmit before backend and privacy rollout.
export const REMOTE_PROGRESS_ENABLED=false;
export function createProgressSync({currentOwner,getCredential,onStatus,onRemote,onError}){
 let generation=0,revision=0;
 const transport=createProgressTransport({currentOwner,getCredential,currentGeneration:()=>generation});
 const engine=createSyncEngine({currentOwner,currentGeneration:()=>generation,send:transport.send,onStatus});
 async function flush(){
  const owner=currentOwner(),epoch=generation,localRevision=revision;
  if(!REMOTE_PROGRESS_ENABLED||!owner)return;
  await engine.flush();
  if(currentOwner()!==owner||epoch!==generation)return;
  if((await listPending(owner)).length)return;
  if(currentOwner()!==owner||epoch!==generation||localRevision!==revision)return;
  const remote=await transport.read(owner);
  if(currentOwner()===owner&&epoch===generation&&localRevision===revision)await onRemote(owner,remote);
 }
 const lifecycle=mountSyncLifecycle({flush,currentOwner,onError});
 return Object.freeze({
  async record(owner,progress){
   if(!REMOTE_PROGRESS_ENABLED||currentOwner()!==owner)return false;
   revision++;
   await queueProgress(owner,progress);
   if(currentOwner()===owner)void lifecycle.request();
   return true;
  },
  sessionChanged(){generation++;if(REMOTE_PROGRESS_ENABLED)lifecycle.wake();},
  dispose(){generation++;lifecycle.dispose();}
 });
}
