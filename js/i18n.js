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
  prev: { 'aria-label': 'Previous year' },
  next: { 'aria-label': 'Next year' },
  segLegend: 'WFH pattern',
  segAlt: 'Alternate days',
  segWeek: 'Near the weekend',
  ics: { 'aria-label': 'Calendar', title: 'Export a month: calendar (.ics) or text to copy' },
  settings: { 'aria-label': 'Settings', title: 'Settings' },
  undo: { 'aria-label': 'Undo', title: 'Undo last change (Ctrl+Z)' },
  help: { 'aria-label': 'How it works', title: 'Guide' },

  // Guida "?"
  tHead: 'How it works',
  t1: `The page suggests <b><span data-q="month">10</span> WFH days a month</b> by itself, at most <b><span data-q="week">3</span> a week</b>,
      <span data-mode="alterni">alternating with office days. If the alternation is the wrong way round, change it in the <b>settings</b>.</span>
      <span data-mode="weekend">close to weekends, holidays and time off.</span>`,
  t2: '<b>Click a day</b> to choose WFH, office, time off or automatic (the page decides): the other WFH days move by themselves. For a longer break choose <b>several days off</b>. Days with no mark are office days.',
  t3: '<b>Fixed day:</b> in the same menu, <b>office every…</b> and <b>WFH every…</b> apply to the whole month, or until December if you first turn on <b>following months too</b>.',
  t4: 'Want fewer WFH days in a month? Press <b>−</b> next to its name. <b>Reset</b> removes all your choices for that month.',
  t5: 'Public holidays are already excluded. Mark <b>local holidays</b> as time off.',
  t6: 'The <b>calendar</b> icon downloads a month for Google, Outlook or Apple Calendar, or copies it as text.',
  t7: '<b>Past months</b> stay as they were: open them with the button above the calendar.',
  t8: 'Made a mistake? The <b>arrow</b> (or <b>Ctrl+Z</b>) undoes the last change.',
  tKeys: 'With the keyboard: <b>Tab</b> changes month, the <b>arrows</b> change day, <b>Enter</b> opens the menu.',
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
  lgBtn: 'Key',
  tData: 'Your data',
  dataHelp: `Your data is saved only in this browser: the page sends nothing to anyone. On iPhone, Safari deletes it after 7 days without visits:
    add the page to your Home Screen (it becomes an app that also works offline), or save a copy with <b>Export</b> and restore it with <b>Import</b>.
    The Home Screen app starts empty: to bring your Safari data over, use <b>Export</b> here and <b>Import</b> in the app.`,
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
  ob3: 'Try it: click a day',
  ob3Text: 'A menu opens: choose <b>WFH</b>, <b>office</b>, <b>time off</b> or <b>automatic</b> (the page decides). The other WFH days move by themselves. "Reset" puts the month back as it was.',
  ob3Weekly: `Have a <b>fixed office day</b>, like the Tuesday meeting? Click one of those days and choose
      <b>office every Tuesday in…</b>, at the bottom of the menu: it applies to that month, or until December if you first turn on <b>following months too</b>. With <b>WFH every Tuesday in…</b> it's always at home instead (it counts toward the quota).`,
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
  back: 'Back',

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
  lgSmartAuto: '<i class="smart-auto"></i>suggested WFH',
  lgSmart: '<i class="smart"></i>fixed WFH',
  lgOffice: '<i class="office"></i>fixed office',
  lgFerie: '<i class="ferie"></i>time off',
  lgHoliday: '<i class="holiday"></i>holiday',
  mAuto: '<i></i>automatic',
  mSmart: '<i class="smart"></i>WFH',
  mOffice: '<i class="office"></i>office',
  mFerie: '<i class="ferie"></i>time off',
  mRange: '<i class="ferie"></i>several days off…',
  mToDec: 'following months too',
};

// Testi del JavaScript. Le funzioni ricevono i pezzi variabili (numeri, nomi di mesi e giorni).
// Un pezzo del contatore: segno (cerchio mezzo pieno per gli smart, capsula gialla per le ferie), parola nascosta alla vista
// (la leggono i lettori di schermo e la copiano gli strumenti), numero; il nome intero nel title, col mouse sopra
const cnt = (k, title, n, word = k) => `<span class="cnt" title="${title}"><i class="${k === 'smart' ? 'mix' : k}"></i><span class="vh">${word} </span>${n}</span>`;

