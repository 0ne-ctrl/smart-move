// ============================================================
// DATI DELL'UTENTE: salvataggio nel browser, pulizia dei dati letti, modifiche al piano e undo.
// Niente pagina (DOM): lo usano i moduli dell'interfaccia e lo controlla anche test.js.
// ============================================================
import { dayOf, isKey, mKey, pad } from './dates.js';
import { QUOTA, WEEK_MAX, setLimits, COUNTRY, setCountry, planMonth, smartWi, withWeekly, freeze, freezeDays, isWhole, workdays } from './plan.js';
import { COUNTRIES } from './holidays.js';

// ============================================================
// PREFERENZE NEL BROWSER (localStorage)
// ============================================================
// Nome con cui i dati vengono salvati nel browser. Le preferenze che non fanno parte del piano
// (lingua, tema, suoni, vibrazione, tutorial visto, testi .ics) stanno accanto: "smartmove.v1.lang" ecc.
export const KEY = 'smartmove.v1';
const keyOf = name => name ? `${KEY}.${name}` : KEY;
// try/catch in un posto solo: in navigazione privata, o con i dati del sito bloccati, localStorage può dare errore.
// La pagina funziona lo stesso: get restituisce null, set restituisce false.
//   prefs.get('lang')   prefs.set('lang', 'en')   prefs.del('tutorial', 'ics')   (nome vuoto = i dati del piano)
export const prefs = {
  get(name) { try { return localStorage.getItem(keyOf(name)); } catch { return null; } },
  set(name, value) { try { localStorage.setItem(keyOf(name), value); return true; } catch { return false; } },
  del(...names) { try { names.forEach(n => localStorage.removeItem(keyOf(n))); } catch {} },
  // Chiede al browser di non cancellare i dati quando gli manca lo spazio, una volta per visita: Chrome e Safari decidono da soli,
  // Firefox chiede il permesso. Non durante l'onboarding: lì il piano è ancora una prova
  keep() {
    if (keepAsked || !prefs.get('tutorial')) return;
    keepAsked = true;
    navigator.storage?.persist?.().catch(() => {});
  },
};
let keepAsked = false;

// ============================================================
// CONTROLLO DEI DATI LETTI (dal browser o da un file importato, che potrebbero essere sporchi)
// ============================================================
// Legge un testo JSON; null se è rovinato
export const parse = text => { try { return JSON.parse(text); } catch { return null; } };
// È un oggetto { … }? (non un elenco, né null)
const isObject = o => !!o && typeof o === 'object' && !Array.isArray(o);
// Il testo è la chiave di un mese, "AAAA-MM"?
const isMonth = k => /^\d{4}-\d\d$/.test(k);
// Tiene solo le voci [chiave, valore] che superano il controllo ok; se o non è un oggetto, non ne resta nessuna
const only = (o, ok) => Object.fromEntries(Object.entries(isObject(o) ? o : {}).filter(([k, v]) => ok(k, v)));
// Riporta un numero intero dentro [lo, hi]; se non è un numero valido usa il predefinito. Serve anche ai − / + dell'utente
const clampInt = (v, lo, hi, def) => Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v))) : def;
// Scelte dei singoli giorni: solo chiavi "AAAA-MM-GG" con uno stato valido, perché lo stato finisce nell'HTML (classe e data-state)
const cleanOv = o => only(o, (k, v) => isKey(k) && ['smart', 'office', 'ferie', 'auto'].includes(v));
// Elenco di giorni della settimana validi per le regole fisse (1 = lunedì … 5 = venerdì), senza doppioni
const weekdays = a => Array.isArray(a) ? [...new Set(a.filter(n => [1, 2, 3, 4, 5].includes(n)))] : [];
// Mesi finiti e giorni congelati: solo chiavi "20AA-MM" con numeri validi (monthDays = giorni del mese)
// (vedi freeze e freezeDays in plan.js: q c'è solo nei mesi finiti; t, f e o solo se il mese è stato modificato mentre era in corso)
const monthDays = a => Array.isArray(a) ? a.filter(n => Number.isInteger(n) && n >= 1 && n <= 31) : [];
function cleanFz(o) {
  const out = only(o, (k, v) => /^20\d\d-(0[1-9]|1[0-2])$/.test(k) && isObject(v) && Array.isArray(v.s));
  for (const [k, v] of Object.entries(out)) {
    const t = clampInt(v.t, 0, 31, 0);
    out[k] = { ...(t && { t, f: monthDays(v.f), o: monthDays(v.o) }), ...((isWhole(v) || !t) && { q: clampInt(v.q, 0, 23, QUOTA) }),
      w: clampInt(v.w, 1, 5, WEEK_MAX), s: monthDays(v.s), h: monthDays(v.h) };
  }
  return out;
}
// Legge una regola fissa salvata o importata (wd o ws). skip = l'altra regola: un giorno già lì viene scartato.
// Dati di prima delle regole per mese: un elenco valido tutto l'anno ([2]) diventa la stessa regola
// su ogni mese dell'anno in corso, così il calendario di quest'anno resta com'era (old = true: va salvata subito,
// altrimenti riaperta l'anno dopo si sposterebbe sul nuovo anno).
// Altrimenti restano solo chiavi "AAAA-MM" con almeno un giorno valido (il file importato potrebbe essere sporco).
function rules(v, skip = {}) {
  const out = {}, add = (k, a) => { const ok = weekdays(a).filter(n => !skip[k]?.includes(n)); if (ok.length) out[k] = ok; };
  if (Array.isArray(v)) for (let m = 0; m < 12; m++) add(mKey(new Date().getFullYear(), m), v);
  else for (const [k, a] of Object.entries(only(v, isMonth))) add(k, a);
  return { out, old: Array.isArray(v) };
}
// Cosa c'è in un file esportato da Smart Move (vedi Store.data): quanti giorni di ferie e quanti fissati a mano, smart o ufficio.
// null se è un altro file .json, che al posto dei dati lascerebbe il vuoto. ov c'è in tutte le versioni del formato
export function contents(saved) {
  if (!isObject(saved?.ov)) return null;
  const states = Object.values(cleanOv(saved.ov)), ferie = states.filter(s => s === 'ferie').length;
  return { ferie, fixed: states.filter(s => s !== 'auto').length - ferie };
}

