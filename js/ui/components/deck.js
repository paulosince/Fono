export function mountDeck({deck,pagination,stories,mainImage,tr,bindDrag,openStory,onNavigate}) {
  const cards=stories.map((story,index)=>{
      var card = document.createElement('div');
      card.className = 'card card-back deck-card';
      card.setAttribute('role', 'button');

      var inner = document.createElement('div');
      inner.className = 'card-inner';
      var image = mainImage(story);
      if (image) {
        var img = document.createElement('img');
        img.src = image.src;
        img.draggable = false;
        inner.appendChild(img);
      }
      var caption = document.createElement('div');
      caption.className = 'card-caption';
      var title = document.createElement('span');
      title.textContent = tr(story.title);
      caption.appendChild(title);
      inner.appendChild(caption);
      card.appendChild(inner);


      bindDrag(card,index);
      card.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openStory(index);}});
      deck.appendChild(card);
      return card;
  });
  const dots=stories.map((_,index)=>{
    const dot=document.createElement('button');
    dot.type='button';dot.className='deck-dot';
    dot.addEventListener('click',()=>onNavigate(index));
    pagination.appendChild(dot);return dot;
  });
  const titles=cards.map(card=>card.querySelector('.card-caption span'));
  const images=cards.map(card=>card.querySelector('img'));
  return Object.freeze({cards,dots,
    updateLabels(){
      cards.forEach((card,index)=>{
        const story=stories[index],title=tr(story.title),image=mainImage(story);
        card.setAttribute('aria-label',title);
        if(titles[index].textContent!==title)titles[index].textContent=title;
        if(images[index]&&image)images[index].alt=image.alt?tr(image.alt):'';
        dots[index].setAttribute('aria-label',(index+1)+'/'+cards.length+' — '+title);
      });
    },
    layout(order){
      order.forEach((storyIndex,pos)=>{
        const card=cards[storyIndex];
        card.dataset.pos=pos<3?String(pos):'rest';
        card.tabIndex=pos===0?0:-1;
        card.setAttribute('aria-hidden',pos===0?'false':'true');
      });
      dots.forEach((dot,index)=>{if(index===order[0])dot.setAttribute('aria-current','true');else dot.removeAttribute('aria-current');});
    }
  });
}
