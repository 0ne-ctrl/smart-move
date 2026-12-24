// ============================================================
// DATI DELL'UTENTE: salvataggio nel browser, pulizia dei dati letti, modifiche al piano e undo.
// Niente pagina (DOM): lo usano i moduli dell'interfaccia e lo controlla anche test.js.
// ============================================================
import { QUOTA, WEEK_MAX, setLimits, COUNTRY, setCountry, pad, inPattern, cleanOv, planMonth, smartWi, withWeekly, freeze } from './plan.js';
import { COUNTRIES } from './holidays.js';

// ============================================================
// PREFERENZE NEL BROWSER (localStorage)
// ============================================================
// Nome con cui i dati vengono salvati nel browser. Le preferenze che non fanno parte del piano
// (lingua, tema, suoni, legenda, tutorial visto, testi .ics) stanno accanto: "smartmove.v1.lang" ecc.
export const KEY = 'smartmove.v1';
const keyOf = name => name ? `${KEY}.${name}` : KEY;
// try/catch in un posto solo: in navigazione privata, o con i dati del sito bloccati, localStorage può dare errore.
// La pagina funziona lo stesso: get restituisce null, set restituisce false.
//   prefs.get('lang')   prefs.set('lang', 'en')   prefs.del('tutorial', 'ics')   (nome vuoto = i dati del piano)
export const prefs = {
  get(name) { try { return localStorage.getItem(keyOf(name)); } catch { return null; } },
  set(name, value) { try { localStorage.setItem(keyOf(name), value); return true; } catch { return false; } },
  del(...names) { try { names.forEach(n => localStorage.removeItem(keyOf(n))); } catch {} },
};

// ============================================================
// PICCOLE UTILITÀ
// ============================================================
// Riporta un numero intero dentro [lo, hi]; se non è un numero valido usa il predefinito.
// Serve per i valori scritti dall'utente e per quelli letti dal browser o da un file (potrebbero essere sporchi).
const clampInt = (v, lo, hi, def) => Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v))) : def;
// Chiave di un mese, "AAAA-MM" (mese da 0, come in tutto il codice): (2026, 9) → "2026-10"
export const mKey = (y, m) => `${y}-${pad(m + 1)}`;
// Giorno della settimana di una chiave "AAAA-MM-GG": "2026-10-13" → 2 (martedì; 0 = domenica)
export const dayOf = key => new Date(key).getUTCDay();
// Elenco di giorni della settimana validi per le regole fisse (1 = lunedì … 5 = venerdì), senza doppioni
const weekdays = a => Array.isArray(a) ? [...new Set(a.filter(n => [1, 2, 3, 4, 5].includes(n)))] : [];
// Mesi finiti letti dal browser o da un file: solo chiavi "20AA-MM" con numeri validi (vedi freeze in plan.js)
const ints = (a, hi) => Array.isArray(a) ? a.filter(n => Number.isInteger(n) && n >= 1 && n <= hi) : [];
const cleanFz = o => Object.fromEntries(Object.entries(isObject(o) ? o : {})
  .filter(([k, v]) => /^20\d\d-(0[1-9]|1[0-2])$/.test(k) && isObject(v) && Array.isArray(v.s))
  .map(([k, v]) => [k, { q: clampInt(v.q, 0, 23, QUOTA), w: clampInt(v.w, 1, 5, WEEK_MAX), s: ints(v.s, 31), h: ints(v.h, 31) }]));
const isObject = o => !!o && typeof o === 'object' && !Array.isArray(o);
// Legge una regola fissa salvata o importata (wd o ws). skip = l'altra regola: un giorno già lì viene scartato.
// Dati di prima delle regole per mese: un elenco valido tutto l'anno ([2]) diventa la stessa regola
// su ogni mese dell'anno in corso, così il calendario di quest'anno resta com'era (old = true: va salvata subito,
// altrimenti riaperta l'anno dopo si sposterebbe sul nuovo anno).
// Altrimenti restano solo chiavi "AAAA-MM" con almeno un giorno valido (il file importato potrebbe essere sporco).
function rules(v, skip = {}) {
  const out = {}, add = (k, days) => { const ok = weekdays(days).filter(n => !skip[k]?.includes(n)); if (ok.length) out[k] = ok; };
  if (Array.isArray(v)) for (let m = 0; m < 12; m++) add(mKey(new Date().getFullYear(), m), v);
  else if (isObject(v)) for (const [k, days] of Object.entries(v)) if (/^\d{4}-\d\d$/.test(k)) add(k, days);
  return { out, old: Array.isArray(v) };
}

