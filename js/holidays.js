// ============================================================
// FESTIVITÀ NAZIONALI DI OGNI PAESE
// Solo calcoli, niente pagina: la usa plan.js (holidays), che sceglie il paese con setCountry().
// ============================================================

// Calcola la data di Pasqua di un anno (algoritmo di Meeus/Jones/Butcher).
// È una formula astronomica standard: non serve capirla, basta sapere che
// restituisce [mese (da 0), giorno]. Es. easter(2026) → [3, 5] = 5 aprile.
function easter(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4,
        f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3),
        h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4,
        l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451),
        t = h + l - 7 * m + 114;
  return [Math.floor(t / 31) - 1, (t % 31) + 1];
}
// Pasqua ortodossa (Grecia): stessa idea sul calendario giuliano (algoritmo di Meeus), poi +13 giorni
// per passare al calendario di oggi. Restituisce millisecondi UTC. Es. 2026 → 12 aprile.
// Limite noto: lo scarto di 13 giorni vale dal 1900 al 2099
function orthodoxEaster(y) {
  const d = (19 * (y % 19) + 15) % 30, e = (2 * (y % 4) + 4 * (y % 7) - d + 34) % 7, t = d + e + 114;
  return Date.UTC(y, Math.floor(t / 31) - 1, (t % 31) + 1 + 13);
}

// Regole di ogni paese (codici ISO, come in Intl.DisplayNames), una festività per voce:
//   'MM-GG'       data fissa                     es. '12-25' = Natale
//   'MM-GG@AAAA'  data fissa, dall'anno AAAA     es. '10-04@2026' = San Francesco, dal 2026
//   'E+N'         N giorni dopo Pasqua (o prima) es. 'E+1' = Pasquetta, 'E-2' = Venerdì santo
//   'O+N'         come 'E+N', dalla Pasqua ortodossa  es. 'O-48' = Lunedì puro (Grecia)
//   'MM:n:g'      n-esimo giorno g del mese (g: 1 = lunedì … 5 = venerdì; n = -1 ultimo)
//                 es. '11:4:4' = quarto giovedì di novembre (Thanksgiving)
// obs = giorni sostitutivi quando la festa cade nel weekend:
//   'us' sabato → venerdì prima, domenica → lunedì dopo; 'uk' primo giorno feriale libero dopo.
// Limite noto: solo festività nazionali ricorrenti; regionali e una tantum (es. giubilei UK) si segnano come ferie.
export const COUNTRIES = {
  IT: { rules: ['01-01', '01-06', 'E+1', '04-25', '05-01', '06-02', '08-15', '10-04@2026', '11-01', '12-08', '12-25', '12-26'] },
  // US: le sei festività che quasi tutte le aziende private danno libere (Capodanno, Memorial Day, 4 luglio, Labor Day,
  // Thanksgiving, Natale); le altre federali (MLK, Presidents' Day, Juneteenth, Columbus, Veterans) molte aziende le lavorano.
  // (chi ha libere anche quelle le segna come ferie)
  US: { obs: 'us', rules: ['01-01', '05:-1:1', '07-04', '09:1:1', '11:4:4', '12-25'] },
  GB: { obs: 'uk', rules: ['01-01', 'E-2', 'E+1', '05:1:1', '05:-1:1', '08:-1:1', '12-25', '12-26'] },
  DE: { rules: ['01-01', 'E-2', 'E+1', '05-01', 'E+39', 'E+50', '10-03', '12-25', '12-26'] },
  FR: { rules: ['01-01', 'E+1', '05-01', '05-08', 'E+39', 'E+50', '07-14', '08-15', '11-01', '11-11', '12-25'] },
  ES: { rules: ['01-01', '01-06', 'E-2', '05-01', '08-15', '10-12', '11-01', '12-06', '12-08', '12-25'] },
  // GR: Capodanno, Epifania, Lunedì puro, 25 marzo, Venerdì santo e Pasquetta ortodossi, 1° maggio, 15 agosto, 28 ottobre, Natale, 26 dicembre.
  // Niente Lunedì dello Spirito Santo (O+50): per le aziende private è facoltativo, chi lo ha libero lo segna come ferie.
  // Limite noto: il 1° maggio che cade nella settimana di Pasqua viene spostato per decreto ogni volta; qui resta il 1° maggio.
  GR: { rules: ['01-01', '01-06', 'O-48', '03-25', 'O-2', 'O+1', '05-01', '08-15', '10-28', '12-25', '12-26'] },
};