// ============================================================
// IL PIANO DELL'UTENTE
// ============================================================
// Tutto ciò che l'utente ha scelto e che va salvato, esportato e annullato:
//   ov    scelte del singolo giorno { "AAAA-MM-GG": "smart" | "office" | "ferie" | "auto" }
//   mode  schema: 'alterni' (predefinito) o 'weekend' (vedi planMonth in plan.js)
//   mq    quota ridotta di singoli mesi { "AAAA-MM": numero }; i mesi assenti usano QUOTA
//   wd    giorni della settimana sempre in ufficio, mese per mese: { "AAAA-MM": [2] } = ogni martedì di quel mese
//   ws    giorni della settimana sempre in smart, mese per mese: { "AAAA-MM": [5] } = ogni venerdì di quel mese.
//         Valgono solo nel mese in cui li scegli; nello stesso mese un giorno sta in una sola delle due regole.
//   fz    mesi finiti, congelati com'erano: { "AAAA-MM": { q, w, s, h } } (vedi freeze in plan.js). Cambiare schema, limiti o paese
//         non li tocca più; restano modificabili i singoli giorni.
//         Per il mese in corso: { t, w, s, h, f, o }, i giorni già passati (fino al t) com'erano (vedi freezeDays in plan.js e hold più sotto).
//   since il primo giorno di uso, "AAAA-MM-GG": prima non c'è un passato da mostrare (vedi begin). Manca a chi ha cominciato prima del 25/12/2026
// I limiti (QUOTA, WEEK_MAX) e il paese (COUNTRY) vivono in plan.js, che li usa nei calcoli; qui si salvano insieme al resto.
//
// Ogni modifica passa da un metodo che finisce con save(): così si salva e si può annullare da sola.
export class Store {
  constructor(storage = prefs) {
    this.storage = storage;     // dove salvare: prefs nella pagina, un oggetto finto nei test
    this.onSaveFail = () => {}; // chiamata (una volta sola) se il browser non salva: la pagina avvisa l'utente
    this.ov = {}; this.mode = 'alterni'; this.mq = {}; this.wd = {}; this.ws = {}; this.fz = {}; this.since = undefined;
    // Undo: ogni save() che cambia qualcosa mette lo stato di prima (come testo JSON) in questa pila, al massimo 50.
    // last = testo dell'ultimo salvataggio. La pila sta solo in memoria: ricaricando la pagina riparte vuota.
    this.undos = []; this.last = undefined; this.saveWarned = false;
    this.changed = false; // l'ultima modifica ha cambiato davvero qualcosa? Se no (es. lo stato che il giorno aveva già) non c'è niente da annullare
    this.undosBefore = []; // annulla messi da parte mentre le impostazioni sono aperte (vedi startGroup)
    this.flip = false; // settimane invertite nei dati vecchi (vedi dropFlip)
    this.held = null; // giorni passati del mese in corso da tenere fermi alla prossima modifica (vedi hold)
    this.raw = null; // testo che risulta salvato nel browser: se è un altro, l'ha scritto un'altra scheda (vedi sync)
  }

