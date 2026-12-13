export function createPaneTransition(panes){
 let moving=null,queued=null;
 function cancel(){const prev=moving;moving=queued=null;prev?.animations.forEach(a=>a.cancel());}
 return Object.freeze({
  get active(){return !!moving;},get from(){return moving?.from;},
  queue(next){queued=next;},cancel,
  prepare(from){moving={from,animations:[]};},
  play(next,offset,width,dir,done){
   const transition=moving,options={duration:300,easing:'cubic-bezier(.22,.74,.24,1)',fill:'both'};
   const translate=(x,y)=>'translate3d('+x+'px,'+y+'px,0)';
   transition.animations=[
    panes[transition.from].animate([{transform:translate(0,-offset)},{transform:translate(-dir*width,-offset)}],options),
    panes[next].animate([{transform:translate(dir*width,0)},{transform:translate(0,0)}],options)
   ];
   Promise.allSettled(transition.animations.map(a=>a.finished)).then(()=>{if(moving!==transition)return;const nextQueued=queued;cancel();done(nextQueued);});
  }
 });
}
