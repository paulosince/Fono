import { mountAccountView } from './components/account-view.js?v=53';
import { State } from '../core/state.js';
import { FonoEditor } from './editor.js?v=53';
import { FonoProfile } from './profile.js?v=53';
(function(){
'use strict';
var base='https://ep-purple-hill-bd430ntu.neonauth.c-8.us-east-2.aws.neon.tech/fonomundi/auth';
var clientPromise;
function client(){return clientPromise||(clientPromise=import('https://esm.sh/@neon/auth@0.8.2?bundle').then(function(m){return m.createAuthClient(base);}).catch(function(e){clientPromise=null;throw e;}));}
var button=document.getElementById('account-button'), dialog=document.getElementById('account-dialog'), status=document.getElementById('account-status'), form=document.getElementById('account-email'), google=document.getElementById('account-google'), logout=document.getElementById('account-logout');
const sessionState=State.get('session');
var labels={pt:['Entrar','Sua conta','Continuar com Google','Enviar link de acesso','Sair','Confira seu e-mail.','Não foi possível conectar. Tente novamente.'],en:['Login','Your account','Continue with Google','Send sign-in link','Sign out','Check your email.','Unable to connect. Try again.'],it:['Accedi','Il tuo account','Continua con Google','Invia link di accesso','Esci','Controlla la tua email.','Connessione non riuscita. Riprova.']};
function words(){return labels[State.get('preferences').lang]||labels.en;}
const accountView=mountAccountView({button,form,google,logout,status});
function render(){accountView.render(sessionState.user,words(),State.get('preferences').lang);FonoProfile?.refreshSessionView();if(sessionState.user)accountView.setStatus(FonoProfile?.enabled()?'':sessionState.user.email||sessionState.user.name||'');}
async function request(path,body){var options={credentials:'include',cache:'no-store'};if(body!==undefined){options.method='POST';options.headers={'Content-Type':'application/json'};options.body=JSON.stringify(body);}var res=await fetch(base+path,options);if(!res.ok)throw Error('Auth '+res.status);return res.json();}
var pendingSession, sessionEpoch=0;
function session(){
 if(pendingSession)return pendingSession;
 var epoch=sessionEpoch;
 pendingSession=(async function(){
  try{var auth=await client();var result=await auth.getSession();if(epoch!==sessionEpoch)return;if(result.error)throw Error('Session unavailable');FonoProfile.setUser(result.data&&result.data.user||null);render();await FonoEditor?.observeSession(result,auth);}
  catch(e){if(epoch!==sessionEpoch)return;FonoEditor?.clear();status.textContent=words()[6];console.warn('Session unavailable');}
 })().finally(function(){pendingSession=null;});
 return pendingSession;
}
button.addEventListener('click',function(){if(FonoProfile?.enabled()){FonoProfile.showProfile();return;}status.textContent='';render();dialog.showModal();session();});
document.getElementById('account-close').addEventListener('click',function(){dialog.close();});
google.addEventListener('click',async function(){google.disabled=true;try{var auth=await client();var result=await auth.signIn.social({provider:'google',callbackURL:location.origin+'/'});if(result.error)throw Error('OAuth failed');}catch(e){status.textContent=words()[6];}finally{google.disabled=false;}});
form.addEventListener('submit',async function(e){e.preventDefault();var submit=form.querySelector('button');submit.disabled=true;try{await request('/sign-in/magic-link',{email:form.elements.email.value,callbackURL:location.origin+'/'});status.textContent=words()[5];}catch(e){status.textContent=words()[6];}finally{submit.disabled=false;}});
logout.addEventListener('click',async function(){try{var auth=await client();var result=await auth.signOut();if(result.error)throw Error('Sign out failed');sessionEpoch++;FonoProfile.setUser(null);FonoEditor?.clear();status.textContent='';render();if(dialog.open)dialog.close();}catch(e){status.textContent=words()[6];}});
const subscriptions=State.scope();subscriptions.subscribe('preferences','lang',()=>queueMicrotask(render));render();session();window.addEventListener('pageshow',function(event){if(event.persisted)session();});
})();