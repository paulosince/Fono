  export function bindCardDrag(card,index,{isBusy,openStory,goNext,goPrevious,TAP_SLOP,SWIPE_MIN}) {
    var startX = 0, startY = 0, dx = 0, pointerId = null, moved = false;

    card.addEventListener('pointerdown', function (e) {
      if (card.dataset.pos !== '0' || isBusy() || pointerId !== null) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      pointerId = e.pointerId;
      startX = e.clientX;
      startY = e.clientY;
      dx = 0;
      moved = false;
      card.setPointerCapture(pointerId);
    });

    card.addEventListener('pointermove', function (e) {
      if (e.pointerId !== pointerId) return;
      dx = e.clientX - startX;
      if (!moved && Math.abs(dx) > TAP_SLOP && Math.abs(dx) > Math.abs(e.clientY - startY)) {
        moved = true;
        card.classList.add('dragging');
      }
      if (moved) {
        card.style.transform = 'translateX(' + dx + 'px) rotate(' + (dx / 20) + 'deg)';
      }
    });

    function release(e, cancelled) {
      if (e.pointerId !== pointerId) return;
      pointerId = null;
      if (!moved) {
        if (!cancelled) openStory(index);
        return;
      }
      var threshold = Math.max(SWIPE_MIN, card.offsetWidth * 0.22);
      if (!cancelled && Math.abs(dx) >= threshold) {
        if (dx < 0) goNext();
        else goPrevious();
      } else {
        card.classList.remove('dragging');
        card.style.transform = '';
      }
    }

    card.addEventListener('pointerup', function (e) { release(e, false); });
    card.addEventListener('pointercancel', function (e) { release(e, true); });
  }

