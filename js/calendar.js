// ============================================================
// DISEGNO DEL CALENDARIO: i mesi mostrati, la barra in alto e l'anteprima dell'onboarding.
// render() ricostruisce tutto da zero a ogni modifica: costa pochissimo ed evita di aggiornare i singoli pezzi.
// ============================================================
import { QUOTA, WEEK_MAX, iso, thisMonday } from './plan.js';
import { store, prefs, mKey, dayOf } from './store.js';
import { L, MONTHS, DAYS, DOW, cap, holidayName } from './lang.js';
import { play } from './audio.js';
import { showToday, showToToday } from './today.js';

// Un mese come numero progressivo: così si sommano e confrontano anche a cavallo d'anno. (2026, 11) → 24323
const abs = (y, m) => y * 12 + m;

// Stato della vista (non salvato):
//   first     primo mese mostrato (numero di abs), o null: si parte da quello corrente
//   ahead     quanti mesi mostrare da quello corrente in poi
//   ctl       mese ("AAAA-MM") coi comandi aperti sotto l'intestazione: −/+ e Reset (si aprono dal contatore)
//   focusKey  ultimo giorno usato: è la fermata di Tab del suo mese (vedi onDayKey in day-menu.js)
export const view = { first: null, ahead: 12, ctl: null, focusKey: null };

// Scrive i limiti (smart al mese, massimo a settimana) nei testi di aiuto e nei campi −/+ (impostazioni, onboarding)
function showLimits(q, w) {
  document.querySelectorAll('[data-q="month"]').forEach(e => e.textContent = q);
  document.querySelectorAll('[data-q="week"]').forEach(e => e.textContent = w);
}

// Mesi mostrati, in ordine: dal primo aperto (di base quello corrente) ai prossimi 12 o più
export function shownMonths(now = new Date()) {
  const cur = abs(now.getFullYear(), now.getMonth()), first = view.first ?? cur, last = cur + view.ahead - 1, out = [];
  for (let y = Math.floor(first / 12); y <= Math.floor(last / 12); y++) out.push(...store.months(y).filter(x => abs(y, x.m) >= first && abs(y, x.m) <= last));
  return out;
}
// Mesi passati: aperti dall'inizio dell'anno (a gennaio da quello prima) o chiusi; older = un altro anno indietro
export function togglePast() {
  const now = new Date(), y = now.getFullYear();
  view.first = view.first === null ? abs(now.getMonth() ? y : y - 1, 0) : null;
}
export function showOlder() { view.first -= 12; }

// Come scorrere la pagina da codice: di colpo per chi ha chiesto al sistema meno animazioni
export const scrollMode = () => matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';

// Ridisegna tutto. picked: il giorno appena scelto dal menu, che timbra subito e non entra nell'onda.
// Restituisce quanti altri giorni sono diventati smart proposti, per l'avviso in basso (snackChange)
export function render(picked) {
  const now = new Date();
  const today = { y: now.getFullYear(), m: now.getMonth(), key: iso(now.getFullYear(), now.getMonth(), now.getDate()) };
  // I mesi finiti si congelano com'erano (vedi store.freezePast), ma non prima della fine dell'onboarding:
  // chi apre la pagina la prima volta sta ancora scegliendo le sue regole
  const ready = !!prefs.get('tutorial');
  if (ready) store.freezePast(mKey(today.y, today.m));
  const months = shownMonths(now), cur = months.findIndex(x => x.k === mKey(today.y, today.m));
  // Tiene fermi i giorni del mese fino a oggi compreso (vedi store.hold)
  if (ready) store.hold(months[cur], now.getDate(), today.key);
  showBar();
  showToday(months.slice(cur), today.key);
  const grid = document.getElementById('grid');
  // Stato di ogni giorno prima di ridisegnare, per animare solo quelli cambiati (.land in style.css).
  // I giorni dei mesi appena aperti non c'erano: non si animano.
  const was = new Map([...grid.querySelectorAll('[data-key]')].map(b => [b.dataset.key, b.dataset.state]));
  // Il pulsante col focus (giorno, −/+ o Reset, nella griglia o nell'anteprima) sta per essere ricreato: ci si torna dopo,
  // altrimenti chi usa la tastiera ripartirebbe da inizio pagina (es. dopo Ctrl+Z)
  const at = document.activeElement?.closest('#grid button, #preview button'), box = at?.closest('#grid, #preview');
  const attr = at && ['data-key', 'data-step', 'data-ctl', 'data-reset'].find(a => at.hasAttribute(a));
  grid.innerHTML = months.map(x => monthHtml(x, today)).join('');
  setTabStops(grid);
  const moved = animateChanges(grid, was, picked);
  fillPreview();
  if (attr) {
    let b = box.querySelector(`[${attr}="${at.getAttribute(attr)}"]`);
    if (b?.hidden) b = b.closest('.month').querySelector('[tabindex="0"]'); // "Reset" appena usato sparisce: si va sul giorno del mese
    b?.focus({ preventScroll: true });
  }
  showToToday();
  return moved;
}

