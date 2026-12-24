// ============================================================
// DATI DEL PROMO v2: i piani veri dietro ogni scena, calcolati con la logica dell'app (js/plan.js).
// I tipi e il piano di un mese sono in comune col primo trailer (../video/src/plan.ts).
// ============================================================
import * as app from '../../js/plan.js';
import { type Day, type Mode, type Ov, planMonth, QUOTA, smartWi } from '../../video/src/plan';

export { type Day, monthPlan, QUOTA, type State, withWeekly } from '../../video/src/plan';

const holidays = app.holidays as (y: number) => Set<string>;
const wIndex = app.wIndex as (y: number, m: number, d: number) => number | null;
export const ferieRange = app.ferieRange as (from: string, to?: string) => string[];

// Giorni lavorativi dell'anno (feriali meno festività): 254 nel 2026 in Italia
export const workdays = (y: number) => {
  let n = 0;
  for (let m = 0; m < 12; m++) for (let d = 1; d <= new Date(Date.UTC(y, m + 1, 0)).getUTCDate(); d++)
    if (wIndex(y, m, d) !== null && !holidays(y).has(app.iso(y, m, d))) n++;
  return n;
};

// I 12 mesi come li disegna render() dell'app: gli smart di ogni mese passano al successivo
export function yearPlan(y: number, ov: Ov = {}, mode: Mode = 'alterni') {
  let prev = smartWi(planMonth(y - 1, 11, ov, false, [], QUOTA, mode));
  return Array.from({ length: 12 }, (_, m) => {
    const days = planMonth(y, m, ov, false, prev, QUOTA, mode);
    prev = smartWi(days);
    return days;
  });
}

// Passaggio da un piano all'altro: gli smart che spariscono "volano" su quelli nuovi.
// Prima si accoppiano nella stessa riga del calendario (stessa settimana), poi quelli rimasti, in ordine di data.
export function flights(before: Day[], after: Day[], row: (d: number) => number) {
  const isS = (x: Day) => x.state.startsWith('smart');
  const gone = before.filter((x, i) => isS(x) && !isS(after[i])).map(x => x.d);
  const come = after.filter((x, i) => isS(x) && !isS(before[i])).map(x => x.d);
  const pairs: [number, number][] = [];
  for (const g of [...gone]) {
    const k = come.findIndex(c => row(c) === row(g));
    if (k >= 0) { pairs.push([g, come[k]]); come.splice(k, 1); gone.splice(gone.indexOf(g), 1); }
  }
  gone.forEach((g, i) => pairs.push([g, come[i]]));
  return pairs.sort((a, b) => a[0] - b[0]);
}
