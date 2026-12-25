// ============================================================
// LOGICA DI SMART MOVE: festività, giorni feriali e pianificazione dei mesi.
// Solo calcoli, niente pagina: la usano calendar.js, store.js, test.js e il video (video/src/plan.ts).
// ============================================================
import { DAY_MS, dayOf, iso, keyAt } from './dates.js';
import { holidaysOf } from './holidays.js';

// Limiti: valori predefiniti, sostituiti da quelli scelti nell'onboarding (vedi store.js).
// Sono stato del modulo: planMonth li legge da qui, quindi il risultato dipende anche da loro (i test li cambiano e li rimettono).
// Chi li importa non può riassegnarli: si cambiano con setLimits(), e tutti vedono il nuovo valore.
export let QUOTA = 10;     // giorni di smart al mese
export let WEEK_MAX = 3;   // massimo giorni di smart nella stessa settimana
export function setLimits(q, w) { QUOTA = q; WEEK_MAX = w; }

// ============================================================
// FESTIVITÀ (le regole di ogni paese stanno in holidays.js)
// ============================================================
// Paese delle festività: predefinito Italia, sostituito da quello scelto (vedi store.js). 'none' = nessuna.
export let COUNTRY = 'IT';
export function setCountry(c) { COUNTRY = c; }
// Festività nazionali di un anno nel paese scelto, come Map "AAAA-MM-GG" → regola da cui viene la festa
export const holidays = y => holidaysOf(y, COUNTRY);
// La regola del festivo che cade in un giorno, undefined se non è festivo (quindi vale anche come sì/no)
export const holidayOn = key => holidays(+key.slice(0, 4)).get(key);

// ============================================================
// NUMERAZIONE DEI GIORNI FERIALI
// ============================================================
// Ogni giorno da lunedì a venerdì riceve un numero progressivo, contando solo i feriali
// a partire da lunedì 1 gennaio 2024 (EPOCH). Sabato e domenica ricevono null.
//
//   lun 1 gen 2024 → 0, mar → 1, mer → 2, gio → 3, ven → 4,
//   lun 8 gen 2024 → 5, mar → 6, ...
//
// A cosa serve:
// - Distanza tra due giorni lavorativi = differenza dei numeri (venerdì → lunedì = 1, sono "attaccati").
// - Settimana di un giorno = numero diviso 5, arrotondato per difetto.
// - Alternanza: prendendo i giorni con numero pari si ottiene lun-mer-ven (0,2,4) in una
//   settimana e mar-gio (6,8) nella successiva. Succede perché la settimana lavorativa ha
//   5 giorni (dispari), quindi la parità si inverte da una settimana all'altra.
const EPOCH = Date.UTC(2024, 0, 1); // lunedì 1 gennaio 2024
function wIndex(y, m, d) {
  // n = giorni di calendario trascorsi da EPOCH
  const n = Math.round((Date.UTC(y, m, d) - EPOCH) / DAY_MS);
  // w = numero della settimana, dow = giorno della settimana (0 = lunedì ... 6 = domenica)
  const w = Math.floor(n / 7), dow = n - w * 7;
  // Ogni settimana conta 5 feriali; weekend → null
  return dow < 5 ? w * 5 + dow : null;
}
// Come wIndex, ma sabato e domenica prendono il numero del venerdì prima: serve ai giorni del weekend
// segnati a mano, che così contano nella stessa settimana (lun–dom) e sono "attaccati" a venerdì e lunedì.
const wiAny = (y, m, d) => wIndex(y, m, d) ?? wIndex(y, m, d - (new Date(Date.UTC(y, m, d)).getUTCDay() === 6 ? 1 : 2));
// Da una chiave al numero feriale del giorno (con wIndex, o con wiAny per i weekend segnati a mano)
const keyWi = (k, f = wIndex) => { const [yy, mm, dd] = k.split('-').map(Number); return f(yy, mm - 1, dd); };
// Settimana di un numero feriale, e giorno della settimana (0 = lunedì … 4 = venerdì; wi parte da un lunedì)
export const week = wi => Math.floor(wi / 5);
export const dowOf = wi => ((wi % 5) + 5) % 5;