  // ---------- Caricamento ----------
  // saved = oggetto letto dal browser o da un file importato: ogni valore viene controllato prima di usarlo,
  // perché parte dei dati finisce nell'HTML della pagina.
  load(saved) {
    saved = isObject(saved) ? saved : {};
    this.ov = cleanOv(saved.ov);
    this.flip = !!saved.flip;
    this.mode = saved.mode === 'weekend' ? 'weekend' : 'alterni';
    // Quote dei mesi: solo chiavi "AAAA-MM" con un numero; i valori fuori dai limiti li sistema qOf
    this.mq = only(saved.mq, (k, v) => isMonth(k) && Number.isFinite(v));
    // Giorni fissi: un giorno in entrambe le regole dello stesso mese resta solo in ufficio
    const wd = rules(saved.wd), ws = rules(saved.ws, wd.out);
    this.wd = wd.out; this.ws = ws.out;
    const migrated = wd.old || ws.old;
    // Limiti scelti nell'onboarding (se mancano, o non valgono, restano quelli di adesso: all'apertura i predefiniti) e paese delle festività (se manca, Italia)
    setLimits(clampInt(saved.quota, 1, 23, QUOTA), clampInt(saved.weekMax, 1, 5, WEEK_MAX));
    setCountry(saved.country === 'none' || Object.hasOwn(COUNTRIES, saved.country) ? saved.country : 'IT');
    this.fz = cleanFz(saved.fz);
    this.since = isKey(saved.since) ? String(saved.since) : undefined;
    this.held = null;
    this.last = JSON.stringify(this.data()); // stato di partenza per l'undo
    if (migrated) this.write(this.last);
  }
  // Prima lettura, all'apertura della pagina (dati rovinati: si riparte da zero).
  start() {
    this.raw = this.storage.get('');
    this.load(parse(this.raw));
  }
  // Rilegge i dati se li ha cambiati un'altra scheda (o l'app installata): altrimenti il prossimo salvataggio di questa
  // cancellerebbe quelle modifiche. Restituisce true se è cambiato qualcosa. L'undo riparte vuoto, perché i suoi stati
  // di prima non contengono le modifiche dell'altra scheda.
  sync() {
    const raw = this.storage.get('');
    if (!raw || raw === this.raw) return false;
    this.raw = raw;
    const d = parse(raw);
    if (!d) return false;
    this.load(d); this.undos = []; this.undosBefore = [];
    return true;
  }

