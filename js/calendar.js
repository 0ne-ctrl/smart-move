// ============================================================
// DISEGNO DEL CALENDARIO: i mesi dell'anno mostrato, la barra in alto e l'anteprima dell'onboarding.
// render() ricostruisce tutto da zero a ogni modifica: costa pochissimo ed evita di aggiornare i singoli pezzi.
// ============================================================
import { QUOTA, WEEK_MAX, iso, thisMonday } from './plan.js';
import { store, prefs, mKey, dayOf } from './store.js';
import { L, MONTHS, DAYS, DOW, cap } from './lang.js';
import { play } from './audio.js';

// Stato della vista (non salvato):
//   year      anno mostrato (parte da quello corrente)
//   showPast  mesi passati dell'anno in corso visibili (si aprono col pulsante #past)
//   focusKey  ultimo giorno usato: è la fermata di Tab del suo mese (vedi onDayKey in day-menu.js)
export const view = { year: new Date().getFullYear(), showPast: false, focusKey: null };

// Scrive i limiti (smart al mese, massimo a settimana) nei testi di aiuto e nei campi −/+ (impostazioni, onboarding)
function showLimits(q, w) {
  document.querySelectorAll('[data-q="month"]').forEach(e => e.textContent = q);
  document.querySelectorAll('[data-q="week"]').forEach(e => e.textContent = w);
}

// Mesi mostrati per l'anno della vista: i suoi 12 e, a fine anno, i primi del prossimo, così quelli da pianificare
// (mese corrente compreso) sono sempre almeno 3: a novembre arriva fino a gennaio, a dicembre fino a febbraio
export function shownMonths(now = new Date()) {
  return store.months(view.year, view.year === now.getFullYear() ? Math.max(12, now.getMonth() + 3) : 12);
}

// Ridisegna tutto. picked: il giorno appena scelto dal menu, che timbra subito e non entra nell'onda
export function render(picked) {
  const now = new Date();
  const today = { y: now.getFullYear(), m: now.getMonth(), key: iso(now.getFullYear(), now.getMonth(), now.getDate()) };
  // I mesi finiti si congelano com'erano (vedi store.freezePast), ma non prima della fine dell'onboarding:
  // chi apre la pagina la prima volta sta ancora scegliendo le sue regole
  if (prefs.get('tutorial')) store.freezePast(mKey(today.y, today.m));
  showBar(today);
  const grid = document.getElementById('grid');
  // Stato di ogni giorno prima di ridisegnare, per animare solo quelli cambiati (.land in style.css).
  // Cambiando anno le chiavi sono diverse: non si anima niente.
  const was = new Map([...grid.querySelectorAll('[data-key]')].map(b => [b.dataset.key, b.dataset.state]));
  // Il pulsante col focus (giorno, −/+ o Reset, nella griglia o nell'anteprima) sta per essere ricreato: ci si torna dopo,
  // altrimenti chi usa la tastiera ripartirebbe da inizio pagina (es. dopo Ctrl+Z)
  const at = document.activeElement?.closest('#grid button, #preview button'), box = at?.closest('#grid, #preview');
  const attr = at && ['data-key', 'data-step', 'data-reset'].find(a => at.hasAttribute(a));
  grid.innerHTML = yearHtml(today);
  setTabStops(grid);
  animateChanges(grid, was, picked);
  fillPreview();
  if (attr) {
    let b = box.querySelector(`[${attr}="${at.getAttribute(attr)}"]`);
    if (b?.hidden) b = b.closest('.month').querySelector('[tabindex="0"]'); // "Reset" appena usato sparisce: si va sul giorno del mese
    b?.focus({ preventScroll: true });
  }
}

// ---------- Barra in alto e testi che dipendono dallo stato ----------
function showBar(today) {
  const { year, showPast } = view, monday = thisMonday();
  document.getElementById('year').textContent = year;
  // Schema scelto, sia nei segmenti in alto sia nelle schede dell'onboarding
  document.querySelectorAll(`[name="mode"][value="${store.mode}"], [name="omode"][value="${store.mode}"]`).forEach(r => r.checked = true);
  // Impostazioni, giorni alterni: di quale settimana si parla, e se è lun-mer-ven o mar-gio
  document.getElementById('altWeek').textContent = L.altWeek(monday.d, MONTHS[monday.m]);
  document.querySelector(`[name="altWeek"][value="${store.isMwf(monday.wi) ? 'mwf' : 'tt'}"]`).checked = true;
  document.getElementById('undo').disabled = !store.canUndo;
  showLimits(QUOTA, WEEK_MAX);
  // Nei testi mostra solo le frasi dello schema scelto (elementi con data-mode)
  document.querySelectorAll('[data-mode]').forEach(e => e.hidden = e.dataset.mode !== store.mode);
  // Pulsante dei mesi passati: solo nell'anno in corso e da febbraio in poi (a gennaio non ce ne sono)
  const pastBtn = document.getElementById('past');
  pastBtn.hidden = year !== today.y || today.m === 0;
  pastBtn.setAttribute('aria-expanded', showPast);
  pastBtn.lastElementChild.textContent = L.past(showPast, MONTHS[0], today.m > 1 && MONTHS[today.m - 1]);
}

