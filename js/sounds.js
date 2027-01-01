// ============================================================
// SUONI: sei famiglie (24/12/2026), da scegliere nelle impostazioni; Feltro è quella predefinita, usata anche dai trailer.
// Sono calcolati campione per campione, quindi nessun file audio. synth(famiglia, nome, sr) restituisce il suono
// come numeri; a farlo suonare ci pensa play() in audio.js.
// ============================================================
// Rumore pseudo-casuale con seme fisso (seed): noiseFrom(7) è un generatore che dà sempre la stessa fila di numeri tra -1 e 1.
// Nota MIDI → frequenza con hz (69 = La 440). Li usano anche i trailer (video/scripts/strumenti.mjs)
export const noiseFrom = seed => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 * 2 - 1; };
export const TAU = 2 * Math.PI, hz = m => 440 * 2 ** ((m - 69) / 12);
let rnd; // il rumore del suono in corso (vedi samples)

// ---------- MATTONI ----------
// Un suono è sr (campioni al secondo) => [durata in secondi, funzione tempo → campione].
// Più colpi in fila: [ritardo, volume, funzione del colpo]
const hits = (len, ...list) => () => [len, t => list.reduce((s, [d, a, f]) => t < d ? s : s + a * f(t - d), 0)];
// Rumore filtrato: cut(u) = taglio in Hz, shape(u) = volume, con u da 0 a 1 lungo il suono.
// swish filtra una volta (fruscio chiaro), breath due (soffio più scuro)
const noise = (twice, len, cut, shape) => sr => { let y = 0, z = 0; return [len, t => {
  const u = t / len, k = 1 - Math.exp(-TAU * cut(u) / sr);
  y += k * (rnd() - y); z += k * (y - z); return (twice ? z : y) * shape(u);
}]; };
const swish = (...a) => noise(false, ...a), breath = (...a) => noise(true, ...a);
const bump = (u, c, w) => Math.exp(-(((u - c) / w) ** 2)); // collinetta di volume larga w, centrata in c

// ---------- COLPI: uno o due per famiglia, f = frequenza, d = quanto in fretta si spegne ----------
// Classic: scatto secco (rumore + nota acuta, pochi millesimi) e pop elettronico, che parte più acuto e scende in 15 ms
const tick = f => t => Math.exp(-t * 400) * (Math.sin(TAU * f * t) + 0.5 * rnd());
const blip = f => t => { const ph = TAU * f * (t + 0.5 * 0.015 * (1 - Math.exp(-t / 0.015)));
  return Math.exp(-t * 22) * Math.min(1, t / 0.002) * (Math.sin(ph) + 0.3 * Math.sin(2 * ph)); };
// Feltro: pianoforte attutito, attacco morbido e due armoniche che finiscono prima della nota
const felt = (f, d) => t => (1 - Math.exp(-t / 0.006)) * Math.exp(-t * d) *
  (Math.sin(TAU * f * t) + 0.38 * Math.exp(-t * 8) * Math.sin(TAU * 2 * f * t) + 0.14 * Math.exp(-t * 14) * Math.sin(TAU * 3 * f * t));
// Legno: marimba (la nota e quasi la sua quarta armonica, che si spegne subito) e blocchetto di legno
const marimba = f => t => Math.min(1, t / 0.001) * (Math.exp(-t * 13) * Math.sin(TAU * f * t) + 0.35 * Math.exp(-t * 45) * Math.sin(TAU * 3.93 * f * t));
const block = f => t => Math.min(1, t / 0.0006) * Math.exp(-t * 75) * (Math.sin(TAU * f * t) + 0.45 * Math.sin(TAU * 2.4 * f * t));
// Bolle: una goccia, cioè una nota che sale in fretta (rise = quanto) mentre si spegne
const drop = (f, rise, d) => t => Math.min(1, t / 0.004) * Math.exp(-t * d) * Math.sin(TAU * f * (t + rise * (t - 0.045 * (1 - Math.exp(-t / 0.045)))));
// Vetro: campanella, armoniche non intere e coda lunga
const bell = (f, d) => t => Math.min(1, t / 0.0015) * (Math.exp(-t * d) * Math.sin(TAU * f * t)
  + 0.4 * Math.exp(-t * d * 1.8) * Math.sin(TAU * 2.76 * f * t) + 0.15 * Math.exp(-t * d * 3.5) * Math.sin(TAU * 5.4 * f * t));
