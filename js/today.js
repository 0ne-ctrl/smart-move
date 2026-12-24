// ============================================================
// OGGI: la riga sopra il calendario ("Oggi smart. Prossimo ufficio: mar 29") e il pulsante flottante "Oggi",
// che riporta al mese corrente quando non si vede.
// ============================================================
import { L, lang, holidayName } from './lang.js';

const row = document.getElementById('now'), btn = document.getElementById('toToday');
const isSmart = x => x.state.startsWith('smart');
// Giorno di lavoro: in smart o in ufficio (fissato o automatico)
const isWork = x => isSmart(x) || ['office', 'auto'].includes(x.state);
// "2026-12-29" → "mar 29", col mese se non è quello di oggi
const short = (key, todayKey) => new Date(key).toLocaleDateString(lang, { timeZone: 'UTC', weekday: 'short', day: 'numeric',
  ...(key.slice(0, 7) !== todayKey.slice(0, 7) && { month: 'short' }) });

// months = mesi da quello di oggi in poi compresi (vedi shownMonths in calendar.js), todayKey = "AAAA-MM-GG"
export function showToday(months, todayKey) {
  const days = months.flatMap(m => m.days), i = days.findIndex(x => x.key === todayKey), now = days[i], later = days.slice(i + 1);
  // Se oggi si lavora interessa il primo giorno dell'altro tipo, altrimenti il primo giorno di lavoro, qualunque sia
  const next = later.find(x => isWork(x) && (!isWork(now) || isSmart(x) !== isSmart(now)));
  row.querySelector('i').className = now.state;
  row.querySelector('b').textContent = L.today(L.states[isSmart(now) ? 'smartDay' : isWork(now) ? 'officeDay' : now.state], now.state === 'holiday' && holidayName(todayKey));
  row.querySelector('span').textContent = next ? L.nextDay(isSmart(next), short(next.key, todayKey)) : '';
}

// Il pulsante compare quando il mese corrente è fuori dallo schermo
export function showToToday() {
  const r = document.getElementById('current').getBoundingClientRect();
  btn.hidden = r.bottom > 80 && r.top < innerHeight - 80;
}