// ---------- Barra in alto e testi che dipendono dallo stato ----------
function showBar() {
  const monday = thisMonday();
  // Schema scelto, sia nei segmenti in alto sia nelle schede dell'onboarding
  document.querySelectorAll(`[name="mode"][value="${store.mode}"], [name="omode"][value="${store.mode}"]`).forEach(r => r.checked = true);
  // Impostazioni, giorni alterni: di quale settimana si parla, e se è lun-mer-ven o mar-gio
  document.getElementById('altWeek').textContent = L.altWeek(monday.d, MONTHS[monday.m]);
  document.querySelector(`[name="altWeek"][value="${store.isMwf(monday.wi) ? 'mwf' : 'tt'}"]`).checked = true;
  document.getElementById('undo').disabled = !store.canUndo;
  showLimits(QUOTA, WEEK_MAX);
  // Nei testi mostra solo le frasi dello schema scelto (elementi con data-mode)
  document.querySelectorAll('[data-mode]').forEach(e => e.hidden = e.dataset.mode !== store.mode);
  // Pulsanti dei mesi passati e dell'anno prima
  const past = document.getElementById('past'), older = document.getElementById('older'), open = view.first !== null;
  past.setAttribute('aria-expanded', open);
  past.lastElementChild.textContent = L.past(open);
  older.hidden = !open;
  if (open) older.textContent = L.older(Math.floor(view.first / 12) - 1);
}

// ---------- HTML dei mesi ----------
// Un mese (vedi store.months): intestazione (nome e contatore, che apre −/+ e Reset), iniziali dei giorni, caselle vuote, giorni
function monthHtml({ y, m, k, days, q, w, frozen }, today) {
  const mName = MONTHS[m], nSmart = days.filter(x => x.state.startsWith('smart')).length;
  // Dati per il contatore in alto nel mese
  const overWeek = Math.max(...days.map(x => x.over)); // smart nella settimana più piena oltre il massimo, 0 se vanno bene tutte
  const nFerie = days.filter(x => x.state === 'ferie').length;
  // Mese in rosso: più smart della sua quota (anche ridotta con −) o una settimana oltre il massimo
  const cls = nSmart > q || overWeek ? 'over' : '';
  // Mese passato, e mese corrente: id="current" è la meta del link "Vai al mese corrente" e del pulsante "Oggi"
  const past = k < mKey(today.y, today.m), current = k === mKey(today.y, today.m);
  // Quante caselle vuote prima del giorno 1, per allinearlo sotto la colonna giusta.
  // getUTCDay() dà 0 = domenica; "+ 6) % 7" lo trasforma in 0 = lunedì.
  const offset = (new Date(Date.UTC(y, m, 1)).getUTCDay() + 6) % 7;
  // −/+ solo nei mesi non ancora finiti: in quelli congelati non c'è più niente da proporre
  const step = frozen ? '' : `<span>${L.monthQuota}</span><button data-step="${k}:-1" aria-label="${L.less(mName)}" title="${L.lessT}" aria-disabled="${q <= 0}">−</button><output>${q}</output><button data-step="${k}:1" aria-label="${L.more(mName)}" title="${L.moreT}" aria-disabled="${q >= QUOTA}">+</button>`;
  // Il contatore è un pulsante solo se ha qualcosa da aprire. overWeek e overQuota spiegano il bordo rosso
  const touched = store.touched(k), open = view.ctl === k, count = L.count(nSmart, q, nFerie), under = nSmart < q ? 'under' : '';
  const counter = step || touched ? `<button class="count ${under}" data-ctl="${k}" aria-expanded="${open}">${count}</button>` : `<span class="count ${under}">${count}</span>`;
  const why = overWeek ? L.overWeek(overWeek, w) : nSmart > q ? L.overQuota(nSmart, q) : '';
  // "Reset" solo se c'è qualcosa da togliere (nascosto tiene il suo posto, così −/+ non si spostano sotto il dito)
  // I mesi degli altri anni portano anche l'anno nel nome
  return `<div class="month ${cls} ${past ? 'past' : ''}" ${current ? 'id="current"' : ''}><div class="mh"><h2>${cap(mName)}${y === today.y ? '' : ' ' + y}</h2>${counter}</div>
      <div class="ctl" ${open ? '' : 'hidden'}>${step}<button class="reset" data-reset="${k}" ${touched ? '' : 'hidden'} aria-label="${L.resetM(mName)}">${L.reset}</button></div>
      ${why && `<p class="why">${why}</p>`}<div class="days">`
    + DOW.map(x => `<span class="dow">${x}</span>`).join('')
    + '<span></span>'.repeat(offset)
    + days.map(x => dayHtml(x, mName, today.key)).join('')
    + '</div></div>';
}

