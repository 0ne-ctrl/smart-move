// ============================================================
// OGGI: la riga sopra il calendario ("Oggi ferie", e sotto "Domani festivo · Prossimo smart: lun 4 gen") e il pulsante flottante "Oggi",
// che riporta al mese corrente quando non si vede.
// ============================================================
import { isSmart } from './plan.js';
import { L, lang, holidayName } from './lang.js';

const row = document.getElementById('now'), btn = document.getElementById('toToday');
// Giorno di lavoro: in smart o in ufficio (fissato o automatico)
const isWork = x => isSmart(x) || ['office', 'auto'].includes(x.state);
// Stato di un giorno in parole: "smart" e "in ufficio" senza distinguere tra fissati e automatici
const stateName = x => L.states[isSmart(x) ? 'smartDay' : isWork(x) ? 'officeDay' : x.state];
// "2026-12-29" → "mar 29", col mese se non è quello di oggi
const short = (key, todayKey) => new Date(key).toLocaleDateString(lang, { timeZone: 'UTC', weekday: 'short', day: 'numeric',
  ...(key.slice(0, 7) !== todayKey.slice(0, 7) && { month: 'short' }) });

// months = mesi da quello di oggi in poi compresi (vedi shownMonths in calendar.js), todayKey = "AAAA-MM-GG"
export function showToday(months, todayKey) {
  const days = months.flatMap(m => m.days), i = days.findIndex(x => x.key === todayKey), now = days[i], later = days.slice(i + 1), tomorrow = later[0];
  // Se oggi si lavora interessa il primo giorno dell'altro tipo, altrimenti il primo giorno di lavoro, qualunque sia
  const next = later.find(x => isWork(x) && (!isWork(now) || isSmart(x) !== isSmart(now)));
  row.querySelector('i').className = now.state;
  row.querySelector('b').textContent = L.today(stateName(now), now.state === 'holiday' && holidayName(todayKey));
  // Se il prossimo è già domani basta "Domani smart". La prima parola ("Prossimo", "Next") sta in uno <span> a parte: sui telefoni
  // si nasconde, così la riga resta una sola (vedi .then in style.css)
  const parts = [L.tomorrow(stateName(tomorrow))];
  if (next && next !== tomorrow) parts.push(L.nextDay(isSmart(next), short(next.key, todayKey)).replace(/^\S+ /, '<span class="wide">$&</span>'));
  row.querySelector('.then').innerHTML = parts.map(p => `<span>${p}</span>`).join(' · ');
}

// Il pulsante compare quando il mese corrente è rimasto più su, o più giù coi mesi passati aperti. Senza quelli, sotto lo schermo ci sta
// solo a inizio pagina, coi telefoni in orizzontale: lì ci si arriva scorrendo
export function showToToday() {
  const month = document.getElementById('current'), r = month.getBoundingClientRect();
  btn.hidden = r.bottom > 80 && (r.top < innerHeight - 80 || !month.previousElementSibling);
}
