// ============================================================
// LINGUA DELLA PAGINA: testi scelti, nomi di mesi e giorni, tendine di lingua e paese.
// I testi stanno in i18n.js; qui c'è la lingua attuale, che gli altri moduli leggono.
// ============================================================
import { COUNTRY } from './plan.js';
import { COUNTRIES, holidayRule } from './holidays.js';
import { T, applyLang } from './i18n.js';
export { cap } from './i18n.js';
import { prefs } from './store.js';

// lang = 'it' o 'en'; L = testi scritti dal JavaScript in quella lingua (T.it / T.en in i18n.js).
// MONTHS, DAYS, DOW = nomi dei mesi, dei giorni (da domenica) e iniziali da lunedì (L M M G V S D),
// presi dal browser (Intl) nella lingua scelta.
// Chi li importa non può riassegnarli: cambiano con setLang(), e tutti vedono il nuovo valore (come QUOTA in plan.js).
export let lang, L, MONTHS, DAYS, DOW;

// Lingua di partenza: quella scelta (salvata a parte: come tema e suoni, "Reset tutto" non la tocca);
// senza scelta, la prima lingua del browser tra italiano e inglese, altrimenti inglese.
export function startLang() {
  const saved = prefs.get('lang');
  return T[saved] ? saved : (navigator.languages || [navigator.language]).map(l => l.slice(0, 2)).find(l => T[l]) || 'en';
}
// Paese delle festività alla prima apertura: la regione della lingua del browser (en-GB → GB) se è tra i paesi,
// poi Italia per chi parla italiano, altrimenti nessuno
export function browserCountry(l) {
  const region = navigator.language?.split('-')[1]?.toUpperCase();
  return COUNTRIES[region] ? region : l === 'it' ? 'IT' : 'none';
}

// Cambia lingua: testi dell'HTML (applyLang), nomi di mesi e giorni, tendine
export function setLang(l) {
  lang = l; L = T[l];
  const f = o => new Intl.DateTimeFormat(l, { ...o, timeZone: 'UTC' }).format;
  MONTHS = [...Array(12)].map((_, m) => f({ month: 'long' })(Date.UTC(2026, m, 1)));
  DAYS = [...Array(7)].map((_, d) => f({ weekday: 'long' })(Date.UTC(2026, 0, 4 + d)));   // 4 gennaio 2026 = domenica
  DOW = [...Array(7)].map((_, d) => f({ weekday: 'narrow' })(Date.UTC(2026, 0, 5 + d)));  // 5 gennaio 2026 = lunedì
  applyLang(l); showLang();
}

// Nome della festività di un giorno nel paese scelto ("Natale"), se si sa: un mese congelato può avere quelle di un altro paese
export function holidayName(key) {
  const rule = holidayRule(key, COUNTRY);
  return L.holidays[`${COUNTRY} ${rule}`] ?? L.holidays[rule];
}

// Riempie le tendine della lingua e dei paesi (due copie: impostazioni e onboarding) con i valori attuali
export function showLang() {
  const names = new Intl.DisplayNames(lang, { type: 'region' }); // "US" → "Stati Uniti" / "United States"
  document.querySelectorAll('select.country').forEach(s => {
    s.innerHTML = Object.keys(COUNTRIES).map(c => `<option value="${c}">${names.of(c)}</option>`).join('')
      + `<option value="none">${L.none}</option>`;
    s.value = COUNTRY;
  });
  document.querySelectorAll('select.lang').forEach(s => s.value = lang);
}