// ============================================================
// CUORE DEL PROGRAMMA: pianificazione di un mese
// ============================================================
// Restituisce un array con un oggetto per ogni giorno del mese:
//   { d: numero del giorno, key: "AAAA-MM-GG", wi: numero feriale, state: stato, over: true/false }
//
// Stati possibili:
//   weekend     sabato/domenica (se non segnati a mano come smart/ufficio/ferie)
//   holiday     festività nazionale
//   ferie       segnato a mano come ferie
//   office      segnato a mano come ufficio (lo smart non verrà mai proposto qui)
//   smart       segnato a mano come smart (conta nella quota)
//   smart-auto  smart proposto automaticamente
//   auto        giorno libero non scelto → ufficio
//
// Parametri:
//   y, m  anno e mese (mese da 0)
//   ov    "override": le scelte fatte a mano, es. { "2026-10-12": "ferie", "2026-10-09": "smart" }
//         ("auto" = scelto a mano "automatico": serve solo a fare eccezione a un giorno fisso, vedi withWeekly)
//   prev  numeri feriali degli smart del mese precedente, per rispettare WEEK_MAX
//         nelle settimane a cavallo tra due mesi
//   quota smart da fare in questo mese (di solito QUOTA, meno se l'utente l'ha ridotta con −)
//   mode  'alterni' = smart e ufficio a giorni alterni, settimane lun-mer-ven / mar-gio (vedi alterna());
//         'weekend' = smart attaccati a weekend, festivi, ferie e altri smart (blocchi lunghi fuori ufficio)
//   fz    giorni congelati (vedi freeze e freezeDays), con sopra le scelte a mano. Due casi:
//         mese finito { q, w, s: [giorni proposti], h: [festivi] }: non si sceglie niente, vale anche il massimo settimanale di allora;
//         mese in corso { t, w, s, h, … }: sono fermi solo i giorni fino al t; gli altri si scelgono tenendo conto di quelli
//   flip  true = scambia quale settimana è lun-mer-ven e quale mar-gio. Non si sceglie più: serve solo a Store.dropFlip,
//         per sapere com'erano i giorni passati di chi le aveva invertite
export function planMonth(y, m, ov, prev = [], quota = QUOTA, mode = 'alterni', fz = null, flip = false) {
  // 1) Crea la lista dei giorni del mese con il loro stato iniziale.
  //    Date.UTC(y, m + 1, 0) = "giorno 0 del mese dopo" = ultimo giorno di questo mese → n = quanti giorni ha.
  //    still(d) = il giorno è congelato: il suo smart proposto e il suo festivo sono quelli di allora.
  const whole = isWhole(fz), still = d => whole || d <= (fz?.t ?? 0);
  const days = [], n = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  for (let d = 1; d <= n; d++) {
    const key = iso(y, m, d), wi = wIndex(y, m, d);
    // Ordine di priorità: weekend (salvo smart/ufficio/ferie scelti a mano) → festivo → scelta manuale → altrimenti "auto"
    if (wi === null) days.push(['smart', 'office', 'ferie'].includes(ov[key]) ? { d, key, wi: wiAny(y, m, d), state: ov[key] } : { d, key, wi, state: 'weekend' });
    else {
      let state = (still(d) ? fz.h.includes(d) : holidayOn(key)) ? 'holiday' : ov[key] || 'auto';
      if (state === 'auto' && still(d) && fz.s.includes(d)) state = 'smart-auto';
      days.push({ d, key, wi, state });
    }
  }

  // 2) Contatore degli smart per settimana: perWeek[numero settimana] = quanti smart.
  const perWeek = {};
  const count = wi => { perWeek[week(wi)] = (perWeek[week(wi)] || 0) + 1; };

  // Conta gli smart fissati a mano DOPO la fine di questo mese: se il mese finisce di
  // mercoledì e giovedì/venerdì (mese dopo) sono smart fissati, valgono per la stessa settimana.
  // Valgono anche per lo schema alterni (alterna()): se lunedì 2 è smart fissato, venerdì 30 non va proposto.
  // Il confronto k > end funziona perché le date "AAAA-MM-GG" si ordinano come testo.
  // I festivi restano fuori: lì vince il festivo (es. venerdì fisso in smart che cade il 1° maggio).
  const end = iso(y, m, n);
  const after = Object.keys(ov).filter(k => ov[k] === 'smart' && k > end && !holidayOn(k)).map(k => keyWi(k, wiAny));
  after.forEach(count);

  // Smart già decisi in questo mese (fissati a mano o congelati): consumano quota e contano nella loro settimana,
  // così come gli smart del mese precedente (prev).
  const smart = smartWi(days);
  [...prev, ...smart].forEach(count);

  // 3) Scelta degli smart da proporre, con lo schema scelto
  const left = quota - smart.length, free = days.filter(x => x.state === 'auto' && !still(x.d));
  const picked = whole ? [] : mode === 'alterni'
    ? alterna(y, m, days, free, ov, prev, after, left, perWeek, flip)
    : vicinoWeekend(y, free, ov, [...prev, ...smart], left, perWeek);
  picked.forEach(x => { x.state = 'smart-auto'; count(x.wi); });

  // 4) Segnala gli smart in settimane oltre il massimo: over = quanti sono in quella settimana, 0 se va bene
  //    (può succedere con smart fissati a mano). Una settimana senza più smart da fare, perché sono tutti in giorni congelati,
  //    tiene il massimo di allora (fz.w): abbassarlo adesso non la fa diventare rossa.
  const open = new Set(days.filter(x => isSmart(x) && !still(x.d)).map(x => week(x.wi)));
  days.forEach(x => {
    const c = isSmart(x) ? perWeek[week(x.wi)] : 0, max = open.has(week(x.wi)) ? WEEK_MAX : fz?.w ?? WEEK_MAX;
    x.over = c > max ? c : 0;
  });
  return days;
}

