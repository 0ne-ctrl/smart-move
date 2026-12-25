// ============================================================
// CLICK E TASTIERA SUI MESI: menu del giorno (su telefono un pannello dal basso), −/+ e "Reset" del mese, tastiera sui giorni.
// Funziona sia sulla griglia (#grid) sia sull'anteprima dell'onboarding (#preview), che è una copia del mese.
// ============================================================
import { dayOf, keyAt, addMonths } from './dates.js';
import { store } from './store.js';
import { L, MONTHS, DAYS, cap } from './lang.js';
import { play } from './audio.js';
import { buzz, buzzStep } from './haptics.js';
import { view, render, renderChange, scrollMode } from './calendar.js';
import { openFerie } from './ferie.js';
import { snack, hideSnack } from './snackbar.js';

const menu = document.getElementById('menu');
let menuKey; // giorno a cui si riferisce il menu aperto
const phone = matchMedia('(max-width: 640px)'); // stessa misura di style.css: qui il menu è un pannello dal basso
// "mercoledì 30 dicembre" da "2026-12-30"
const dayName = key => L.day(DAYS[dayOf(key)], +key.slice(8), monthName(key));
const monthName = key => MONTHS[+key.slice(5, 7) - 1];

// Chiuso il menu, il focus torna sul suo giorno, prima di ridisegnare: render() e l'avviso in basso lo ritrovano lì.
// querySelector prende il primo nella pagina: con l'onboarding aperto è quello dell'anteprima
// (#onboard sta prima di #grid), così il focus resta dentro la finestra.
const focusDay = () => document.querySelector(`[data-key="${menuKey}"]`)?.focus();

// "2026-10" → [2026, 9]: anno e mese (da 0) come li vuole lo store
const ym = k => [+k.slice(0, 4), +k.slice(5) - 1];

// ---------- Click sui mesi ----------
// Un solo gestore per tutti i click ("event delegation"): invece di collegare ~365 pulsanti,
// si guarda cosa è stato cliccato tramite gli attributi data-*.
function onDayClick(e) {
  const t = e.target;
  if (t.dataset.key) { play('click'); return openMenu(t); } // click su un giorno: si sceglie dal menu
  if (t.dataset.holiday) return snack(cap(t.dataset.holiday));
  const ctl = t.closest('[data-ctl]')?.dataset.ctl; // contatore del mese: apre e chiude −/+ e Reset
  if (ctl) { view.ctl = view.ctl === ctl ? null : ctl; render(); return play('click', 0.3); }
  if (t.dataset.step) {
    // − / + sul mese: + più acuto, − più grave
    const [k, delta] = t.dataset.step.split(':'), d = +delta; // "2026-10:-1"
    buzzStep(store.stepMonthQuota(...ym(k), d));
    play(d > 0 ? 'pop7' : 'pop2', 0.4);
    renderChange(L.quotaOf(monthName(k), store.qOf(...ym(k))));
  } else if (t.dataset.reset) {
    store.resetMonth(...ym(t.dataset.reset));
    play('whoosh', 0.3);
    renderChange(L.resetDone(monthName(t.dataset.reset)));
  }
}

// ---------- Tastiera sui giorni ----------
// ←/→ un giorno, ↑/↓ una settimana, anche passando al mese vicino; Pag su/Pag giù lo stesso giorno di un altro mese.
// I festivi non si modificano (niente data-key): si saltano. Si cerca dentro il contenitore (griglia o anteprima dell'onboarding).
function onDayKey(e) {
  const key = e.target.dataset.key, step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
  const month = { PageUp: -1, PageDown: 1 }[e.key];
  if (!key || !(step || month)) return;
  e.preventDefault();
  const d = new Date(month ? addMonths(key, month) : key), go = () => d.setUTCDate(d.getUTCDate() + (step ?? 1));
  if (step) go();
  for (let i = 0; i < 10; i++, go()) { // 10 passi: più festivi di fila non ce ne sono; fuori dai mesi mostrati ci si ferma
    const b = e.currentTarget.querySelector(`[data-key="${keyAt(d)}"]`);
    if (!b) continue;
    b.closest('.days').querySelector('[tabindex="0"]').tabIndex = -1;
    b.tabIndex = 0; b.focus(); view.focusKey = b.dataset.key;
    return;
  }
}

// ---------- Menu del giorno ----------
export const hideMenu = () => menu.matches(':popover-open') && menu.hidePopover();

// Apre il menu sopra il giorno b, con lo stato attuale segnato (aria-current, tinto in style.css)
function openMenu(b) {
  hideMenu(); hideSnack(); // l'avviso starebbe sopra il pannello
  menuKey = view.focusKey = b.dataset.key;
  const cur = ['smart-auto', 'weekend'].includes(b.dataset.state) ? 'auto' : b.dataset.state;
  menu.setAttribute('aria-label', b.getAttribute('aria-label'));
  document.getElementById('menuDay').textContent = cap(dayName(menuKey));
  b.setAttribute('aria-expanded', true); // segna il giorno finché il menu è aperto (anche in style.css)
  // data-set = stato da dare al giorno
  menu.querySelectorAll('[data-set]').forEach(x => x.setAttribute('aria-current', x.dataset.set === cur));
  showWeekly();
  // Con l'onboarding aperto il resto della pagina è inerte: il menu deve stare dentro la finestra
  const onboard = document.getElementById('onboard');
  (onboard.open ? onboard : document.body).append(menu);
  document.getElementById('toRange').hidden = onboard.open; // lì si prova un giorno solo: i periodi si segnano dopo
  menu.showPopover();
  place(b);
  menu.querySelector('[aria-current="true"]').focus();
}

