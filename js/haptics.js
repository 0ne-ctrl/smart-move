// ============================================================
// VIBRAZIONE: colpetti brevissimi sul telefono, solo per confermare le scelte (giorno segnato, −/+, annulla).
// Funziona nei browser Android come Chrome; Safari su iPhone non la permette ai siti: lì non succede niente.
// ============================================================
import { prefs } from './store.js';

// Durate in millesimi di secondo; nel doppio tic il numero in mezzo è la pausa. Più brevi di così molti telefoni non le fanno sentire
const BUZZ = { tap: 20, tick: 15, limit: [15, 70, 15] };

// canBuzz = questo dispositivo può vibrare. Accesa finché non la spegni dalle impostazioni, separata dai suoni
// (scelta salvata a parte, "Reset tutto" non la tocca)
export let canBuzz = false, hapticsOn = true;
export function startHaptics() {
  // Chrome sul computer accetta il comando ma non vibra: serve anche uno schermo che si usa soprattutto col dito
  canBuzz = 'vibrate' in navigator && matchMedia('(pointer: coarse)').matches;
  hapticsOn = prefs.get('haptics') !== '0';
}
export function toggleHaptics() {
  hapticsOn = !hapticsOn;
  prefs.set('haptics', hapticsOn ? '1' : '0');
  buzz('tap'); // accendendola se ne sente subito un esempio
}

// tap = giorno segnato o modifica annullata, tick = un passo di −/+, limit = −/+ arrivato in fondo
export function buzz(name) { if (canBuzz && hapticsOn) navigator.vibrate(BUZZ[name]); }
// Un passo di −/+: atLimit lo dicono stepMonthQuota e stepLimit dello store
export const buzzStep = atLimit => buzz(atLimit ? 'limit' : 'tick');