// ---------- Giorni congelati ----------
// I giorni di days (da planMonth) in un certo stato, come numeri
const daysIn = (days, state) => days.filter(x => x.state === state).map(x => x.d);
// Il congelato fz riguarda un mese finito (true) o solo i primi giorni di quello in corso (false)?
export const isWhole = fz => !!fz && 'q' in fz;
// Il massimo a settimana da conservare in una fotografia: il più alto usato in quel mese (old = la fotografia di prima)
const weekMaxOf = old => Math.max(WEEK_MAX, old?.w ?? 0);
// Fotografia di un mese già pianificato, da conservare quando il mese è finito:
//   q = quota e w = massimo a settimana di allora, s = giorni proposti, h = festivi.
//   old = i giorni congelati mentre il mese era in corso: le loro regole fisse (t, f, o) servono ancora
export function freeze(days, q, old) {
  const { t, f, o } = old ?? {};
  return { ...(t && { t, f, o }), q, w: weekMaxOf(old), s: daysIn(days, 'smart-auto'), h: daysIn(days, 'holiday') };
}
// Fotografia dei giorni del mese in corso fino al t compreso, da conservare prima di una modifica:
//   w, s e h come sopra, f = smart e o = ufficio per un giorno fisso (non scelti a mano in ov): così una regola
//   accesa o tolta a metà mese non cambia i giorni passati. old = la fotografia di prima: un giorno poi corretto a mano
//   resta in s, e con "automatico" torna com'era
export function freezeDays(days, t, ov, old) {
  const past = days.filter(x => x.d <= t), byHand = past.filter(x => ov[x.key]).map(x => x.d), auto = daysIn(past, 'smart-auto');
  const rule = state => daysIn(past, state).filter(d => !byHand.includes(d));
  return { t, w: weekMaxOf(old), s: [...auto, ...(old?.s ?? []).filter(d => byHand.includes(d) && !auto.includes(d))],
    h: daysIn(past, 'holiday'), f: rule('smart'), o: rule('office') };
}