// Giorno fisso: "ufficio ogni martedì" [solo ottobre] [fino a dicembre], e lo stesso per lo smart. È premuto il pulsante della
// regola che c'è già (vedi store.weeklyOn); se vale fino a dicembre è premuto solo quello
function showWeekly() {
  const d = dayOf(menuKey), mName = monthName(menuKey), mk = menuKey.slice(0, 7);
  // "Fino a dicembre" non serve a dicembre e nei mesi finiti (non si riscrivono quelli venuti dopo)
  const noDec = mk.endsWith('-12') || store.isFrozen(mk);
  menu.querySelectorAll('.weekly').forEach(row => {
    row.hidden = d % 6 === 0; // niente regola fissa per sabato (6) e domenica (0)
    const [only, dec] = row.querySelectorAll('button'), kind = only.dataset.weekly, smart = kind === 'smart';
    const toDec = !noDec && store.weeklyOn(menuKey, kind, true);
    const title = L.every(smart, DAYS[d]);
    row.querySelector('span').textContent = title; row.setAttribute('aria-label', title);
    only.textContent = L.only(mName);
    only.setAttribute('aria-pressed', !toDec && store.weeklyOn(menuKey, kind));
    dec.setAttribute('aria-pressed', toDec);
    dec.hidden = noDec;
  });
}

// Posizione del menu. Su telefono sta in fondo allo schermo (style.css): si scorre quanto basta perché il giorno b resti in vista.
// Altrove è centrato sopra b; se non c'è spazio sopra va sotto. Sempre dentro lo schermo, anche se copre il giorno
function place(b) {
  const r = b.getBoundingClientRect();
  menu.style.left = menu.style.top = '';
  if (phone.matches) {
    const hidden = r.bottom + 12 - (innerHeight - menu.offsetHeight);
    if (hidden > 0) (b.closest('dialog') || window).scrollBy({ top: hidden, behavior: scrollMode() });
    return;
  }
  menu.style.left = Math.min(innerWidth - menu.offsetWidth - 8, Math.max(8, r.left + r.width / 2 - menu.offsetWidth / 2)) + 'px';
  const above = r.top - menu.offsetHeight - 6;
  menu.style.top = (above < 8 ? Math.max(8, Math.min(innerHeight - menu.offsetHeight - 8, r.bottom + 6)) : above) + 'px';
}

// Scelta dal menu: una regola fissa (data-weekly) o uno stato per il giorno (data-set)
function onMenuClick(e) {
  if (e.target.closest('#toRange')) { hideMenu(); openFerie(menuKey); return play('click'); }
  const wb = e.target.closest('[data-weekly]');
  if (wb) {
    const kind = wb.dataset.weekly, toDec = 'dec' in wb.dataset, what = L.weekly(kind === 'smart', DAYS[dayOf(menuKey)], monthName(menuKey), toDec);
    store.toggleWeekly(menuKey, kind, toDec);
    hideMenu(); focusDay(); play('switch');
    return renderChange(store.weeklyOn(menuKey, kind, toDec) ? cap(what) : L.removed(what));
  }
  const s = e.target.closest('[data-set]')?.dataset.set;
  if (!s) return;
  store.setDay(menuKey, s);
  buzz('tap');
  hideMenu(); focusDay();
  renderChange(L.set(dayName(menuKey), menu.querySelector(`[data-set="${s}"]`).textContent), menuKey); // suona anche i pop degli smart spostati
  // Suono della scelta: timbro per smart/ufficio, evidenziatore per le ferie
  play({ smart: 'pop5', office: 'pop0', ferie: 'ferie', auto: 'pop3' }[s], s === 'ferie' ? 0.45 : 0.4);
}

// Collega i gestori: menu, griglia e anteprima
export function initDayMenu() {
  menu.addEventListener('click', onMenuClick);
  // Chiuso con Esc o cliccando fuori: se il focus era nel menu torna sul giorno
  menu.addEventListener('beforetoggle', e => {
    if (e.newState !== 'closed') return;
    document.querySelectorAll('.d[aria-expanded]').forEach(b => b.removeAttribute('aria-expanded'));
    if (menu.contains(document.activeElement)) setTimeout(focusDay);
  });
  document.getElementById('ferieDlg').addEventListener('close', focusDay); // anche da lì si torna sul giorno
  // capture: prende anche lo scorrimento dentro una finestra (es. l'onboarding su telefono), che non arriva alla pagina
  // Il pannello del telefono non è attaccato al giorno, quindi resta
  addEventListener('scroll', () => { if (!phone.matches) hideMenu(); }, { passive: true, capture: true });
  for (const id of ['grid', 'preview']) {
    const el = document.getElementById(id);
    el.addEventListener('click', onDayClick);
    el.addEventListener('keydown', onDayKey);
  }
}
