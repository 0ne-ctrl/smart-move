// ============================================================
// COLORI, FONT E MISURE: gli stessi di style.css (Material 3 Expressive). Li usano tutti e due i trailer (video e video-v2)
// ============================================================
import { loadFont } from '@remotion/fonts';
import { Easing } from 'remotion';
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
  secondary: 'light-dark(#3255b7, #7a99ff)', tonal: 'light-dark(#c5d0ff, #163ea1)', onTonal: 'light-dark(#173fa2, #c3ceff)', // secondary-container
  inverseSurface: 'light-dark(#000b2f, #faf8ff)', onInverse: 'light-dark(#e0e4ff, #222d51)', inversePrimary: 'light-dark(#80aeff, #005ab4)', // avviso in basso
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

// La molla di Material (--spring in style.css): supera un poco l'arrivo e torna
export const SPRING = Easing.bezier(0.42, 1.67, 0.21, 0.9);