// ============================================================
// SCHEMA WEEKEND: smart attaccati a weekend, festivi, ferie e altri smart
// ============================================================
// Scelta "golosa" (greedy): finché resta quota, sceglie UN giorno alla volta, il migliore tra i giorni liberi,
// poi ricomincia con la situazione aggiornata. Limite noto: O(n²) su ~22 giorni, irrilevante.
// Parametri: free = giorni ancora liberi, ov, prev (numeri feriali degli smart già decisi: mese prima e questo), left = smart da proporre,
// perWeek[settimana] = smart già contati (non viene modificato: i nuovi li conta planMonth).
// Restituisce i giorni di free da segnare come smart proposti.
function vicinoWeekend(y, free, ov, prev, left, perWeek) {
  const cand = [...free];
  const inWeek = { ...perWeek }, out = [];
  // away = numeri feriali dei giorni già lontani dall'ufficio: smart e ferie fissati (di qualunque mese),
  // festivi di quest'anno e del prossimo (es. 1° gennaio per il 31 dicembre), smart già decisi (prev).
  // Il weekend non serve: basta sapere se il giorno è lunedì o venerdì.
  const away = new Set([...prev,
    ...Object.keys(ov).filter(k => ov[k] === 'smart' || ov[k] === 'ferie').map(k => keyWi(k)),
    ...[...holidays(y).keys(), ...holidays(y + 1).keys()].map(k => keyWi(k))]);
  for (; left > 0; left--) {
    let best = -1, bestScore = null;
    cand.forEach((x, i) => {
      // Scarta i giorni la cui settimana ha già raggiunto il massimo
      if ((inWeek[week(x.wi)] || 0) >= WEEK_MAX) return;
      const dow = dowOf(x.wi);
      // touches = il giorno tocca un giorno fuori ufficio: lun/ven toccano il weekend,
      // gli altri il giorno feriale prima o dopo (nella stessa settimana)
      const touches = dow === 0 || dow === 4 || away.has(x.wi - 1) || away.has(x.wi + 1);
      // Punteggio, in ordine di importanza:
      //   1° allunga un blocco fuori ufficio (weekend, festivo, ferie o smart)
      //   2° più vicino al weekend (lun/ven, poi mar/gio, poi mer)
      //   3° settimana con meno smart (così ogni weekend del mese si allunga)
      const score = [touches ? 1 : 0, -Math.min(dow, 4 - dow), -(inWeek[week(x.wi)] || 0)];
      // Tiene il candidato con punteggio più alto; a parità vince il primo (giorno più presto)
      if (!bestScore || better(score, bestScore)) { best = i; bestScore = score; }
    });
    // Nessun candidato valido (giorni finiti o tutte le settimane piene): quota non raggiungibile
    if (best < 0) break;
    // Toglie il vincitore dai candidati e lo segna come scelto
    const [x] = cand.splice(best, 1);
    out.push(x); away.add(x.wi);
    inWeek[week(x.wi)] = (inWeek[week(x.wi)] || 0) + 1;
  }
  return out;
}
// Confronta due punteggi elemento per elemento: vince il primo valore diverso più alto
const better = (a, b) => { for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] > b[i]; return false; };

