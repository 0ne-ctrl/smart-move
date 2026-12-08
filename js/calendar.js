// ============================================================
// DISEGNO DEL CALENDARIO: i 12 mesi dell'anno mostrato, la barra in alto e l'anteprima dell'onboarding.
// render() ricostruisce tutto da zero a ogni modifica: costa pochissimo ed evita di aggiornare i singoli pezzi.
// ============================================================
import { QUOTA, WEEK_MAX, iso, planMonth, smartWi, withWeekly } from './plan.js';
import { store } from './store.js';
import { L, MONTHS, DOW, cap } from './lang.js';
import { play } from './audio.js';

// Stato della vista (non salvato):
//   year      anno mostrato (parte da quello corrente)
//   showPast  mesi passati dell'anno in corso visibili (si aprono col pulsante #past)
//   focusKey  ultimo giorno usato: è la fermata di Tab del suo mese (vedi onDayKey in day-menu.js)
export const view = { year: new Date().getFullYear(), showPast: false, focusKey: null };

// Scrive i limiti (smart al mese, massimo a settimana) nei testi di aiuto e nei campi −/+ (impostazioni, onboarding)
export function showLimits(q, w) {
  document.querySelectorAll('[data-q="month"]').forEach(e => e.textContent = q);
  document.querySelectorAll('[data-q="week"]').forEach(e => e.textContent = w);
}

// Ridisegna tutto. picked: il giorno appena scelto dal menu, che timbra subito e non entra nell'onda
export function render(picked) {
  const now = new Date();
  const today = { y: now.getFullYear(), m: now.getMonth(), key: iso(now.getFullYear(), now.getMonth(), now.getDate()) };
  showBar(today);
  const grid = document.getElementById('grid');
  // Stato di ogni giorno prima di ridisegnare, per animare solo quelli cambiati (.land in style.css).
  // Cambiando anno le chiavi sono diverse: non si anima niente.
  const was = new Map([...grid.querySelectorAll('[data-key]')].map(b => [b.dataset.key, b.dataset.state]));
  grid.innerHTML = yearHtml(today);
  setTabStops(grid);
  animateChanges(grid, was, picked);
  fillPreview();
}

// ---------- Barra in alto e testi che dipendono dallo stato ----------
function showBar(today) {
  const { year, showPast } = view, flip = document.getElementById('flip');
  document.getElementById('year').textContent = year;
  flip.setAttribute('aria-pressed', store.flip);
  flip.hidden = store.mode === 'weekend'; // "inverti settimane" vale solo per i giorni alterni: con l'altro schema sparisce
  // Schema scelto, sia nei segmenti in alto sia nelle schede dell'onboarding
  document.querySelectorAll(`[name="mode"][value="${store.mode}"], [name="omode"][value="${store.mode}"]`).forEach(r => r.checked = true);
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

// ---------- HTML dei 12 mesi ----------
function yearHtml(today) {
  const { year } = view;
  // ovAll = scelte manuali più i giorni fissi (ufficio o smart) di ogni settimana (le scelte manuali vincono)
  const ovAll = withWeekly(store.ov, store.wd, year, store.ws);
  // Per gennaio serve sapere gli smart di dicembre dell'anno prima (settimana a cavallo).
  // Limite noto: dicembre dell'anno prima è calcolato senza il suo novembre, basta per la settimana a cavallo.
  let prev = smartWi(planMonth(year - 1, 11, ovAll, store.flip, [], store.qOf(year - 1, 11), store.mode));
  let html = '';
  for (let m = 0; m < 12; m++) {
    // Pianifica il mese passando gli smart del mese precedente, poi li aggiorna per il prossimo giro
    const q = store.qOf(year, m);
    const days = planMonth(year, m, ovAll, store.flip, prev, q, store.mode);
    prev = smartWi(days);
    html += monthHtml(m, days, q, prev.length, today);
  }
  return html;
}

// Un mese: intestazione (nome, contatore, −/+ e Reset), iniziali dei giorni, caselle vuote, giorni.
// nSmart = smart del mese (fissati + proposti)
function monthHtml(m, days, q, nSmart, today) {
  const { year, showPast } = view, mName = MONTHS[m];
  // Dati per il contatore in alto nel mese
  const overWeek = days.some(x => x.over);
  const nFerie = days.filter(x => x.state === 'ferie').length;
  // Mese in rosso: più smart della sua quota (anche ridotta con −) o una settimana oltre il massimo
  const cls = nSmart > q || overWeek ? 'over' : '';
  // Mese passato (anno precedente a oggi, o mese prima di quello attuale) e mese corrente
  const past = year < today.y || (year === today.y && m < today.m);
  // id="current" (meta del link "Vai al mese corrente" e dello scorrimento): il mese di oggi, negli altri anni gennaio
  const current = year === today.y ? m === today.m : m === 0;
  // Nell'anno in corso i mesi passati restano nascosti finché non li apri (negli altri anni si vede tutto)
  const hide = past && year === today.y && !showPast;
  // Quante caselle vuote prima del giorno 1, per allinearlo sotto la colonna giusta.
  // getUTCDay() dà 0 = domenica; "+ 6) % 7" lo trasforma in 0 = lunedì.
  const offset = (new Date(Date.UTC(year, m, 1)).getUTCDay() + 6) % 7;
  return `<div class="month ${cls} ${past ? 'past' : ''}" ${current ? 'id="current"' : ''} ${hide ? 'hidden' : ''}><div class="mh"><h2>${cap(mName)}</h2>
      <span class="count ${nSmart < q ? 'under' : ''}">${L.count(nSmart, q, nFerie, overWeek && WEEK_MAX)}</span>
      <span class="ctl"><span class="step"><button data-step="${m}:-1" aria-label="${L.less(mName)}" title="${L.lessT}" aria-disabled="${q <= 0}">−</button><button data-step="${m}:1" aria-label="${L.more(mName)}" title="${L.moreT}" aria-disabled="${q >= QUOTA}">+</button></span>
      <button class="reset" data-reset="${m}" aria-label="${L.resetM(mName)}">${L.reset}</button></span></div><div class="days">`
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
  // aria-label: "9 ottobre, smart proposto", per chi usa un lettore di schermo
  const name = `${L.day(x.d, mName)}, ${L.states[x.state]}${x.over ? L.over : ''}`;
  return `<button class="${c}" data-key="${x.key}" data-state="${x.state}" aria-label="${name}" tabindex="-1">${x.d}</button>`;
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