// ============================================================
// IL PIANO DELL'UTENTE
// ============================================================
// Tutto ciò che l'utente ha scelto e che va salvato, esportato e annullato:
//   ov    scelte del singolo giorno { "AAAA-MM-GG": "smart" | "office" | "ferie" | "auto" }
//   flip  schema alterni: scambia le settimane lun-mer-ven con quelle mar-gio (vedi inPattern in plan.js)
//   mode  schema: 'alterni' (predefinito) o 'weekend' (vedi planMonth in plan.js)
//   mq    quota ridotta di singoli mesi { "AAAA-MM": numero }; i mesi assenti usano QUOTA
//   wd    giorni della settimana sempre in ufficio, mese per mese: { "AAAA-MM": [2] } = ogni martedì di quel mese
//   ws    giorni della settimana sempre in smart, mese per mese: { "AAAA-MM": [5] } = ogni venerdì di quel mese.
//         Valgono solo nel mese in cui li scegli; nello stesso mese un giorno sta in una sola delle due regole.
//   fz    mesi finiti, congelati com'erano: { "AAAA-MM": { q, w, s, h } } (vedi freeze in plan.js). Cambiare schema, limiti o paese
//         non li tocca più; restano modificabili i singoli giorni.
// I limiti (QUOTA, WEEK_MAX) e il paese (COUNTRY) vivono in plan.js, che li usa nei calcoli; qui si salvano insieme al resto.
//
// Ogni modifica passa da un metodo che finisce con save(): così si salva e si può annullare da sola.
export class Store {
  constructor(storage = prefs) {
    this.storage = storage;     // dove salvare: prefs nella pagina, un oggetto finto nei test
    this.onSaveFail = () => {}; // chiamata (una volta sola) se il browser non salva: la pagina avvisa l'utente
    this.ov = {}; this.flip = false; this.mode = 'alterni'; this.mq = {}; this.wd = {}; this.ws = {}; this.fz = {};
    // Undo: ogni save() che cambia qualcosa mette lo stato di prima (come testo JSON) in questa pila, al massimo 50.
    // last = testo dell'ultimo salvataggio. La pila sta solo in memoria: ricaricando la pagina riparte vuota.
    this.undos = []; this.last = undefined; this.saveWarned = false;
    this.raw = null; // testo che risulta salvato nel browser: se è un altro, l'ha scritto un'altra scheda (vedi sync)
  }

  // ---------- Caricamento ----------
  // saved = oggetto letto dal browser o da un file importato: ogni valore viene controllato prima di usarlo,
  // perché parte dei dati finisce nell'HTML della pagina. country = paese da usare se i dati non ne hanno uno
  // valido e sono nuovi (i dati salvati prima della versione internazionale, senza paese, restano in Italia).
  load(saved, country = 'IT') {
    saved = isObject(saved) ? saved : {};
    this.ov = cleanOv(saved.ov);
    this.flip = !!saved.flip;
    this.mode = saved.mode === 'weekend' ? 'weekend' : 'alterni';
    // Quote dei mesi: solo chiavi "AAAA-MM" con un numero; i valori fuori dai limiti li sistema qOf
    this.mq = isObject(saved.mq)
      ? Object.fromEntries(Object.entries(saved.mq).filter(([k, v]) => /^\d{4}-\d\d$/.test(k) && Number.isFinite(v))) : {};
    // Giorni fissi: un giorno in entrambe le regole dello stesso mese resta solo in ufficio
    const wd = rules(saved.wd), ws = rules(saved.ws, wd.out);
    this.wd = wd.out; this.ws = ws.out;
    const migrated = wd.old || ws.old;
    // Limiti scelti nell'onboarding (se mancano restano i predefiniti) e paese delle festività
    setLimits(clampInt(saved.quota, 1, 23, QUOTA), clampInt(saved.weekMax, 1, 5, WEEK_MAX));
    setCountry(saved.country === 'none' || Object.hasOwn(COUNTRIES, saved.country) ? saved.country : saved.ov ? 'IT' : country);
    this.fz = cleanFz(saved.fz);
    this.last = JSON.stringify(this.data()); // stato di partenza per l'undo
    if (migrated) this.write(this.last);
  }
  // Rilegge i dati se li ha cambiati un'altra scheda (o l'app installata): altrimenti il prossimo salvataggio di questa
  // cancellerebbe quelle modifiche. Restituisce true se è cambiato qualcosa. L'undo riparte vuoto, perché i suoi stati
  // di prima non contengono le modifiche dell'altra scheda.
  sync() {
    const raw = this.storage.get('');
    if (!raw || raw === this.raw) return false;
    this.raw = raw;
    let d; try { d = JSON.parse(raw); } catch { return false; }
    this.load(d); this.undos = [];
    return true;
  }

