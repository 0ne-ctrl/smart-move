// ============================================================
// CALENDARIO DI OTTOBRE 2026, disegnato come nell'app (style.css, classi .d, .smart, .ferie…)
// Le misure dell'app sono moltiplicate per K (theme.tsx): la casella passa da 40px a 114px.
// ============================================================
import { interpolate } from 'remotion';
import { useT } from './i18n';
import { C, FONT, K, R, ROUND } from './theme';
import { bold, INK, MovedMark } from './ui';
import type { Day, Moved, State } from './plan';

const CELL = 114, GAP = 6; // lato della casella di un giorno, spazio tra le caselle
const PAD = 40, HEAD = 104, DOW = 48; // bordo della scheda, altezza dell'intestazione e delle iniziali dei giorni
const START = 3;                      // ottobre 2026 parte di giovedì
export const row = (d: number) => Math.floor((START + d - 1) / 7);
// Centro del giorno d di ottobre, dall'angolo in alto a sinistra della scheda: serve al dito che lo tocca
export const dayCenter = (d: number) => [PAD + ((START + d - 1) % 7) * (CELL + GAP) + CELL / 2, PAD + HEAD + DOW + GAP + row(d) * (CELL + GAP) + CELL / 2];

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

type Props = {
  days: Day[];
  prevDays?: Day[];           // piano di prima: ogni giorno passa dal vecchio segno al nuovo
  p?: (key: string) => number; // avanzamento 0→1 del passaggio, per giorno
  marks?: Map<string, Moved>; // giorni toccati dall'ultima modifica: compaiono col segno nuovo
  overlay?: Record<string, React.ReactNode>; // cose disegnate sopra un giorno (gli eventi)
  today?: number; open?: number;             // anello sottile su oggi, anello pieno sul giorno col pannello aperto
  label?: React.ReactNode;    // contatore a destra del nome del mese
};

export const Calendar: React.FC<Props> = ({ days, prevDays, p = () => 1, marks, overlay = {}, label, today, open }) => {
  const t = useT();
  return (
    <div style={{
      fontFamily: FONT, color: C.text, padding: PAD, borderRadius: R.xl, background: C.card, // scheda piena: si stacca per il colore, senza ombra
    }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', boxSizing: 'border-box', height: HEAD, padding: '0 12px 16px' }}>
        <div style={{ fontSize: 64, fontWeight: 600, letterSpacing: '-0.01em', color: C.primary, ...ROUND }}>{t.months[9]}</div>
        <div style={{ fontSize: 40, fontWeight: 500, color: C.muted, fontVariantNumeric: 'tabular-nums' }}>{label}</div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(7, ${CELL}px)`, gap: GAP }}>
        {t.dow.map((x, i) => (
          <div key={i} style={{ textAlign: 'center', fontSize: 32, fontWeight: 500, color: C.muted, height: DOW }}>{x}</div>
        ))}
        {Array.from({ length: START }, (_, i) => <div key={'e' + i} />)}
        {days.map((x, i) => {
          const t = p(x.key), was = prevDays?.[i].state ?? 'auto', now = x.state;
          const s = t < 0.5 ? was : now, mark = marks?.get(x.key);
          return (
            <div key={x.key} style={{
              position: 'relative', isolation: 'isolate', height: CELL, display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 42, fontVariantNumeric: 'tabular-nums', fontWeight: bold(s) || x.d === today ? 700 : 400, color: INK[s],
            }}>
              <div style={{ position: 'absolute', inset: 0, zIndex: -1 }}>
                {was === now ? <Mark state={now} /> : <><Mark state={was} p={1 - t} /><Mark state={now} p={t} /></>}
              </div>
              {mark && <MovedMark mark={mark} k={K} p={t} />}
              {x.d === today && <div style={{ position: 'absolute', inset: K, borderRadius: '50%', border: `${1.5 * K}px solid ${C.primary}` }} />}
              {x.d === open && <div style={{ position: 'absolute', inset: K - 3 * K, borderRadius: '50%', border: `${3 * K}px solid ${C.secondary}` }} />}
              {x.d}
              {overlay[x.key]}
            </div>
          );
        })}
      </div>
    </div>
  );
};