  // ---------- Salvataggio e undo ----------
  // Tutto lo stato da salvare: lo stesso oggetto va nel browser e nel file di Esporta.
  // L'ordine delle chiavi conta: l'undo confronta i testi JSON.
  data() {
    const { ov, mode, mq, wd, ws, fz, since } = this;
    return { ov, mode, quota: QUOTA, weekMax: WEEK_MAX, mq, wd, ws, country: COUNTRY, fz, since };
  }
  // Scrive il testo nel browser; false se non ci riesce
  write(text) { const ok = this.storage.set('', text); if (ok) this.raw = text; return ok; }
  save() {
    let now = JSON.stringify(this.data());
    this.changed = now !== this.last;
    if (this.changed) {
      this.pushUndo({ text: this.last, day: this.held?.day });
      if (this.held) { this.fz[this.held.k] = this.held.fz; now = JSON.stringify(this.data()); }
      this.last = now;
    }
    // Se il salvataggio fallisce lo dice una volta sola: altrimenti le modifiche sparirebbero in silenzio al ricaricamento
    if (!this.write(now) && !this.saveWarned) { this.saveWarned = true; this.onSaveFail(); }
  }
  // Salva ciò che non è una modifica dell'utente: niente undo
  saveQuietly() { this.last = JSON.stringify(this.data()); this.write(this.last); }
  // Importa: i dati di un file al posto di quelli attuali. Si annulla come una modifica (file = era un'importazione, vedi undo)
  replace(saved) {
    this.pushUndo({ text: this.last, file: true });
    this.load(saved);
    this.save();
  }
  get canUndo() { return this.undos.length > 0; }
  pushUndo(entry) {
    this.undos.push(entry); if (this.undos.length > 50) this.undos.shift();
    this.storage.keep?.(); // da qui in poi c'è qualcosa da perdere
  }
  // Nelle impostazioni un limite si cambia con più tocchi, che alla fine contano come una modifica sola. All'apertura gli annulla di prima
  // si mettono da parte (intanto Ctrl+Z toglie solo i tocchi); alla chiusura tornano, e dei tocchi resta il primo: riporta a com'era
  // all'apertura. keep falso = si è tornati com'era da soli, non resta niente da annullare
  startGroup() { this.undosBefore = this.undos; this.undos = []; }
  endGroup(keep) {
    const group = keep ? this.undos.slice(0, 1) : [];
    this.changed = group.length > 0;
    this.undos = [...this.undosBefore, ...group]; this.undosBefore = [];
  }
  // Rimette lo stato prima dell'ultima modifica. Lo snapshot viene da data(), quindi non serve ricontrollarlo;
  // save() trova lo stesso testo di last e non impila niente. I mesi congelati nel frattempo (app aperta a cavallo di un mese) restano.
  undo() {
    if (!this.canUndo) return false;
    const { text, day, file } = this.undos.pop(), d = JSON.parse(text), { held } = this;
    ({ ov: this.ov, mode: this.mode, mq: this.mq, wd: this.wd, ws: this.ws } = d);
    setLimits(d.quota, d.weekMax); setCountry(d.country);
    if (file) ({ fz: this.fz, since: this.since } = d); // il passato del file non è il tuo: torna tutto quello di prima
    else {
      // Un mese finito e congelato nel frattempo non si riapre: la fotografia di quando era in corso non vale più
      this.fz = { ...this.fz, ...only(d.fz, (k, v) => isWhole(v) || !this.isFrozen(k)) };
      // Giorni passati del mese in corso: nello stesso giorno tornano com'erano; se intanto è cambiato giorno, resta ciò che è già passato
      if (held && day !== held.day) this.fz[held.k] = held.fz;
      else if (held && !d.fz[held.k]) delete this.fz[held.k];
    }
    this.last = JSON.stringify(this.data()); this.save();
    return true;
  }

