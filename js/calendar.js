// ============================================================
// DISEGNO DEL CALENDARIO: i mesi mostrati, la barra in alto e l'anteprima dell'onboarding.
// render() ricostruisce tutto da zero a ogni modifica: costa pochissimo ed evita di aggiornare i singoli pezzi.
// renderChange() fa lo stesso dopo una modifica al piano, e dice cosa si è spostato.
// ============================================================
import { dayOf, todayKey } from './dates.js';
import { QUOTA, WEEK_MAX, isSmart, moves } from './plan.js';
import { store, prefs } from './store.js';
import { L, MONTHS, DAYS, DOW, cap, holidayName } from './lang.js';
import { play } from './audio.js';
import { showToday, showToToday } from './today.js';
import { snack } from './snackbar.js';

// Un mese come numero progressivo: così si sommano e confrontano anche a cavallo d'anno. (2026, 11) → 24323
const abs = (y, m) => y * 12 + m;

// Stato della vista (non salvato):
//   first     primo mese mostrato (numero di abs), o null: si parte da quello corrente
//   ahead     quanti mesi mostrare da quello corrente in poi
//   ctl       mese ("AAAA-MM") coi comandi aperti sotto l'intestazione: −/+ e Reset (si aprono dal contatore)
//   focusKey  ultimo giorno usato: è la fermata di Tab del suo mese (vedi onDayKey in day-menu.js)
//   marks     giorni toccati dall'ultima modifica, "AAAA-MM-GG" → 'moved' o 'left' (vedi renderChange)
export const view = { first: null, ahead: 12, ctl: null, focusKey: null, marks: new Map() };

const grid = document.getElementById('grid');

// Mesi mostrati, in ordine: dal primo aperto (di base quello corrente) ai prossimi 12 o più
export function shownMonths(now = new Date()) {
  const cur = abs(now.getFullYear(), now.getMonth()), first = view.first ?? cur, last = cur + view.ahead - 1, out = [];
  for (let y = Math.floor(first / 12); y <= Math.floor(last / 12); y++) out.push(...store.months(y).filter(x => abs(y, x.m) >= first && abs(y, x.m) <= last));
  return out;
}
// Il primo mese che ha senso mostrare: quello in cui hai cominciato (store.since). Se non si sa, si va indietro quanto si vuole
const oldest = () => store.since ? abs(+store.since.slice(0, 4), +store.since.slice(5, 7) - 1) : 0;
// Mesi passati: aperti dall'inizio dell'anno (a gennaio da quello prima) o chiusi; older = un altro anno indietro
export function togglePast() {
  const now = new Date(), y = now.getFullYear();
  view.first = view.first === null ? Math.max(oldest(), abs(now.getMonth() ? y : y - 1, 0)) : null;
}
export function showOlder() { view.first = Math.max(oldest(), view.first - 12); }

// Come scorrere la pagina da codice: di colpo per chi ha chiesto al sistema meno animazioni
export const scrollMode = () => matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';

// Il piano disegnato adesso: "AAAA-MM-GG" → stato di ogni giorno dei mesi mostrati, in ordine di data
export const drawn = () => new Map([...grid.querySelectorAll('[data-key]')].map(b => [b.dataset.key, b.dataset.state]));

