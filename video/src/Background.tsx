// ============================================================
// SFONDO DEI TRAILER (video e video-v2): colori pieni e forme di Material al posto degli aloni sfumati.
// Ogni sezione ha il suo fondo; il cambio cade sul battere: una forma parte dal centro e riempie lo schermo col colore nuovo.
// ============================================================
import { AbsoluteFill, Easing, useVideoConfig } from 'remotion';
import { lerp, settle } from './anim';
import { Shape, type ShapeName } from './shapes';
import { C, mix, SPRING } from './theme';

// I tre fondi: scuro, chiaro (i due temi dell'app) e blu pieno per logo e chiusura.
// tint = le due forme negli angoli, un tono sopra il fondo
const TONES = {
  dark: { scheme: 'dark', color: C.surface, tint: C.surfaceHigh },
  light: { scheme: 'light', color: C.surface, tint: C.surfaceContainer },
  blue: { scheme: 'light', color: C.primaryContainer, tint: mix(C.primaryContainer, C.primary, 0.16) },
};
// Sezioni in ordine di tempo: da quale fotogramma, che fondo, con che forma arriva (la prima c'è già)
export type Section = { from: number; tone: keyof typeof TONES; wipe: ShapeName };

// Le forme negli angoli si trasformano una nell'altra ogni "step" fotogrammi, contati a partire da "start"
const CORNERS: ShapeName[] = ['cookie9', 'cookie4', 'sunny', 'cookie12', 'softBurst'];
const WIPE = 12;

// Respiro delle forme: appena percettibile (3%), sale in 3 fotogrammi e sfuma piano; p = fotogrammi dall'ultimo battito
const breathe = (p: number) => 1 + 0.03 * (p / 3) * Math.exp(1 - p / 3);

// frame = fotogramma del trailer (non della scena); beat = fotogrammi di un battito; hit = colpo finale: da lì lo sfondo si ferma
export const Background: React.FC<{ frame: number; sections: Section[]; beat: number; start: number; step: number; hit: number }> = ({ frame, sections, beat, start, step, hit }) => {
  const { width: W, height: H } = useVideoConfig();
  const now = sections.reduce((last, s, i) => frame >= s.from ? i : last, 0);
  const { from, wipe } = sections[now], { color, tint, scheme } = TONES[sections[now].tone], before = TONES[sections[Math.max(0, now - 1)].tone];
  const grow = now ? lerp(frame, [from - 1, from + WIPE], [0, 1], Easing.out(Easing.quad)) : 1;
  // Dal drop in poi le forme respirano un battito sì e uno no; l'ultima volta sul colpo finale, dove smettono anche di girare
  const kick = now ? breathe(frame < hit ? frame % (2 * beat) : frame - hit) : 1, turn = settle(frame, hit);
  const t = frame - start + 3 * step, k = Math.floor(t / step); // 3 passi in più: prima di start ce ne stanno meno, così t non è mai negativo
  const morph = lerp(t % step, [0, 12], [0, 1], SPRING);
  const corner = (shift: number) => ({ name: CORNERS[(k + shift) % 5], to: CORNERS[(k + shift + 1) % 5], p: morph, color: tint });
  return (
    <AbsoluteFill style={{ background: grow < 1 ? before.color : color, colorScheme: grow < 1 ? before.scheme : scheme, overflow: 'hidden' }}>
      <AbsoluteFill style={{ colorScheme: scheme }}>
        {grow < 1 && <Shape name={wipe} x={W / 2} y={H / 2} r={1750 * grow} turn={60 * grow} color={color} />}
        <Shape {...corner(0)} x={W * 0.92} y={H * 0.08} r={430 * kick * grow} turn={turn * 0.25} />
        <Shape {...corner(2)} x={W * 0.06} y={H * 0.93} r={500 * kick * grow} turn={-turn * 0.2} />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
