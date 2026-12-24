// ============================================================
// LOGICA DI SMART MOVE: la stessa dell'app, importata da js/plan.js (niente copia da tenere allineata).
// Qui restano solo i tipi e il piano dell'anno e del mese che mostrano i video.
// Li usa anche il secondo trailer (video-v2/src/plan.ts).
// Limiti predefiniti dell'app: 10 smart al mese, massimo 3 a settimana.
// ============================================================
import * as app from '../../js/plan.js';

export const QUOTA: number = app.QUOTA;

export type State = 'weekend' | 'holiday' | 'ferie' | 'office' | 'smart' | 'smart-auto' | 'auto';
export type Day = { d: number; key: string; wi: number; state: State; over?: boolean };
type Mode = 'alterni' | 'weekend';
type Ov = Record<string, State>;

// plan.js è JavaScript: qui gli si danno i tipi
const planMonth = app.planMonth as (y: number, m: number, ov: Ov, flip: boolean, prev?: number[], quota?: number, mode?: Mode) => Day[];
const smartWi = app.smartWi as (days: Day[]) => number[];
// Giorno fisso: copia di ov con "office" sui giorni della settimana scelti (1 = lunedì … 5 = venerdì), mese per mese: { "AAAA-MM": [1] }
export const withWeekly = app.withWeekly as (ov: Ov, wd: Record<string, number[]>, y: number) => Ov;

export const isSmart = (state: string) => app.isSmart({ state });

// I 12 mesi come li mostra l'app: come render(), passa gli smart di ogni mese al successivo
// partendo dal dicembre dell'anno prima. Così le settimane a cavallo tornano uguali all'app.
export function yearPlan(y: number, ov: Ov = {}, mode: Mode = 'alterni') {
  let prev = smartWi(planMonth(y - 1, 11, ov, false, [], QUOTA, mode));
  return Array.from({ length: 12 }, (_, m) => {
    const days = planMonth(y, m, ov, false, prev, QUOTA, mode);
    prev = smartWi(days);
    return days;
  });
}
// Un mese solo (m da 0)
export const monthPlan = (y: number, m: number, ov?: Ov, mode?: Mode) => yearPlan(y, ov, mode)[m];