// Carta: colpo di timbro (tonfo appena intonato con un soffio di rumore) e punta di matita
const stamp = f => { let y = 0; return t => { y += 0.3 * (rnd() - y);
  return Math.exp(-t * 38) * Math.sin(TAU * f * (t + 0.012 * (1 - Math.exp(-t / 0.012)))) + 1.1 * Math.exp(-t * 95) * y; }; };
const pencil = sr => { const [len, scratch] = breath(0.07, () => 2600, u => Math.exp(-u * 9))(sr);
  return [len, t => 3 * scratch(t) + 0.5 * Math.exp(-t * 160) * Math.sin(TAU * 900 * t)]; };

// ---------- FAMIGLIE ----------
// click = scelta di un giorno, switch = interruttori, whoosh = passaggi e annulla, ferie, pop(f) = giorno segnato, con la sua nota.
// Le chiavi sono i valori della tendina in index.html
export const SOUNDS = {
  felt: {
    click: hits(0.14, [0, 1, felt(hz(67), 40)]),
    switch: hits(0.4, [0, 0.8, felt(hz(67), 18)], [0.09, 1, felt(hz(72), 16)]),
    whoosh: breath(0.5, u => 500 + 900 * Math.sin(Math.PI * u), u => Math.sin(Math.PI * u) ** 2),
    ferie: hits(0.8, ...[65, 69, 76].map((m, i) => [i * 0.06, 1, felt(hz(m), 7)])),
    pop: f => hits(0.6, [0, 1, felt(f / 2, 9)]), // un'ottava sotto agli altri
  },
  classic: {
    click: hits(0.12, [0, 1, tick(2800)], [0.07, 0.4, tick(3400)]), // pressione e rilascio
    switch: hits(0.2, [0, 1, tick(1400)], [0.035, 0.7, tick(1900)], [0.035, 0.4, t => Math.exp(-t * 30) * Math.sin(TAU * 520 * (t + 0.035))]),
    whoosh: swish(0.6, u => 300 * 10 ** u, u => Math.sin(Math.PI * u) ** 2),                       // sale e scende
    ferie: swish(0.3, u => 900 * (5000 / 900) ** u, u => Math.min(1, u * 4) * (1 - u) ** 0.5),      // strisciata
    pop: f => hits(0.25, [0, 1, blip(f)]),
  },
  wood: {
    click: hits(0.1, [0, 1, block(1150)]),
    switch: hits(0.2, [0, 0.8, block(820)], [0.07, 1, block(1230)]),
    whoosh: breath(0.4, () => 5200, u => bump(u, 0.28, 0.13) + 0.7 * bump(u, 0.68, 0.12)),          // due colpi di maracas
    ferie: hits(0.6, ...[79, 81, 84, 88].map((m, i) => [i * 0.045, 0.7 + i * 0.1, marimba(hz(m))])), // scaletta in salita
    pop: f => hits(0.45, [0, 1, marimba(f)]),
  },
  bubbles: {
    click: hits(0.12, [0, 1, drop(820, 0.7, 42)]),
    switch: hits(0.24, [0, 0.8, drop(560, 0.6, 32)], [0.08, 1, drop(840, 0.6, 32)]),
    whoosh: hits(0.5, ...[430, 620, 520, 780, 940].map((f, i) => [i * 0.055, 0.55 + 0.1 * i, drop(f, 0.8, 28)])),
    ferie: hits(0.45, ...[523, 659, 784].map((f, i) => [i * 0.075, 0.8 + i * 0.1, drop(f, 0.5, 17)])),
    pop: f => hits(0.3, [0, 1, drop(f * 0.8, 0.55, 24)]), // parte più in basso, perché sale
  },
  glass: {
    click: hits(0.2, [0, 1, bell(1760, 32)]),
    switch: hits(0.5, [0, 0.7, bell(hz(79), 14)], [0.08, 1, bell(hz(86), 12)]),
    whoosh: hits(0.8, ...[96, 93, 91, 88, 86].map((m, i) => [i * 0.05, 0.8 - i * 0.08, bell(hz(m), 12)])), // brillio in discesa
    ferie: hits(1, ...[72, 76, 79, 86].map((m, i) => [i * 0.03, 1, bell(hz(m), 6)])),                      // accordo aperto
    pop: f => hits(0.8, [0, 1, bell(f, 7)]),
  },
  paper: {
    click: pencil,
    switch: () => hits(0.2, [0, 0.8, stamp(340)], [0.06, 1, stamp(460)])(),
    whoosh: breath(0.42, u => 1500 + 5000 * u, u => (0.6 + 0.4 * Math.sin(u * 70)) * Math.sin(Math.PI * u) ** 1.5 + 0.9 * bump(u, 0.86, 0.04)), // pagina girata
    ferie: breath(0.38, u => 2200 + 1800 * u, u => bump(u, 0.22, 0.15) + 1.1 * bump(u, 0.66, 0.17)),                                            // due passate di evidenziatore
    pop: f => hits(0.16, [0, 1, stamp(f * 0.55)]),
  },
};
// Note dei pop, da pop0 a pop9: pentatonica di Do (Do5 … La6), così più pop di fila fanno una melodia
export const NOTES = [72, 74, 76, 79, 81, 84, 86, 88, 91, 93];

