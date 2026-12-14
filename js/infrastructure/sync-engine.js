import { listPending,acknowledge } from './outbox.js';
export function createSyncEngine({currentOwner,send,onStatus=()=>{}}){
 let running=null;
 async function drain(owner){
  onStatus('syncing');
  try{
   const operations=(await listPending(owner)).sort((a,b)=>a.createdAt-b.createdAt||a.id.localeCompare(b.id));
   for(const op of operations){
    if(currentOwner()!==owner)return;
    const receipt=await send(op);
    if(currentOwner()!==owner)return;
    if(receipt?.id!==op.id||receipt?.accepted!==true)throw new Error('Invalid acknowledgement');
    await acknowledge(owner,op.id);
   }
   if(currentOwner()===owner)onStatus('idle');
  }catch(error){if(currentOwner()===owner)onStatus('pending');throw error;}
 }
 return Object.freeze({flush(){
  const owner=currentOwner();
  if(!owner)return Promise.resolve();
  if(running)return running.then(()=>currentOwner()===owner?this.flush():undefined);
  running=drain(owner).finally(()=>{running=null;});
  return running;
 }});
}