// Ridisegna tutto. picked: il giorno appena scelto dal menu, che timbra subito e non entra nell'onda
export function render(picked) {
  const now = new Date(), key = todayKey(now), today = { y: now.getFullYear(), k: key.slice(0, 7), key }; // k = il mese, "AAAA-MM"
  // I mesi finiti si congelano com'erano (vedi store.freezePast), ma non prima della fine dell'onboarding:
  // chi apre la pagina la prima volta sta ancora scegliendo le sue regole, e il suo piano comincia oggi
  const ready = !!prefs.get('tutorial');
  if (ready) { store.freezePast(today.k); store.dropFlip(today.key); } else store.begin(today.key);
  const months = shownMonths(now), cur = months.findIndex(x => x.k === today.k);
  // Tiene fermi i giorni del mese fino a oggi compreso (vedi store.hold)
  if (ready) store.hold(months[cur], today.key);
  showBar(abs(now.getFullYear(), now.getMonth()));
  showToday(months.slice(cur), today.key);
  // Com'era prima di ridisegnare, per animare solo i giorni cambiati (.land in style.css). Quelli dei mesi appena aperti non c'erano
  const was = drawn();
  // Il pulsante col focus (giorno, −/+ o Reset, nella griglia o nell'anteprima) sta per essere ricreato: ci si torna dopo,
  // altrimenti chi usa la tastiera ripartirebbe da inizio pagina (es. dopo Ctrl+Z)
  const at = document.activeElement?.closest('#grid button, #preview button'), box = at?.closest('#grid, #preview');
  const attr = at && ['data-key', 'data-step', 'data-ctl', 'data-reset'].find(a => at.hasAttribute(a));
  grid.innerHTML = months.map(x => monthHtml(x, today)).join('');
  setTabStops();
  animateChanges(was, picked);
  showMarks();
  // Nell'anteprima dell'onboarding il primo mese a quota intera: quello già iniziato mostrerebbe solo in parte l'effetto dei limiti
  fillPreview(grid.children[months.findIndex(x => store.share(x.y, x.m) === QUOTA)]);
  if (attr) {
    let b = box.querySelector(`[${attr}="${at.getAttribute(attr)}"]`);
    if (b?.hidden) b = b.closest('.month').querySelector('[tabindex="0"]'); // "Reset" appena usato sparisce: si va sul giorno del mese
    b?.focus({ preventScroll: true });
  }
  showToToday();
}

// ---------- Dopo una modifica al piano ----------
// Ridisegna e dice nell'avviso in basso cosa hai fatto (what) e quanti altri smart si sono spostati, in quali mesi. Finché l'avviso si
// vede, i giorni dove è arrivato uno smart hanno un anello e quelli che ha lasciato l'ombra del segno di prima.
// "Annulla" c'è solo se la modifica ha cambiato qualcosa: se no toglierebbe quella prima.
// picked come in render(); was = il piano da cui contare gli spostamenti, se non è quello disegnato adesso (vedi settings.js).
// Dentro una finestra niente avviso: la pagina dietro, e il suo "Annulla", non si possono toccare
export function renderChange(what, picked, was = drawn()) {
  render(picked);
  if (document.querySelector('dialog[open]')) return;
  const { n, to, from, months } = moves(was, drawn());
  // Oltre al giorno scelto, o all'unico aggiunto o tolto con −/+, non è cambiato niente? Lo dice: non c'è altro da guardare
  const alone = [...to, ...from].filter(k => k !== picked).length <= (picked ? 0 : 1);
  const rest = n ? L.moved(n, where(...months)) : alone ? L.noOther : '';
  snack(rest ? `${what}. ${rest}` : what, store.changed, to.length || from.length ? clearMarks : undefined);
  view.marks = new Map([...to.map(k => [k, 'moved']), ...from.map(k => [k, 'left'])]);
  showMarks();
}
// "a gennaio", "tra gennaio e aprile", o "da gennaio in poi" se si arriva all'ultimo mese mostrato
function where(first, last) {
  const name = k => MONTHS[+k.slice(5) - 1], end = [...drawn().keys()].at(-1).slice(0, 7);
  return first === last ? L.inMonth(name(first)) : last === end ? L.fromMonth(name(first)) : L.between(name(first), name(last));
}
// Mette sui giorni disegnati i segni di view.marks, e solo quelli
function showMarks() {
  grid.querySelectorAll('.moved, .left').forEach(b => b.classList.remove('moved', 'left'));
  view.marks.forEach((mark, key) => grid.querySelector(`[data-key="${key}"]`)?.classList.add(mark));
}
function clearMarks() { view.marks.clear(); showMarks(); }

