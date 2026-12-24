// ============================================================
// COLORI, FONT E COMPONENTI: gli stessi di style.css (Material 3 Expressive)
// ============================================================
import { loadFont } from '@remotion/fonts';
import { interpolate } from 'remotion';
import googleSansFlex from '../../fonts/google-sans-flex.woff2'; // lo stesso file dell'app, niente copia

// Google Sans Flex: un solo file con tutti i pesi e l'asse ROND (punte arrotondate) per i testi in evidenza
loadFont({ family: 'Google Sans Flex', url: googleSansFlex, weight: '1 1000' });
export const FONT = '"Google Sans Flex", system-ui, sans-serif';
export const ROUND: React.CSSProperties = { fontVariationSettings: '"ROND" 100' };

// Ruoli di Material, copiati da :root di style.css: light-dark(chiaro, scuro), decide il colorScheme della scena.
// La domanda è scura, dal drop in poi tutto è chiaro (vedi Background.tsx)
export const C = {
  surface: 'light-dark(#f6f5ff, #000b2f)', text: 'light-dark(#222d51, #e0e4ff)', muted: 'light-dark(#4f5a81, #9fa9d5)',
  surfaceContainer: 'light-dark(#e3e7ff, #061642)',
  surfaceHigh: 'light-dark(#dce1ff, #0a1c4c)', surfaceHighest: 'light-dark(#d4dbff, #0f2256)', card: 'light-dark(#eff0ff, #061642)',
  outline: 'light-dark(#6a759e, #69749d)', outlineVariant: 'light-dark(#a1abd7, #3b466c)',
  primary: 'light-dark(#005ab4, #80aeff)', onPrimary: 'light-dark(#eff2ff, #002d61)',
  primaryContainer: '#66a0ff', onPrimaryContainer: '#00224c',
  tonal: 'light-dark(#c5d0ff, #163ea1)', onTonal: 'light-dark(#173fa2, #c3ceff)', // secondary-container
  ferie: 'light-dark(#f3da5b, #cdb447)', onFerie: 'light-dark(#3b3410, #221d05)',
  holiday: 'color-mix(in srgb, light-dark(#b31b25, #ff716c) 14%, light-dark(#eff0ff, #061642))', onHoliday: 'light-dark(#93000a, #ffa8a3)',
};
// Colore a metà strada tra due (p da 0 a 1): le dissolvenze di colore dei componenti
export const mix = (from: string, to: string, p: number) => `color-mix(in srgb, ${to} ${100 * Math.min(1, Math.max(0, p))}%, ${from})`;

// 1px dell'app = K px del video: la casella del giorno passa da 40px a 114px. Angoli e ombre dell'app, in scala
export const K = 2.85;
export const R = { xs: 4 * K, sm: 8 * K, md: 12 * K, lg: 16 * K, xl: 28 * K };
export const SHADOW = { // livello 2 = menu, livello 3 = finestre
  menu: `0 ${K}px ${2 * K}px rgb(0 0 0 / .3), 0 ${2 * K}px ${6 * K}px ${2 * K}px rgb(0 0 0 / .15)`,
  dialog: `0 ${K}px ${3 * K}px rgb(0 0 0 / .3), 0 ${4 * K}px ${8 * K}px ${3 * K}px rgb(0 0 0 / .15)`,
};

// Quanto è premuto un pulsante cliccato nel fotogramma "at": 0 → 1 e ritorno
export const pressed = (frame: number, at: number) =>
  interpolate(frame, [at - 3, at, at + 5, at + 12], [0, 1, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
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
export const SegIcon: React.FC<{ week?: boolean; size: number }> = ({ week, size }) => (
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
