// ============================================================
// LEGENDA: capsula di vetro fissa in basso, con i segni dei giorni.
// ============================================================
// Preferenza smartmove.v1.legend: assente = prima visita (parte aperta, coi nomi), "on" = c'è ma chiusa (solo i segni),
// "off" = tolta con l'interruttore #lgBtn nelle impostazioni (restano i segni nei contatori dei mesi).
// Scorrendo in giù scivola via (.away), risalendo torna; un tocco o un clic la apre e la chiude, col mouse si apre da sola.
import { prefs } from './store.js';
import { play } from './audio.js';

export function initLegend() {
  const legend = document.getElementById('legend'), lgBtn = document.getElementById('lgBtn'), row = legend.querySelector('.lg');
  let pref = prefs.get('legend');
  const savePref = v => { pref = v; prefs.set('legend', v); };
  const show = () => { legend.hidden = pref === 'off'; lgBtn.setAttribute('aria-pressed', pref !== 'off'); };
  const open = on => legend.setAttribute('aria-expanded', on);
  open(!pref);
  show();
  legend.addEventListener('click', () => { open(legend.getAttribute('aria-expanded') !== 'true'); play('click', 0.3); });

  // Aperta su telefono può non starci: le voci scorrono di lato, sfumate dal lato dove ce n'è ancora (.more-l / .more-r)
  const edges = () => {
    legend.classList.toggle('more-l', row.scrollLeft > 2);
    legend.classList.toggle('more-r', row.scrollLeft + row.clientWidth < row.scrollWidth - 2);
  };
  row.addEventListener('scroll', edges, { passive: true });
  new ResizeObserver(edges).observe(row);
  legend.addEventListener('transitionend', edges); // le voci finiscono di allargarsi

  // Interruttore "Legenda" nelle impostazioni
  lgBtn.addEventListener('click', () => {
    savePref(pref === 'off' ? 'on' : 'off'); show(); play('switch');
    if (pref === 'on') { legend.classList.remove('away'); open(true); } // rimessa: si presenta coi nomi
  });

  // Scorrimento della pagina: in giù scivola via e si chiude, in su torna
  let lastY = scrollY;
  addEventListener('scroll', () => {
    const d = scrollY - lastY;
    if (Math.abs(d) < 8) return; // piccoli scossoni del dito non contano
    lastY = scrollY;
    const away = d > 0 && scrollY > 40;
    legend.classList.toggle('away', away);
    if (away) { open(false); if (!pref) savePref('on'); } // dopo la prima volta resta chiusa
  }, { passive: true });
}
