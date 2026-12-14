import { listPending,acknowledge } from './outbox.js';
export function createSyncEngine({currentOwner,currentGeneration=()=>0,send,onStatus=()=>{}}){
 let running=null;
 const valid=(owner,epoch)=>currentOwner()===owner&&currentGeneration()===epoch;
 async function drain(owner,epoch){
  if(!valid(owner,epoch))return;
  onStatus('syncing');
  try{
   const operations=(await listPending(owner)).sort((a,b)=>a.createdAt-b.createdAt||a.id.localeCompare(b.id));
   for(const op of operations){
    if(!valid(owner,epoch))return;
    const receipt=await send(op);
    if(!valid(owner,epoch))return;
    if(receipt?.id!==op.id||receipt?.accepted!==true)throw new Error('Invalid acknowledgement');
    await acknowledge(owner,op.id);
   }
   if(valid(owner,epoch))onStatus('idle');
  }catch(error){if(valid(owner,epoch))onStatus('pending');throw error;}
 }
 function flush(){
  const owner=currentOwner(),epoch=currentGeneration();
  if(!owner)return Promise.resolve();
  if(running)return running.catch(()=>{}).then(()=>valid(owner,epoch)?flush():undefined);
  running=drain(owner,epoch).finally(()=>{running=null;});
  return running;
 }
 return Object.freeze({flush});
}
