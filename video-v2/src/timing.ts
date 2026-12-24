// ============================================================
// TEMPO DEL PROMO v2, uguale a scripts/suoni.mjs: 120 BPM, 1 battito = 15 fotogrammi, 1 battuta = 60.
// Ogni scena inizia su una battuta, ogni animazione su un battito, un ottavo (7,5) o un sedicesimo.
// ============================================================
import { Easing } from 'remotion';
import { lerp, punchWith } from '../../video/src/anim';

export const BEAT = 15, BAR = 4 * BEAT, EIGHTH = BEAT / 2;
// Scene (fotogrammi): conteggio 0 · anno 120 · drop 240 · mese 300 · chiusura 840 · fine 960
export const YEAR = 2 * BAR, DROP = 4 * BAR, MONTH = 5 * BAR, OUTRO = 14 * BAR, END = 16 * BAR;

export const ease = Easing.bezier(0.65, 0, 0.35, 1), out = Easing.bezier(0.16, 1, 0.3, 1);
export { lerp };
// "Colpo" su un battito, come nel primo trailer ma con una curva più morbida
export const punch = punchWith(out);
