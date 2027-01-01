// ============================================================
// SMART MOVE: avvio della pagina e comandi della barra in alto.
// Ogni pezzo dell'interfaccia sta nel suo modulo; qui si caricano i dati, si collegano i moduli
// nell'ordine giusto e si disegna il calendario.
//
//   plan.js       calcoli del piano (puro)        store.js      dati dell'utente, salvataggio, undo
//   dates.js      date come testo "AAAA-MM-GG"    i18n.js       tutti i testi, in italiano e inglese
//   lang.js       lingua attuale                  audio.js      suoni (calcolati da sounds.js)
//   haptics.js    vibrazione su Android           holidays.js   festività di ogni paese (puro)
//   ics.js        un mese come .ics o testo (puro)
//   calendar.js   disegno dei mesi (render)       day-menu.js   click e tastiera sui giorni, menu del giorno
//   today.js      riga e pulsante "Oggi"         files.js      Esporta/Importa e calendario .ics
//   snackbar.js   avviso in basso con "Annulla"  ask.js        domande e messaggi in una finestra
//   ferie.js      ferie da un intervallo di date  onboarding.js prima apertura
//   settings.js   impostazioni                    test.js       autoverifica (solo in locale)
// ============================================================
import { todayKey } from './dates.js';
import { store, KEY } from './store.js';
import { L, startLang, setLang, showLang } from './lang.js';
import { startSound, play } from './audio.js';
import { startHaptics, buzz } from './haptics.js';
import { view, render, renderChange, togglePast, showOlder, scrollMode } from './calendar.js';
import { initDayMenu, hideMenu } from './day-menu.js';
import { showToToday } from './today.js';
import { initSnack, hideSnack } from './snackbar.js';
import { openDialog, tell } from './ask.js';
import { initFiles } from './files.js';
import { initFerie } from './ferie.js';
import { initOnboarding, openOnboardingIfFirst } from './onboarding.js';
import { initSettings } from './settings.js';

// Autoverifica (test.js) solo in locale, mentre si lavora al sito: ai visitatori rallenterebbe l'apertura (circa 0,3 s su un
// telefono lento). Prima di tutto il resto: usa i limiti predefiniti 10/3, prima che si carichino quelli salvati
if (['localhost', '127.0.0.1'].includes(location.hostname)) await import('./test.js');

// ============================================================
// DATI E LINGUA
// ============================================================
const lang = startLang();
store.start();
store.onSaveFail = () => tell(L.saveFail);
// Pezzi dell'onboarding uguali a quelli della guida e delle impostazioni (legenda, limiti, lingua e paese): in index.html sono
// scritti una volta sola, qui si copiano. Prima di setLang, che si ricorda il testo italiano di ogni elemento
document.querySelectorAll('[data-copy]').forEach(e => { e.innerHTML = document.querySelector(e.dataset.copy).innerHTML; });
setLang(lang);
startSound();
startHaptics();

// ============================================================
// MODULI DELL'INTERFACCIA
// ============================================================
initSettings();
initSnack(undo);
initDayMenu();
initFiles();
initFerie();
initOnboarding();

// ============================================================
// BARRA IN ALTO
// ============================================================
// Undo: rimette lo stato prima dell'ultima modifica (vedi store.undo)
function undo() {
  if (!store.canUndo) return;
  hideSnack(); hideMenu(); // il menu aperto si riferisce a un giorno che potrebbe cambiare
  store.undo(); showLang(); render(); play('whoosh', 0.25); buzz('tap');
}
document.getElementById('undo').addEventListener('click', undo);
// Ctrl+Z (Cmd+Z su Mac), ma non dentro i campi di testo, dove annulla quello che hai scritto.
// Prima i tasti modificatori: l'autocompletamento di Chrome manda eventi senza e.key
document.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key?.toLowerCase() === 'z' && !e.shiftKey && !e.altKey
      && !e.target.closest('input, textarea, select')) { e.preventDefault(); undo(); }
});