  // ---------- Piano ----------
  // I mesi dell'anno y pianificati in fila, ognuno con gli smart di quello prima: [{ y, m, k: "AAAA-MM", days, q, w, frozen }].
  // n = quanti mesi da gennaio (più di 12 = anche i primi dell'anno dopo). Si parte dal gennaio dell'anno prima, così
  // gennaio tiene conto di un dicembre vero e un mese viene uguale da qualunque anno lo guardi.
  months(y, n = 12) {
    const ovAll = this.keepRules(withWeekly(this.ov, this.wd, y, this.ws)), out = [];
    let prev = [];
    for (let i = -12; i < n; i++) {
      const yy = y + Math.floor(i / 12), m = ((i % 12) + 12) % 12, k = mKey(yy, m), fz = this.fz[k], frozen = isWhole(fz);
      const q = frozen ? fz.q : this.qOf(yy, m), days = planMonth(yy, m, ovAll, prev, q, this.mode, fz, this.flip);
      prev = smartWi(days);
      if (i >= 0) out.push({ y: yy, m, k, days, q, w: frozen ? fz.w : WEEK_MAX, frozen });
    }
    return out;
  }
  // Nei giorni passati di un mese modificato mentre era in corso valgono i giorni fissi di allora (f = smart, o = ufficio),
  // non le regole di adesso. ovAll = scelte a mano più regole (da withWeekly)
  keepRules(ovAll) {
    const out = { ...ovAll };
    for (const [k, { t = 0, f, o }] of Object.entries(this.fz)) for (let d = 1; d <= t; d++) {
      const key = `${k}-${pad(d)}`, state = this.ov[key] ?? (f.includes(d) ? 'smart' : o.includes(d) ? 'office' : null);
      if (state) out[key] = state; else delete out[key];
    }
    return out;
  }
  // I giorni del mese in corso fino a oggi compreso non si spostano più da soli. Primo parametro = il mese in corso (da months),
  // day = la chiave di oggi. Qui si prepara solo la fotografia: finché non cambi niente il piano resta uguale da solo,
  // e save() la conserva insieme alla prima modifica
  hold({ k, days }, day) {
    this.held = { k, day, fz: freezeDays(days, +day.slice(8), this.ov, this.fz[k]) };
  }
  // Prima visita, finché l'onboarding non è finito: il piano comincia oggi (day). Dei giorni già passati non si sa niente: restano
  // senza smart proposti, invece di inventarne mai fatti. Va rifatta a ogni disegno, perché giorno e paese possono ancora cambiare.
  // Chi ha già segnato giorni passati ha cominciato prima: tiene il giorno di allora, o nessuno (dati più vecchi dell'onboarding)
  begin(day) {
    if (!Object.keys(this.ov).some(k => k < day)) this.since = day;
    if (!this.since) return;
    this.fz = {}; this.unfreeze(this.since.slice(0, 7));
    this.last = JSON.stringify(this.data()); // non è una modifica da annullare; si salva alla fine dell'onboarding
  }
  // Butta la fotografia del mese k. In quello in cui hai cominciato restano fermi, e vuoti, i giorni prima di since
  unfreeze(k) {
    delete this.fz[k];
    if (!this.since?.startsWith(k) || this.since.endsWith('-01')) return;
    const [y, m, d] = this.since.split('-').map(Number);
    this.fz[k] = freezeDays(planMonth(y, m - 1, {}, [], 0), d - 1, {});
  }
  // Congela i mesi finiti prima del mese cur ("AAAA-MM") che non lo sono ancora: dal primo dopo l'ultimo congelato; la prima volta da
  // quello in cui hai cominciato, o da gennaio se non si sa. Non è una modifica dell'utente, quindi si salva ma non si annulla.
  freezePast(cur) {
    // Un mese non ancora finito non può essere congelato (orologio sbagliato, file importato): di quello in corso restano solo i giorni passati.
    // Per lo stesso motivo non si può aver cominciato in un mese futuro
    if (this.since?.slice(0, 7) > cur) this.since = undefined;
    const early = Object.keys(this.fz).filter(k => k > cur || (k === cur && isWhole(this.fz[k])));
    early.forEach(k => delete this.fz[k]);
    const back = k => { const [y, m] = k.split('-').map(Number); return m === 1 ? mKey(y - 1, 11) : mKey(y, m - 2); };
    const end = back(cur), done = [this.since ? back(this.since.slice(0, 7)) : '', ...Object.keys(this.fz).filter(k => isWhole(this.fz[k]))].sort().at(-1);
    if (done < end) for (let y = +(done || end).slice(0, 4); y <= +end.slice(0, 4); y++)
      for (const x of this.months(y)) if (x.k > done && x.k <= end) this.fz[x.k] = freeze(x.days, x.q, this.fz[x.k]);
    if (done < end || early.length) this.saveQuietly();
  }
  // Fino al 24/12/2026 si potevano scambiare le settimane lun-mer-ven con quelle mar-gio (flip nei dati salvati). La scelta non c'è più:
  // chi l'aveva fatta tiene com'erano i giorni del mese in corso fino a oggi compreso (day, la chiave di oggi), gli altri si
  // ripianificano. Va chiamata dopo freezePast, che con flip ancora acceso congela allo stesso modo i mesi finiti.
  dropFlip(day) {
    if (!this.flip) return;
    this.hold(this.months(+day.slice(0, 4))[+day.slice(5, 7) - 1], day);
    this.fz[this.held.k] = this.held.fz; this.flip = false;
    this.saveQuietly();
  }

  // ---------- Letture ----------
  // Smart da fare nel mese: la quota scelta con −/+, se c'è, sempre tra 0 e QUOTA; altrimenti quella di base
  qOf(y, m) { return clampInt(this.mq[mKey(y, m)], 0, QUOTA, this.share(y, m)); }
  // Quota di base di un mese: QUOTA. Nel mese in cui hai cominciato (since) solo la parte che spetta ai giorni lavorativi da allora
  // in poi (10 al mese, cominciando a metà: 5), più gli smart che segni a mano nei giorni prima. Nei mesi prima niente.
  share(y, m) {
    const k = mKey(y, m), first = this.since?.slice(0, 7) ?? '';
    if (k !== first) return k > first ? QUOTA : 0;
    const work = workdays(`${k}-01`, `${k}-31`), left = work.filter(d => d >= this.since);
    const done = Object.keys(this.ov).filter(d => d.startsWith(k) && d < this.since && this.ov[d] === 'smart');
    return Math.min(QUOTA, Math.round(QUOTA * left.length / work.length) + done.length);
  }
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
  rule(kind) { return kind === 'smart' ? this.ws : this.wd; }

