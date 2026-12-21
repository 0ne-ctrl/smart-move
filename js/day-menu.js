// ============================================================
// CLICK E TASTIERA SUI MESI: menu del giorno, −/+ e "Reset" del mese, frecce tra i giorni.
// Funziona sia sulla griglia (#grid) sia sull'anteprima dell'onboarding (#preview), che è una copia del mese.
// ============================================================
import { store, dayOf } from './store.js';
import { L, MONTHS, DAYS } from './lang.js';
import { play } from './audio.js';
import { view, render } from './calendar.js';

const menu = document.getElementById('menu');
let menuKey; // giorno a cui si riferisce il menu aperto

// render() ricrea tutti i pulsanti: rimette il focus su quello appena usato, altrimenti chi usa la tastiera
// ripartirebbe da inizio pagina. querySelector prende il primo nella pagina: con l'onboarding aperto è quello
// dell'anteprima (#onboard sta prima di #grid), così il focus resta dentro la finestra.
const refocus = selector => document.querySelector(selector)?.focus();
export const focusDay = key => refocus(`[data-key="${key}"]`);

// "2026-10" → [2026, 9]: anno e mese (da 0) come li vuole lo store
const ym = k => [+k.slice(0, 4), +k.slice(5) - 1];

// ---------- Click sui mesi ----------
// Un solo gestore per tutti i click ("event delegation"): invece di collegare ~365 pulsanti,
// si guarda cosa è stato cliccato tramite gli attributi data-*.
function onDayClick(e) {
  const t = e.target;
  if (t.dataset.key) { play('click'); return openMenu(t); } // click su un giorno: si sceglie dal menu
  if (t.dataset.step) {
    // − / + sul mese: + più acuto, − più grave
    const [k, delta] = t.dataset.step.split(':'), d = +delta; // "2026-10:-1"
    store.stepMonthQuota(...ym(k), d);
    play(d > 0 ? 'pop7' : 'pop2', 0.4);
    render(); refocus(`[data-step="${t.dataset.step}"]`);
  } else if (t.dataset.reset) {
    store.resetMonth(...ym(t.dataset.reset));
    play('whoosh', 0.3);
    render(); refocus(`[data-reset="${t.dataset.reset}"]`);
  }
}

// ---------- Frecce sui giorni ----------
// ←/→ un giorno, ↑/↓ una settimana, anche passando al mese vicino.
// I festivi non sono pulsanti: si saltano. Si cerca dentro il contenitore (griglia o anteprima dell'onboarding).
function onDayKey(e) {
  const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
  if (!step || !e.target.dataset.key) return;
  e.preventDefault();
  const d = new Date(e.target.dataset.key);
  for (let i = 0; i < 10; i++) { // 10 passi: più festivi di fila non ce ne sono; fuori dall'anno mostrato ci si ferma
    d.setUTCDate(d.getUTCDate() + step);
    const b = e.currentTarget.querySelector(`[data-key="${d.toISOString().slice(0, 10)}"]`);
    if (!b) continue;
    if (!b.offsetParent) return; // mese passato nascosto
    b.closest('.days').querySelector('[tabindex="0"]').tabIndex = -1;
    b.tabIndex = 0; b.focus(); view.focusKey = b.dataset.key;
    return;
  }
}

// ---------- Menu del giorno ----------
export const hideMenu = () => menu.matches(':popover-open') && menu.hidePopover();

// Apre il menu sopra il giorno b, con lo stato attuale segnato (aria-current, tinto in style.css)
function openMenu(b) {
  hideMenu();
  menuKey = view.focusKey = b.dataset.key;
  const cur = ['smart-auto', 'weekend'].includes(b.dataset.state) ? 'auto' : b.dataset.state;
  menu.setAttribute('aria-label', b.getAttribute('aria-label'));
  // data-set nel menu = stato da dare al giorno (negli stepper delle impostazioni lo stesso attributo indica il limite)
  menu.querySelectorAll('[data-set]').forEach(x => x.dataset.set === cur ? x.setAttribute('aria-current', 'true') : x.removeAttribute('aria-current')); // "true": vuoto varrebbe "no"
  // Interruttori del giorno fisso: "ufficio ogni martedì di ottobre" e "smart ogni martedì di ottobre"
  // (valgono solo nel mese del giorno cliccato), premuti se la regola c'è già (vedi store.weeklyOn)
  const d = dayOf(menuKey), mName = MONTHS[+menuKey.slice(5, 7) - 1];
  menu.querySelectorAll('[data-weekly]').forEach(wb => {
    const kind = wb.dataset.weekly;
    wb.lastChild.textContent = (kind === 'smart' ? L.weeklySmart : L.weekly)(DAYS[d], mName);
    wb.setAttribute('aria-pressed', store.weeklyOn(menuKey, kind));
    wb.hidden = d % 6 === 0; // niente regola fissa per sabato (6) e domenica (0)
  });
  // Con l'onboarding aperto il resto della pagina è inerte: il menu deve stare dentro la finestra
  const onboard = document.getElementById('onboard');
  (onboard.open ? onboard : document.body).append(menu);
  menu.showPopover();
  // Centrato sopra il giorno, dentro lo schermo; se non c'è spazio sopra va sotto
  const r = b.getBoundingClientRect();
  menu.style.left = Math.min(innerWidth - menu.offsetWidth - 8, Math.max(8, r.left + r.width / 2 - menu.offsetWidth / 2)) + 'px';
  menu.style.top = (r.top - menu.offsetHeight - 6 < 8 ? r.bottom + 6 : r.top - menu.offsetHeight - 6) + 'px';
  menu.querySelector('[aria-current]').focus();
}

// Scelta dal menu: una regola fissa (data-weekly) o uno stato per il giorno (data-set)
function onMenuClick(e) {
  const wb = e.target.closest('[data-weekly]');
  if (wb) {
    store.toggleWeekly(menuKey, wb.dataset.weekly);
    hideMenu(); render(); play('switch');
    return focusDay(menuKey);
  }
  const s = e.target.closest('[data-set]')?.dataset.set;
  if (!s) return;
  store.setDay(menuKey, s);
  hideMenu(); render(menuKey); // render() suona anche i pop degli smart spostati
  // Suono della scelta: timbro per smart/ufficio, evidenziatore per le ferie
  play({ smart: 'pop5', office: 'pop0', ferie: 'ferie', auto: 'pop3' }[s], s === 'ferie' ? 0.45 : 0.4);
  focusDay(menuKey);
}

// Collega i gestori: menu, griglia e anteprima
export function initDayMenu() {
  menu.addEventListener('click', onMenuClick);
  // Chiuso con Esc o cliccando fuori: se il focus era nel menu torna sul giorno
  menu.addEventListener('beforetoggle', e => {
    if (e.newState === 'closed' && menu.contains(document.activeElement)) setTimeout(() => focusDay(menuKey));
  });
  // capture: prende anche lo scorrimento dentro una finestra (es. l'onboarding su telefono), che non arriva alla pagina
  addEventListener('scroll', hideMenu, { passive: true, capture: true });
  for (const id of ['grid', 'preview']) {
    const el = document.getElementById(id);
    el.addEventListener('click', onDayClick);
    el.addEventListener('keydown', onDayKey);
  }
}
