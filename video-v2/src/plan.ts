// ============================================================
// DATI DEL PROMO v2: i piani veri dietro ogni scena, calcolati con la logica dell'app (js/plan.js).
// I tipi e i piani di un mese e di un anno sono in comune col primo trailer (../video/src/plan.ts).
// ============================================================
import * as app from '../../js/plan.js';
import { type Day, isSmart, yearPlan } from '../../video/src/plan';

export { type Day, isSmart, monthPlan, QUOTA, type State, withWeekly, yearPlan } from '../../video/src/plan';

// Le ferie del video: la settimana del 12 ottobre
const ferieRange = app.ferieRange as (from: string, to?: string) => string[];
export const FERIE = Object.fromEntries(ferieRange('2026-10-12', '2026-10-16').map(k => [k, 'ferie' as const]));

// Giorni lavorativi dell'anno (feriali meno festività): 254 nel 2026 in Italia
export const workdays = (y: number) => yearPlan(y).flat().filter(x => x.state !== 'weekend' && x.state !== 'holiday').length;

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