// ============================================================
// SCHEMA ALTERNI: smart e ufficio a giorni alterni
// ============================================================
// Invece di scegliere un giorno alla volta, prova (in modo furbo) tutte le combinazioni del mese
// e tiene quella con il punteggio migliore. Il punteggio, in ordine di importanza:
//   1° più smart possibile, fino alla quota (senza superare WEEK_MAX in nessuna settimana)
//   2° meno smart attaccati tra loro (due giorni lavorativi di fila; ven → lun conta come di fila)
//   3° meno giorni di ufficio di fila: il primo giorno di una serie costa 1, il secondo 8, il terzo 64, il quarto 512…
//      (fino a 8⁵): così una serie da 3 (73) costa più di molte serie da 2 (9 l'una), e i buchi si distribuiscono nel mese
//   4° più giorni dello schema lun-mer-ven / mar-gio (numero feriale pari, o dispari con flip)
// Festivi e ferie interrompono sia le serie di ufficio sia gli smart di fila.
//
// Come lo fa (programmazione dinamica): scorre i giorni del mese in ordine, e per ogni giorno ricorda
// solo le situazioni che contano per il futuro, cioè
//   quanti smart fatti finora · quanti proposti in questa settimana · da quanti giorni si è in ufficio · ieri era smart?
// Per ognuna tiene solo la strada migliore per arrivarci. Sono poche migliaia di situazioni, non i milioni di combinazioni.
//
// Parametri: days (da planMonth), free = quelli ancora liberi, ov, prev/after (numeri feriali degli smart del mese prima e di quelli fissati
// dopo), left = smart da proporre, base[settimana] = smart già contati (prev, after e fissati di questo mese).
// Restituisce i giorni di days da segnare come smart proposti.
function alterna(y, m, days, free, ov, prev, after, left, base, flip) {
  // Pesi del punteggio: ogni criterio vale più del massimo possibile di tutti quelli dopo
  const W_SMART = 1e9, W_FILA = 1e7, W_SCHEMA = 0.01;

  // Situazione di partenza: com'era la fine del mese prima? Torna indietro giorno per giorno:
  // smart (in prev) → ieri era smart; festivo o ferie → serie interrotta; altrimenti un giorno di ufficio in più.
  // Se prev è vuoto non sappiamo niente (es. dicembre dell'anno prima): si parte da zero.
  let run0 = 0, last0 = 0;
  if (prev.length) {
    for (let d = 0; d > -10; d--) {
      const k = keyAt(Date.UTC(y, m, d)), wi = keyWi(k);
      // Uno smart (nel weekend solo se segnato a mano) chiude la serie; "ieri era smart" solo se è proprio il giorno lavorativo prima (run0 ancora 0)
      if (wi === null ? ov[k] === 'smart' : prev.includes(wi)) { last0 = run0 ? 0 : 1; break; }
      if (wi === null) continue;
      if (ov[k] === 'ferie' || holidayOn(k)) break;
      run0++;
    }
  }
  // Il primo giorno lavorativo del mese dopo è uno smart fissato? Allora uno smart l'ultimo giorno sarebbe "di fila"
  const lastWi = Math.max(...days.filter(x => wIndex(y, m, x.d) !== null).map(x => x.wi));
  const nextSmart = after.includes(lastWi + 1);

  // Una situazione è un numero intero (chiave della Map): used·1000 + wc·100 + run·2 + last
  //   used = smart proposti finora, wc = proposti nella settimana in corso, run = giorni di ufficio di fila (max 49),
  //   last = 1 se il giorno lavorativo prima era smart
  const key = (used, wc, run, last) => used * 1000 + wc * 100 + Math.min(run, 49) * 2 + last;
  // steps[i] = Map situazione → { s: punteggio, from: situazione di prima, pick: smart proposto qui? }
  let cur = new Map([[key(0, 0, run0, last0), { s: 0 }]]);
  const steps = [], picks = [];
  let wk = null; // settimana del giorno precedente
  days.forEach(x => {
    // Giorni che non contano: weekend non segnati, e ufficio o ferie segnati nel weekend (lavoro extra)
    if (x.state === 'weekend' || (wIndex(y, m, x.d) === null && x.state !== 'smart')) return;
    const newWeek = week(x.wi) !== wk;
    wk = week(x.wi);
    const next = new Map();
    // Aggiunge una situazione a next, se è nuova o migliore di quella già trovata
    const put = (k, s, from, pick) => { const o = next.get(k); if (!o || s > o.s) next.set(k, { s, from, pick }); };
    for (const [k, o] of cur) {
      const used = Math.floor(k / 1000), wc = newWeek ? 0 : Math.floor(k / 100) % 10, run = Math.floor(k % 100 / 2), last = k % 2;
      if (isSmart(x)) put(key(used, wc, 0, 1), o.s - (last ? W_FILA : 0), k, false);
      else if (x.state === 'holiday' || x.state === 'ferie') put(key(used, wc, 0, 0), o.s, k, false);
      else {
        // Ufficio (fissato o lasciato libero): la serie si allunga di un giorno, che costa 8^run
        put(key(used, wc, run + 1, 0), o.s - 8 ** Math.min(run, 5), k, false);
        // Smart proposto: solo su un giorno libero, se resta quota e la settimana non è piena
        if (free.includes(x) && used < left && (base[wk] || 0) + wc < WEEK_MAX)
          put(key(used + 1, wc + 1, 0, 1), o.s + W_SMART - (last ? W_FILA : 0) + ((x.wi % 2 === 0) !== flip ? W_SCHEMA : 0), k, true);
      }
    }
    steps.push(next); picks.push(x); cur = next;
  });

  // Situazione finale migliore (con la penalità se l'ultimo smart tocca quello fissato del mese dopo)
  let bestK = null, bestS = -Infinity;
  for (const [k, o] of cur) {
    const s = o.s - (k % 2 && nextSmart ? W_FILA : 0);
    if (s > bestS) { bestS = s; bestK = k; }
  }
  // Ripercorre la strada all'indietro e raccoglie i giorni scelti come smart
  const out = [];
  for (let i = steps.length - 1; i >= 0; i--) {
    const o = steps[i].get(bestK);
    if (o.pick) out.push(picks[i]);
    bestK = o.from;
  }
  return out;
}

