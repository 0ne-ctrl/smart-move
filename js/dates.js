// ============================================================
// DATE: i giorni come testo "AAAA-MM-GG" (es. "2026-10-08"), la "chiave" che li identifica ovunque nel codice.
// Solo calcoli, niente pagina: lo usano quasi tutti gli altri moduli.
// Attenzione: in JavaScript i mesi partono da 0 (gennaio = 0, dicembre = 11), da qui il "m + 1".
// I conti si fanno in UTC, dove non c'è l'ora legale: ogni giorno dura esattamente DAY_MS.
// ============================================================
export const DAY_MS = 864e5; // millisecondi in un giorno

export const pad = n => String(n).padStart(2, '0');               // 7 → "07"
export const mKey = (y, m) => `${y}-${pad(m + 1)}`;               // chiave di un mese: (2026, 9) → "2026-10"
export const iso = (y, m, d) => `${mKey(y, m)}-${pad(d)}`;        // chiave di un giorno: (2026, 9, 8) → "2026-10-08"
export const keyAt = t => new Date(t).toISOString().slice(0, 10); // chiave da un momento in millisecondi UTC (es. da Date.UTC)
export const todayKey = (now = new Date()) => iso(now.getFullYear(), now.getMonth(), now.getDate()); // chiave di oggi (qui l'ora è quella di chi guarda)
export const dayOf = key => new Date(key).getUTCDay();            // giorno della settimana: "2026-10-13" → 2 (martedì; 0 = domenica)
export const isKey = s => /^\d{4}-\d\d-\d\d$/.test(s);            // il testo ha la forma di una chiave?
// Lo stesso giorno n mesi dopo (o prima, con n negativo), o l'ultimo del mese se è più corto: ("2027-01-31", 1) → "2027-02-28"
export function addMonths(key, n) {
  const [y, m, d] = key.split('-').map(Number), last = new Date(Date.UTC(y, m + n, 0)).getUTCDate(); // "giorno 0" = l'ultimo del mese prima
  return keyAt(Date.UTC(y, m - 1 + n, Math.min(d, last)));
}
// Il mese ("AAAA-MM") che interessa a chi apre la pagina nel giorno key: quello in corso, ma negli ultimi sette giorni già il prossimo
export const nextUp = key => keyAt(Date.parse(key) + 7 * DAY_MS).slice(0, 7);
