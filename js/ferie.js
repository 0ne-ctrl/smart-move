// ============================================================
// FERIE DA UN INTERVALLO DI DATE: finestra #ferieDlg, aperta da "ferie per più giorni…" nel menu del giorno.
// Lo stesso controllo (markRange) serve al passo 4 dell'onboarding, che ha i suoi due campi.
// ============================================================
import { isKey } from './dates.js';
import { ferieRange } from './plan.js';
import { store } from './store.js';
import { lang, L } from './lang.js';
import { play } from './audio.js';
import { render } from './calendar.js';
import { snackChange } from './snackbar.js';

// Segna come ferie i giorni lavorativi tra i due campi data (senza "al" vale un giorno solo).
// Se non può segnare niente scrive in msg perché e restituisce null; altrimenti { text: cosa ha segnato, moved: smart spostati }. È una modifica sola: un "annulla" la toglie tutta.
export function markRange(fromIn, toIn, msg) {
  const from = fromIn.value, to = toIn.value || from;
  if (!from) { msg.textContent = L.noFrom; return null; }
  // Anno a 5-6 cifre (Chrome lo permette): il confronto tra date come testo segnerebbe mesi di ferie
  if (![from, to].every(isKey)) { msg.textContent = L.badDate; return null; }
  const keys = ferieRange(from, to);
  if (!keys.length) { msg.textContent = L.noDays; return null; }
  store.markFerie(keys);
  const moved = render(); play('ferie', 0.45);
  const fmt = k => new Date(k + 'T12:00').toLocaleDateString(lang, { day: 'numeric', month: 'long' });
  return { text: L.marked(fmt(keys[0]), fmt(keys.at(-1)), keys.length), moved };
}

const dlg = document.getElementById('ferieDlg');
const fromIn = document.getElementById('feFrom'), toIn = document.getElementById('feTo'), msg = document.getElementById('feMsg');

// Apre la finestra col periodo che parte dal giorno key ("AAAA-MM-GG"): resta da scegliere solo l'ultimo giorno
export function openFerie(key) {
  fromIn.value = toIn.value = key;
  msg.textContent = '';
  dlg.showModal();
  toIn.focus();
}

export function initFerie() {
  document.getElementById('feMark').addEventListener('click', () => {
    const done = markRange(fromIn, toIn, msg);
    if (done) { dlg.close(); snackChange(done.text, done.moved); }
  });
}
