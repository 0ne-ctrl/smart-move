// ============================================================
// SUONI DELLA PAGINA: li calcola sounds.js, qui si suonano con la Web Audio API.
// ============================================================
import { synth } from './sounds.js';
import { prefs } from './store.js';

// Spenti finché non li accendi dalle impostazioni (scelta salvata a parte, "Reset tutto" non la tocca)
export let soundOn = false;
export function startSound() { soundOn = prefs.get('sound') === '1'; }
export function toggleSound() { soundOn = !soundOn; prefs.set('sound', soundOn ? '1' : '0'); }

// L'AudioContext nasce al primo suono, cioè dopo un click: prima il browser non lo lascerebbe suonare
let ac;
const buffers = {}; // suoni già calcolati, uno per nome

// Suona il suono name (vedi SOUNDS in sounds.js) al volume vol, dopo delay secondi
export function play(name, vol = 0.5, delay = 0) {
  if (!soundOn) return;
  try {
    ac ??= new AudioContext();
    if (ac.state === 'suspended') ac.resume(); // il sistema può sospenderlo (es. iPhone dopo una chiamata)
    if (!buffers[name]) {
      const a = synth(name, ac.sampleRate);
      buffers[name] = ac.createBuffer(1, a.length, ac.sampleRate);
      buffers[name].copyToChannel(a, 0);
    }
    const src = ac.createBufferSource(), gain = ac.createGain();
    src.buffer = buffers[name]; gain.gain.value = vol;
    src.connect(gain).connect(ac.destination);
    src.start(ac.currentTime + delay);
  } catch {} // niente audio (browser vecchio o bloccato): l'app funziona lo stesso
}
