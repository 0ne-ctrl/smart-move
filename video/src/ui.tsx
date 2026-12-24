// ============================================================
// COMPONENTI DELL'APP disegnati in Material 3 Expressive: pulsanti, schemi, contatore, segni, titolo, icona e freccia del mouse.
// Li usano tutti e due i trailer (video e video-v2).
// ============================================================
import { interpolate } from 'remotion';
import { lerp } from './anim';
import type { State } from './plan';
import { C, K, mix, R, ROUND, SPRING } from './theme';

// Quanto è premuto un pulsante cliccato nel fotogramma "at": 0 → 1 e ritorno
export const pressed = (frame: number, at: number) =>
  lerp(frame, [at - 3, at, at + 5, at + 12], [0, 1, 1, 0]);
// Velo degli stati di Material: il colore del testo steso sul fondo, 12% da premuto
export const veil = (press: number) => `linear-gradient(color-mix(in srgb, currentColor ${12 * press}%, transparent) 0 0)`;

// Pulsante di Material alto h: pieno (azione principale), tonale o di solo testo. Premuto, da capsula diventa quadrato arrotondato.
// Senza padding (icon) è un cerchio
const BUTTON = {
  filled: { background: C.primary, color: C.onPrimary },
  tonal: { background: C.tonal, color: C.onTonal },
  text: { background: 'transparent', color: C.primary },
};
export const Button: React.FC<{ kind: keyof typeof BUTTON; h: number; press?: number; icon?: boolean; style?: React.CSSProperties; children: React.ReactNode }> =
  ({ kind, h, press = 0, icon, style, children }) => (
    <div style={{ height: h, width: icon ? h : undefined, padding: icon ? 0 : `0 ${h * 0.55}px`, display: 'flex', alignItems: 'center', justifyContent: 'center',
      flex: 'none', fontWeight: 500, borderRadius: interpolate(press, [0, 1], [h / 2, R.sm]), color: BUTTON[kind].color,
      backgroundColor: BUTTON[kind].background, backgroundImage: veil(press), ...style }}>{children}</div>
  );

// Icone dei due schemi, come i simboli #i-alt e #i-week di index.html
const SegIcon: React.FC<{ week?: boolean; size: number }> = ({ week, size }) => (
  <svg viewBox="0 0 18 18" width={size} height={size} style={{ flex: 'none' }}>
    {week ? <>
      <g fill="currentColor"><rect x="7.3" y="3.3" width="9.4" height="4.4" rx="2.2" /><rect x="1.3" y="10.3" width="9.4" height="4.4" rx="2.2" /></g>
      <g fill="none" stroke="currentColor" strokeWidth="1.3"><circle cx="3.5" cy="5.5" r="1.6" /><circle cx="14.5" cy="12.5" r="1.6" /></g>
    </> : <>
      <g fill="currentColor"><circle cx="3.5" cy="5.5" r="2.2" /><circle cx="14.5" cy="5.5" r="2.2" /><circle cx="9" cy="12.5" r="2.2" /></g>
      <g fill="none" stroke="currentColor" strokeWidth="1.3"><circle cx="9" cy="5.5" r="1.6" /><circle cx="3.5" cy="12.5" r="1.6" /><circle cx="14.5" cy="12.5" r="1.6" /></g>
    </>}
  </svg>
);

// I due schemi: pulsanti collegati di Material, con gli angoli stretti verso il vicino. In "at" la scelta passa
// dal primo al secondo: quello scelto si riempie e diventa una capsula intera, l'altro torna tenue.
export const Schemes: React.FC<{ labels: string[]; frame: number; at: number; w: number; h: number; font: number; style?: React.CSSProperties }> =
  ({ labels, frame, at, w, h, font, style }) => (
    <div style={{ display: 'flex', gap: 2 * K, ...style }}>
      {labels.map((label, i) => {
        const range = i ? [0, 1] : [1, 0];
        const chosen = lerp(frame, [at, at + 10], range), outer = h / 2;
        const inner = interpolate(lerp(frame, [at, at + 10], range, SPRING), [0, 1], [R.sm, outer]);
        return (
          <div key={label} style={{ width: w, height: h, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: font * 0.38, whiteSpace: 'nowrap',
            fontSize: font, fontWeight: 500, borderRadius: i ? `${inner}px ${outer}px ${outer}px ${inner}px` : `${outer}px ${inner}px ${inner}px ${outer}px`,
            background: mix(C.surfaceHigh, C.primary, chosen), color: mix(C.muted, C.onPrimary, chosen) }}>
            <SegIcon week={i === 1} size={font * 1.1} />{label}
          </div>
        );
      })}
    </div>
  );

