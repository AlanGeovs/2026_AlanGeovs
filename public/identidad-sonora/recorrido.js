'use strict';

(() => {
  const journey = document.querySelector('.journey');
  const stage = journey.querySelector('.journey-stage');
  const rail = journey.querySelector('.journey-rail');
  const cards = [...rail.querySelectorAll('.method-card')];
  const controls = journey.querySelector('.journey-navigation');
  const [back, forward] = controls.querySelectorAll('button');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const pointer = matchMedia('(hover: hover) and (pointer: fine)');
  let travel = 0, pinOffset = 0, pinned = false, frame = 0;

  let verticalTarget = null;

  function limit(value) { return Math.max(0, Math.min(travel, value)); }
  function clampAnimation() {
    return reduced.matches || document.documentElement.classList.contains('motion-paused');
  }
  function indicators() {
    const ratio = rail.scrollWidth ? Math.min(1, rail.clientWidth / rail.scrollWidth) : 1;
    journey.style.setProperty('--meter-size', (ratio * 100) + '%');
    journey.style.setProperty('--meter-x', (100 * rail.scrollLeft / Math.max(1,rail.clientWidth)) + '%');
    back.disabled = rail.scrollLeft <= 2;
    forward.disabled = rail.scrollLeft >= travel - 2;
  }
  function syncVertical() {
    frame = 0;
    if (!pinned) return;
    const bounds = journey.getBoundingClientRect();
    if (bounds.bottom < 0 || bounds.top > innerHeight) return;
    const target = limit(pinOffset - bounds.top);
    if (Math.abs(rail.scrollLeft - target) > 1.1) {
      verticalTarget = target;
      rail.scrollLeft = target;
    }
    indicators();
  }
  function onPageScroll() {
    if (pinned && !frame) frame = requestAnimationFrame(syncVertical);
  }
  function measure() {
    travel = Math.max(0, rail.scrollWidth - rail.clientWidth);
    const height = stage.offsetHeight;
    pinOffset = Math.round(Math.max(8, (innerHeight - height - 64) / 2));
    pinned = !clampAnimation() && travel > 8 && height + 94 <= innerHeight;
    journey.style.setProperty('--stage-height', height + 'px');
    journey.style.setProperty('--pin-offset', pinOffset + 'px');
    journey.style.setProperty('--travel', travel + 'px');
    journey.classList.toggle('pinned', pinned);
    controls.hidden = travel < 4;
    onPageScroll();
    indicators();
  }
  function move(direction) {
    const stride = cards[1].getBoundingClientRect().left - cards[0].getBoundingClientRect().left;
    const dest = limit(rail.scrollLeft + direction * stride);
    const behavior = clampAnimation() ? 'instant' : 'smooth';
    if (pinned) window.scrollTo({top:scrollY + journey.getBoundingClientRect().top - pinOffset + dest, behavior});
    else rail.scrollTo({left:dest, behavior});
  }
  function followNativeScroll() {
    indicators();
    if (!pinned) return;
    if (verticalTarget !== null && Math.abs(rail.scrollLeft - verticalTarget) < 1.1) {
      verticalTarget = null;
      return;
    }
    verticalTarget = null;
    // Keep native swipes and horizontal trackpad gestures when the stage is pinned.
    const progress = pinOffset - journey.getBoundingClientRect().top;
    if (progress >= -1 && progress <= travel + 1 && Math.abs(progress - rail.scrollLeft) > 2) {
      window.scrollTo({top:scrollY + rail.scrollLeft - progress, behavior:'instant'});
    }
  }
  back.addEventListener('click', () => move(-1));
  forward.addEventListener('click', () => move(1));
  rail.addEventListener('keydown', event => {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
    event.preventDefault();
    move(event.key === 'ArrowRight' ? 1 : -1);
  });
  rail.addEventListener('scroll', followNativeScroll, {passive:true});
  window.addEventListener('scroll', onPageScroll, {passive:true});
  window.addEventListener('resize', measure, {passive:true});
  if ('ResizeObserver' in window) new ResizeObserver(measure).observe(stage);
  if ('MutationObserver' in window) new MutationObserver(measure).observe(document.documentElement, {attributes:true,attributeFilter:['class']});
  reduced.addEventListener('change', measure);
  document.fonts?.ready.then(measure);
  measure();

  for (const card of document.querySelectorAll('.benefit-card')) {
    card.addEventListener('pointermove', event => {
      if (!pointer.matches || clampAnimation()) return;
      const box = card.getBoundingClientRect();
      card.style.setProperty('--spot-x', (100 * (event.clientX - box.left) / box.width) + '%');
      card.style.setProperty('--spot-y', (100 * (event.clientY - box.top) / box.height) + '%');
    }, {passive:true});
    card.addEventListener('pointerleave', () => {
      card.style.removeProperty('--spot-x');
      card.style.removeProperty('--spot-y');
    });
  }
})();