// ---------- Barra in alto e testi che dipendono dallo stato ----------
// cur = il mese corrente, come numero di abs
function showBar(cur) {
  // Schema scelto, sia nei segmenti in alto sia nelle schede dell'onboarding
  document.querySelectorAll(`[name="mode"][value="${store.mode}"], [name="omode"][value="${store.mode}"]`).forEach(r => r.checked = true);
  document.getElementById('undo').disabled = !store.canUndo;
  // I limiti nei testi di aiuto e tra i − / + (impostazioni, onboarding)
  document.querySelectorAll('[data-q]').forEach(e => e.textContent = e.dataset.q === 'month' ? QUOTA : WEEK_MAX);
  // Nei testi mostra solo le frasi dello schema scelto (elementi con data-mode)
  document.querySelectorAll('[data-mode]').forEach(e => e.hidden = e.dataset.mode !== store.mode);
  // Pulsanti dei mesi passati, solo se c'è un passato da mostrare, e dell'anno prima
  const past = document.getElementById('past'), older = document.getElementById('older'), open = view.first !== null;
  past.hidden = cur <= oldest();
  past.setAttribute('aria-expanded', open);
  past.lastElementChild.textContent = L.past(open);
  older.hidden = !open || view.first <= oldest();
  if (open) older.textContent = L.older(Math.floor(view.first / 12) - 1);
}

// ---------- HTML dei mesi ----------
// Un mese (vedi store.months): intestazione (nome e contatore, che apre −/+ e Reset), iniziali dei giorni, caselle vuote, giorni
function monthHtml(month, today) {
  const { y, m, k, days, q, frozen } = month, mName = MONTHS[m], nSmart = days.filter(isSmart).length;
  // Dati per il contatore in alto nel mese
  const overWeek = Math.max(...days.map(x => x.over)); // smart nella settimana più piena oltre il massimo, 0 se vanno bene tutte
  const nFerie = days.filter(x => x.state === 'ferie').length;
  // Mese in rosso: più smart della sua quota (anche ridotta con −) o una settimana oltre il massimo
  const cls = nSmart > q || overWeek ? 'over' : '';
  // Mese passato, e mese corrente: id="current" è la meta del link "Vai al mese corrente" e del pulsante "Oggi"
  const past = k < today.k, current = k === today.k;
  // Quante caselle vuote prima del giorno 1, per allinearlo sotto la colonna giusta.
  // getUTCDay() dà 0 = domenica; "+ 6) % 7" lo trasforma in 0 = lunedì.
  const offset = (new Date(Date.UTC(y, m, 1)).getUTCDay() + 6) % 7;
  // −/+ solo nei mesi non ancora finiti: in quelli congelati non c'è più niente da proporre
  const step = frozen ? '' : `<span>${L.monthQuota}</span><button data-step="${k}:-1" aria-label="${L.less(mName)}" title="${L.lessT}" aria-disabled="${q <= 0}">−</button><output>${q}</output><button data-step="${k}:1" aria-label="${L.more(mName)}" title="${L.moreT}" aria-disabled="${q >= QUOTA}">+</button>`;
  // Il contatore è un pulsante solo se ha qualcosa da aprire
  const touched = store.touched(k), open = view.ctl === k, count = L.count(nSmart, q, nFerie), under = nSmart < q ? 'under' : '';
  const counter = step || touched ? `<button class="count ${under}" data-ctl="${k}" aria-expanded="${open}">${count}</button>` : `<span class="count ${under}">${count}</span>`;
  // "Reset" solo se c'è qualcosa da togliere (nascosto tiene il suo posto, così −/+ non si spostano sotto il dito)
  // I mesi degli altri anni portano anche l'anno nel nome
  return `<div class="month ${cls} ${past ? 'past' : ''}" ${current ? 'id="current"' : ''}><div class="mh"><h2>${cap(mName)}${y === today.y ? '' : ' ' + y}</h2>${counter}</div>
      <div class="ctl" ${open ? '' : 'hidden'}>${step}<button class="reset" data-reset="${k}" ${touched ? '' : 'hidden'} aria-label="${L.resetM(mName)}">${L.reset}</button></div>
      ${whyHtml(month, nSmart, overWeek)}<div class="days">`
    + DOW.map(x => `<span class="dow">${x}</span>`).join('')
    + '<span></span>'.repeat(offset)
    + days.map(x => dayHtml(x, mName, today)).join('')
    + '</div></div>';
}

