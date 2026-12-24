// Pannello del giorno (#menu su telefono: sale dal basso) e dito che tocca lo schermo, usati nella demo (ferie, giorno fisso, export).
// c1 = fotogramma del primo tocco, c2 = secondo tocco; frame è il tempo della scena. Le posizioni sono in px dello schermo.
import { Easing, spring, useVideoConfig } from 'remotion';
import { lerp } from './anim';
import { cap, useT } from './i18n';
import { C, R, ROUND, SHADOW } from './theme';
import { pressed, SIGN, veil, Weekly } from './ui';

// Dito: un cerchio pieno che entra dal basso, tocca a (il giorno o l'icona) e poi b. scroll = quanto la pagina ha portato su il punto a
const FINGER = 96;
export const Finger: React.FC<{ frame: number; c1: number; c2: number; a: [number, number]; b: [number, number]; scroll?: number }> = ({ frame, c1, c2, a, b, scroll = 0 }) => {
  const move = (from: number, to: number) => lerp(frame, [from, to], [0, 1], Easing.inOut(Easing.cubic));
  const t1 = move(c1 - 24, c1 - 3), t2 = move(c1 + 12, c2 - 5), ay = a[1] - scroll * (1 - t2);
  const x = a[0] + 260 * (1 - t1) + (b[0] - a[0]) * t2, y = ay + 420 * (1 - t1) + (b[1] - ay) * t2;
  // al tocco il dito si schiaccia un attimo e parte un'onda
  const press = Math.min(...[c1, c2].map(c => lerp(frame, [c - 3, c, c + 5], [1, 0.74, 1])));
  const ring = (c: number) => lerp(frame, [c, c + 14], [0, 1]);
  return (
    <div style={{ position: 'absolute', left: x, top: y, opacity: lerp(frame, [c1 - 26, c1 - 20, c2 + 6, c2 + 14], [0, 1, 1, 0]) }}>
      {[c1, c2].map(c => ring(c) > 0 && ring(c) < 1 && (
        <div key={c} style={{ position: 'absolute', width: 180, height: 180, left: -90, top: -90, borderRadius: '50%',
          border: `6px solid ${C.primary}`, opacity: 1 - ring(c), scale: String(0.4 + 0.6 * ring(c)) }} />
      ))}
      <div style={{ position: 'absolute', width: FINGER, height: FINGER, left: -FINGER / 2, top: -FINGER / 2, borderRadius: '50%', boxSizing: 'border-box', scale: String(press),
        background: `color-mix(in srgb, ${C.text} 38%, transparent)`, border: `5px solid ${C.surface}`, boxShadow: '0 4px 14px rgb(0 0 0 / .3)' }} />
    </div>
  );
};

// ---------- Pannello ----------
// Misure di style.css (telefono largo 390px), portate alla larghezza del video
const S = 1080 / 390, SIDE = 16 * S, W = 1080 - 2 * SIDE;
const TOP = 20, TITLE = 34, STATES = 64, RANGE = 48; // px dell'app: bordo alto, titolo, i quattro stati, "ferie per più giorni…"
// Centro dei quattro stati e dei pulsanti del primo giorno fisso, dal bordo alto del pannello: dove tocca il dito
export const STATE_Y = (TOP + TITLE + STATES / 2) * S;
export const WEEKLY_Y = (TOP + TITLE + STATES + 8 + RANGE + 4 + 10 + 22 + 6 + 22) * S;
const ICONS = [SIGN.auto, SIGN.office, SIGN.smart, SIGN.ferie];

// top = dove si ferma il bordo alto: il video mostra solo la parte che serve, il resto continua sotto lo schermo.
// Cosa si tocca in c2: state = numero dello stato, office = "solo ottobre" di "ufficio ogni…"
export const Sheet: React.FC<{ frame: number; c1: number; c2: number; top: number; day: number; weekday: string; state?: number; office?: boolean }> =
  ({ frame, c1, c2, top, day, weekday, state, office }) => {
    const { fps, height } = useVideoConfig();
    const t = useT(), H = height - top;
    // sale con una molla senza rimbalzo; scelto qualcosa, riscende
    const up = spring({ frame: frame - c1 - 2, fps, config: { damping: 200 }, durationInFrames: 12 }) * lerp(frame, [c2 + 4, c2 + 12], [1, 0], Easing.in(Easing.quad));
    if (up <= 0) return null;
    const every = (smart: boolean): [string, string, string] => [t.app.every(smart, weekday), t.app.only(t.october), t.toDec];
    return (
      <div style={{ position: 'absolute', left: 0, right: 0, top, height: H, boxSizing: 'border-box', overflow: 'hidden', padding: `${TOP * S}px ${SIDE}px 0`, translate: `0px ${(1 - up) * (H + 60)}px`,
        borderRadius: `${R.xl}px ${R.xl}px 0 0`, background: C.surfaceHigh, boxShadow: SHADOW.dialog, fontSize: 14 * S, lineHeight: 1.45 }}>
        <div style={{ height: TITLE * S, padding: `0 ${4 * S}px`, boxSizing: 'border-box', fontSize: 16 * S, fontWeight: 600, ...ROUND }}>{cap(t.app.day(weekday, day, t.october))}</div>
        {/* i quattro stati: quello attuale (automatico, finché non si sceglie) è pieno e più tondo */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 2 * S, height: STATES * S, marginBottom: 8 * S }}>
          {t.states.map((name, i) => {
            const current = i === 0, left = i === 0 ? R.lg : R.sm, right = i === 3 || current ? R.lg : R.sm;
            return (
              <div key={name} style={{ display: 'grid', justifyItems: 'center', alignContent: 'center', gap: 6 * S, borderRadius: `${left}px ${right}px ${right}px ${left}px`, fontSize: 13 * S,
                fontWeight: current ? 700 : 500, backgroundColor: current ? C.tonal : C.card, color: current ? C.onTonal : C.text, backgroundImage: i === state ? veil(pressed(frame, c2)) : undefined }}>
                <i style={{ width: 16 * S, height: 16 * S, boxSizing: 'border-box', ...ICONS[i], ...(current && { outline: `${2 * S}px solid ${C.onTonal}`, outlineOffset: 2 * S }) }} />{name}
              </div>
            );
          })}
        </div>
        <div style={{ display: 'grid', placeItems: 'center', height: RANGE * S, marginBottom: 4 * S, fontWeight: 500, color: C.primary }}>{t.range}</div>
        <div style={{ borderTop: `${S}px solid ${C.outlineVariant}`, paddingTop: 9 * S }}>
          <Weekly labels={every(false)} frame={frame} at={c2} pick={office ? 0 : undefined} w={W} k={S} />
        </div>
        <div style={{ paddingTop: 10 * S }}><Weekly smart labels={every(true)} frame={frame} w={W} k={S} /></div>
      </div>
    );
  };
