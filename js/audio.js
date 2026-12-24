// ============================================================
// SUONI DELLA PAGINA: li calcola sounds.js, qui si suonano con la Web Audio API.
// ============================================================
import { SOUNDS, synth } from './sounds.js';
import { prefs } from './store.js';

// Spenti finché non li accendi dalle impostazioni, dove si sceglie anche la famiglia (scelte salvate a parte, "Reset tutto" non le tocca)
export let soundOn = false, soundSet = 'felt';
export function startSound() {
  soundOn = prefs.get('sound') === '1';
  setSoundSet(prefs.get('soundset'));
}
// Un nome che non esiste (dato salvato rovinato) lascia la famiglia di adesso
export function setSoundSet(name) { if (Object.hasOwn(SOUNDS, name)) { soundSet = name; prefs.set('soundset', name); } }
export function toggleSound() { soundOn = !soundOn; prefs.set('sound', soundOn ? '1' : '0'); }

// L'AudioContext nasce al primo suono, cioè dopo un click: prima il browser non lo lascerebbe suonare
let ac;
const buffers = {}; // suoni già calcolati, per famiglia e nome

// Suona il suono name (vedi SOUNDS in sounds.js) della famiglia scelta al volume vol, dopo delay secondi
export function play(name, vol = 0.5, delay = 0) {
  if (!soundOn) return;
  const id = soundSet + name;
  try {
    ac ??= new AudioContext();
    if (ac.state === 'suspended') ac.resume(); // il sistema può sospenderlo (es. iPhone dopo una chiamata)
    if (!buffers[id]) {
      const a = synth(soundSet, name, ac.sampleRate);
      buffers[id] = ac.createBuffer(1, a.length, ac.sampleRate);
      buffers[id].copyToChannel(a, 0);
    }
    const src = ac.createBufferSource(), gain = ac.createGain();
    src.buffer = buffers[id]; gain.gain.value = vol;
    src.connect(gain).connect(ac.destination);
    src.start(ac.currentTime + delay);
  } catch {} // niente audio (browser vecchio o bloccato): l'app funziona lo stesso
}
