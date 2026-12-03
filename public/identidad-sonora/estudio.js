'use strict';

const panels = [...document.querySelectorAll('.scene')];
const choices = [...document.querySelectorAll('[data-choice]')];
const chooser = document.querySelector('.chooser');
const status = document.getElementById('audio-status');
const reserveLinks = document.querySelectorAll('[data-reserve]');

const benefitText = {
  hotel: Array.from(document.querySelectorAll('[data-benefit]'), item => item.textContent),
  restaurante: [
    'Una frase musical al abrir la sala y una variación al servir la última copa dan un hilo propio a la cena.',
    'Percusión ligera durante la comida y un bajo más presente en la barra. Cada arreglo deja sitio a la conversación.',
    'Sala y barra reciben una secuencia común. El ambiente que diseñaste continúa cuando cambia el equipo de turno.'
  ],
  tienda: [
    'Un motivo que vuelve entre colecciones puede convertirse en un detalle reconocible de tu marca al entrar.',
    'Un pulso ligero para explorar y transiciones suaves para los avisos en piso. La música se adapta al recorrido.',
    'Tu equipo cuenta con una pauta por zona y horario, también en otras sucursales incluidas en el acuerdo.'
  ]
};
function selectRoom(key) {
  const selected = panels.find(panel => panel.dataset.key === key);
  if (!selected) return;
  document.documentElement.dataset.sector = key;
  document.getElementById('subject').textContent = selected.dataset.subject;
  document.getElementById('situation').textContent = selected.dataset.copy;
  document.querySelectorAll('[data-benefit]').forEach((item, index) => {
    item.textContent = benefitText[key][index];
  });
  status.textContent = '';
  for (const panel of panels) {
    panel.hidden = panel !== selected;
    if (panel.hidden) panel.querySelector('audio').pause();
  }
  for (const choice of choices) {
    const active = choice.dataset.choice === key;
    choice.setAttribute('aria-selected', String(active));
    choice.tabIndex = active ? 0 : -1;
  }
  for (const link of reserveLinks) {
    const target = new URL(link.href);
    target.searchParams.set('text', 'Hola Alan, quiero apartar un set de 10 canciones exclusivas para mi ' +
      selected.dataset.subject + ' con $4,900 MXN. Mi negocio se llama ');
    link.href = target.toString();
  }
}

chooser.setAttribute('role', 'tablist');
for (const [index, choice] of choices.entries()) {
  const panel = panels.find(item => item.dataset.key === choice.dataset.choice);
  choice.id = 'elige-' + choice.dataset.choice;
  choice.setAttribute('role', 'tab');
  choice.setAttribute('aria-controls', panel.id);
  panel.setAttribute('role', 'tabpanel');
  panel.setAttribute('aria-labelledby', choice.id);
  choice.addEventListener('click', event => {
    event.preventDefault();
    selectRoom(choice.dataset.choice);
  });
  choice.addEventListener('keydown', event => {
    let next;
    if (event.key === 'ArrowRight') next = (index + 1) % choices.length;
    else if (event.key === 'ArrowLeft') next = (index + choices.length - 1) % choices.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = choices.length - 1;
    else if (event.key === ' ') next = index;
    else return;
    event.preventDefault();
    selectRoom(choices[next].dataset.choice);
    choices[next].focus();
  });
}

for (const panel of panels) {
  const audio = panel.querySelector('audio');
  const button = panel.querySelector('.play');
  const text = button.querySelector('.play-text');
  function showPlaying(playing) {
    text.textContent = playing ? 'Pausar' : 'Escuchar';
    button.setAttribute('aria-pressed', String(playing));
    button.setAttribute('aria-label', text.textContent + ' ' + panel.dataset.name);
  }
  const progress = panel.querySelector('.play-progress i');
  function updateProgress() {
    const fraction = audio.duration > 0 ? audio.currentTime / audio.duration : 0;
    progress.style.transform = 'scaleX(' + Math.min(1, fraction) + ')';
  }
  audio.addEventListener('timeupdate', updateProgress);
  audio.addEventListener('play', () => {
    for (const other of panels) if (other !== panel) other.querySelector('audio').pause();
    showPlaying(true);
    status.textContent = 'Reproduciendo ' + panel.dataset.name;
  });
  audio.addEventListener('pause', () => showPlaying(false));
  audio.addEventListener('ended', () => {
    showPlaying(false);
    status.textContent = 'Terminó ' + panel.dataset.name;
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
      status.textContent = 'Usa el reproductor para escuchar ' + panel.dataset.name;
    }
  });
  button.hidden = false;
  audio.hidden = true;
}
function initialRoom() {
  const requested = location.hash.replace('#ambiente-', '');
  return panels.some(panel => panel.dataset.key === requested) ? requested : 'hotel';
}
selectRoom(initialRoom());
document.documentElement.classList.add('enhanced');
window.addEventListener('hashchange', () => {
  if (location.hash.startsWith('#ambiente-')) selectRoom(initialRoom());
});

if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) entry.target.classList.toggle('visible', entry.isIntersecting);
  }, {threshold: 0.1});
  document.querySelectorAll('.benefits, .booking').forEach(section => observer.observe(section));
}

if (Date.now() >= Date.parse('2027-02-01T00:00:00-06:00')) {
  document.querySelector('[data-window]').textContent = 'Agenda de producción';
  document.querySelector('[data-nav-window]').textContent = 'Reservar producción';
  document.querySelector('[data-book]').textContent = 'Consultar disponibilidad';
  document.querySelector('[data-timing]').textContent = 'Escríbenos por WhatsApp para acordar tu fecha antes de pagar.';
}