export const T = {
  it: {
    // Nome di ogni stato letto dai lettori di schermo (il colore da solo non basta)
    states: { 'smart-auto': 'smart proposto', smart: 'smart fissato', office: 'ufficio fissato', ferie: 'ferie', auto: 'ufficio', holiday: 'festivo', weekend: 'weekend' },
    // Contatore del mese: i segni al posto delle parole (fanno da legenda); le parole restano per i lettori di schermo e nel title
    count: (n, q, f, w) => cnt('smart', 'smart (proposti e fissati)', `${n}/${q}`) + (f ? ' · ' + cnt('ferie', 'ferie', f) : '') + (w ? ` · >${w}/sett.` : ''),
    past: (show, first, last) => `${show ? 'Nascondi' : 'Mostra'} ${first}${last ? ' – ' + last : ''}`,
    less: m => `Uno smart in meno a ${m}`, more: m => `Uno smart in più a ${m}`,
    lessT: 'Uno smart in meno', moreT: 'Uno smart in più',
    reset: 'Reset', resetM: m => `Reset ${m}`,
    day: (g, d, m) => `${g} ${d} ${m}`, over: ', oltre il massimo settimanale',
    // Giorno fisso: solo nel mese m, o (toDec) da lì fino a dicembre
    weekly: (smart, day, m, toDec) => `${smart ? 'smart' : 'ufficio'} ogni ${day} ${toDec ? 'fino a dicembre' : 'di ' + m}`,
    copied: 'Copiato:', notCopied: 'Il browser non permette di copiare: seleziona il testo da qui.', noText: 'In questo mese non ci sono smart né ferie.',
    altWeek: (d, m) => `Smart nella settimana del ${d === 1 ? '1º' : d} ${m}`,
    none: 'Nessuna',
    saveFail: 'Questo browser non salva i dati: ricaricando la pagina le modifiche si perdono. Usa Esporta per tenerne una copia.',
    resetAll: 'Cancellare tutto (ferie, giorni fissati e limiti) e ricominciare da capo?',
    importAsk: 'Sostituire i dati attuali con quelli del file?', badFile: 'File non valido.',
    noStorage: 'Questo browser non permette di salvare i dati.',
    step: (n, tot) => `Passo ${n} di ${tot}`, start: 'Inizia', next: 'Avanti',
    noFrom: 'Scegli prima una data nel campo "dal".', badDate: "Data non valida: controlla l'anno.",
    noDays: 'In quel periodo non ci sono giorni lavorativi (solo weekend o festivi).',
    marked: (a, b, n) => `${n === 1 ? a + ' segnato' : `${a} – ${b}: ${n} giorni segnati`} come ferie. Puoi aggiungerne altre.`,
  },
  en: {
    states: { 'smart-auto': 'suggested WFH', smart: 'fixed WFH', office: 'fixed office', ferie: 'time off', auto: 'office', holiday: 'holiday', weekend: 'weekend' },
    count: (n, q, f, w) => cnt('smart', 'WFH (suggested and fixed)', `${n}/${q}`, 'WFH') + (f ? ' · ' + cnt('ferie', 'time off', f, 'off') : '') + (w ? ` · >${w}/wk` : ''),
    past: (show, first, last) => `${show ? 'Hide' : 'Show'} ${first}${last ? ' – ' + last : ''}`,
    less: m => `One less WFH day in ${m}`, more: m => `One more WFH day in ${m}`,
    lessT: 'One less WFH day', moreT: 'One more WFH day',
    reset: 'Reset', resetM: m => `Reset ${m}`,
    day: (g, d, m) => `${g}, ${m} ${d}`, over: ', over the weekly maximum',
    weekly: (smart, day, m, toDec) => `${smart ? 'WFH' : 'office'} every ${day} ${toDec ? 'until December' : 'in ' + m}`,
    copied: 'Copied:', notCopied: "The browser doesn't allow copying: select the text from here.", noText: 'There are no WFH days or time off in this month.',
    altWeek: (d, m) => `WFH in the week of ${m} ${d}`,
    none: 'None',
    saveFail: "This browser doesn't save data: your changes will be lost when you reload the page. Use Export to keep a copy.",
    resetAll: 'Delete everything (time off, fixed days and limits) and start over?',
    importAsk: 'Replace the current data with the one in the file?', badFile: 'Invalid file.',
    noStorage: "This browser doesn't allow saving data.",
    step: (n, tot) => `Step ${n} of ${tot}`, start: 'Start', next: 'Next',
    noFrom: 'First pick a date in the "from" field.', badDate: 'Invalid date: check the year.',
    noDays: 'There are no working days in that period (only weekends or holidays).',
    marked: (a, b, n) => `${n === 1 ? a : `${a} – ${b}: ${n} days`} marked as time off. You can add more.`,
  },
};

// Scrive i testi della lingua scelta negli elementi con data-i18n. L'italiano è quello di index.html:
// la prima volta se ne tiene una copia (contenuto o attributi), così si può tornare indietro senza ricaricare.
// Gli elementi copiati dal JavaScript (legende delle finestre) vanno creati prima della prima chiamata.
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
