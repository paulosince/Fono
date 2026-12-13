import { State } from '../core/state.js';
export const FonoStages = (function () {
'use strict';
var heading=document.getElementById('story-idea-heading'), original=document.getElementById('story-idea-body');
var host=document.getElementById('story-stages');
var stageState=State.register('stages',{story:null,levels:null,open:0,unlocked:0,solved:[false,false,false],picker:[]});
var strings={
 pt:{names:['Ideia principal','Ache a pista','O que dá pra descobrir?'],locked:'Etapa bloqueada',done:'Concluída',choose:'Toque na frase que serve de pista:',good:'Muito bem!',hint:'Dica: '},
 en:{names:['Main idea','Find the clue','What can you infer?'],locked:'Locked step',done:'Complete',choose:'Tap the sentence that gives you a clue:',good:'Well done!',hint:'Hint: '},
 it:{names:["Idea principale","Trova l’indizio","Che cosa puoi capire?"],locked:'Fase bloccata',done:'Completata',choose:'Tocca la frase che contiene l’indizio:',good:'Ben fatto!',hint:'Suggerimento: '}
};
function t(x){return x?.[State.get('preferences').lang]||x?.pt||x?.en||''}
function n(tag,cls,txt){var el=document.createElement(tag);if(cls)el.className=cls;if(txt!==undefined)el.textContent=txt;return el;}
function lang(){return strings[State.get('preferences').lang]||strings.en}
function clear(){
 stageState.story=null;stageState.levels=null;stageState.open=stageState.unlocked=0;stageState.solved=[false,false,false];stageState.picker=[];
 heading.hidden=true;original.hidden=false;host.replaceChildren();views=[];
}
var views=[];
function makeHeader(id,body,i){
 const b=n('button','story-stage-header');b.type='button';b.id=id;b.setAttribute('aria-controls',body);
 const name=n('span','story-stage-name');b.append(name);
 const mark=n('span','story-stage-mark');
 b.addEventListener('click',()=>{stageState.open=stageState.open===i?-1:i;render();b.focus({preventScroll:true});});
 return {b,name,mark};
}
function updateHeader(v,i){
 v.b.setAttribute('aria-expanded',String(stageState.open===i));v.b.disabled=i>stageState.unlocked;
 v.name.textContent=String(i+1)+'. '+lang().names[i];
 const label=stageState.solved[i]?'✓ '+lang().done:i>stageState.unlocked?lang().locked:'';
 if(label){v.mark.textContent=label;if(!v.mark.parentNode)v.b.append(v.mark);}else v.mark.remove();
}
function mountViews(){
 const first=makeHeader('fono-stage-0','story-idea-body',0);heading.replaceChildren(first.b);views=[first];
 stageState.levels.forEach((stage,offset)=>{
  const i=offset+1,id='fono-stage-'+i,dis='fono-stage-body-'+i;
  const block=n('section','story-stage'),wrap=n('h3','story-stage-heading'),v=makeHeader(id,dis,i);
  wrap.append(v.b);block.append(wrap);
  const body=n('div','story-stage-body');body.id=dis;body.setAttribute('aria-labelledby',id);
  const question=n('p','story-stage-question'),helper=i===1?n('p','story-stage-helper'):null;
  const list=n('div','story-stage-options'),feedback=n('p','feedback');feedback.setAttribute('aria-live','polite');
  body.append(question);if(helper)body.append(helper);body.append(list,feedback);block.append(body);host.append(block);
  views.push({...v,body,question,helper,list,feedback,choices:[]});
 });
}
function render(focus){
 if(!stageState.levels){heading.hidden=true;original.hidden=false;host.replaceChildren();views=[];return;}
 if(!views.length)mountViews();
 heading.hidden=false;original.hidden=stageState.open!==0;updateHeader(views[0],0);
 stageState.levels.forEach((stage,offset)=>{
  const i=offset+1,v=views[i];updateHeader(v,i);v.body.hidden=stageState.open!==i;
  if(v.body.hidden)return;
  v.question.textContent=t(stage.question);if(v.helper)v.helper.textContent=lang().choose;
  const choices=i===1?t(stageState.story.text):stage.choices.map(t);
  const answer=i===1?stage.sentence:stage.answer;
  while(v.choices.length>choices.length)v.choices.pop().remove();
  choices.forEach((label,j)=>{
   let b=v.choices[j];
   if(!b){b=n('button','option');b.type='button';v.choices.push(b);v.list.append(b);
    b.addEventListener('click',()=>{
     if(stageState.solved[i]||i>stageState.unlocked)return;
     stageState.picker[i]=j;
     if(j===answer){stageState.solved[i]=true;stageState.unlocked=Math.max(stageState.unlocked,Math.min(2,i+1));stageState.open=i===2?2:i+1;render(true);}
     else render();
    });
   }
   if(b.textContent!==label)b.textContent=label;
   b.disabled=stageState.solved[i];b.classList.toggle('is-correct',stageState.solved[i]&&j===answer);b.classList.toggle('is-wrong',stageState.picker[i]===j&&!stageState.solved[i]);
  });
  v.feedback.textContent=stageState.solved[i]?lang().good:stageState.picker[i]!==undefined?lang().hint+t(stage.hint):'';
 });
 if(focus)views[stageState.open]?.b.focus({preventScroll:true});
}
const apiExport = {
 mount:function(next,data,done){
  var candidate=data?.stories?.[next.id], sentences=t(next.text);
  var valid=Array.isArray(candidate)&&candidate.length===2&&candidate[0]?.kind==='evidence'&&candidate[1]?.kind==='inference'&&Array.isArray(sentences)&&Number.isInteger(candidate[0].sentence)&&candidate[0].sentence>=0&&candidate[0].sentence<sentences.length&&Array.isArray(candidate[1].choices)&&candidate[1].choices.length===3&&Number.isInteger(candidate[1].answer)&&candidate[1].answer>=0&&candidate[1].answer<3;
  if(!State.same(stageState.story,next)||!State.same(stageState.levels,valid?candidate:null)){clear();stageState.story=next;stageState.levels=valid?candidate:null;}
  if(done&&!stageState.solved[0]){stageState.solved[0]=true;stageState.unlocked=1;stageState.open=1;}
  render();
 },
 firstCorrect:function(){
  if(!stageState.levels||stageState.solved[0])return;
  stageState.solved[0]=true;stageState.unlocked=1;stageState.open=1;render(true);
 },
 clear:clear
};
return apiExport;
})();
