// Foreground fallback works without Background Sync support (including iOS).
export function mountSyncLifecycle({flush,currentOwner,onError=()=>{}}){
 const controller=new AbortController(),options={signal:controller.signal};
 let active=true;
 function wake(){
  if(!active||!currentOwner()||navigator.onLine===false)return;
  Promise.resolve().then(()=>{if(active&&currentOwner())return flush();}).catch(onError);
 }
 window.addEventListener('online',wake,options);
 window.addEventListener('pageshow',wake,options);
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')wake();},options);
 navigator.serviceWorker?.addEventListener('message',event=>{if(event.data?.type==='fono-progress-sync-wake')wake();},options);
 async function request(){
  wake();
  try{
   const registration=await navigator.serviceWorker?.getRegistration();
   if(active&&currentOwner()&&registration?.sync)await registration.sync.register('fono-progress-sync');
  }catch(error){onError(error);}
 }
 return Object.freeze({wake,request,dispose(){active=false;controller.abort();}});
}
