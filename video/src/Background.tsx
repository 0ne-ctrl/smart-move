// ============================================================
// SFONDO DEL TRAILER: colori pieni e forme di Material al posto degli aloni sfumati.
// Ogni sezione ha il suo fondo; il cambio cade sul battere: una forma parte dal centro e riempie lo schermo col colore nuovo.
// frame = fotogramma del trailer (non della scena).
// ============================================================
import { AbsoluteFill, Easing, interpolate } from 'remotion';
import { Shape, type ShapeName } from './shapes';
import { C, mix } from './theme';
import { BAR, BEAT, DEMO, LOGO, OUTRO, SPRING } from './timing';

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const W = 1080, H = 1920;

// Blu pieno per logo e chiusura; tinta = le due forme negli angoli, un tono sopra il fondo
const BLUE = { scheme: 'light', color: C.primaryContainer, tint: mix(C.primaryContainer, C.primary, 0.16) };
type Section = { from: number; scheme: string; color: string; tint: string; wipe: ShapeName };
const SECTIONS: Section[] = [
  { from: 0, scheme: 'dark', color: C.surface, tint: C.surfaceHigh, wipe: 'cookie9' },
  { from: LOGO, ...BLUE, wipe: 'softBurst' },
  { from: DEMO, scheme: 'light', color: C.surface, tint: C.surfaceContainer, wipe: 'cookie9' },
  { from: OUTRO, ...BLUE, wipe: 'sunny' },
];
// Le forme negli angoli si trasformano ogni 2 battute, all'inizio di ogni momento della demo
const CORNERS: ShapeName[] = ['cookie9', 'cookie4', 'sunny', 'cookie12', 'softBurst'];
const STEP = 2 * BAR, WIPE = 12;

export const Background: React.FC<{ frame: number }> = ({ frame }) => {
  const now = SECTIONS.reduce((last, s, i) => frame >= s.from ? i : last, 0);
  const { from, color, tint, scheme, wipe } = SECTIONS[now], before = SECTIONS[Math.max(0, now - 1)];
  const grow = now ? interpolate(frame, [from - 1, from + WIPE], [0, 1], { ...clamp, easing: Easing.out(Easing.quad) }) : 1;
  // Dal drop in poi le forme si gonfiano a ogni cassa
  const beat = now ? 1 + 0.07 * Math.exp(-(frame % BEAT) / 4) : 1;
  // La demo comincia a metà di un passo: si conta da lì, così le trasformazioni cadono sui suoi momenti
  const t = frame - DEMO + 3 * STEP, k = Math.floor(t / STEP);
  const morph = interpolate(t % STEP, [0, 12], [0, 1], { ...clamp, easing: SPRING });
  const corner = (shift: number) => ({ name: CORNERS[(k + shift) % 5], to: CORNERS[(k + shift + 1) % 5], p: morph, color: tint });
  return (
    <AbsoluteFill style={{ background: grow < 1 ? before.color : color, colorScheme: grow < 1 ? before.scheme : scheme, overflow: 'hidden' }}>
      <AbsoluteFill style={{ colorScheme: scheme }}>
        {grow < 1 && <Shape name={wipe} x={W / 2} y={H / 2} r={1750 * grow} turn={60 * grow} color={color} />}
        <Shape {...corner(0)} x={W * 0.92} y={H * 0.08} r={430 * beat * grow} turn={frame * 0.25} />
        <Shape {...corner(2)} x={W * 0.06} y={H * 0.93} r={500 * beat * grow} turn={-frame * 0.2} />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
