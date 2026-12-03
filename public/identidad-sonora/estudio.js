'use strict';

const scenes = [...document.querySelectorAll('.scene')];
const status = document.getElementById('audio-status');

for (const scene of scenes) {
  const audio = scene.querySelector('audio');
  const button = scene.querySelector('button');
  const title = scene.dataset.name;

  function syncButton(playing) {
    button.setAttribute('aria-pressed', String(playing));
    button.setAttribute('aria-label', (playing ? 'Pausar ' : 'Reproducir ') + title);
  }

  audio.addEventListener('play', () => {
    for (const other of scenes) {
      if (other !== scene) other.querySelector('audio').pause();
    }
    syncButton(true);
    status.textContent = 'Reproduciendo ' + title;
  });
  audio.addEventListener('pause', () => syncButton(false));
  audio.addEventListener('ended', () => {
    syncButton(false);
    status.textContent = 'Terminó ' + title;
  });
  button.addEventListener('click', async () => {
    if (!audio.paused) {
      audio.pause();
      return;
    }
    try {
      await audio.play();
    } catch (error) {
      if (error.name === 'AbortError') return;
      audio.hidden = false;
      button.hidden = true;
      status.textContent = 'Usa el reproductor para escuchar ' + title;
    }
  });
  button.hidden = false;
  audio.hidden = true;
}

if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) entry.target.classList.toggle('in-view', entry.isIntersecting);
  }, {threshold: 0.13});
  scenes.forEach(scene => observer.observe(scene));
}

if (Date.now() >= Date.parse('2027-02-01T00:00:00-06:00')) {
  document.querySelector('[data-season]').textContent = 'Producción por encargo';
  document.querySelector('[data-edition]').textContent = 'Agenda de estudio';
  document.querySelector('[data-window]').textContent = 'Reserva de producción';
  document.querySelector('[data-delivery]').textContent = 'Escríbenos para confirmar tu fecha de entrega antes del pago.';
  document.querySelector('[data-nav-window]').textContent = 'Reservar';
}
