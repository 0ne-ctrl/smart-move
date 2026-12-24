// ============================================================
// LINGUE: italiano (scritto direttamente in index.html) e inglese.
// - EN: testi inglesi degli elementi di index.html con data-i18n="chiave". Una stringa sostituisce il
//   contenuto (stesso HTML interno: <b>, <span data-q>, data-mode); un oggetto sostituisce attributi.
// - T: testi scritti dal JavaScript, nelle due lingue.
// Nomi di mesi, giorni e paesi non stanno qui: li dà il browser (Intl), vedi lang.js.
// ============================================================

const EN = {
  // Barra in alto
  skip: 'Skip to the current month',
  segLegend: 'WFH pattern',
  segAlt: 'Alternate days',
  segWeek: 'Near the weekend',
  ics: { 'aria-label': 'Calendar', title: 'Export a month: calendar (.ics) or text to copy' },
  settings: { 'aria-label': 'Settings', title: 'Settings' },
  undo: { 'aria-label': 'Undo', title: 'Undo last change (Ctrl+Z)' },
  help: { 'aria-label': 'How it works', title: 'Guide' },

  more: 'Show more months',
  toToday: 'Today',
  snackUndo: 'Undo',

  // Guida "?"
  tHead: 'How it works',
  t1: `The page suggests <b><span data-q="month">10</span> WFH days a month</b> by itself, at most <b><span data-q="week">3</span> a week</b>,
      <span data-mode="alterni">alternating with office days. If the alternation is the wrong way round, change it in the <b>settings</b>.</span>
      <span data-mode="weekend">close to weekends, holidays and time off.</span>`,
  t2: '<b>Pick a day</b> to mark it WFH, office, time off or automatic (the page decides): the other WFH days move by themselves. For a longer break there is <b>several days off</b>.',
  t3: '<b>Fixed day:</b> in the same menu, <b>office every…</b> and <b>WFH every…</b> apply to that month only or until December.',
  t4: 'Want fewer WFH days in a month? Press its counter, for example <b>10/10</b>. There you also find <b>Reset</b>, which removes your choices for that month.',
  t5: 'Public holidays are already excluded. Mark <b>local holidays</b> as time off.',
  t6: 'The <b>calendar</b> icon downloads a month for Google, Outlook or Apple Calendar, or copies it as text.',
  t7: '<b>Today and past days</b> never move by themselves: you can still correct them.',
  t8: 'Made a mistake? The <b>arrow</b> at the top undoes the last change.',
  tKeys: 'With the keyboard: <b>Tab</b> changes month, the <b>arrows</b> change day, <b>Enter</b> opens the menu, <b>Ctrl+Z</b> undoes.',
  // Impostazioni
  setHead: 'Settings',
  altMwf: 'Mon-Wed-Fri',
  altTt: 'Tue-Thu',
  altHelp: 'The other weeks alternate. Holidays, time off, fixed days and limits can move some days.',
  tLang: 'Language and holidays',
  lang: 'Language',
  country: 'Public holidays',
  tLook: 'Look and sounds',
  theme: 'Dark theme',
  sound: 'Sounds',
  tData: 'Your data',
  dataHelp: 'Your data is saved only in this browser: the page sends nothing to anyone. <b>Export</b> saves a copy, <b>Import</b> restores it.',
  iosHelp: `Safari deletes the data after 7 days without visits: add the page to your Home Screen, where it becomes an app that also works offline.
    The app starts empty: to bring your Safari data over, use <b>Export</b> here and <b>Import</b> in the app.`,
  export: 'Export',
  import: 'Import',
  done: 'Done',
  resetHelp: '<b>Reset all</b> deletes time off, fixed days and limits and reopens the initial setup.',
  resetAll: 'Reset all',
  source: 'Source code and feedback on <a href="https://github.com/0ne-ctrl/smart-move">GitHub</a>.',
  gotIt: 'Got it',

  // Onboarding
  onboard: { 'aria-label': 'Initial setup' },
  ob1: 'Welcome to Smart Move',
  ob1Text: 'The page plans your WFH days for the whole year by itself. Just tell it the rules of your job: the month below changes as you choose.',
  obQuota: 'WFH days per month',
  quotaMinus: { 'aria-label': 'One less WFH day per month' },
  quotaPlus: { 'aria-label': 'One more WFH day per month' },
  obWeek: 'Max per week',
  weekMinus: { 'aria-label': 'One less WFH day per week' },
  weekPlus: { 'aria-label': 'One more WFH day per week' },
  ob1Note: 'You can change them anytime in the <b>settings</b>, the gear icon at the top.',
  ob2: 'How do you like your WFH days?',
  cardAlt: 'Alternate days',
  mini1: '<span class="d smart-auto">M</span><span class="d auto">T</span><span class="d smart-auto">W</span><span class="d auto">T</span><span class="d smart-auto">F</span>',
  mini2: '<span class="d auto">M</span><span class="d smart-auto">T</span><span class="d auto">W</span><span class="d smart-auto">T</span><span class="d auto">F</span>',
  cardAltText: 'One day at home, one at the office: never two WFH days in a row and, if the quota allows, never two office days in a row.',
  cardWeek: 'Near the weekend',
  mini3: '<span class="d smart-auto">M</span><span class="d auto">T</span><span class="d auto">W</span><span class="d auto">T</span><span class="d smart-auto">F</span>',
  cardWeekText: 'Long weekends and bridges next to holidays and time off.',
  ob3: 'Try it: pick a day',
  ob3Text: 'Mark it <b>WFH</b>, <b>office</b> or <b>time off</b>: the other WFH days move by themselves.',
  ob4: 'Any time off already?',
  ob4Text: 'Mark it now, so your WFH days arrange themselves around it. For a <b>local holiday</b> the first field is enough. You can skip this step and do it later from the menu of any day.',
  from: 'from',
  to: 'to (optional)',
  obFerie: 'Mark as time off',
  ob5: 'All set',
  ob5Summary: `<b><span data-q="month">10</span> WFH days a month</b>, at most <b><span data-q="week">3</span> a week</b>,
      <span data-mode="alterni">on alternate days</span><span data-mode="weekend">near the weekend</span>.`,
  ob5Text: 'You can change the pattern at the top whenever you like, limits and language in the <b>settings</b>. The <b>?</b> button opens the guide.',
  ob5Ics: `Want your WFH days in your calendar too? The <b>calendar</b> icon at the top downloads a month as an .ics file,
      to import into Google, Outlook or Apple Calendar.`,

  // Ferie di più giorni
  feHead: 'Several days off',
  feText: 'Weekends and public holidays in between are skipped.',
  feTo: 'to',

  // Esporta in calendario
  icsHead: 'Export a month',
  icsCopy: 'Copy as text',
  icsText: "<b>Download</b> creates a calendar file: every WFH day and every day off becomes an all-day event, with the text you choose here. <b>Copy as text</b> gives you the list of days, to paste into a chat or an email. If you change a day later, export the month again and delete the event you no longer need from your calendar by hand.",
  month: 'Month',
  icsSmart: 'WFH text',
  icsSmartPh: { placeholder: 'Working from home' },
  icsFerie: 'Time off text',
  icsFeriePh: { placeholder: 'Time off' },
  cancel: 'Cancel',
  download: 'Download',

  // Easter egg, legenda, menu del giorno
  car: 'Want to know what your car is worth??',
  yes: 'Yes',
  no: 'No',
  lgNone: '<i class="none">7</i>no mark: office',
  lgSmartAuto: '<i class="smart-auto"></i>suggested WFH',
  lgSmart: '<i class="smart"></i>fixed WFH',
  lgOffice: '<i class="office"></i>fixed office',
  lgFerie: '<i class="ferie"></i>time off',
  lgHoliday: '<i class="holiday"></i>holiday',
  mAuto: '<i></i>automatic',
  mSmart: '<i class="smart"></i>WFH',
  mOffice: '<i class="office"></i>office',
  mFerie: '<i class="ferie"></i>time off',
  mRange: 'several days off…',
  mToDec: 'until December',
};

