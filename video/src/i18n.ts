// ============================================================
// TESTI DEL VIDEO in italiano e inglese. La lingua arriva dalla composizione (Root.tsx, prop "lang")
// tramite LangContext; le scene leggono i testi con useT().
// ============================================================
import { createContext, useContext } from 'react';

export type Lang = 'it' | 'en';

// In comune con l'altro trailer (video-v2/src/i18n.ts): calendario, nomi dei due schemi, chiusura
export const COMMON = {
  it: {
    months: ['Gennaio', 'Febbraio', 'Marzo', 'Aprile', 'Maggio', 'Giugno', 'Luglio', 'Agosto', 'Settembre', 'Ottobre', 'Novembre', 'Dicembre'],
    dow: ['L', 'M', 'M', 'G', 'V', 'S', 'D'],
    events: (n: number) => `${n} eventi`,
    seg: ['Giorni alterni', 'Vicino al weekend'],
    outro: ['Gratis, senza account.', 'I dati restano nel tuo browser.'],
  },
  en: {
    months: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
    dow: ['M', 'T', 'W', 'T', 'F', 'S', 'S'],
    events: (n: number) => `${n} events`,
    seg: ['Alternate days', 'Near the weekend'],
    outro: ['Free, no account.', 'Your data stays in your browser.'],
  },
};

const it = {
  ...COMMON.it,
  // Hook: la domanda (una riga per battito; l'ultima colorata) e i 16 dubbi, nell'ordine di CHIPS in Hook.tsx
  question: ['Quando vado', 'in ufficio', 'questo', 'mese?'],
  chips: ['lunedì?', 'max 3 a settimana', 'ferie', '10 al mese', 'il ponte?', 'Pasquetta', 'mercoledì?', 'riunione giovedì',
    'ufficio?', 'smart?', 'ferie ad agosto', '4 ottobre', 'giovedì?', 'venerdì?', 'settimana a cavallo', '…boh'],
  think: 'Ci pensa',
  tagline: ['Lo smart working', 'si pianifica da solo'],
  // Menu del giorno, come #menu dell'app (stesso ordine e testi): automatico, ufficio, smart, ferie, poi il giorno fisso
  menu: ['automatico', 'ufficio', 'smart', 'ferie'],
  weekly: (day: string) => `ufficio ogni ${day} di ottobre`,
  weeklySmart: (day: string) => `smart ogni ${day} di ottobre`,
  tuesday: 'martedì', monday: 'lunedì',
  // Legenda dei segni
  legend: { 'smart-auto': 'smart proposto', office: 'ufficio fissato', ferie: 'ferie' },
  // Demo: titolo e sottotitolo dei cinque momenti
  captions: [['Decidi tu i limiti', 'smart al mese e massimo a settimana'], ['Segna le ferie', 'il piano si ricalcola da solo'],
    ['Due schemi', 'smart distanziati o weekend lunghi'], ['Un giorno fisso', 'ufficio ogni lunedì del mese'],
    ['Nel tuo calendario', 'Google, Outlook o Apple Calendar']],
  steppers: ['Giorni di smart al mese', 'Massimo a settimana'],
  // Finestra dell'export ed eventi nel calendario
  exportTitle: 'Esporta un mese',
  fields: [['Mese', 'Ottobre 2026'], ['Testo degli smart', 'Smart'], ['Testo delle ferie', 'Ferie']],
  cancel: 'Annulla', download: 'Scarica',
};

const en: typeof it = {
  ...COMMON.en,
  question: ['Office', 'or home', 'this', 'month?'],
  chips: ['Monday?', 'max 3 a week', 'time off', '10 a month', 'long weekend?', 'Thanksgiving', 'Wednesday?', 'Thursday meeting',
    'office?', 'WFH?', 'summer vacation', 'Bank holiday', 'Thursday?', 'Friday?', 'month-end week', '…dunno'],
  think: 'Leave it to',
  tagline: ['WFH days', 'that plan themselves'],
  menu: ['automatic', 'office', 'WFH', 'time off'],
  weekly: day => `office every ${day} in October`,
  weeklySmart: day => `WFH every ${day} in October`,
  tuesday: 'Tuesday', monday: 'Monday',
  legend: { 'smart-auto': 'suggested WFH', office: 'fixed office', ferie: 'time off' },
  captions: [['You set the limits', 'WFH days per month and max per week'], ['Mark your time off', 'the plan recalculates itself'],
    ['Two patterns', 'spread-out WFH or long weekends'], ['A fixed day', 'office every Monday of the month'],
    ['In your calendar', 'Google, Outlook or Apple Calendar']],
  steppers: ['WFH days per month', 'Max per week'],
  exportTitle: 'Export a month',
  fields: [['Month', 'October 2026'], ['WFH text', 'WFH'], ['Time off text', 'Time off']],
  cancel: 'Cancel', download: 'Download',
};

export const LangContext = createContext<Lang>('it');
export const useT = () => ({ it, en })[useContext(LangContext)];