  // Il mese k ("AAAA-MM") è finito e congelato?
  isFrozen(k) { return isWhole(this.fz[k]); }
  // Le scelte a mano che "Reset" toglie dal mese k: tutte, tranne quelle nei giorni già passati del mese in corso
  resettable(k) {
    const t = this.held?.k === k ? this.held.fz.t : 0;
    return Object.keys(this.ov).filter(d => d.startsWith(k + '-') && +d.slice(8) > t);
  }
  // L'utente ha cambiato qualcosa nel mese k? Un giorno, la quota o un giorno fisso: è ciò che toglie "Reset"
  touched(k) { return [this.mq, this.wd, this.ws].some(o => k in o) || this.resettable(k).length > 0; }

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
  // Se vale fino a dicembre e scegli "solo" il mese di key, resta lì e si toglie dai mesi dopo (non da un mese finito:
  // quello non tocca i successivi).
  // Le due regole si escludono: accenderne una toglie l'altra sullo stesso giorno di quel mese.
  // Le vecchie eccezioni "auto" di quel giorno nel mese non servono più e si cancellano (altrimenti riattivando la regola resterebbero).
  toggleWeekly(key, kind, toDec = false) {
    const d = dayOf(key), after = this.ruleMonths(key, true).slice(1);
    const wasOn = this.weeklyOn(key, kind, toDec);
    const narrow = !toDec && after.length > 0 && !this.isFrozen(key.slice(0, 7)) && this.weeklyOn(key, kind, true);
    const mine = this.rule(kind), other = this.rule(kind === 'smart' ? 'office' : 'smart');
    // Toglie il giorno dalla regola r nel mese mk (mese senza più giorni fissi: via anche la voce)
    const drop = (r, mk) => {
      r[mk] = (r[mk] || []).filter(x => x !== d);
      if (!r[mk].length) delete r[mk];
    };
    if (narrow) after.forEach(mk => drop(mine, mk));
    else for (const mk of this.ruleMonths(key, toDec)) {
      drop(mine, mk); // prima si toglie: se c'era già, non si raddoppia
      if (!wasOn) { mine[mk] = [...(mine[mk] || []), d]; drop(other, mk); }
      Object.keys(this.ov).forEach(k => this.ov[k] === 'auto' && dayOf(k) === d && k.startsWith(mk) && delete this.ov[k]);
    }
    this.save();
  }
  // − / + sul mese: quanti smart fare in quel mese, tra 0 e la quota normale. Tornati alla quota di base la voce si cancella.
  // Restituisce true se è arrivato in fondo, per la doppia vibrazione (js/haptics.js).
  stepMonthQuota(y, m, delta) {
    const k = mKey(y, m), q = clampInt(this.qOf(y, m) + delta, 0, QUOTA, QUOTA);
    if (q === this.share(y, m)) delete this.mq[k]; else this.mq[k] = q;
    this.save();
    return q === 0 || q === QUOTA;
  }
  // "Reset" del mese: cancella le scelte del singolo giorno, la quota ridotta e i giorni fissi (valgono solo lì).
  // Un mese finito viene ripianificato con le regole di adesso, e congelato di nuovo; di quello in corso i giorni passati restano.
  resetMonth(y, m) {
    const k = mKey(y, m);
    this.resettable(k).forEach(d => delete this.ov[d]);
    delete this.mq[k]; delete this.ws[k]; delete this.wd[k];
    if (this.isFrozen(k)) { this.unfreeze(k); this.fz[k] = freeze(this.months(y)[m].days, this.qOf(y, m), this.fz[k]); }
    this.save();
  }
  // − / + dei limiti (impostazioni e onboarding): what = 'quota' (smart al mese) o 'week' (massimo a settimana).
  // Le quote ridotte dei singoli mesi restano salvate: qOf le tiene sotto la nuova quota. Anche qui true = arrivato in fondo.
  stepLimit(what, delta) {
    const month = what === 'quota', max = month ? 23 : 5, v = clampInt((month ? QUOTA : WEEK_MAX) + delta, 1, max, 1);
    setLimits(month ? v : QUOTA, month ? WEEK_MAX : v);
    this.save();
    return v === 1 || v === max;
  }
  setMode(mode) { this.mode = mode; this.save(); }
  setCountry(c) { setCountry(c); this.save(); }
}

// L'unico Store della pagina (test.js ne crea di suoi, con uno storage finto)
export const store = new Store();
