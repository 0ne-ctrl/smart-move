// ============================================================
// ANIMAZIONI DI BASE, in comune tra i due trailer (video e video-v2)
// ============================================================
import { interpolate } from 'remotion';

type Easing = (t: number) => number;

// Valore al fotogramma f: passa da un numero di o al successivo tra i fotogrammi di i, e resta fermo prima e dopo
export const lerp = (f: number, i: number[], o: number[], easing?: Easing) =>
  interpolate(f, i, o, { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing });

// Tempo che scorre normale fino al fotogramma "at", poi rallenta e in "len" fotogrammi si ferma: per ciò che gira e deve fermarsi dolcemente
export const settle = (f: number, at: number, len = 30) => Math.min(f, at) + len / 2 * (1 - (1 - lerp(f, [at, at + len], [0, 1])) ** 2);

// "Colpo" su un battito: l'elemento compare grande (from) e si assesta in 5 fotogrammi.
// Ogni trailer ha la sua curva: vedi punch nei due timing.ts
export const punchWith = (easing: Easing) => (frame: number, at: number, from = 1.5) => ({
  opacity: lerp(frame, [at, at + 2], [0, 1]),
  scale: String(lerp(frame, [at, at + 5], [from, 1], easing)),
});
