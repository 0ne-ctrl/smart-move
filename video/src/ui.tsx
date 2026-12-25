// ============================================================
// COMPONENTI DELL'APP disegnati in Material 3 Expressive: pulsanti, schemi, giorno fisso, avviso, contatore, segni, titolo e icona.
// Li usano tutti e due i trailer (video e video-v2).
// ============================================================
import { interpolate } from 'remotion';
import { lerp } from './anim';
import type { Moved, State } from './plan';
import { C, K, mix, R, ROUND, SHADOW, SPRING } from './theme';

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

// Pulsanti collegati di Material ("connected button group"), con gli angoli stretti verso il vicino: gli schemi e il giorno fisso.
// In "at" viene premuto il pulsante "to": si riempie e diventa una capsula intera. from = quello scelto prima (se c'era), che torna
// ai colori "off" [fondo, testo]
type Group = { labels: string[]; frame: number; at: number; w: number; h: number; font: number; style?: React.CSSProperties };
const Connected: React.FC<Group & { from?: number; to: number; off: [string, string]; icons?: React.ReactNode[] }> =
  ({ labels, frame, at, from, to, off, w, h, font, icons, style }) => (
    <div style={{ display: 'flex', gap: 2 * K, ...style }}>
      {labels.map((label, i) => {
        const range = i === to ? [0, 1] : i === from ? [1, 0] : [0, 0];
        const chosen = lerp(frame, [at, at + 10], range), outer = h / 2;
        const inner = interpolate(lerp(frame, [at, at + 10], range, SPRING), [0, 1], [R.sm, outer]);
        return (
          <div key={label} style={{ width: w, height: h, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: font * 0.38, whiteSpace: 'nowrap',
            fontSize: font, fontWeight: 500, borderRadius: i ? `${inner}px ${outer}px ${outer}px ${inner}px` : `${outer}px ${inner}px ${inner}px ${outer}px`,
            background: mix(off[0], C.primary, chosen), color: mix(off[1], C.onPrimary, chosen) }}>
            {icons?.[i]}{label}
          </div>
        );
      })}
    </div>
  );

// I due schemi (.seg): la scelta passa dal primo al secondo
export const Schemes: React.FC<Group> = props => (
  <Connected {...props} from={0} to={1} off={[C.surfaceHigh, C.muted]}
    icons={[<SegIcon key="alt" size={props.font * 1.1} />, <SegIcon key="week" week size={props.font * 1.1} />]} />
);

// Giorno fisso nel menu del giorno (.weekly): segno e nome, sotto "solo ottobre" e "fino a dicembre". w = larghezza totale,
// k = pixel del video per ogni px dell'app. pick = pulsante premuto in "at" (senza, nessuno)
export const Weekly: React.FC<{ smart?: boolean; labels: [title: string, only: string, toDec: string]; frame: number; at?: number; pick?: number; w: number; k: number }> =
  ({ smart, labels: [title, ...options], frame, at = 0, pick = -1, w, k }) => (
    <div style={{ width: w, fontSize: 14 * k }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 * k, height: 22 * k, padding: `0 ${4 * k}px`, marginBottom: 6 * k }}>
        <i style={{ width: 16 * k, height: 16 * k, flex: 'none', boxSizing: 'border-box', ...SIGN[smart ? 'smart' : 'office'] }} />{title}
      </div>
      <Connected labels={options} frame={frame} at={at} to={pick} off={[C.tonal, C.onTonal]} w={(w - 2 * K) / 2} h={44 * k} font={14 * k} />
    </div>
  );

// Avviso in basso dopo una modifica (#snack): cosa è cambiato e "Annulla". Compare in "at" salendo di poco; k come sopra
export const Snack: React.FC<{ frame: number; at: number; text: string; undo: string; k: number; style?: React.CSSProperties }> = ({ frame, at, text, undo, k, style }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: 8 * k, boxSizing: 'border-box', minHeight: 48 * k, padding: `${4 * k}px ${8 * k}px ${4 * k}px ${16 * k}px`, borderRadius: 4 * k,
    background: C.inverseSurface, color: C.onInverse, boxShadow: SHADOW.dialog, fontSize: 14 * k, lineHeight: 1.4, ...style,
    opacity: lerp(frame, [at, at + 4], [0, 1]), marginTop: lerp(frame, [at, at + 6], [8 * k, 0]) }}>
    <span style={{ marginRight: 'auto', padding: `${6 * k}px 0`, textWrap: 'balance' }}>{text}</span>
    <span style={{ padding: `0 ${12 * k}px`, fontWeight: 500, color: C.inversePrimary }}>{undo}</span>
  </div>
);

// Giorno toccato da una modifica, finché si vede l'avviso (.d.moved e .d.left nell'app): anello dove è arrivato uno smart, ombra
// tratteggiata del segno dove se n'è andato. p = comparsa da 0 a 1; k come sopra
export const MovedMark: React.FC<{ mark: Moved; k: number; p: number }> = ({ mark, k, p }) => (
  <div style={{ position: 'absolute', borderRadius: '50%', opacity: Math.min(1, p),
    ...(mark === 'moved' ? { inset: 0, border: `${2.5 * k}px solid ${C.primary}` } : { inset: 4 * k, border: `${k}px dashed ${C.outline}` }) }} />
);

// Contatore del mese (.count): un pulsante col bordo, coi segni al posto delle parole (cnt() in js/i18n.js):
// smart = cerchio mezzo pieno e mezzo tenue, ferie = capsula gialla. size = lato del segno (10px nell'app)
export const Count: React.FC<{ n: number; q: number; ferie?: number; size: number }> = ({ n, q, ferie, size }) => {
  const dot: React.CSSProperties = { display: 'inline-block', width: size, height: size, borderRadius: size, marginRight: size * 0.4, verticalAlign: '-0.05em' };
  return (
    <span style={{ display: 'inline-block', whiteSpace: 'nowrap', lineHeight: `${3.2 * size}px`, padding: `0 ${1.2 * size}px`, borderRadius: 0.8 * size, boxShadow: `inset 0 0 0 ${size / 10}px ${C.outlineVariant}` }}>
      <i style={{ ...dot, background: `linear-gradient(90deg, ${C.primary} 50%, ${C.tonal} 50%)`, border: `${size / 10}px solid ${C.primary}` }} />{n}/{q}
      {!!ferie && <> · <i style={{ ...dot, width: size * 1.4, height: size * 0.8, background: C.ferie, verticalAlign: 0 }} />{ferie}</>}
    </span>
  );
};

// Segni dei giorni in piccolo, per il menu del giorno e la riga di oggi (lì le ferie sono un cerchio, come nell'app)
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
  <div style={{ fontSize: size, fontWeight: 500, letterSpacing: '-0.03em', lineHeight: 1, whiteSpace: 'nowrap', ...ROUND, ...style }}>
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
