export function mountAccountView({button,form,google,logout,status}){
 const span=button.querySelector('span'),title=document.getElementById('account-title'),or=document.getElementById('account-or'),divider=document.querySelector('.account-divider'),googleLabel=google.querySelector('span'),submit=form.querySelector('button');
 let avatarKey;
 function text(el,value){if(el.textContent!==value)el.textContent=value;}
 function renderAvatar(user,label){
  const key=JSON.stringify([user?.id,user?.name,user?.email,user?.image,user?null:label]);
  if(key===avatarKey)return;avatarKey=key;
  span.style.cssText='';const fallback=user?(user.name||user.email||'?').slice(0,1).toUpperCase():label;
  span.textContent=fallback;
  if(!user?.image)return;
  try{const url=new URL(user.image);if(url.protocol!=='https:')return;
   const img=document.createElement('img');img.alt='';img.referrerPolicy='no-referrer';img.style.cssText='width:100%;height:100%;object-fit:cover;border-radius:50%;display:block;';
   span.style.cssText='display:block;width:100%;height:100%;';
   img.addEventListener('error',()=>{if(img.parentNode===span){span.style.cssText='';span.textContent=fallback;}});
   span.replaceChildren(img);img.src=url.href;
  }catch(e){}
 }
 return Object.freeze({render(user,l,lang){
  button.setAttribute('aria-label',l[0]);button.title=l[0];text(title,l[1]);text(googleLabel,l[2]);text(or,({pt:'ou',en:'or',it:'oppure'})[lang]||'or');
  divider.hidden=!!user;text(submit,l[3]);text(logout,l[4]);google.hidden=form.hidden=!!user;logout.hidden=!user;renderAvatar(user,l[0]);button.classList.toggle('signed-in',!!user);
 },setStatus(value){text(status,value);}});
}