// ---------- CALCOLO ----------
// Volume percepito, a spanne: l'energia dei 50 ms più forti, senza i bassi che un telefono non riproduce
function loudness(a, sr) {
  const n = Math.round(sr * 0.05), k = 1 - Math.exp(-TAU * 350 / sr), e = new Float32Array(a.length);
  let low = 0, sum = 0, max = 0;
  a.forEach((x, i) => { low += k * (x - low); e[i] = (x - low) ** 2; sum += e[i] - (i >= n ? e[i - n] : 0); max = Math.max(max, sum); });
  return Math.sqrt(max / n);
}
// I campioni di un suono, col massimo a 0,9
function samples(family, name, sr, notes) {
  rnd = noiseFrom(7); // stesso rumore a ogni chiamata, qualunque suono sia stato calcolato prima
  const set = SOUNDS[family], sound = name.startsWith('pop') ? set.pop(hz(notes[name.slice(3)])) : set[name];
  const [len, fn] = sound(sr), a = new Float32Array(Math.round(len * sr));
  for (let i = 0; i < a.length; i++) a[i] = fn(i / sr) * Math.min(1, (a.length - i) / (0.008 * sr)); // sfuma gli ultimi 8 ms: niente scatto alla fine
  const peak = a.reduce((p, x) => Math.max(p, Math.abs(x)), 0);
  return a.map(x => x / peak * 0.9);
}
// Suono name (click, switch, whoosh, ferie, pop0…pop9) di una famiglia, forte a orecchio come quello di Classic: cambiando
// famiglia il volume resta uguale. Il massimo può arrivare a 1,6: play() lo abbassa sempre almeno a metà. notes = altra scala per i pop (trailer)
export function synth(family, name, sr, notes = NOTES) {
  const a = samples(family, name, sr, notes), gain = Math.min(1.6 / 0.9, loudness(samples('classic', name, sr, notes), sr) / loudness(a, sr));
  return a.map(x => x * gain);
}
