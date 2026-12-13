export function createStoryTransition(el,STORY_FLIP_MS){
  let storyTransition=null;
  function finishStoryTransition() {
    if (storyTransition) {
      clearTimeout(storyTransition.timer);
      if (storyTransition.frame) cancelAnimationFrame(storyTransition.frame);
      storyTransition.stage.remove();
      storyTransition = null;
    }
    el.root.classList.remove('story-opening');
  }

  function setStageRect(stage, rect) {
    stage.style.left = rect.left + 'px';
    stage.style.top = rect.top + 'px';
    stage.style.width = rect.width + 'px';
    stage.style.height = rect.height + 'px';
  }

  function flipToStory(card, from) {
    var target = el.storyView.getBoundingClientRect();
    var to = { left: target.left, top: target.top, width: target.width,
      height: Math.max(1, window.innerHeight - target.top) };
    var stage = document.createElement('div');
    stage.className = 'story-flip-stage';
    stage.setAttribute('aria-hidden', 'true');
    stage.setAttribute('inert', '');
    setStageRect(stage, from);
    var inner = document.createElement('div');
    inner.className = 'story-flip-inner';

    var front = document.createElement('div');
    front.className = 'story-flip-face story-flip-front';
    var original = card.cloneNode(true);
    original.className = 'card card-back story-flip-card';
    original.removeAttribute('style');
    original.removeAttribute('data-pos');
    original.removeAttribute('role');
    original.removeAttribute('tabindex');
    front.appendChild(original);

    var back = document.createElement('div');
    back.className = 'story-flip-face story-flip-back';
    var preview = el.storyView.cloneNode(true);
    preview.removeAttribute('id');
    preview.classList.add('story-flip-preview');
    Array.prototype.forEach.call(preview.querySelectorAll('[id]'), function (node) {
      node.removeAttribute('id');
    });
    back.appendChild(preview);
    inner.appendChild(front);
    inner.appendChild(back);
    stage.appendChild(inner);
    document.body.appendChild(stage);

    storyTransition = { stage: stage, frame: null, timer: null };
    void stage.offsetWidth;
    storyTransition.frame = requestAnimationFrame(function () {
      if (!storyTransition || storyTransition.stage !== stage) return;
      stage.classList.add('is-expanded');
      setStageRect(stage, to);
      storyTransition.timer = setTimeout(finishStoryTransition, STORY_FLIP_MS + 35);
    });
    inner.addEventListener('transitionend', function (event) {
      if (event.target === inner && event.propertyName === 'transform' &&
          storyTransition && storyTransition.stage === stage) finishStoryTransition();
    });
  }

  return Object.freeze({finish:finishStoryTransition,play:flipToStory});
}
