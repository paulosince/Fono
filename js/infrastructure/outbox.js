import { enqueueProgress,pendingOperations,acknowledgeOperation } from './database.js?v=57';
export async function queueProgress(owner,progress){
 const payload={solved:[...new Set(progress.solved)],last:progress.last};
 const operation={id:crypto.randomUUID(),owner,type:'progress.merge',payload,createdAt:Date.now()};
 await enqueueProgress(owner,payload,operation);
 return operation.id;
}
export const listPending=owner=>pendingOperations(owner);
export const acknowledge=(owner,id)=>acknowledgeOperation(owner,id);
