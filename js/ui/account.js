import { client, request } from '../infrastructure/neon-auth.js?v=58';
import { mountAccountView } from './components/account-view.js?v=58';
import { State } from '../core/state.js';
import { FonoEditor } from './editor.js?v=58';
import { FonoProfile } from './profile.js?v=58';
import { REMOTE_PROGRESS_ENABLED, createProgressSync } from '../infrastructure/progress-sync.js';
(function(){
'use strict';
var button=document.getElementById('account-button'), dialog=document.getElementById('account-dialog'), status=document.getElementById('account-status'), form=document.getElementById('account-email'), google=document.getElementById('account-google'), logout=document.getElementById('account-logout');
const sessionState=State.get('session');
var labels={pt:['Entrar','Sua conta','Continuar com Google','Enviar link de acesso','Sair','Confira seu e-mail.','Não foi possível conectar. Tente novamente.'],en:['Login','Your account','Continue with Google','Send sign-in link','Sign out','Check your email.','Unable to connect. Try again.'],it:['Accedi','Il tuo account','Continua con Google','Invia link di accesso','Esci','Controlla la tua email.','Connessione non riuscita. Riprova.']};
function words(){return labels[State.get('preferences').lang]||labels.en;}
const accountView=mountAccountView({button,form,google,logout,status});
function render(){accountView.render(sessionState.user,words(),State.get('preferences').lang);FonoProfile?.refreshSessionView();if(sessionState.user)accountView.setStatus(FonoProfile?.enabled()?'':sessionState.user.email||sessionState.user.name||'');}
var pendingSession, sessionEpoch=0, signingOut=false;
let credential=null;
const progressSync=createProgressSync({currentOwner:()=>signingOut?null:sessionState.user?.id,getCredential:owner=>credential?.owner===owner?credential.token:null,onStatus:()=>{},onRemote:(owner,remote)=>FonoProfile.reconcileProgress(owner,remote),onError:()=>console.warn('Progress synchronization unavailable')});
FonoProfile.connectProgress(progressSync);
function session(){
 if(signingOut)return Promise.resolve();
 if(pendingSession)return pendingSession;
 var epoch=sessionEpoch;
 pendingSession=(async function(){
  try{var auth=await client();var result=await auth.getSession();if(epoch!==sessionEpoch)return;if(result.error)throw Error('Session unavailable');credential=null;const user=result.data?.user;let jwt=result.data?.session?.token;if(REMOTE_PROGRESS_ENABLED&&user&&(typeof jwt!=='string'||jwt.split('.').length!==3)&&typeof auth.token==='function'){try{const raw=await auth.token();jwt=raw?.data?.token;}catch{jwt=null;}}if(epoch!==sessionEpoch)return;if(REMOTE_PROGRESS_ENABLED&&user&&typeof jwt==='string'&&jwt.split('.').length===3)credential={owner:user.id,token:jwt};FonoProfile.setUser(user||null);progressSync.sessionChanged();render();await FonoEditor?.observeSession(result,auth);}
  catch(e){if(epoch!==sessionEpoch)return;credential=null;progressSync.sessionChanged();FonoEditor?.clear();status.textContent=words()[6];console.warn('Session unavailable');}
 })().finally(function(){if(epoch===sessionEpoch)pendingSession=null;});
 return pendingSession;
}
button.addEventListener('click',function(){if(FonoProfile?.enabled()){FonoProfile.showProfile();return;}status.textContent='';render();dialog.showModal();session();});
document.getElementById('account-close').addEventListener('click',function(){dialog.close();});
google.addEventListener('click',async function(){google.disabled=true;try{var auth=await client();var result=await auth.signIn.social({provider:'google',callbackURL:location.origin+'/'});if(result.error)throw Error('OAuth failed');}catch(e){status.textContent=words()[6];}finally{google.disabled=false;}});
form.addEventListener('submit',async function(e){e.preventDefault();var submit=form.querySelector('button');submit.disabled=true;try{await request('/sign-in/magic-link',{email:form.elements.email.value,callbackURL:location.origin+'/'});status.textContent=words()[5];}catch(e){status.textContent=words()[6];}finally{submit.disabled=false;}});
logout.addEventListener('click',async function(){if(signingOut)return;signingOut=true;sessionEpoch++;credential=null;progressSync.sessionChanged();FonoEditor?.clear();try{var auth=await client();var result=await auth.signOut();if(result.error)throw Error('Sign out failed');pendingSession=null;FonoProfile.setUser(null);FonoEditor?.clear();status.textContent='';render();if(dialog.open)dialog.close();}catch(e){status.textContent=words()[6];}finally{signingOut=false;if(sessionState.user){pendingSession=null;session();}}});
const subscriptions=State.scope();subscriptions.subscribe('preferences','lang',()=>queueMicrotask(render));render();session();window.addEventListener('pageshow',function(event){if(event.persisted)session();});
})();