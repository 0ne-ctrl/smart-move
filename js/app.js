// ============================================================
// SMART MOVE: avvio della pagina e comandi della barra in alto.
// Ogni pezzo dell'interfaccia sta nel suo modulo; qui si caricano i dati, si collegano i moduli
// nell'ordine giusto e si disegna il calendario.
//
//   plan.js       calcoli del piano (puro)        store.js      dati dell'utente, salvataggio, undo
//   lang.js       lingua attuale                  audio.js      suoni (calcolati da sounds.js)
//   calendar.js   disegno dei mesi (render)       day-menu.js   click e tastiera sui giorni, menu del giorno
//   legend.js     legenda in basso                files.js      Esporta/Importa e calendario .ics
//   ferie.js      ferie da un intervallo di date  onboarding.js prima apertura
//   settings.js   impostazioni                    glass.js      effetti vetro
//   test.js       autoverifica (solo in locale)
// ============================================================
import { store, prefs, KEY } from './store.js';
import { L, startLang, browserCountry, setLang, showLang } from './lang.js';
import { startSound, play } from './audio.js';
import { view, render } from './calendar.js';
import { initDayMenu, hideMenu } from './day-menu.js';
import { initLegend } from './legend.js';
import { initFiles } from './files.js';
import { initFerie } from './ferie.js';
import { initOnboarding, openOnboardingIfFirst } from './onboarding.js';
import { initSettings } from './settings.js';
import { glassUp } from './glass.js';

// Autoverifica (test.js) solo in locale, mentre si lavora al sito: ai visitatori rallenterebbe l'apertura (circa 0,3 s su un
// telefono lento). Prima di tutto il resto: usa i limiti predefiniti 10/3, prima che si carichino quelli salvati
if (['localhost', '127.0.0.1'].includes(location.hostname)) await import('./test.js');

// ============================================================
// DATI E LINGUA
// ============================================================
const lang = startLang();
let saved = {};
store.raw = prefs.get('');
try { saved = JSON.parse(store.raw) || {}; } catch {} // dati rovinati: si riparte da zero
store.load(saved, browserCountry(lang));
store.onSaveFail = () => alert(L.saveFail);
// La legenda delle finestre è una copia di quella della pagina:
// va fatta prima di setLang, che si ricorda il testo italiano di ogni elemento
document.querySelectorAll('dialog .legend').forEach(l => l.innerHTML = document.querySelector('#legend .lg').innerHTML);
setLang(lang);
startSound();

// ============================================================
// MODULI DELL'INTERFACCIA
// ============================================================
initSettings();
glassUp(); // riflessi e lenti (js/glass.js), solo a effetti accesi
initLegend();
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
  hideMenu(); // il menu aperto si riferisce a un giorno che potrebbe cambiare
  store.undo(); showLang(); render(); play('whoosh', 0.25);
}
document.getElementById('undo').addEventListener('click', undo);
// Ctrl+Z (Cmd+Z su Mac), ma non dentro i campi di testo, dove annulla quello che hai scritto.
// Prima i tasti modificatori: l'autocompletamento di Chrome manda eventi senza e.key
document.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key?.toLowerCase() === 'z' && !e.shiftKey && !e.altKey
      && !e.target.closest('input, textarea, select')) { e.preventDefault(); undo(); }
});

// Interruttore "inverti settimane"
document.getElementById('flip').addEventListener('click', () => { store.toggleFlip(); render(); play('switch'); });

// Schema in alto (due segmenti): giorni alterni o vicino al weekend.
// Le schede del passo 2 dell'onboarding (omode) fanno la stessa cosa; render() le tiene allineate.
// .moving sullo schema per la durata della corsa della pillola (.9s in style.css): solo allora la lente degli effetti vetro piega le scritte
const seg = document.querySelector('header .seg'); let segT;
document.querySelectorAll('[name="mode"], [name="omode"]').forEach(r => r.addEventListener('change', () => {
  store.setMode(r.value); render(); play('switch');
  seg.classList.add('moving'); clearTimeout(segT); segT = setTimeout(() => seg.classList.remove('moving'), 900);
}));

// Frecce per cambiare anno, e mesi passati dell'anno in corso (compaiono sotto il pulsante, prima del mese corrente)
document.getElementById('prev').addEventListener('click', () => { view.year--; render(); play('whoosh', 0.25); });
document.getElementById('next').addEventListener('click', () => { view.year++; render(); play('whoosh', 0.25); });
document.getElementById('past').addEventListener('click', () => { view.showPast = !view.showPast; render(); play('whoosh', 0.2); });

// Guida: il pulsante "?" apre il tutorial (solo spiegazioni)
const tutorial = document.getElementById('tutorial');
document.getElementById('help').addEventListener('click', () => tutorial.showModal());

// Easter egg: ogni 10 click sul titolo "Smart Move" compare la finestra #car; "Sì" porta al sito, "No" la chiude
const car = document.getElementById('car');
let titleClicks = 0;
document.querySelector('h1').addEventListener('click', () => { if (++titleClicks % 10 === 0) car.showModal(); });
car.addEventListener('cancel', e => e.preventDefault()); // Esc nei browser senza closedby
car.addEventListener('close', () => { if (car.returnValue === 'si') location.href = 'https://www.noicompriamoauto.it/'; });

// ============================================================
// PRIMO DISEGNO
// ============================================================
render();
openOnboardingIfFirst();

// ------------------------------------------------------------
// PAGINA LASCIATA APERTA: tenerla uguale ai dati salvati e al giorno di oggi.
// ------------------------------------------------------------
let day = new Date().toDateString();
function refresh() {
  const changed = store.sync(), now = new Date(), newDay = now.toDateString() !== day;
  if (!changed && !newDay) return;
  // A Capodanno chi guardava l'anno in corso passa a quello nuovo
  if (newDay && view.year === new Date(day).getFullYear()) view.year = now.getFullYear();
  day = now.toDateString();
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
