// ============================================================
// IMPOSTAZIONI (<dialog id="settingsDlg">, icona a ingranaggio): limiti, settimane dei giorni alterni, lingua e festività,
// interruttori dell'aspetto (tema e suoni) e "Reset tutto".
// Ogni modifica vale e si salva subito.
// ============================================================
import { thisMonday } from './plan.js';
import { store, prefs } from './store.js';
import { setLang, showLang, L } from './lang.js';
import { soundOn, toggleSound, play } from './audio.js';
import { render } from './calendar.js';
import { stepTexts } from './onboarding.js';
import { ask } from './ask.js';

const root = document.documentElement;

// Interruttore (aria-pressed): isOn() dice se è acceso, flip() lo cambia e salva la scelta.
// Al click cambia, si ridisegna e fa lo scatto.
function toggle(id, isOn, flip) {
  const btn = document.getElementById(id), show = () => btn.setAttribute('aria-pressed', isOn());
  btn.addEventListener('click', () => { flip(); show(); play('switch'); });
  show();
  return show;
}

// ---------- Tema chiaro/scuro ----------
// Il tema attuale è quello scelto (data-theme su <html>) oppure, se non c'è, quello del sistema
const isDark = () => (root.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')) === 'dark';
// Con un tema scelto resta attivo solo il <meta name="theme-color"> di quel tema (data-theme sui due meta in index.html):
// la barra del browser su telefono segue il tema forzato, non quello di sistema
function showThemeColor() {
  const t = root.dataset.theme;
  if (t) document.querySelectorAll('meta[name="theme-color"]').forEach(m => m.setAttribute('media', m.dataset.theme === t ? 'all' : 'not all'));
}
function flipTheme() {
  root.dataset.theme = isDark() ? 'light' : 'dark';
  prefs.set('theme', root.dataset.theme);
  showThemeColor();
}

export function initSettings() {
  const dlg = document.getElementById('settingsDlg');
  document.getElementById('settings').addEventListener('click', () => dlg.showModal());

  // iPhone e iPad (che si presenta come un Mac, ma col touch): solo lì servono le istruzioni su Safari (.ios-only in style.css)
  root.classList.toggle('ios', /iPhone|iPad/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));

  toggle('theme', isDark, flipTheme);
  showThemeColor();
  toggle('sound', () => soundOn, toggleSound);

  // − / + dei limiti (impostazioni e passo 1 dell'onboarding): data-set="quota:-1", "week:1"…
  // I numeri accanto li riscrive render() (showLimits).
  document.querySelectorAll('.stepper [data-set]').forEach(b => b.addEventListener('click', () => {
    const [what, d] = b.dataset.set.split(':');
    store.stepLimit(what, +d);
    render(); play(+d > 0 ? 'pop7' : 'pop2', 0.4);
  }));

  // Giorni alterni: la settimana in corso è lun-mer-ven o mar-gio (titolo e scelta attuale li scrive render())
  document.querySelectorAll('[name="altWeek"]').forEach(r => r.addEventListener('change', () => {
    store.setAltWeek(thisMonday().wi, r.value === 'mwf'); render(); play('switch');
  }));

  // Lingua e paese (stessa coppia di tendine nel passo 1 dell'onboarding). Cambiare lingua riscrive tutti i testi
  // senza ricaricare; cambiare paese ricalcola il piano con le nuove festività.
  document.querySelectorAll('select.lang').forEach(s => s.addEventListener('change', () => {
    prefs.set('lang', s.value);
    setLang(s.value); stepTexts(); render(); play('switch');
  }));
  document.querySelectorAll('select.country').forEach(s => s.addEventListener('change', () => {
    store.setCountry(s.value); showLang(); render(); play('switch');
  }));

  // "Reset tutto": dopo una conferma cancella i dati salvati e ricarica la pagina, che riparte come alla prima
  // apertura (onboarding compreso). Lingua, tema e suoni restano.
  document.getElementById('resetAll').addEventListener('click', async () => {
    if (!await ask(L.resetAll, L.resetAllOk)) return;
    prefs.del('', 'tutorial', 'ics');
    location.reload();
  });
}