// Contatore del mese coi segni al posto delle parole (cnt() in js/i18n.js): smart = cerchio mezzo pieno e mezzo tenue, ferie = capsula gialla
export const Count: React.FC<{ n: number; q: number; ferie?: number; size: number }> = ({ n, q, ferie, size }) => {
  const dot: React.CSSProperties = { display: 'inline-block', width: size, height: size, borderRadius: size, marginRight: size * 0.4, verticalAlign: '-0.05em' };
  return (
    <span style={{ whiteSpace: 'nowrap' }}>
      <i style={{ ...dot, background: `linear-gradient(90deg, ${C.primary} 50%, ${C.tonal} 50%)`, border: `${size / 10}px solid ${C.primary}` }} />{n}/{q}
      {!!ferie && <> · <i style={{ ...dot, width: size * 1.4, height: size * 0.8, background: C.ferie, verticalAlign: 0 }} />{ferie}</>}
    </span>
  );
};

// Freccia del mouse, larga size; press = quanto è rimpicciolita mentre clicca (1 = per niente). La punta è a 4/24 da sinistra e 2/24 dall'alto
export const Arrow: React.FC<{ size: number; press: number; style: React.CSSProperties }> = ({ size, press, style }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" style={{ position: 'absolute', scale: String(press), filter: 'drop-shadow(0 4px 6px rgb(0 0 0 / .3))', ...style }}>
    <path d="M4 2l16 11.5-7 1.3L9 22z" style={{ fill: C.text, stroke: C.surface }} strokeWidth="1.4" strokeLinejoin="round" />
  </svg>
);

// Segni dei giorni in piccolo, per il menu e la legenda (lì le ferie sono un cerchio, come nell'app)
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
export const bold = (s: string) => s === 'smart' || s === 'holiday' || s === 'office';

// La S di Smart Move: 10 giorni accesi su una griglia 4×5 [colonna, riga], in ordine di tratto dall'alto a destra.
// La usano il titolo (qui sotto) e l'icona dell'app nella chiusura
export const S_DAYS = [[3, 0], [2, 0], [1, 0], [0, 1], [1, 2], [2, 2], [3, 3], [2, 4], [1, 4], [0, 4]];
// Titolo come nell'app (h1 e .logo-s): S di cerchi alta quanto le maiuscole e dello stesso colore del testo, il resto con le punte arrotondate
export const Title: React.FC<{ size: number; style?: React.CSSProperties }> = ({ size, style }) => (
  <div style={{ fontSize: size, fontWeight: 700, letterSpacing: '-0.03em', lineHeight: 1, whiteSpace: 'nowrap', ...ROUND, ...style }}>
    <svg viewBox="0 0 234 294" style={{ height: '.72em', verticalAlign: 'baseline', marginRight: '.05em', fill: 'currentColor' }}>
      {S_DAYS.map(([c, r]) => <circle key={`${c}-${r}`} cx={27 + c * 60} cy={27 + r * 60} r="27" />)}
    </svg>mart Move
  </div>
);

// Comparsa di un segno, come il "timbro" dell'app: cresce, supera un poco la misura e torna
export const land = (frame: number, at: number): React.CSSProperties => ({
  opacity: lerp(frame, [at, at + 2], [0, 1]), scale: String(lerp(frame, [at, at + 7], [0.4, 1], SPRING)),
});

// Icona dell'app, copiata da icons/icon.svg (se cambi quella, aggiorna qui): un mese di giorni (7 colonne × 5 settimane),
// i 10 accesi formano la "S" (S_DAYS) da martedì a venerdì. I puntini stanno su tutti i 35 giorni, come un calendario vuoto
// (sabato e domenica più tenui): ogni giorno acceso copre il suo, quindi alla fine l'icona è quella dell'app.
// Unica differenza: qui è un cerchio, che sta meglio dentro le forme ondulate (24/12/2026); è anche come la ritagliano molti telefoni Android.
// day = comparsa del giorno i della S (senza, la S non c'è); dot = opacità del puntino i
export const AppIcon: React.FC<{ size: number; day?: (i: number) => React.CSSProperties; dot?: (i: number) => number; style?: React.CSSProperties }> =
  ({ size, day, dot = () => 1, style }) => (
    <svg viewBox="0 0 512 512" width={size} height={size} style={style}>
      <circle cx="256" cy="256" r="256" fill="#005ab4" />
      {Array.from({ length: 35 }, (_, i) => <circle key={i} cx={118 + (i % 7) * 46} cy={164 + Math.floor(i / 7) * 46} r="7"
        fill={i % 7 > 4 ? '#2f7ad6' : '#66a0ff'} opacity={dot(i)} />)}
      {day && S_DAYS.map((_, i) => {
        const [x, y] = iconDay(i);
        return <circle key={i} cx={256 + x * 512} cy={256 + y * 512} r="20.5" fill="#eff2ff" style={{ transformBox: 'fill-box', transformOrigin: 'center', ...day(i) }} />;
      })}
    </svg>
  );
// Posizione del giorno i della S rispetto al centro dell'icona, in frazioni del suo diametro (il giorno è largo 41/512)
export const iconDay = (i: number) => [(164 + S_DAYS[i][0] * 46 - 256) / 512, (164 + S_DAYS[i][1] * 46 - 256) / 512];
export const ICON_DAY = 41 / 512;
