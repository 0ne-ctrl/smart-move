// ============================================================
// CALENDARIO DI UN MESE, disegnato come nell'app (style.css, classi .d, .smart, .ferie…)
// Le misure dell'app sono moltiplicate per K (theme.tsx): la casella passa da 40px a 114px.
// ============================================================
import { interpolate } from 'remotion';
import { useT } from './i18n';
import { C, FONT, K, R, ROUND } from './theme';
import type { Day, State } from './plan';

export const CELL = 114; // lato della casella di un giorno
const GAP = 6;

// Segno di uno stato (il ::before delle caselle): tratteggio = proposto, timbro tondo = smart fissato,
// timbro quadrato = ufficio fissato, evidenziatore = ferie. p = comparsa da 0 a 1, come le animazioni stamp e sweep dell'app
export const Mark: React.FC<{ state: State; p?: number }> = ({ state, p = 1 }) => {
  if (p <= 0) return null;
  const base: React.CSSProperties = { position: 'absolute', inset: 4 * K, borderRadius: '50%', opacity: Math.min(1, p), scale: String(interpolate(p, [0, 1], [0.4, 1])) };
  const stamp: React.CSSProperties = { ...base, inset: 5 * K };
  switch (state) {
    case 'smart-auto': return <div style={{ ...base, background: C.tonal, border: `${K}px dashed ${C.onTonal}` }} />;
    case 'smart': return <div style={{ ...stamp, background: C.primary }} />;
    case 'office': return <div style={{ ...stamp, borderRadius: '28%', background: C.surfaceHighest, border: `${K}px solid ${C.text}` }} />;
    case 'holiday': return <div style={{ ...base, background: C.holiday }} />;
    // Evidenziatore: capsula bassa che sborda di poco e si stende da sinistra.
    // shortcut: angoli interni dritti tra ferie consecutive non gestiti, il video ne mostra una sola; gestirli se ne mostra di più (vedi video-v2/src/fx/Mark.tsx)
    case 'ferie': return <div style={{ ...base, inset: `22% ${-K}px`, borderRadius: 999, background: C.ferie, scale: `${interpolate(p, [0, 1], [0.2, 1])} 1`, transformOrigin: 'left' }} />;
    default: return null;
  }
};

// Gli stessi segni in piccolo, per il menu e la legenda (lì le ferie sono un cerchio, come nell'app)
export const SIGN = {
  auto: { borderRadius: '50%', border: `3px dashed ${C.outline}` },
  'smart-auto': { borderRadius: '50%', background: C.tonal, border: `3px dashed ${C.onTonal}` },
  office: { borderRadius: '28%', background: C.surfaceHighest, border: `3px solid ${C.text}` },
  smart: { borderRadius: '50%', background: C.primary },
  ferie: { borderRadius: '50%', background: C.ferie },
};

// Colore e peso del numero per ogni stato (la variabile --ink dell'app)
export const INK: Record<State, string> = {
  weekend: C.muted, holiday: C.onHoliday, ferie: C.onFerie, office: C.text, smart: C.onPrimary, 'smart-auto': C.onTonal, auto: C.text,
};
const bold = (s: State) => s === 'smart' || s === 'holiday' || s === 'office';

type Props = {
  y: number; m: number;
  days: Day[];
  prevDays?: Day[];           // piano di prima: ogni giorno passa dal vecchio segno al nuovo
  p?: (key: string) => number; // avanzamento 0→1 del passaggio, per giorno
  overlay?: Record<string, React.ReactNode>; // cose disegnate sopra un giorno (cursore, menu)
  label?: React.ReactNode;    // contatore a destra del nome del mese
};

export const Calendar: React.FC<Props> = ({ y, m, days, prevDays, p = () => 1, overlay = {}, label }) => {
  const t = useT();
  const offset = (new Date(Date.UTC(y, m, 1)).getUTCDay() + 6) % 7; // caselle vuote prima del giorno 1
  return (
    <div style={{
      fontFamily: FONT, color: C.text, padding: 40, borderRadius: R.xl, background: C.card, // scheda piena: si stacca per il colore, senza ombra
    }}>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', padding: '0 12px 24px' }}>
        <div style={{ fontSize: 64, fontWeight: 600, letterSpacing: '-0.01em', color: C.primary, ...ROUND }}>{t.months[m]} {y}</div>
        <div style={{ fontSize: 40, fontWeight: 500, color: C.muted, fontVariantNumeric: 'tabular-nums' }}>{label}</div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(7, ${CELL}px)`, gap: GAP }}>
        {t.dow.map((x, i) => (
          <div key={i} style={{ textAlign: 'center', fontSize: 32, fontWeight: 500, color: C.muted, paddingBottom: 8 }}>{x}</div>
        ))}
        {Array.from({ length: offset }, (_, i) => <div key={'e' + i} />)}
        {days.map((x, i) => {
          const t = p(x.key), was = prevDays?.[i].state ?? 'auto', now = x.state;
          const s = t < 0.5 ? was : now;
          return (
            <div key={x.key} style={{
              position: 'relative', isolation: 'isolate', height: CELL, display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 42, fontVariantNumeric: 'tabular-nums', fontWeight: bold(s) ? 700 : 400, color: INK[s], zIndex: overlay[x.key] ? 10 : undefined,
            }}>
              <div style={{ position: 'absolute', inset: 0, zIndex: -1 }}>
                {was === now ? <Mark state={now} /> : <><Mark state={was} p={1 - t} /><Mark state={now} p={t} /></>}
              </div>
              {x.d}
              {overlay[x.key]}
            </div>
          );
        })}
      </div>
    </div>
  );
};