// Un giorno. Le classi CSS corrispondono allo stato del giorno (vedi i colori in style.css).
// Tutti sono pulsanti, weekend compreso (per chi ci lavora), e portano con sé data e stato (data-key, data-state) per il
// gestore dei click. I festivi hanno solo il nome (data-holiday), da mostrare al tocco: non si modificano e le frecce li saltano.
function dayHtml(x, mName, todayKey) {
  const c = `d ${x.state} ${x.key === todayKey ? 'today' : ''} ${x.over ? 'over' : ''}`;
  const day = L.day(DAYS[dayOf(x.key)], x.d, mName);
  if (x.state === 'holiday') {
    const label = `${day}: ${holidayName(x.key) ?? L.states.holiday}`;
    return `<button class="${c}" data-holiday="${label}" aria-label="${label}" title="${label}" tabindex="-1">${x.d}</button>`;
  }
  // aria-label: "venerdì 9 ottobre, smart proposto", per chi usa un lettore di schermo (aria-current="date" = oggi)
  const name = `${day}, ${L.states[x.state]}${x.over ? L.over : ''}`;
  return `<button class="${c}" data-key="${x.key}" data-state="${x.state}" aria-label="${name}"${x.key === todayKey ? ' aria-current="date"' : ''} tabindex="-1">${x.d}</button>`;
}

// ---------- Dopo il disegno ----------
// Un solo giorno per mese raggiungibile col Tab (gli altri con le frecce, vedi onDayKey):
// l'ultimo usato, se no oggi, se no il primo del mese
function setTabStops(grid) {
  grid.querySelectorAll('.days').forEach(ds =>
    (ds.querySelector(`[data-key="${view.focusKey}"]`) || ds.querySelector('button.today') || ds.querySelector('[data-key]')).tabIndex = 0);
}

// I giorni cambiati ricevono .land (il segno cade come un timbro); --i è il loro ordine nel mese, per l'onda.
// Il giorno scelto (picked) e quelli tornati in ufficio, che non hanno niente da mostrare, restano fuori dall'onda.
function animateChanges(grid, was, picked) {
  let moved = 0, wave = 0; // passi dell'onda più lunga: i mesi la fanno in parallelo, quindi basta un pop per passo
  grid.querySelectorAll('.days').forEach(ds => {
    let i = 0;
    ds.querySelectorAll('[data-key]').forEach(b => {
      const w = was.get(b.dataset.key);
      if (w === undefined || w === b.dataset.state) return;
      b.classList.add('land');
      if (b.dataset.key !== picked && b.dataset.state === 'smart-auto') moved++;
      if (b.dataset.key !== picked && b.dataset.state !== 'auto') b.style.setProperty('--i', i++);
    });
    wave = Math.max(wave, i);
  });
  // Un pop in salita per ogni passo dell'onda, a tempo con i segni (stessi ritardi di .land in style.css;
  // dopo il settimo passo i segni arrivano tutti insieme), come l'ondata del video
  for (let j = 0; j < Math.min(wave, 7); j++) play('pop' + (3 + j), 0.35, 0.18 + j * 0.09);
  return moved;
}

// Durante l'onboarding: copia il mese corrente nell'anteprima cliccabile (senza id, per non duplicarlo)
function fillPreview() {
  if (!document.getElementById('onboard').open) return;
  const copy = document.getElementById('current')?.cloneNode(true);
  copy?.removeAttribute('id');
  document.getElementById('preview').replaceChildren(...(copy ? [copy] : []));
}