// La riga sotto l'intestazione: perché il mese è in rosso, o in ambra (in un mese finito non serve più: non c'è niente da proporre),
// o perché quello in cui hai cominciato ha meno smart degli altri. Negli altri casi non c'è
function whyHtml({ y, m, q, w, frozen }, nSmart, overWeek) {
  const line = (text, cls = '') => `<p class="why ${cls}">${text}</p>`, base = store.share(y, m);
  if (overWeek) return line(L.overWeek(overWeek, w));
  if (nSmart > q) return line(L.overQuota(nSmart, q));
  if (frozen) return '';
  if (nSmart < q) return line(L.noRoom(q - nSmart), 'under');
  return q === base && base < QUOTA ? line(L.started(q, QUOTA), 'note') : '';
}

// Un giorno. Le classi CSS corrispondono allo stato del giorno (vedi i colori in style.css).
// Tutti sono pulsanti, weekend compreso (per chi ci lavora), e portano con sé data e stato (data-key, data-state) per il
// gestore dei click. I festivi hanno solo il nome (data-holiday), da mostrare al tocco: non si modificano e le frecce li saltano.
function dayHtml(x, mName, today) {
  // Un giorno lavorativo prima che cominciassi a usare la pagina, lasciato vuoto: non è detto che fosse in ufficio
  const before = x.state === 'auto' && x.key < store.since;
  const c = `d ${x.state} ${x.key === today.key ? 'today' : ''} ${x.over ? 'over' : ''} ${before ? 'before' : ''}`;
  const day = L.day(DAYS[dayOf(x.key)], x.d, mName), current = x.key === today.key ? 'aria-current="date"' : '';
  if (x.state === 'holiday') {
    const label = `${day}: ${holidayName(x.key) ?? L.states.holiday}`;
    return `<button class="${c}" data-holiday="${label}" aria-label="${label}" title="${label}" ${current} tabindex="-1">${x.d}</button>`;
  }
  // aria-label: "venerdì 9 ottobre, smart proposto", per chi usa un lettore di schermo (aria-current="date" = oggi)
  const name = `${day}, ${before ? L.before : L.states[x.state]}${x.over ? L.over : ''}`;
  return `<button class="${c}" data-key="${x.key}" data-state="${x.state}" aria-label="${name}" ${current} tabindex="-1">${x.d}</button>`;
}

// ---------- Dopo il disegno ----------
// Un solo giorno per mese raggiungibile col Tab (gli altri con le frecce, vedi onDayKey):
// l'ultimo usato, se no oggi, se no (anche quando oggi è festivo: da lì le frecce non partono) il primo che si può modificare
function setTabStops() {
  grid.querySelectorAll('.days').forEach(ds =>
    (ds.querySelector(`[data-key="${view.focusKey}"]`) || ds.querySelector('.today[data-key]') || ds.querySelector('[data-key]')).tabIndex = 0);
}

// I giorni cambiati ricevono .land (il segno cade come un timbro); --i è il loro ordine nel mese, per l'onda.
// Il giorno scelto (picked) e quelli tornati in ufficio, che non hanno niente da mostrare, restano fuori dall'onda.
function animateChanges(was, picked) {
  let wave = 0; // passi dell'onda più lunga: i mesi la fanno in parallelo, quindi basta un pop per passo
  grid.querySelectorAll('.days').forEach(ds => {
    let i = 0;
    ds.querySelectorAll('[data-key]').forEach(b => {
      const w = was.get(b.dataset.key);
      if (w === undefined || w === b.dataset.state) return;
      b.classList.add('land');
      if (b.dataset.key !== picked && b.dataset.state !== 'auto') b.style.setProperty('--i', i++);
    });
    wave = Math.max(wave, i);
  });
  // Un pop in salita per ogni passo dell'onda, a tempo con i segni (stessi ritardi di .land in style.css;
  // dopo il settimo passo i segni arrivano tutti insieme), come l'ondata del video
  for (let j = 0; j < Math.min(wave, 7); j++) play('pop' + (3 + j), 0.35, 0.18 + j * 0.09);
}

// Durante l'onboarding: copia un mese nell'anteprima cliccabile (senza id, per non duplicarlo)
function fillPreview(month) {
  if (!document.getElementById('onboard').open) return;
  const copy = month.cloneNode(true);
  copy.removeAttribute('id');
  document.getElementById('preview').replaceChildren(copy);
}
