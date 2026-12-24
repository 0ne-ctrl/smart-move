// ============================================================
// SUONI: un pianoforte col feltro, note morbide e basse (scelto il 24/12/2026 al posto dei pop elettronici, che restano
// nei trailer: video/scripts/suoni.mjs). Sono calcolati campione per campione, quindi nessun file audio.
// synth(nome, sr) restituisce il suono come numeri tra -1 e 1; a farlo suonare ci pensa play() in audio.js.
// ============================================================
// Rumore pseudo-casuale con seme fisso: ogni suono viene sempre uguale
let seed = 7;
const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 * 2 - 1; };
const TAU = 2 * Math.PI, hz = m => 440 * 2 ** ((m - 69) / 12); // nota MIDI → frequenza (69 = La 440)
// Una nota: attacco morbido (6 ms) e due armoniche che si spengono prima della fondamentale; d = quanto in fretta finisce
const felt = (m, d) => { const f = hz(m); return t => t < 0 ? 0 : (1 - Math.exp(-t / 0.006)) * Math.exp(-t * d) *
  (Math.sin(TAU * f * t) + 0.38 * Math.exp(-t * 8) * Math.sin(TAU * 2 * f * t) + 0.14 * Math.exp(-t * 14) * Math.sin(TAU * 3 * f * t)); };
// Soffio: rumore filtrato due volte, col taglio che sale a 1400 Hz a metà e torna a 500; anche il volume sale e scende
const breath = (sr, len) => { let y = 0, z = 0; return t => {
  const arc = Math.sin(Math.PI * t / len), k = 1 - Math.exp(-TAU * (500 + 900 * arc) / sr);
  y += k * (rnd() - y); z += k * (y - z); return z * arc ** 2;
}; };
// Ogni suono: volume massimo (così a orecchio si equivalgono: le note lunghe sembrano più forti), durata in secondi,
// e make(sr) → funzione tempo → campione
export const SOUNDS = {
  click: { peak: 0.28, len: 0.14, make: () => felt(67, 40) },                                                      // Sol4 smorzato
  switch: { peak: 0.3, len: 0.4, make: () => { const a = felt(67, 18), b = felt(72, 16); return t => 0.8 * a(t) + b(t - 0.09); } }, // Sol4 → Do5
  whoosh: { peak: 0.98, len: 0.5, make: sr => breath(sr, 0.5) },
  ferie: { peak: 0.82, len: 0.8, make: () => { const notes = [65, 69, 76].map(m => felt(m, 7)); return t => notes.reduce((s, n, i) => s + n(t - i * 0.06), 0); } }, // Fa4, La4, Mi5 quasi insieme
};
// "Pop" di un timbro: dieci note della pentatonica di Do (pop0 = Do4 … pop9 = La5), così più pop di fila fanno una melodia
[60, 62, 64, 67, 69, 72, 74, 76, 79, 81].forEach((m, i) => { SOUNDS['pop' + i] = { peak: 0.78, len: 0.6, make: () => felt(m, 9) }; });
export function synth(name, sr) {
  seed = 7; // stesso rumore a ogni chiamata, qualunque suono sia stato calcolato prima
  const { peak, len, make } = SOUNDS[name], fn = make(sr), a = new Float32Array(Math.round(len * sr));
  for (let i = 0; i < a.length; i++) a[i] = fn(i / sr) * Math.min(1, (a.length - i) / (0.008 * sr)); // sfuma gli ultimi 8 ms: niente scatto alla fine
  const max = a.reduce((p, x) => Math.max(p, Math.abs(x)), 0);
  return a.map(x => x / max * peak);
}
