export const FonoStages = (function () {
'use strict';
var heading=document.getElementById('story-idea-heading'), original=document.getElementById('story-idea-body');
var host=document.getElementById('story-stages'), story=null, levels=null, open=0, unlocked=0, solved=[false,false,false], picker=[];
var strings={
 pt:{names:['Ideia principal','Ache a pista','O que dá pra descobrir?'],locked:'Etapa bloqueada',done:'Concluída',choose:'Toque na frase que serve de pista:',good:'Muito bem!',hint:'Dica: '},
 en:{names:['Main idea','Find the clue','What can you infer?'],locked:'Locked step',done:'Complete',choose:'Tap the sentence that gives you a clue:',good:'Well done!',hint:'Hint: '},
 it:{names:["Idea principale","Trova l’indizio","Che cosa puoi capire?"],locked:'Fase bloccata',done:'Completata',choose:'Tocca la frase che contiene l’indizio:',good:'Ben fatto!',hint:'Suggerimento: '}
};
function t(x){return x?.[document.documentElement.lang]||x?.pt||x?.en||''}
function n(tag,cls,txt){var el=document.createElement(tag);if(cls)el.className=cls;if(txt!==undefined)el.textContent=txt;return el;}
function lang(){return strings[document.documentElement.lang]||strings.en}
function clear(){
 story=null;levels=null;open=unlocked=0;solved=[false,false,false];picker=[];
 heading.hidden=true;original.hidden=false;host.replaceChildren();
}
function button(name,id,body,i){
 var b=n('button','story-stage-header');b.type='button';b.id=id;b.setAttribute('aria-controls',body);
 b.setAttribute('aria-expanded',String(open===i));b.disabled=i>unlocked;
 b.append(n('span','story-stage-name',String(i+1)+'. '+name));
 if(solved[i])b.append(n('span','story-stage-mark','✓ '+lang().done));
 else if(i>unlocked)b.append(n('span','story-stage-mark',lang().locked));
 b.addEventListener('click',function(){open=open===i?-1:i;render();document.getElementById(id)?.focus({preventScroll:true})});
 return b;
}
function render(focus){
 if(!levels){heading.hidden=true;original.hidden=false;host.replaceChildren();return;}
 heading.hidden=false;heading.replaceChildren(button(lang().names[0],'fono-stage-0','story-idea-body',0));
 original.hidden=open!==0;
 host.replaceChildren();
 levels.forEach(function(stage,offset){
   var i=offset+1, block=n('section','story-stage'), wrap=n('h3','story-stage-heading'), dis='fono-stage-body-'+i, id='fono-stage-'+i;
   wrap.append(button(lang().names[i],id,dis,i));block.append(wrap);
   var body=n('div','story-stage-body');body.id=dis;body.hidden=open!==i;body.setAttribute('aria-labelledby',id);
   if(open===i){
    body.append(n('p','story-stage-question',t(stage.question)));
    if(i===1)body.append(n('p','story-stage-helper',lang().choose));
    var list=n('div','story-stage-options'), feedback=n('p','feedback');feedback.setAttribute('aria-live','polite');
    var choices=i===1?t(story.text):stage.choices.map(t);
    choices.forEach(function(text,j){
     var b=n('button','option',text);b.type='button';
     var answer=i===1?stage.sentence:stage.answer;b.disabled=solved[i];
     if(solved[i]&&j===answer)b.classList.add('is-correct');
     if(picker[i]===j&&!solved[i])b.classList.add('is-wrong');
     b.addEventListener('click',function(){
      if(solved[i]||i>unlocked)return;
      picker[i]=j;
      if(j===answer){solved[i]=true;unlocked=Math.max(unlocked,Math.min(2,i+1));open=i===2?2:i+1;render(true);}
      else{list.querySelectorAll('.is-wrong').forEach(x=>x.classList.remove('is-wrong'));b.classList.add('is-wrong');feedback.textContent=lang().hint+t(stage.hint);}
     });
     list.append(b);
    });
    if(solved[i])feedback.textContent=lang().good;
    else if(picker[i]!==undefined)feedback.textContent=lang().hint+t(stage.hint);
    body.append(list,feedback);
   }
   block.append(body);host.append(block);
 });
 if(focus)document.getElementById('fono-stage-'+open)?.focus({preventScroll:true});
}
const apiExport = {
 mount:function(next,data,done){
  var candidate=data?.stories?.[next.id], sentences=t(next.text);
  var valid=Array.isArray(candidate)&&candidate.length===2&&candidate[0]?.kind==='evidence'&&candidate[1]?.kind==='inference'&&Array.isArray(sentences)&&Number.isInteger(candidate[0].sentence)&&candidate[0].sentence>=0&&candidate[0].sentence<sentences.length&&Array.isArray(candidate[1].choices)&&candidate[1].choices.length===3&&Number.isInteger(candidate[1].answer)&&candidate[1].answer>=0&&candidate[1].answer<3;
  if(story!==next||levels!==(valid?candidate:null)){clear();story=next;levels=valid?candidate:null;}
  if(done&&!solved[0]){solved[0]=true;unlocked=1;open=1;}
  render();
 },
 firstCorrect:function(){
  if(!levels||solved[0])return;
  solved[0]=true;unlocked=1;open=1;render(true);
 },
 clear:clear
};
return apiExport;
})();