// Le date di un anno secondo le regole, come coppie [millisecondi UTC, regola] (Date.UTC gestisce da solo i cambi di mese)
function dates(y, rules) {
  const [em, ed] = easter(y);
  const of = r => {
    if (r[0] === 'E') return [Date.UTC(y, em, ed + +r.slice(1))];
    if (r[0] === 'O') return [orthodoxEaster(y) + +r.slice(1) * 864e5];
    if (r.includes(':')) {
      const [m, n, g] = r.split(':').map(Number);
      if (n > 0) { const f = new Date(Date.UTC(y, m - 1, 1)).getUTCDay(); return [Date.UTC(y, m - 1, 1 + (g - f + 7) % 7 + 7 * (n - 1))]; }
      const last = new Date(Date.UTC(y, m, 0)); // giorno 0 del mese dopo = ultimo di questo
      return [Date.UTC(y, m - 1, last.getUTCDate() - (last.getUTCDay() - g + 7) % 7)];
    }
    const [md, from] = r.split('@'), [m, d] = md.split('-').map(Number);
    return from && y < +from ? [] : [Date.UTC(y, m - 1, d)];
  };
  return rules.flatMap(r => of(r).map(t => [t, r.split('@')[0]]));
}

// Festività di un anno per il paese c, come Map "AAAA-MM-GG" → regola da cui viene (es. '2026-04-06' → 'E+1').
// 'none' o paese sconosciuto = nessuna. Memorizzate in cache: ogni anno e paese si calcola una volta sola.
const cache = {};
function calendarOf(y, c) {
  const key = c + y, rules = COUNTRIES[c]?.rules;
  if (cache[key]) return cache[key];
  if (!rules) return cache[key] = new Map();
  const day = t => new Date(t).getUTCDay(), iso = t => new Date(t).toISOString().slice(0, 10), DAY = 864e5, out = new Map();
  const add = (t, r) => { if (!out.has(iso(t))) out.set(iso(t), r); };
  if (COUNTRIES[c].obs === 'us') {
    // Anche l'anno dopo: il 1° gennaio di sabato si festeggia il 31 dicembre di quest'anno
    [...dates(y, rules), ...dates(y + 1, rules)].forEach(([t, r]) => add(day(t) === 6 ? t - DAY : day(t) === 0 ? t + DAY : t, r));
  } else {
    const all = dates(y, rules).sort((a, b) => a[0] - b[0]);
    all.forEach(([t, r]) => add(t, r));
    // 'uk': in ordine di data, ogni festa nel weekend passa al primo feriale non già festivo
    // (Natale sabato → lunedì 27, Santo Stefano domenica → martedì 28)
    if (COUNTRIES[c].obs === 'uk') all.filter(([t]) => day(t) % 6 === 0).forEach(([t, r]) => {
      while (day(t) % 6 === 0 || out.has(iso(t))) t += DAY;
      add(t, r);
    });
  }
  // Solo le date di quest'anno (la regola 'us' ne calcola anche dell'anno dopo)
  return cache[key] = new Map([...out].filter(([k]) => k.startsWith(y + '-')));
}
// L'insieme (Set) delle date festive di un anno, e la regola di un singolo giorno (undefined se non è festivo): serve al nome
const sets = {};
export const holidaysOf = (y, c) => sets[c + y] ??= new Set(calendarOf(y, c).keys());
export const holidayRule = (key, c) => calendarOf(+key.slice(0, 4), c).get(key);