  // ---------- Salvataggio e undo ----------
  // Tutto lo stato da salvare: lo stesso oggetto va nel browser e nel file di Esporta.
  // L'ordine delle chiavi conta: l'undo confronta i testi JSON.
  data() {
    const { ov, flip, mode, mq, wd, ws, fz } = this;
    return { ov, flip, mode, quota: QUOTA, weekMax: WEEK_MAX, mq, wd, ws, country: COUNTRY, fz };
  }
  // Scrive il testo nel browser; false se non ci riesce
  write(text) { const ok = this.storage.set('', text); if (ok) this.raw = text; return ok; }
  save() {
    const now = JSON.stringify(this.data());
    if (now !== this.last) { this.undos.push(this.last); if (this.undos.length > 50) this.undos.shift(); this.last = now; }
    // Se il salvataggio fallisce lo dice una volta sola: altrimenti le modifiche sparirebbero in silenzio al ricaricamento
    if (!this.write(now) && !this.saveWarned) { this.saveWarned = true; this.onSaveFail(); }
  }
  get canUndo() { return this.undos.length > 0; }
  // Rimette lo stato prima dell'ultima modifica. Lo snapshot viene da data(), quindi non serve ricontrollarlo;
  // save() trova lo stesso testo di last e non impila niente. I mesi congelati nel frattempo (app aperta a cavallo di un mese) restano.
  undo() {
    if (!this.canUndo) return false;
    const s = this.undos.pop(), d = JSON.parse(s);
    ({ ov: this.ov, flip: this.flip, mode: this.mode, mq: this.mq, wd: this.wd, ws: this.ws } = d);
    setLimits(d.quota, d.weekMax); setCountry(d.country);
    this.fz = { ...this.fz, ...d.fz };
    this.last = JSON.stringify(this.data()); this.save();
    return true;
  }

  // ---------- Piano ----------
  // I mesi dell'anno y pianificati in fila, ognuno con gli smart di quello prima: [{ y, m, k: "AAAA-MM", days, q, w, frozen }].
  // n = quanti mesi da gennaio (più di 12 = anche i primi dell'anno dopo). Si parte dal gennaio dell'anno prima, così
  // gennaio tiene conto di un dicembre vero e un mese viene uguale da qualunque anno lo guardi.
  months(y, n = 12) {
    const ovAll = withWeekly(this.ov, this.wd, y, this.ws), out = [];
    let prev = [];
    for (let i = -12; i < n; i++) {
      const yy = y + Math.floor(i / 12), m = ((i % 12) + 12) % 12, k = mKey(yy, m), fz = this.fz[k];
      const q = fz ? fz.q : this.qOf(yy, m), days = planMonth(yy, m, ovAll, this.flip, prev, q, this.mode, fz);
      prev = smartWi(days);
      if (i >= 0) out.push({ y: yy, m, k, days, q, w: fz ? fz.w : WEEK_MAX, frozen: !!fz });
    }
    return out;
  }
  // Congela i mesi finiti prima del mese cur ("AAAA-MM") che non lo sono ancora: dal primo dopo l'ultimo congelato,
  // o da gennaio la prima volta. Non è una modifica dell'utente, quindi si salva ma non si annulla.
  freezePast(cur) {
    // Un mese non ancora finito non può essere congelato (orologio sbagliato, file importato)
    const early = Object.keys(this.fz).filter(k => k >= cur);
    early.forEach(k => delete this.fz[k]);
    const back = k => { const [y, m] = k.split('-').map(Number); return m === 1 ? mKey(y - 1, 11) : mKey(y, m - 2); };
    const end = back(cur), done = Object.keys(this.fz).sort().at(-1) ?? '';
    if (done < end) for (let y = +(done || end).slice(0, 4); y <= +end.slice(0, 4); y++)
      for (const x of this.months(y)) if (x.k > done && x.k <= end) this.fz[x.k] = freeze(x.days, x.q);
    if (done >= end && !early.length) return;
    this.last = JSON.stringify(this.data()); this.write(this.last);
  }

  // ---------- Letture ----------
  // Smart da fare nel mese: la quota ridotta, se c'è, sempre tra 0 e QUOTA
  qOf(y, m) { return clampInt(this.mq[mKey(y, m)], 0, QUOTA, QUOTA); }
  // La regola fissa ("smart" o "office") vale per il giorno della settimana di key, nel suo mese?
  // toDec = in tutti i mesi da quello di key a dicembre?
  weeklyOn(key, kind, toDec = false) {
    return this.ruleMonths(key, toDec).every(mk => this.rule(kind)[mk]?.includes(dayOf(key)));
  }
  // I mesi a cui si applica una regola fissa: solo quello di key, o fino a dicembre dello stesso anno
  ruleMonths(key, toDec) {
    const first = key.slice(0, 7);
    if (!toDec) return [first];
    return [...Array(12).keys()].map(m => mKey(+key.slice(0, 4), m)).filter(mk => mk >= first);
  }
  // Schema alterni: la settimana del lunedì monday (numero feriale) è lun-mer-ven?
  isMwf(monday) { return inPattern(monday, this.flip); }
  rule(kind) { return kind === 'smart' ? this.ws : this.wd; }

