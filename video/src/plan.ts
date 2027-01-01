// ============================================================
// LOGICA DI SMART MOVE: la stessa dell'app, importata da js/plan.js e js/store.js (niente copia da tenere allineata).
// Qui restano solo i tipi e i piani della demo. I tipi li usa anche il secondo trailer (video-v2/src/plan.ts).
// Limiti predefiniti dell'app: 10 smart al mese, massimo 3 a settimana.
// ============================================================
import * as app from '../../js/plan.js';
import { Store } from '../../js/store.js';

export const QUOTA: number = app.QUOTA;

export type State = 'weekend' | 'holiday' | 'ferie' | 'office' | 'smart' | 'smart-auto' | 'auto';
export type Day = { d: number; key: string; wi: number; state: State; over?: boolean };

export const isSmart = (state: string) => app.isSmart({ state });

// Cosa si sposta passando da un anno pianificato all'altro, come lo dice l'avviso dell'app (moves in js/plan.js e renderChange in
// js/calendar.js): n = quanti smart hanno cambiato giorno, marks = giorni dove ne è arrivato uno ('moved') e che ha lasciato ('left')
export type Moved = 'moved' | 'left';
export function moves(before: Day[][], after: Day[][]) {
  const states = (plan: Day[][]) => new Map(plan.flat().map(x => [x.key, x.state])), { n, to, from } = app.moves(states(before), states(after));
  return { n, marks: new Map<string, Moved>([...to.map(k => [k, 'moved'] as const), ...from.map(k => [k, 'left'] as const)]) };
}

// Uno Store dell'app coi dati saved, che non salva niente: nei video non c'è il browser. Lo usa anche il secondo trailer
export function videoStore(saved: object = {}) {
  const store = new Store({ get: () => null, set: () => true, del: () => {}, keep: () => {} });
  store.load(saved);
  return store;
}

// Ottobre 2026 dopo ogni modifica della demo, nell'ordine in cui si vede. Le modifiche passano dallo Store dell'app, con oggi fermo
// al primo ottobre: così oggi non cambia mai, come nell'app (vedi hold in js/store.js).
// Per ogni passo: il mese prima e dopo, e cosa si è spostato nei 12 mesi mostrati (vedi moves)
const TODAY = '2026-10-01';
export function changes(steps: ((s: Store) => void)[]) {
  const store = videoStore();
  const shown = () => store.months(2026, 21).slice(9).map(x => x.days as Day[]); // da ottobre a settembre dopo
  return steps.map(change => {
    const before = shown();
    store.hold(store.months(2026)[9], TODAY);
    change(store);
    const after = shown();
    return { before: before[0], after: after[0], ...moves(before, after) };
  });
}