// Giorni lavorativi (non weekend, non festivi) tra due date "AAAA-MM-GG", estremi compresi: quelli da segnare come ferie
// (js/ferie.js) e quelli di un mese (Store.share). Date al contrario vengono scambiate;
// al massimo un anno, per non bloccare la pagina con date assurde.
export function workdays(from, to = from) {
  if (to < from) [from, to] = [to, from];
  const out = [], start = Date.parse(from);
  for (let i = 0; i <= 366; i++) {
    const k = keyAt(start + i * DAY_MS);
    if (k > to) break;
    if (keyWi(k) !== null && !holidayOn(k)) out.push(k);
  }
  return out;
}
// Giorni fissi ogni settimana, mese per mese (1 = lunedì … 5 = venerdì):
//   wd = sempre in ufficio, ws = sempre in smart, es. { "2026-10": [5] } = ogni venerdì di ottobre 2026
// Restituisce una copia di ov con "office" o "smart" su ognuno di quei giorni, per l'anno y, quello prima e quello dopo
// (Store.months parte dall'anno prima e può arrivare ai primi mesi di quello dopo). Le scelte del singolo giorno in ov vincono.
// Per planMonth uno smart fisso è uguale a uno smart segnato a mano: conta nella quota e nella settimana.
export function withWeekly(ov, wd, y, ws = {}) {
  if (!Object.keys(wd).length && !Object.keys(ws).length) return ov;
  const out = {};
  for (let t = Date.UTC(y - 1, 0, 1); t <= Date.UTC(y + 1, 11, 31); t += DAY_MS) {
    const k = keyAt(t), g = dayOf(k), mk = k.slice(0, 7);
    if (wd[mk]?.includes(g)) out[k] = 'office';
    else if (ws[mk]?.includes(g)) out[k] = 'smart';
  }
  return Object.assign(out, ov);
}
// Il giorno x è uno smart, fissato o proposto? Va bene qualunque oggetto con uno state, anche il dataset di un pulsante
export const isSmart = x => x.state.startsWith('smart');
// Dalla lista dei giorni estrae i numeri feriali degli smart (fissati + proposti)
export const smartWi = days => days.filter(isSmart).map(x => x.wi);

// ============================================================
// COSA SI SPOSTA CON UNA MODIFICA, per l'avviso in basso (vedi renderChange in calendar.js)
// ============================================================
// Confronta il piano di prima (was) con quello di adesso (now): due Map "AAAA-MM-GG" → stato, in ordine di data.
// Contano solo i giorni presenti in tutti e due (i mesi appena aperti non c'erano) dove uno smart è arrivato o se n'è andato.
//   n       quanti smart hanno cambiato giorno: uno solo aggiunto o tolto (−/+ sulla quota) non si è spostato
//   to      giorni in cui è arrivato uno smart proposto
//   from    giorni da cui se n'è andato, tornati in ufficio
//   months  il primo e l'ultimo mese che cambiano ("AAAA-MM"), undefined se non cambia niente
export function moves(was, now) {
  const smart = state => isSmart({ state }), changed = [...now].filter(([k, s]) => was.has(k) && smart(s) !== smart(was.get(k)));
  const came = changed.filter(([, s]) => smart(s)).length, days = state => changed.filter(([, s]) => s === state).map(([k]) => k);
  return { n: Math.min(came, changed.length - came), to: days('smart-auto'), from: days('auto'),
    months: [changed[0], changed.at(-1)].map(x => x?.[0].slice(0, 7)) };
}