// Schema in alto (due segmenti): giorni alterni o vicino al weekend.
// Le schede del passo 2 dell'onboarding (omode) fanno la stessa cosa; render() le tiene allineate.
document.querySelectorAll('[name="mode"], [name="omode"]').forEach(r => r.addEventListener('change', () => {
  store.setMode(r.value); play('switch');
  renderChange(r.parentElement.textContent.trim());
}));

// Mesi passati e un altro anno indietro: compaiono sopra il primo mese mostrato, che resta fermo sullo schermo. Poi la pagina scorre
// di quanto basta per vedere quello subito prima; gli altri sono più su
const grid = document.getElementById('grid');
const showBefore = (id, change) => document.getElementById(id).addEventListener('click', () => {
  const n = grid.children.length, top = grid.firstElementChild.getBoundingClientRect().top;
  change(); render(); play('whoosh', 0.2);
  const first = grid.children[grid.children.length - n], last = first?.previousElementSibling;
  if (!last) return; // mesi passati appena chiusi
  scrollBy({ top: first.getBoundingClientRect().top - top, behavior: 'instant' });
  last.querySelector('[tabindex="0"]').focus({ preventScroll: true });
  last.scrollIntoView({ behavior: scrollMode() });
});
showBefore('past', togglePast);
showBefore('older', showOlder);
// Altri 12 mesi in fondo
document.getElementById('more').addEventListener('click', () => { view.ahead += 12; render(); play('whoosh', 0.2); });

// Pulsante "Oggi": compare scorrendo via dal mese corrente (vedi today.js), e ci riporta
addEventListener('scroll', showToToday, { passive: true });
document.getElementById('toToday').addEventListener('click', () => {
  const month = document.getElementById('current');
  month.querySelector('[tabindex="0"]').focus({ preventScroll: true });
  month.scrollIntoView({ block: 'center', behavior: scrollMode() });
  play('whoosh', 0.2);
});

// Guida: il pulsante "?" apre il tutorial (solo spiegazioni)
const tutorial = document.getElementById('tutorial');
document.getElementById('help').addEventListener('click', () => tutorial.showModal());

// Easter egg: ogni 10 click sul titolo "Smart Move" compare la finestra #car; "Sì" porta al sito, "No" la chiude
const car = document.getElementById('car');
let titleClicks = 0;
document.querySelector('h1').addEventListener('click', async () => {
  if (++titleClicks % 10 === 0 && await openDialog(car)) location.href = 'https://www.noicompriamoauto.it/';
});
car.addEventListener('cancel', e => e.preventDefault()); // Esc nei browser senza closedby

// ============================================================
// PRIMO DISEGNO
// ============================================================
render();
openOnboardingIfFirst();

// ------------------------------------------------------------
// PAGINA LASCIATA APERTA: tenerla uguale ai dati salvati e al giorno di oggi.
// ------------------------------------------------------------
let day = todayKey();
function refresh() {
  const changed = store.sync(), today = todayKey();
  if (!changed && today === day) return;
  day = today;
  hideMenu(); showLang(); render();
}
// Un'altra scheda ha salvato: "storage" arriva solo alle altre, mai a chi scrive. Dati cancellati ("Reset tutto"): si riparte anche qui
addEventListener('storage', e => {
  if (e.key !== KEY) return;
  if (e.newValue === null) location.reload();
  else refresh();
});
// Pagina ripresa dopo un po' (telefono, altra finestra), e un controllo al minuto per quella rimasta in vista a mezzanotte
document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
addEventListener('focus', refresh);
addEventListener('pageshow', refresh);
setInterval(refresh, 60000);

// ------------------------------------------------------------
// APP INSTALLABILE (PWA): sw.js tiene una copia dei file del sito, così funziona anche senza rete.
// Errori ignorati: senza service worker (es. pagina aperta da file://) il sito va lo stesso.
// ------------------------------------------------------------
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
