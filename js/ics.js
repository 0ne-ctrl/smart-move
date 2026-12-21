// ============================================================
// CALENDARIO .ics: file da importare in Google, Outlook o Apple Calendar (formato iCalendar, RFC 5545).
// In fondo toText(): lo stesso mese come testo da incollare in una chat o in una mail.
// Solo testo, niente pagina: la usano files.js (pulsante "Calendario") e test.js.
// ============================================================
// days = [["AAAA-MM-GG", "Titolo"], ...]: un evento di un giorno intero per ogni data.
// stamp = momento dell'esportazione come "AAAAMMGGTHHMMSSZ" (DTSTAMP, obbligatorio nel formato).
// L'UID dipende solo dalla data: reimportando il file, il calendario aggiorna l'evento invece di duplicarlo.
// Non può però cancellare i giorni che non sono più nel file (es. smart diventato ufficio): quelli vanno tolti a mano.
// TRANSP:TRANSPARENT = l'evento non ti segna "occupato" negli inviti.
// Il titolo lo scrive l'utente: \ ; , e gli a capo vanno "escapati", altrimenti rompono il formato.
// Limite noto: righe lunghe non spezzate a 75 byte come vorrebbe il formato; i titoli sono al massimo 60 caratteri
// (maxlength in index.html) e i calendari le leggono lo stesso. Da spezzare se si accettano testi lunghi.
export function toIcs(days, stamp) {
  const ymd = k => k.replaceAll('-', '');                                             // "2026-10-09" → "20261009"
  const next = k => new Date(Date.parse(k) + 864e5).toISOString().slice(0, 10);      // giorno dopo (fine evento, esclusa)
  const text = s => s.replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, '\\n');
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Smart Move//IT',
    ...days.flatMap(([k, title]) => ['BEGIN:VEVENT', `UID:${k}@smart-move`, `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${ymd(k)}`, `DTEND;VALUE=DATE:${ymd(next(k))}`, `SUMMARY:${text(title)}`,
      'TRANSP:TRANSPARENT', 'END:VEVENT']),
    'END:VCALENDAR', ''].join('\r\n'); // il formato vuole righe chiuse da CRLF
}

// Un mese come testo semplice: il titolo e una riga per ogni tipo di giorno, es.
//   Gennaio 2027
//   Smart working: mar 5, gio 7, lun 11
//   Ferie: ven 8
// days come sopra (in ordine di data); lang = lingua dei nomi dei giorni
export function toText(title, days, lang) {
  const wd = new Intl.DateTimeFormat(lang, { weekday: 'short', timeZone: 'UTC' }), rows = new Map();
  for (const [k, name] of days) rows.set(name, [...(rows.get(name) || []), `${wd.format(new Date(k))} ${+k.slice(8)}`]);
  return [title, ...[...rows].map(([name, list]) => `${name}: ${list.join(', ')}`)].join('\n');
}