  // L'utente ha cambiato qualcosa nel mese k ("AAAA-MM")? Un giorno, la quota o un giorno fisso: è ciò che toglie "Reset"
  touched(k) { return [this.mq, this.wd, this.ws].some(o => k in o) || Object.keys(this.ov).some(d => d.startsWith(k + '-')); }

  // ---------- Modifiche ----------
  // Scelta dal menu del giorno. "auto" = nessuna scelta manuale, quindi si cancella;
  // ma su un giorno con una regola fissa resta "auto" scritto, come eccezione alla regola.
  setDay(key, state) {
    if (state !== 'auto') this.ov[key] = state;
    else if (this.weeklyOn(key, 'office') || this.weeklyOn(key, 'smart')) this.ov[key] = 'auto';
    else delete this.ov[key];
    this.save();
  }
  // Segna come ferie i giorni dati (un periodo, da js/ferie.js)
  markFerie(keys) { keys.forEach(k => this.ov[k] = 'ferie'); this.save(); }
  // Accende o spegne la regola fissa (kind = "smart" o "office") per il giorno della settimana di key, solo nel suo mese
  // o (toDec) anche nei successivi fino a dicembre: se in qualche mese manca la accende in tutti, se c'è in tutti la spegne.
  // Le due regole si escludono: accenderne una toglie l'altra sullo stesso giorno di quel mese.
  // Le vecchie eccezioni "auto" di quel giorno nel mese non servono più e si cancellano (altrimenti riattivando la regola resterebbero).
  toggleWeekly(key, kind, toDec = false) {
    const d = dayOf(key), wasOn = this.weeklyOn(key, kind, toDec);
    const mine = this.rule(kind), other = this.rule(kind === 'smart' ? 'office' : 'smart');
    // Toglie il giorno dalla regola r nel mese mk (mese senza più giorni fissi: via anche la voce)
    const drop = (r, mk) => {
      r[mk] = (r[mk] || []).filter(x => x !== d);
      if (!r[mk].length) delete r[mk];
    };
    for (const mk of this.ruleMonths(key, toDec)) {
      drop(mine, mk); // prima si toglie: se c'era già, non si raddoppia
      if (!wasOn) { mine[mk] = [...(mine[mk] || []), d]; drop(other, mk); }
      Object.keys(this.ov).forEach(k => this.ov[k] === 'auto' && dayOf(k) === d && k.startsWith(mk) && delete this.ov[k]);
    }
    this.save();
  }
  // − / + sul mese: quanti smart fare in quel mese, tra 0 e la quota normale. Tornati alla quota normale la voce si cancella.
  stepMonthQuota(y, m, delta) {
    const k = mKey(y, m), q = clampInt(this.qOf(y, m) + delta, 0, QUOTA, QUOTA);
    if (q === QUOTA) delete this.mq[k]; else this.mq[k] = q;
    this.save();
  }
  // "Reset" del mese: cancella le scelte del singolo giorno, la quota ridotta e i giorni fissi (valgono solo lì).
  // Un mese finito viene ripianificato con le regole di adesso, e congelato di nuovo.
  resetMonth(y, m) {
    const k = mKey(y, m);
    Object.keys(this.ov).forEach(d => d.startsWith(k + '-') && delete this.ov[d]);
    delete this.mq[k]; delete this.ws[k]; delete this.wd[k];
    if (this.fz[k]) { delete this.fz[k]; this.fz[k] = freeze(this.months(y)[m].days, this.qOf(y, m)); }
    this.save();
  }
  // − / + dei limiti (impostazioni e onboarding): what = 'quota' (smart al mese) o 'week' (massimo a settimana).
  // Le quote ridotte dei singoli mesi restano salvate: qOf le tiene sotto la nuova quota.
  stepLimit(what, delta) {
    if (what === 'quota') setLimits(clampInt(QUOTA + delta, 1, 23, QUOTA), WEEK_MAX);
    else setLimits(QUOTA, clampInt(WEEK_MAX + delta, 1, 5, WEEK_MAX));
    this.save();
  }
  // Schema alterni: la settimana del lunedì monday (numero feriale) diventa lun-mer-ven (mwf = true) o mar-gio; le altre si alternano
  setAltWeek(monday, mwf) { this.flip = inPattern(monday, false) !== mwf; this.save(); }
  setMode(mode) { this.mode = mode; this.save(); }
  setCountry(c) { setCountry(c); this.save(); }
}

// L'unico Store della pagina (test.js ne crea di suoi, con uno storage finto)
export const store = new Store();
