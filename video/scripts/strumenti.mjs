// ============================================================
// STRUMENTI PER SINTETIZZARE MUSICA ED EFFETTI, in comune tra i due trailer (scripts/suoni.mjs qui e in ../../video-v2).
// Tutto calcolato da zero: nessun campione, nessuna licenza, nessuna dipendenza.
// ============================================================
import fs from 'node:fs';
import { synth } from '../../js/sounds.js';

export const SR = 44100;          // campioni al secondo
export const TAU = 2 * Math.PI;
export const hz = midi => 440 * 2 ** ((midi - 69) / 12); // nota MIDI → frequenza (69 = La 440)
export const smooth = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);

// Porta il picco a "peak" (es. 0.9), così nessun file satura
export const normalize = (peak, ...chs) => {
  const m = Math.max(...chs.map(c => c.reduce((a, x) => Math.max(a, Math.abs(x)), 0)));
  chs.forEach(c => c.forEach((x, i) => { c[i] = x / m * peak; }));
};
// Leggera saturazione (k = quanta), per più "volume" percepito
export const saturate = (k, ...chs) => chs.forEach(c => c.forEach((x, i) => { c[i] = Math.tanh(k * x) / Math.tanh(k); }));

// Filtro passa-basso semplice (un polo), con stato: const f = lp(); f(campione, frequenza di taglio)
export const lp = () => { let y = 0; return (x, fc) => { y += (1 - Math.exp(-TAU * fc / SR)) * (x - y); return y; }; };

// Rullata lunga 3 battiti e mezzo: ottavi, poi sedicesimi, poi trentaduesimi → secondi dall'inizio di ogni colpo
export const drumRoll = beat => [[0, 2], [2, 4], [3, 8]].flatMap(([from, split]) => [0, 1, 2, 3].map(s => from * beat + s * beat / split));

// Gli strumenti di uno script: out = cartella dei WAV, seed = seme del rumore, n = campioni della musica
export function studio({ out, seed, n: N }) {
  fs.mkdirSync(out, { recursive: true });

  // Rumore pseudo-casuale con seme fisso: lo script dà sempre lo stesso risultato
  const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 * 2 - 1; };
  // Rumore filtrato passa-alto (per piatti e charleston)
  const hiss = () => { let p = 0; return () => { const x = rnd(), y = x - p; p = x; return y; }; };
  // Onda a dente di sega senza "fruscio digitale" (polyBLEP); restituisce un generatore campione per campione
  const saw = f => {
    let ph = (rnd() + 1) / 2; const dt = f / SR;
    return () => {
      ph += dt; if (ph >= 1) ph -= 1;
      let v = 2 * ph - 1;
      if (ph < dt) { const x = ph / dt; v -= x + x - x * x - 1; } else if (ph > 1 - dt) { const x = (ph - 1) / dt; v -= x * x + x + x + 1; }
      return v;
    };
  };

  // Scrive un WAV 16 bit stereo; L e R sono Float32Array con valori tra -1 e 1
  function wav(name, L, R = L) {
    const n = L.length, b = Buffer.alloc(44 + n * 4);
    b.write('RIFF', 0); b.writeUInt32LE(36 + n * 4, 4); b.write('WAVEfmt ', 8);
    b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22); b.writeUInt32LE(SR, 24);
    b.writeUInt32LE(SR * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 4, 40);
    const s = x => Math.round(Math.max(-1, Math.min(1, x)) * 32767);
    for (let i = 0; i < n; i++) { b.writeInt16LE(s(L[i]), 44 + i * 4); b.writeInt16LE(s(R[i]), 46 + i * 4); }
    fs.writeFileSync(new URL(name, out), b);
  }

  // ---------- MUSICA ----------
  // "Bus" = tracce separate, così filtri e sidechain si applicano solo a quelle che servono; send = quella che va al riverbero
  const bus = () => ({ L: new Float32Array(N), R: new Float32Array(N) });
  const send = bus();
  // Somma un suono (fn: tempo in s → campione) nella traccia b, a partire da t0; rev = quanto va al riverbero
  function add(b, t0, len, fn, pan = 0.5, rev = 0) {
    const i0 = Math.round(t0 * SR), n = Math.min(Math.round(len * SR), N - i0);
    for (let j = 0; j < n; j++) {
      const v = fn(j / SR), l = v * (1 - pan), r = v * pan;
      b.L[i0 + j] += l; b.R[i0 + j] += r;
      if (rev) { send.L[i0 + j] += l * rev; send.R[i0 + j] += r * rev; }
    }
  }
  // Riverbero di send (Schroeder: 4 eco paralleli + 2 diffusori); feedback = quanto dura la coda
  function reverb(feedback) {
    const channel = (x, delays) => {
      const y = new Float32Array(N);
      delays.forEach(ms => { const D = Math.round(ms * SR / 1000), buf = new Float32Array(N); let d = 0;
        for (let i = 0; i < N; i++) { const fb = i >= D ? buf[i - D] : 0; d += 0.4 * (fb - d); buf[i] = x[i] + feedback * d; y[i] += fb / delays.length; } });
      for (const ms of [5, 1.7]) { const D = Math.round(ms * SR / 1000), z = Float32Array.from(y);
        for (let i = 0; i < N; i++) y[i] = -0.7 * z[i] + (i >= D ? z[i - D] + 0.7 * y[i - D] : 0); }
      return y;
    };
    return { L: channel(send.L, [29.7, 37.1, 41.1, 43.7]), R: channel(send.R, [31.3, 35.9, 42.7, 45.1]) };
  }

  // ---------- EFFETTI SONORI (mono) ----------
  const fx = (len, fn) => { const a = new Float32Array(Math.round(len * SR)); a.forEach((_, i) => { a[i] = fn(i / SR); }); normalize(0.9, a); return a; };
  // Scatto secco di frequenza f
  const tick = (t, f, a) => t < 0 ? 0 : a * Math.exp(-t * 400) * (Math.sin(TAU * f * t) + 0.5 * rnd());

  // I suoni dell'app (../../js/sounds.js), famiglia Feltro: click, switch, whoosh, ferie e pop-0 … pop-9.
  // scale = dieci note MIDI sulla scala del brano, così una fila di pop suona come una melodia intonata con la musica
  function appSounds(scale) {
    ['click', 'switch', 'whoosh', 'ferie'].forEach(name => wav(`${name}.wav`, synth('felt', name, SR)));
    scale.forEach((_, i) => wav(`pop-${i}.wav`, synth('felt', 'pop' + i, SR, scale)));
  }

  return { rnd, hiss, saw, wav, bus, add, reverb, fx, tick, appSounds };
}
