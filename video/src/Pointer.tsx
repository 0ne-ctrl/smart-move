// Cursore del mouse e menu del giorno (come #menu nell'app), usati nella demo (ferie, giorno fisso, export).
// c1 = fotogramma del primo click, c2 = secondo click; frame è il tempo della scena.
import { Easing, interpolate, spring, useVideoConfig } from 'remotion';
import { useT } from './i18n';
import { CELL } from './Calendar';
import { C, K, R, SHADOW } from './theme';
import { pressed, SIGN, veil } from './ui';

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

// Freccia del mouse: entra dal basso a destra, clicca sul centro del contenitore (il giorno) e poi su b (px da quel centro)
export const Cursor: React.FC<{ frame: number; c1: number; c2: number; b: [number, number] }> = ({ frame, c1, c2, b }) => {
  const move = (a: number, b: number) => interpolate(frame, [a, b], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const t1 = move(c1 - 24, c1 - 3), t2 = move(c1 + 8, c2 - 5);
  const x = 340 * (1 - t1) + b[0] * t2, y = 560 * (1 - t1) + b[1] * t2;
  // "pressione": il cursore si rimpicciolisce un attimo a ogni click
  const press = Math.min(...[c1, c2].map(c => interpolate(frame, [c - 3, c, c + 4], [1, 0.82, 1], clamp)));
  const ring = (c: number) => interpolate(frame, [c, c + 14], [0, 1], clamp);
  return (
    <div style={{ position: 'absolute', left: '50%', top: '50%', translate: `${x}px ${y}px`, zIndex: 20,
      opacity: interpolate(frame, [c1 - 26, c1 - 20, c2 + 26, c2 + 38], [0, 1, 1, 0], clamp) }}>
      {[c1, c2].map(c => ring(c) > 0 && ring(c) < 1 && (
        <div key={c} style={{ position: 'absolute', width: 120, height: 120, left: -60, top: -60, borderRadius: '50%',
          border: `5px solid ${C.primary}`, opacity: 1 - ring(c), scale: String(0.2 + ring(c)) }} />
      ))}
      <svg width="78" height="78" viewBox="0 0 24 24" style={{ position: 'absolute', left: -13, top: -6.5, scale: String(press), transformOrigin: '13px 6.5px',
        filter: 'drop-shadow(0 4px 6px rgb(0 0 0 / .3))' }}>
        <path d="M4 2l16 11.5-7 1.3L9 22z" style={{ fill: C.text, stroke: C.surface }} strokeWidth="1.4" strokeLinejoin="round" />
      </svg>
    </div>
  );
};

// Segno di ogni voce del menu: le quattro di t.menu, poi le due del giorno fisso
const ICONS = [SIGN.auto, SIGN.office, SIGN.smart, SIGN.ferie, SIGN.office, SIGN.smart];

// Menu del giorno, sopra la casella e allineato a sinistra: automatico / ufficio / smart / ferie / ufficio ogni… / smart ogni….
// Nell'app ci sono altre due voci (ferie per più giorni, anche nei mesi dopo): il video non le usa e le lascia fuori.
// pick = numero della voce cliccata in c2
const ROW = 78, PAD = 4 * K, SEP = 13 * K, LIFT = 12; // altezza di una voce, bordo, spazio prima del giorno fisso, distanza dal giorno
const FIXED = 4;                                      // prima voce del giorno fisso
export const Menu: React.FC<{ frame: number; c1: number; c2: number; weekday: string; pick: number }> = ({ frame, c1, c2, weekday, pick }) => {
  const { fps } = useVideoConfig();
  const t = useT();
  const open = spring({ frame: frame - c1 - 2, fps, config: { damping: 18 } }) * interpolate(frame, [c2 + 3, c2 + 10], [1, 0], clamp);
  if (open <= 0.01) return null;
  const items = [...t.menu, t.weekly(weekday), t.weeklySmart(weekday)];
  return (
    <div style={{ position: 'absolute', bottom: '100%', left: 0, translate: `-8px ${-LIFT}px`, padding: PAD, borderRadius: R.lg, minWidth: 330,
      background: C.surfaceHigh, boxShadow: SHADOW.menu, opacity: Math.min(1, open), scale: String(interpolate(open, [0, 1], [0.9, 1])), transformOrigin: 'bottom left',
      whiteSpace: 'nowrap', fontSize: 40, fontWeight: 400, color: C.text }}>
      {items.map((x, i) => {
        // voce attuale (automatico, finché non si sceglie): piena e più tonda; quella cliccata prende il velo
        const current = i === 0 && frame < c2, first = i === 0, last = i === items.length - 1;
        return (
          <div key={x} style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 28, height: ROW, padding: '0 46px 0 34px',
            borderRadius: current ? R.md : `${first ? R.md : R.xs}px ${first ? R.md : R.xs}px ${last ? R.md : R.xs}px ${last ? R.md : R.xs}px`,
            marginTop: i === FIXED ? SEP : 0, backgroundColor: current ? C.tonal : undefined, backgroundImage: i === pick ? veil(pressed(frame, c2)) : undefined,
            color: current ? C.onTonal : C.text, fontWeight: current ? 700 : 400 }}>
            {/* riga di separazione prima del giorno fisso */}
            {i === FIXED && <div style={{ position: 'absolute', left: 34, right: 34, top: -SEP / 2, height: 3, background: C.outlineVariant }} />}
            <i style={{ width: 42, height: 42, flex: 'none', boxSizing: 'border-box', ...ICONS[i] }} />{x}
          </div>
        );
      })}
    </div>
  );
};
// Centro della voce i, in px dal centro del giorno: è dove va a cliccare il cursore (x a piacere)
export const menuRow = (i: number) => -(CELL / 2 + LIFT + PAD + (5 - i + 0.5) * ROW + (i < FIXED ? SEP : 0));
