// ============================================================
// DATI DEL PROMO v2: i piani veri dietro ogni scena, calcolati con la logica dell'app (js/store.js e js/plan.js).
// I tipi e il conto degli smart spostati sono in comune col primo trailer (../video/src/plan.ts).
// ============================================================
import * as app from '../../js/plan.js';
import { type Day, isSmart, type State, videoStore } from '../../video/src/plan';

export { type Day, isSmart, moves, QUOTA, type State } from '../../video/src/plan';

// L'anno del video (scelto da one-ctrl il 24/12/2026: quello che viene) e il suo ottobre, il mese delle scene al centro.
// Se lo cambi ricontrolla ottobre: le due settimane del ritmo, le ferie qui sotto e il numero di righe in Month.tsx
export const YEAR = 2027, OCTOBER = `${YEAR}-10`;

type Mode = 'alterni' | 'weekend';

// I 12 mesi dell'anno y come li mostra l'app, calcolati dal suo Store (months in js/store.js). ov = scelte a mano,
// wd = giorni fissi in ufficio mese per mese (1 = lunedì … 5 = venerdì): { "AAAA-MM": [1] }
export function yearPlan(y: number, ov: Record<string, State> = {}, mode: Mode = 'alterni', wd: Record<string, number[]> = {}) {
  return videoStore({ ov, mode, wd }).months(y).map(x => x.days as Day[]);
}

// Le ferie del video: la settimana dell'11 ottobre
const workdaysBetween = app.workdays as (from: string, to?: string) => string[];
export const FERIE = Object.fromEntries(workdaysBetween(`${OCTOBER}-11`, `${OCTOBER}-15`).map(k => [k, 'ferie' as const]));

// Giorni lavorativi dell'anno (feriali meno festività): 254 nel 2027 in Italia
export const workdays = () => yearPlan(YEAR).flat().filter(x => x.state !== 'weekend' && x.state !== 'holiday').length;

// Passaggio da un piano all'altro: gli smart che spariscono "volano" su quelli nuovi.
// Prima si accoppiano nella stessa riga del calendario (stessa settimana), poi quelli rimasti, in ordine di data.
export function flights(before: Day[], after: Day[], row: (d: number) => number) {
  const gone = before.filter((x, i) => isSmart(x.state) && !isSmart(after[i].state)).map(x => x.d);
  const come = after.filter((x, i) => isSmart(x.state) && !isSmart(before[i].state)).map(x => x.d);
  const pairs: [number, number][] = [];
  for (const g of [...gone]) {
    const k = come.findIndex(c => row(c) === row(g));
    if (k >= 0) { pairs.push([g, come[k]]); come.splice(k, 1); gone.splice(gone.indexOf(g), 1); }
  }
  gone.forEach((g, i) => pairs.push([g, come[i]]));
  return pairs.sort((a, b) => a[0] - b[0]);
}
