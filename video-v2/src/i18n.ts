// ============================================================
// TESTI DEL PROMO v2 in italiano e inglese (la lingua arriva dalla composizione, come nel primo trailer,
// con cui ha in comune i testi di COMMON)
// ============================================================
import { useContext } from 'react';
import { COMMON, LangContext } from '../../video/src/i18n';

export { type Lang, LangContext } from '../../video/src/i18n';

const it = {
  ...COMMON.it,
  // Conteggio: i numeri veri del 2026 (calcolati in plan.ts)
  workdays: 'giorni di lavoro nel 2026',
  smartDays: 'da fare in smart',
  which: 'Quali?',
  tagline: 'Lo smart working si pianifica da solo',
  // Titolo e sottotitolo di ogni momento del mese
  rhythm: ['Ha un ritmo', 'lun-mer-ven, poi mar-gio: mai due di fila'],
  ferie: ['Segna le ferie', 'il piano si riscrive da solo'],
  weekend: ['Weekend lunghi', 'smart vicino a sabato e domenica'],
  fixed: ['Un giorno fisso', 'sempre in ufficio, da qui a dicembre'],
  export: ['Nel tuo calendario', 'Google, Outlook o Apple'],
  year: ['Tutto il 2026', 'già pianificato'],
  week: (n: number) => `${n}/3 questa settimana`,
  days: (n: number) => `${n} giorni`,
  weekly: 'ufficio ogni lunedì fino a dicembre', // come la voce del menu dell'app
  smart: 'Smart', ferieEv: 'Ferie',
};

const en: typeof it = {
  ...COMMON.en,
  workdays: 'workdays in 2026',
  smartDays: 'of them from home',
  which: 'Which ones?',
  tagline: 'WFH days that plan themselves',
  rhythm: ['It has a rhythm', 'Mon-Wed-Fri, then Tue-Thu, never in a row'],
  ferie: ['Mark your time off', 'the plan rewrites itself'],
  weekend: ['Long weekends', 'WFH next to Saturday and Sunday'],
  fixed: ['A fixed day', 'always at the office, until December'],
  export: ['In your calendar', 'Google, Outlook or Apple'],
  year: ['All of 2026', 'already planned'],
  week: n => `${n}/3 this week`,
  days: n => `${n} days`,
  weekly: 'office every Monday until December',
  smart: 'WFH', ferieEv: 'Time off',
};

export const useT = () => ({ it, en })[useContext(LangContext)];
