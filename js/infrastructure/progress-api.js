import { editorRequest } from './editor-api.js?v=58';
export function createProgressTransport({currentOwner,getCredential,currentGeneration=()=>0}){
 async function credential(owner){
  if(!owner||currentOwner()!==owner)throw Error('Session changed');
  const epoch=currentGeneration();
  const token=await getCredential(owner);
  if(!token||currentOwner()!==owner||currentGeneration()!==epoch)throw Error('Session changed');
  return token;
 }
 return Object.freeze({
  async send(operation){
   const {owner,id,type,payload}=operation;
   const token=await credential(owner);
   return editorRequest(token,'/progress',{id,type,payload});
  },
  async read(owner){
   const token=await credential(owner);
   const response=await editorRequest(token,'/progress');
   if(currentOwner()!==owner)throw Error('Session changed');
   return response.progress;
  }
 });
}
