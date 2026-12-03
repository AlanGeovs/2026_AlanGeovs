'use strict';

(() => {
  const hero = document.querySelector('.hero-stage');
  const canvas = hero.querySelector('.sound-field');
  const control = hero.querySelector('.motion-toggle');
  const ctx = canvas.getContext('2d');
  if (!ctx || !window.requestAnimationFrame) return;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  const headings = [...document.querySelectorAll('[data-scroll-text]')];
  const near = new Set(headings);
  const pointer = {x: .5, y: .5, active: false};
  let width = 0, height = 0, pixels = 1, frame = 0, lastDraw = -Infinity;
  let visible = true, scrolling = true, manualPause = false, particles = [];

  function resize() {
    width = hero.clientWidth;
    height = hero.clientHeight;
    pixels = Math.min(window.devicePixelRatio || 1, 1.6);
    canvas.width = Math.round(width * pixels);
    canvas.height = Math.round(height * pixels);
    ctx.setTransform(pixels, 0, 0, pixels, 0, 0);
    particles = Array.from({length: width < 700 ? 25 : 65}, (_, i) => ({
      x: ((i * 37 + 12) % 97) / 97,
      y: ((i * 61 + 9) % 101) / 101,
      phase: i * 2.19,
      r: 1.2 + (i % 6) * .49
    }));
    scrolling = true;
    queue();
  }

  function musicalParticle(x, y, size, paired, color) {
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(1.2, size * .11);
    ctx.beginPath();
    ctx.arc(x, y, size * .23, 0, 2 * Math.PI);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + size * .17, y);
    ctx.lineTo(x + size * .17, y - size * .85);
    if (paired) {
      ctx.lineTo(x + size * .8, y - size);
      ctx.lineTo(x + size * .8, y - size * .15);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x + size * .63, y - size * .15, size * .23, 0, 2 * Math.PI);
      ctx.fill();
    } else {
      ctx.lineTo(x + size * .48, y - size * .57);
      ctx.stroke();
    }
  }

  function paint(t) {
    ctx.clearRect(0, 0, width, height);
    const px = pointer.x * width, py = pointer.y * height;
    for (const side of [-1, 1]) {
      const span = width * (width < 650 ? .22 : .32);
      for (let row = 0; row < 5; row++) {
        ctx.beginPath();
        for (let i = 0; i <= 56; i++) {
          const u = i / 56, envelope = (1 - u) ** .88;
          const x = side === -1 ? u * span : width - u * span;
          const center = height * (side === -1 ? .60 : .36);
          const response = pointer.active ? 8 * (pointer.y - .5) * (1 - Math.min(1, Math.abs(x - px) / width)) : 0;
          const y = center + (row - 2) * 8 * envelope
            + envelope * Math.sin(u * 6.4 + t * .58 + row * .32 + side) * Math.min(54, height * .115)
            + envelope * Math.cos(u * 12 - t * .30) * 7 + response;
          if (i === 0) ctx.moveTo(x,y);
          else ctx.lineTo(x,y);
        }
        ctx.lineWidth = row === 2 ? 1.6 : 1;
        ctx.strokeStyle = side === -1 ? 'rgba(19,136,138,.29)' : 'rgba(102,75,169,.25)';
        ctx.stroke();
      }
    }
    for (const [i, particle] of particles.entries()) {
      const left = i % 2 === 0;
      const inset = particle.x * width * (width < 650 ? .18 : .32);
      let x = (left ? inset : width - inset) + Math.sin(t * .42 + particle.phase) * 12;
      let y = particle.y * height + Math.cos(t * .5 + particle.phase) * 12;
      if (pointer.active) {
        const dx = x - px, dy = y - py, distance = Math.hypot(dx, dy) || 1;
        const push = Math.max(0, 1 - distance / 155) ** 2 * 43;
        x += dx / distance * push;
        y += dy / distance * push;
      }
      if (i % 5 === 0) {
        const ink = left ? 'rgba(10,112,119,.52)' : 'rgba(101,70,153,.48)';
        musicalParticle(x, y, (width < 650 ? 9 : 12) + particle.r, i % 10 === 0, ink);
        continue;
      }
      ctx.beginPath();
      ctx.arc(x, y, particle.r, 0, 2 * Math.PI);
      ctx.fillStyle = left ? 'rgba(12,126,129,.46)' : 'rgba(98,66,152,.40)';
      if (i % 7 === 0) {
        ctx.strokeStyle = ctx.fillStyle;
        ctx.lineWidth = 1;
        ctx.stroke();
      } else ctx.fill();
    }
  }

  function paused() { return reduced.matches || manualPause; }
  function queue() {
    if (!frame && !document.hidden) frame = requestAnimationFrame(tick);
  }
  function tick(now) {
    frame = 0;
    if (paused()) { paint(0); return; }
    if (scrolling) {
      scrolling = false;
      for (const title of near) {
        const rect = title.getBoundingClientRect();
        const progress = .48 - (rect.top + rect.height / 2) / Math.max(1, innerHeight);
        title.style.setProperty('--drift', Math.max(-12, Math.min(12, progress * 22)).toFixed(1) + 'px');
      }
    }
    if (visible) {
      if (now - lastDraw >= 1000 / 30) { paint(now / 1000); lastDraw = now; }
      queue();
    }
  }
  function syncMotion() {
    const stopped = paused();
    hero.classList.toggle('motion-stopped', stopped);
    hero.style.removeProperty('--mouse-x');
    hero.style.removeProperty('--mouse-y');
    pointer.active = false;
    document.documentElement.classList.toggle('motion-paused', stopped);
    control.hidden = reduced.matches;
    control.setAttribute('aria-pressed', String(manualPause));
    control.setAttribute('aria-label', manualPause ? 'Activar animaciones' : 'Pausar animaciones');
    control.title = control.getAttribute('aria-label');
    for (const title of headings) title.style.removeProperty('--drift');
    scrolling = true;
    queue();
  }
  control.addEventListener('click', () => { manualPause = !manualPause; syncMotion(); });
  reduced.addEventListener('change', syncMotion);
  hero.addEventListener('pointermove', event => {
    if (!finePointer.matches || paused()) return;
    const rect = hero.getBoundingClientRect();
    pointer.active = true;
    pointer.x = (event.clientX - rect.left) / (rect.width || 1);
    pointer.y = (event.clientY - rect.top) / (rect.height || 1);
    hero.style.setProperty('--mouse-x', ((pointer.x - .5) * 10).toFixed(1) + 'px');
    hero.style.setProperty('--mouse-y', ((pointer.y - .5) * 6).toFixed(1) + 'px');
  }, {passive: true});
  hero.addEventListener('pointerleave', () => {
    pointer.active = false;
    hero.style.removeProperty('--mouse-x');
    hero.style.removeProperty('--mouse-y');
  });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(entries => {
      visible = entries[0].isIntersecting;
      hero.classList.toggle('offscreen', !visible);
      if (visible) queue();
    }).observe(hero);
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) near.add(entry.target);
        else near.delete(entry.target);
      }
      scrolling = true;
      queue();
    }, {rootMargin: '60px'});
    headings.forEach(title => observer.observe(title));
  }
  window.addEventListener('scroll', () => { if (!paused()) { scrolling = true; queue(); } }, {passive:true});
  window.addEventListener('resize', resize, {passive:true});
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { cancelAnimationFrame(frame); frame = 0; }
    else queue();
  });
  resize();
  syncMotion();
})();
