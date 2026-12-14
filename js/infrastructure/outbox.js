import { enqueueProgress,pendingOperations,localDatabase } from './database.js?v=57';
export async function queueProgress(owner,progress){
 const payload={solved:[...new Set(progress.solved)],last:progress.last};
 const operation={id:crypto.randomUUID(),owner,type:'progress.merge',payload,createdAt:Date.now()};
 await enqueueProgress(owner,payload,operation);
 return operation.id;
}
export const listPending=owner=>pendingOperations(owner);
export async function acknowledge(owner,id){
 const op=await localDatabase.get('outbox',id);
 if(op?.owner!==owner)throw new Error('Operation owner mismatch');
 await localDatabase.remove('outbox',id);
}
