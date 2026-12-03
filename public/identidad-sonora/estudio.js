'use strict';

const panels = [...document.querySelectorAll('.scene')];
const choices = [...document.querySelectorAll('[data-choice]')];
const chooser = document.querySelector('.chooser');
const status = document.getElementById('audio-status');
const orderLinks = [...document.querySelectorAll('[data-order]')].filter(link => new URL(link.href).hostname === 'wa.me');
const orderCopy = new Map(orderLinks.map(link => [link, new URL(link.href).searchParams.get('text').split(' Mi marca')[0]]));

const benefitText = {
  hotel: Array.from(document.querySelectorAll('[data-benefit]'), item => item.textContent),
  restaurante: [
    'Una frase musical al abrir la sala y una variación al servir la última copa dan un hilo propio a la cena.',
    'Percusión ligera durante la comida y un bajo más presente en la barra. Cada arreglo deja sitio a la conversación.',
    'Sala y barra reciben una secuencia común. El ambiente que diseñaste continúa cuando cambia el equipo de turno.'
  ],
  spa: [
    'Un tema tenue en recepción y una versión más lenta en cabina enlazan la bienvenida con el tratamiento.',
    'Texturas largas y percusión espaciada permiten bajar la intensidad al pasar de la sala de espera a cabina.',
    'La guía indica qué piezas usar en recepción, preparación y cierre para sostener el ambiente entre terapeutas.'
  ],
  mercado: [
    'Un motivo breve puede reaparecer en acceso, degustación y cajas para dar unidad a superficies distintas.',
    'La música puede pasar de un pulso ligero en pasillos a arreglos despejados durante degustaciones y anuncios.',
    'Piso y cajas cuentan con una secuencia por franja. Las sucursales acordadas pueden compartir el criterio musical.'
  ],
  tienda: [
    'Un motivo que vuelve entre colecciones puede convertirse en un detalle reconocible de tu marca al entrar.',
    'Un pulso ligero para explorar y transiciones suaves para los avisos en piso. La música se adapta al recorrido.',
    'Tu equipo cuenta con una pauta por zona y horario, también en otras sucursales incluidas en el acuerdo.'
  ]
};
function selectRoom(key, userSelectedRoom = true) {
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
  for (const link of orderLinks) {
    const target = new URL(link.href);
    const context = userSelectedRoom ? ' Mi giro es ' + selected.dataset.subject + '.' : '';
    target.searchParams.set('text', orderCopy.get(link) + context + ' Mi marca se llama ');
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
  const waveform = panel.querySelector('.wave');
  function updateProgress() {
    const fraction = audio.duration > 0 ? audio.currentTime / audio.duration : 0;
    progress.style.transform = 'scaleX(' + Math.min(1, fraction) + ')';
    waveform.style.setProperty('--played', Math.round(100 * Math.min(1, fraction)) + '%');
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
selectRoom(initialRoom(), location.hash.startsWith('#ambiente-'));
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
  document.querySelectorAll('[data-lanzamiento]').forEach(label => { label.textContent = 'Precio por encargo'; });
  document.querySelector('[data-faq-price]').textContent = '¿Cuánto cuesta una canción y cómo se aparta el disco?';
  document.querySelector('[data-nav-window]').textContent = 'Reservar producción';
  document.querySelector('[data-timing]').textContent = 'Escríbenos por WhatsApp para confirmar tu fecha de producción antes de reservar.';
}

const brief = document.getElementById('brief-form');
brief.addEventListener('submit', event => {
  event.preventDefault();
  const fields = new FormData(brief);
  const name = String(fields.get('negocio')).trim();
  const sector = String(fields.get('giro')).trim();
  if (!name || !sector) {
    const input = document.getElementById(!name ? 'brief-name' : 'brief-type');
    input.value = '';
    input.reportValidity();
    return;
  }
  const moment = String(fields.get('momento')).trim();
  let message = 'Hola Alan, me interesa música original para ' + name + '. Nuestro giro es ' + sector + '.';
  if (moment) message += ' Queremos musicalizar este momento: ' + moment + '.';
  message += ' ¿Podemos revisar una dirección musical y las fechas disponibles?';
  const destination = new URL(brief.action);
  destination.searchParams.set('text', message);
  window.location.assign(destination.href);
});
