// ============================================================
// ONBOARDING a passi (<dialog id="onboard">), aperto da solo alla prima visita.
// Ogni scelta cambia subito lo stato vero e lo salva, quindi alla chiusura (anche con Esc) non resta niente da applicare.
//   Passo 1: limiti con − / + (gestore in settings.js) e tendine lingua/paese (anche quelle in settings.js)
//   Passo 2: schede dello schema (gestore dei segmenti in alto, in app.js)
//   Passo 3: prova a cliccare un giorno dell'anteprima (menu in day-menu.js)
//   Passo 4: ferie da un intervallo di date (controllo in ferie.js)
//   Passo 5: riepilogo
// ============================================================
import { prefs } from './store.js';
import { L } from './lang.js';
import { play } from './audio.js';
import { render } from './calendar.js';
import { markRange } from './ferie.js';

const onboard = document.getElementById('onboard');
const panes = onboard.querySelectorAll('.pane'), dots = onboard.querySelectorAll('.dots i');
const back = document.getElementById('obBack'), next = document.getElementById('obNext');
const preview = document.getElementById('preview');
let step = 0;

// Testi del passo attuale: "Passo n di 5" e "Avanti" / "Inizia" (rifatti anche quando cambia la lingua)
export function stepTexts() {
  document.getElementById('obStep').textContent = L.step(step + 1, panes.length);
  next.textContent = step === panes.length - 1 ? L.start : L.next;
}

// Mostra il passo n: pallini, testi, pulsanti e anteprima (non serve nell'ultimo)
function go(n) {
  step = n;
  panes.forEach((p, i) => p.hidden = i !== n);
  dots.forEach((d, i) => d.classList.toggle('on', i === n));
  stepTexts();
  back.hidden = n === 0;
  preview.hidden = n === panes.length - 1;
  // Il focus sul titolo fa leggere il nuovo passo ai lettori di schermo
  panes[n].querySelector('h2').focus();
}

// Passo 4: segna il periodo e svuota i campi, per aggiungerne un altro
function addFerie() {
  const fromIn = document.getElementById('obFrom'), toIn = document.getElementById('obTo');
  if (markRange(fromIn, toIn, document.getElementById('obMsg'))) fromIn.value = toIn.value = '';
}

export function initOnboarding() {
  back.addEventListener('click', () => { go(step - 1); play('whoosh', 0.2); });
  next.addEventListener('click', () => { if (step === panes.length - 1) onboard.close(); else go(step + 1); play('whoosh', 0.2); });
  document.getElementById('obFerie').addEventListener('click', addFerie);
  // Chiusura (Inizia o Esc): onboarding visto per sempre, anteprima svuotata
  // render(): da adesso i mesi finiti si congelano, con le regole appena scelte
  onboard.addEventListener('close', () => { prefs.set('tutorial', '1'); preview.replaceChildren(); render(); });
}

// Alla prima visita (onboarding mai chiuso) lo apre in automatico
export function openOnboardingIfFirst() {
  if (prefs.get('tutorial')) return;
  onboard.showModal();
  render(); // ora che la finestra è aperta, riempie l'anteprima
  go(0);
}
