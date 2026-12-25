// ============================================================
// IMPOSTAZIONI (<dialog id="settingsDlg">, icona a ingranaggio): limiti, lingua e festività,
// aspetto (tema, vibrazione e suoni) e "Reset tutto".
// Ogni modifica vale e si salva subito; l'avviso in basso, per limiti e paese, arriva alla chiusura.
// ============================================================
import { QUOTA, WEEK_MAX, COUNTRY } from './plan.js';
import { store, prefs } from './store.js';
import { setLang, showLang, cap, L } from './lang.js';
import { soundOn, soundSet, toggleSound, setSoundSet, play } from './audio.js';
import { canBuzz, hapticsOn, toggleHaptics, buzzStep } from './haptics.js';
import { render, renderChange, drawn } from './calendar.js';
import { stepTexts } from './onboarding.js';
import { ask } from './ask.js';

const root = document.documentElement;

// Interruttore (aria-pressed): isOn() dice se è acceso, flip() lo cambia e salva la scelta.
// Al click cambia, si aggiorna e fa lo scatto.
function toggle(id, isOn, flip) {
  const btn = document.getElementById(id), show = () => btn.setAttribute('aria-pressed', isOn());
  btn.addEventListener('click', () => { flip(); show(); play('switch'); });
  show();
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

// ---------- Avviso alla chiusura ----------
// Con la finestra aperta la pagina dietro non si può toccare: cosa è cambiato del piano si dice quando si chiude, tutto insieme, con un
// solo "Annulla" per tutti i tocchi. before = com'era all'apertura (n = modifiche che si potevano già annullare)
let before;
function remember() { before = { quota: QUOTA, week: WEEK_MAX, country: COUNTRY, days: drawn(), n: store.undos.length }; }
function sayChanges() {
  const country = document.querySelector('#settingsDlg .country').selectedOptions[0].textContent;
  const what = [COUNTRY !== before.country && L.countryIs(country), QUOTA !== before.quota && L.quotaIs(QUOTA), WEEK_MAX !== before.week && L.weekIs(WEEK_MAX)].filter(Boolean);
  store.mergeUndos(before.n, what.length > 0);
  if (what.length) renderChange(cap(what.join(', ')), undefined, before.days);
  else render(); // tornati com'era: "Annulla" in alto può non servire più
}

export function initSettings() {
  const dlg = document.getElementById('settingsDlg');
  document.getElementById('settings').addEventListener('click', () => { remember(); dlg.showModal(); });
  dlg.addEventListener('close', sayChanges);

  // iPhone e iPad (che si presenta come un Mac, ma col touch): solo lì servono le istruzioni su Safari (.ios-only in style.css)
  root.classList.toggle('ios', /iPhone|iPad/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));

  toggle('theme', isDark, flipTheme);
  showThemeColor();
  // Vibrazione: l'interruttore si vede solo dove il telefono può vibrare
  toggle('haptics', () => hapticsOn, toggleHaptics);
  document.getElementById('haptics').hidden = !canBuzz;
  toggle('sound', () => soundOn, toggleSound);
  // Tipo di suoni: sceglierne uno ne fa sentire un esempio, tre giorni segnati e le ferie
  const set = document.getElementById('soundSet');
  set.value = soundSet;
  set.addEventListener('change', () => {
    setSoundSet(set.value);
    ['pop3', 'pop5', 'pop7'].forEach((p, i) => play(p, 0.4, i * 0.12));
    play('ferie', 0.45, 0.6);
  });

  // − / + dei limiti (impostazioni e passo 1 dell'onboarding): data-limit="quota:-1", "week:1"…
  // I numeri accanto li riscrive render() (showBar in calendar.js).
  document.querySelectorAll('[data-limit]').forEach(b => b.addEventListener('click', () => {
    const [what, d] = b.dataset.limit.split(':');
    buzzStep(store.stepLimit(what, +d));
    render(); play(+d > 0 ? 'pop7' : 'pop2', 0.4);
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
  // apertura (onboarding compreso). Lingua, tema, vibrazione e suoni restano.
  document.getElementById('resetAll').addEventListener('click', async () => {
    if (!await ask(L.resetAll, L.resetAllOk)) return;
    prefs.del('', 'tutorial', 'ics');
    location.reload();
  });
}