// Testi del JavaScript. Le funzioni ricevono i pezzi variabili (numeri, nomi di mesi e giorni).
// Un pezzo del contatore: segno (cerchio mezzo pieno per gli smart, capsula gialla per le ferie), parola nascosta alla vista
// (la leggono i lettori di schermo e la copiano gli strumenti), numero; il nome intero nel title, col mouse sopra
const cnt = (k, title, n, word = k) => `<span class="cnt" title="${title}"><i class="${k === 'smart' ? 'mix' : k}"></i><span class="vh">${word} </span>${n}</span>`;

// Prima lettera maiuscola: in italiano mesi e giorni sono minuscoli
export const cap = s => s[0].toUpperCase() + s.slice(1);

export const T = {
  it: {
    // Nome di ogni stato letto dai lettori di schermo (il colore da solo non basta)
    states: { 'smart-auto': 'smart proposto', smart: 'smart fissato', office: 'ufficio fissato', ferie: 'ferie', auto: 'ufficio', holiday: 'festivo', weekend: 'weekend', smartDay: 'smart', officeDay: 'in ufficio' },
    past: open => `${open ? 'Nascondi' : 'Mostra'} mesi passati`, older: y => `Mostra il ${y}`,
    // Riga di oggi: name = nome della festività, se si sa
    today: (state, name) => `Oggi ${name || state}`, nextDay: (smart, day) => `Prossimo ${smart ? 'smart' : 'ufficio'}: ${day}`,
    // Avviso dopo una modifica: "mercoledì 30 dicembre: ferie. 2 smart spostati"
    set: (day, state) => `${cap(day)}: ${state}`, moved: n => n === 1 ? '1 smart spostato' : `${n} smart spostati`,
    quotaOf: (m, q) => `${cap(m)}: ${q} smart`, resetDone: m => `${cap(m)}: tolte le tue scelte`, removed: what => `Tolto: ${what}`,
    // Contatore del mese: i segni al posto delle parole (fanno da legenda); le parole restano per i lettori di schermo e nel title
    count: (n, q, f) => cnt('smart', 'smart (proposti e fissati)', `${n}/${q}`) + (f ? ' · ' + cnt('ferie', 'ferie', f) : ''),
    // Perché il mese è in rosso: una settimana oltre il massimo w, o più smart della quota q
    overWeek: (n, w) => `${n} smart in una settimana, il massimo è ${w}`, overQuota: (n, q) => `${n} smart, ma per questo mese ne hai scelti ${q}`,
    monthQuota: 'Smart del mese',
    less: m => `Uno smart in meno a ${m}`, more: m => `Uno smart in più a ${m}`,
    lessT: 'Uno smart in meno', moreT: 'Uno smart in più',
    reset: 'Reset', resetM: m => `Reset ${m}`,
    day: (g, d, m) => `${g} ${d} ${m}`, over: ', oltre il massimo settimanale',
    // Giorno fisso: titolo delle due righe del menu, pulsante "solo" e testo dell'avviso, nel mese m o (toDec) da lì fino a dicembre
    every: (smart, day) => `${smart ? 'smart' : 'ufficio'} ogni ${day}`, only: m => `solo ${m}`,
    weekly: (smart, day, m, toDec) => `${smart ? 'smart' : 'ufficio'} ogni ${day} ${toDec ? 'fino a dicembre' : 'di ' + m}`,
    copied: 'Copiato:', notCopied: 'Il browser non permette di copiare: seleziona il testo da qui.', noText: 'In questo mese non ci sono smart né ferie.',
    altWeek: (d, m) => `Smart nella settimana del ${d === 1 ? '1º' : d} ${m}`,
    none: 'Nessuna',
    saveFail: 'Questo browser non salva i dati: ricaricando la pagina le modifiche si perdono. Usa Esporta per tenerne una copia.',
    resetAll: 'Cancellare tutto (ferie, giorni fissati e limiti) e ricominciare da capo?', resetAllOk: 'Cancella tutto',
    importAsk: 'Sostituire i dati attuali con quelli del file?', importOk: 'Sostituisci', badFile: 'File non valido.',
    noStorage: 'Questo browser non permette di salvare i dati.',
    step: (n, tot) => `Passo ${n} di ${tot}`, start: 'Inizia', next: 'Avanti', back: 'Indietro', skip: 'Salta', gotIt: 'Ho capito',
    noFrom: 'Scegli prima una data nel campo "dal".', badDate: "Data non valida: controlla l'anno.",
    noDays: 'In quel periodo non ci sono giorni lavorativi (solo weekend o festivi).',
    marked: (a, b, n) => `${n === 1 ? a + ' segnato' : `${a} – ${b}: ${n} giorni segnati`} come ferie`, addMore: 'Puoi aggiungerne altre.',
    // Nomi delle festività, per regola (vedi COUNTRIES in holidays.js); con il paese davanti dove il nome cambia
    holidays: { '01-01': 'Capodanno', '01-06': 'Epifania', 'E-2': 'Venerdì santo', 'E+1': 'Pasquetta', 'E+39': 'Ascensione', 'E+50': 'Lunedì di Pentecoste',
      '04-25': 'Festa della Liberazione', '05-01': 'Festa del lavoro', '06-02': 'Festa della Repubblica', '08-15': 'Assunzione', 'IT 08-15': 'Ferragosto', '10-04': 'San Francesco',
      '11-01': 'Ognissanti', '12-08': 'Immacolata', '12-25': 'Natale', '12-26': 'Santo Stefano',
      '05:-1:1': 'Memorial Day', '07-04': 'Independence Day', '09:1:1': 'Labor Day', '11:4:4': 'Thanksgiving',
      '05:1:1': 'Early May bank holiday', 'GB 05:-1:1': 'Spring bank holiday', '08:-1:1': 'Summer bank holiday',
      '10-03': 'Giorno dell\'unità tedesca', '05-08': 'Vittoria del 1945', '07-14': 'Festa nazionale francese', '11-11': 'Armistizio del 1918',
      '10-12': 'Festa nazionale spagnola', '12-06': 'Giorno della Costituzione',
      'O-48': 'Lunedì puro', '03-25': 'Festa dell\'Indipendenza greca', 'O-2': 'Venerdì santo', 'O+1': 'Pasquetta', '10-28': 'Giorno del No' },
  },
  en: {
    states: { 'smart-auto': 'suggested WFH', smart: 'fixed WFH', office: 'fixed office', ferie: 'time off', auto: 'office', holiday: 'holiday', weekend: 'weekend', smartDay: 'WFH', officeDay: 'office' },
    past: open => `${open ? 'Hide' : 'Show'} past months`, older: y => `Show ${y}`,
    today: (state, name) => `Today: ${name || state}`, nextDay: (smart, day) => `Next ${smart ? 'WFH' : 'office'} day: ${day}`,
    set: (day, state) => `${cap(day)}: ${state}`, moved: n => n === 1 ? '1 WFH day moved' : `${n} WFH days moved`,
    quotaOf: (m, q) => `${m}: ${q} WFH ${q === 1 ? 'day' : 'days'}`, resetDone: m => `${m}: your choices were removed`, removed: what => `Removed: ${what}`,
    count: (n, q, f) => cnt('smart', 'WFH (suggested and fixed)', `${n}/${q}`, 'WFH') + (f ? ' · ' + cnt('ferie', 'time off', f, 'off') : ''),
    overWeek: (n, w) => `${n} WFH days in one week, the maximum is ${w}`, overQuota: (n, q) => `${n} WFH days, but you chose ${q} for this month`,
    monthQuota: 'WFH this month',
    less: m => `One less WFH day in ${m}`, more: m => `One more WFH day in ${m}`,
    lessT: 'One less WFH day', moreT: 'One more WFH day',
    reset: 'Reset', resetM: m => `Reset ${m}`,
    day: (g, d, m) => `${g}, ${m} ${d}`, over: ', over the weekly maximum',
    every: (smart, day) => `${smart ? 'WFH' : 'office'} every ${day}`, only: m => `${m} only`,
    weekly: (smart, day, m, toDec) => `${smart ? 'WFH' : 'office'} every ${day} ${toDec ? 'until December' : 'in ' + m}`,
    copied: 'Copied:', notCopied: "The browser doesn't allow copying: select the text from here.", noText: 'There are no WFH days or time off in this month.',
    altWeek: (d, m) => `WFH in the week of ${m} ${d}`,
    none: 'None',
    saveFail: "This browser doesn't save data: your changes will be lost when you reload the page. Use Export to keep a copy.",
    resetAll: 'Delete everything (time off, fixed days and limits) and start over?', resetAllOk: 'Delete all',
    importAsk: 'Replace the current data with the one in the file?', importOk: 'Replace', badFile: 'Invalid file.',
    noStorage: "This browser doesn't allow saving data.",
    step: (n, tot) => `Step ${n} of ${tot}`, start: 'Start', next: 'Next', back: 'Back', skip: 'Skip', gotIt: 'Got it',
    noFrom: 'First pick a date in the "from" field.', badDate: 'Invalid date: check the year.',
    noDays: 'There are no working days in that period (only weekends or holidays).',
    marked: (a, b, n) => `${n === 1 ? a : `${a} – ${b}: ${n} days`} marked as time off`, addMore: 'You can add more.',
    holidays: { '01-01': "New Year's Day", '01-06': 'Epiphany', 'E-2': 'Good Friday', 'E+1': 'Easter Monday', 'E+39': 'Ascension Day', 'E+50': 'Whit Monday',
      '04-25': 'Liberation Day', '05-01': 'Labour Day', '06-02': 'Republic Day', '08-15': 'Assumption Day', '10-04': 'Saint Francis',
      '11-01': "All Saints' Day", '12-08': 'Immaculate Conception', '12-25': 'Christmas Day', '12-26': "St Stephen's Day", 'GB 12-26': 'Boxing Day',
      '05:-1:1': 'Memorial Day', '07-04': 'Independence Day', '09:1:1': 'Labor Day', '11:4:4': 'Thanksgiving',
      '05:1:1': 'Early May bank holiday', 'GB 05:-1:1': 'Spring bank holiday', '08:-1:1': 'Summer bank holiday',
      '10-03': 'German Unity Day', '05-08': 'Victory in Europe Day', '07-14': 'Bastille Day', '11-11': 'Armistice Day',
      '10-12': 'National Day of Spain', '12-06': 'Constitution Day',
      'O-48': 'Clean Monday', '03-25': 'Greek Independence Day', 'O-2': 'Good Friday', 'O+1': 'Easter Monday', '10-28': 'Ohi Day' },
  },
};

// Scrive i testi della lingua scelta negli elementi con data-i18n. L'italiano è quello di index.html:
// la prima volta se ne tiene una copia (contenuto o attributi), così si può tornare indietro senza ricaricare.
// Gli elementi copiati dal JavaScript (legenda dell'onboarding) vanno creati prima della prima chiamata.
const orig = new Map();
export function applyLang(lang) {
  document.documentElement.lang = lang;
  document.querySelectorAll('[data-i18n]').forEach(e => {
    const en = EN[e.dataset.i18n];
    if (!en) return; // testo senza traduzione (manca la voce in EN): resta in italiano invece di bloccare la pagina
    if (!orig.has(e)) orig.set(e, typeof en === 'string' ? e.innerHTML
      : Object.fromEntries(Object.keys(en).map(a => [a, e.getAttribute(a)])));
    const v = lang === 'en' ? en : orig.get(e);
    if (typeof v === 'string') e.innerHTML = v; else for (const a in v) e.setAttribute(a, v[a]);
  });
}