// ---------- HTML dei mesi ----------
const yearHtml = today => shownMonths().map(x => monthHtml(x, today)).join('');

// Un mese (vedi store.months): intestazione (nome, contatore, −/+ e Reset), iniziali dei giorni, caselle vuote, giorni
function monthHtml({ y, m, k, days, q, w, frozen }, today) {
  const mName = MONTHS[m], nSmart = days.filter(x => x.state.startsWith('smart')).length;
  // Dati per il contatore in alto nel mese
  const overWeek = days.some(x => x.over);
  const nFerie = days.filter(x => x.state === 'ferie').length;
  // Mese in rosso: più smart della sua quota (anche ridotta con −) o una settimana oltre il massimo
  const cls = nSmart > q || overWeek ? 'over' : '';
  // Mese passato (anno precedente a oggi, o mese prima di quello attuale) e mese corrente
  const past = k < mKey(today.y, today.m);
  // id="current" (meta del link "Vai al mese corrente" e dello scorrimento): il mese di oggi, negli altri anni gennaio
  const current = view.year === today.y ? k === mKey(today.y, today.m) : m === 0;
  // Nell'anno in corso i mesi passati restano nascosti finché non li apri (negli altri anni si vede tutto)
  const hide = past && view.year === today.y && !view.showPast;
  // Quante caselle vuote prima del giorno 1, per allinearlo sotto la colonna giusta.
  // getUTCDay() dà 0 = domenica; "+ 6) % 7" lo trasforma in 0 = lunedì.
  const offset = (new Date(Date.UTC(y, m, 1)).getUTCDay() + 6) % 7;
  // −/+ solo nei mesi non ancora finiti: in quelli congelati non c'è più niente da proporre
  const step = frozen ? '' : `<span class="step"><button data-step="${k}:-1" aria-label="${L.less(mName)}" title="${L.lessT}" aria-disabled="${q <= 0}">−</button><button data-step="${k}:1" aria-label="${L.more(mName)}" title="${L.moreT}" aria-disabled="${q >= QUOTA}">+</button></span>`;
  // "Reset" solo se c'è qualcosa da togliere (nascosto tiene il suo posto, così −/+ non si spostano sotto il dito).
  // I mesi dell'anno dopo, in fondo, portano anche l'anno nel nome
  return `<div class="month ${cls} ${past ? 'past' : ''}" ${current ? 'id="current"' : ''} ${hide ? 'hidden' : ''}><div class="mh"><h2>${cap(mName)}${y === view.year ? '' : ' ' + y}</h2>
      <span class="count ${nSmart < q ? 'under' : ''}">${L.count(nSmart, q, nFerie, overWeek && w)}</span>
      <span class="ctl">${step}
      <button class="reset" data-reset="${k}" ${store.touched(k) ? '' : 'hidden'} aria-label="${L.resetM(mName)}">${L.reset}</button></span></div><div class="days">`
    + DOW.map(x => `<span class="dow">${x}</span>`).join('')
    + '<span></span>'.repeat(offset)
    + days.map(x => dayHtml(x, mName, today.key)).join('')
    + '</div></div>';
}

// Un giorno. Le classi CSS corrispondono allo stato del giorno (vedi i colori in style.css).
// I festivi non sono cliccabili (<span>); gli altri, weekend compreso (per chi ci lavora), sono pulsanti
// che portano con sé data e stato (data-key, data-state) per il gestore dei click.
function dayHtml(x, mName, todayKey) {
  const c = `d ${x.state} ${x.key === todayKey ? 'today' : ''} ${x.over ? 'over' : ''}`;
  if (x.state === 'holiday') return `<span class="${c}" title="${L.states.holiday}">${x.d}</span>`;
  // aria-label: "venerdì 9 ottobre, smart proposto", per chi usa un lettore di schermo (aria-current="date" = oggi)
  const name = `${L.day(DAYS[dayOf(x.key)], x.d, mName)}, ${L.states[x.state]}${x.over ? L.over : ''}`;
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

// Durante l'onboarding: copia il mese corrente nell'anteprima cliccabile (senza id, per non duplicarlo)
function fillPreview() {
  if (!document.getElementById('onboard').open) return;
  const copy = document.getElementById('current')?.cloneNode(true);
  copy?.removeAttribute('id');
  document.getElementById('preview').replaceChildren(...(copy ? [copy] : []));
}
