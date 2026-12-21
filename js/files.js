// ============================================================
// FILE: Esporta/Importa dei dati (.json) e calendario del mese (.ics).
// ============================================================
import { toIcs } from './ics.js';
import { store, prefs, mKey } from './store.js';
import { L, MONTHS, cap } from './lang.js';
import { shownMonths } from './calendar.js';

// Fa scaricare un file di testo con il nome dato
function download(name, type, text) {
  const a = document.createElement('a');
  a.href = `data:${type},` + encodeURIComponent(text);
  a.download = name;
  a.click();
}

// ---------- Esporta e Importa (impostazioni) ----------
// Esporta: scarica i dati come smart-move.json (copia di sicurezza, o per passarli a un altro browser).
// Importa: legge un file esportato, lo salva al posto dei dati attuali e ricarica la pagina.
// Il controllo dei valori lo fa il normale caricamento (store.load).
function initBackup() {
  document.getElementById('export').addEventListener('click', () =>
    download('smart-move.json', 'application/json', JSON.stringify(store.data())));
  const importFile = document.getElementById('import');
  document.getElementById('importBtn').addEventListener('click', () => importFile.click());
  importFile.addEventListener('change', async () => {
    const f = importFile.files[0];
    importFile.value = ''; // così si può reimportare lo stesso file
    if (!f || !confirm(L.importAsk)) return;
    let d;
    try { d = JSON.parse(await f.text()); } catch {}
    if (!d || typeof d !== 'object' || Array.isArray(d)) return alert(L.badFile);
    if (!prefs.set('', JSON.stringify(d)) || !prefs.set('tutorial', '1')) return alert(L.noStorage);
    location.reload();
  });
}

// ---------- Calendario del mese (.ics) ----------
// La finestra #icsDlg chiede il mese (tra quelli mostrati) e il testo degli eventi, poi scarica smart (fissati
// e proposti) e ferie di quel mese come smart-move-AAAA-MM.ics. I testi scelti restano in smartmove.v1.ics per la volta dopo.
function initIcs() {
  const dlg = document.getElementById('icsDlg'), month = document.getElementById('icsMonth'),
        smartIn = document.getElementById('icsSmart'), ferieIn = document.getElementById('icsFerie');
  document.getElementById('ics').addEventListener('click', () => {
    const now = new Date(), list = shownMonths(), cur = mKey(now.getFullYear(), now.getMonth());
    month.innerHTML = list.map(x => `<option value="${x.k}">${cap(MONTHS[x.m])} ${x.y}</option>`).join('');
    month.value = list.some(x => x.k === cur) ? cur : list[0].k; // di base il mese corrente
    let t = {};
    try { t = JSON.parse(prefs.get('ics')) || {}; } catch {}
    smartIn.value = typeof t.smart === 'string' ? t.smart : '';
    ferieIn.value = typeof t.ferie === 'string' ? t.ferie : '';
    dlg.returnValue = ''; // Esc chiude senza cambiarlo: senza questo resterebbe "ok" dalla volta prima
    dlg.showModal();
  });
  dlg.addEventListener('close', () => {
    if (dlg.returnValue !== 'ok') return;
    prefs.set('ics', JSON.stringify({ smart: smartIn.value.trim(), ferie: ferieIn.value.trim() }));
    // Campo vuoto → il testo suggerito (placeholder)
    const smart = smartIn.value.trim() || smartIn.placeholder, ferie = ferieIn.value.trim() || ferieIn.placeholder;
    // I giorni li legge dalla griglia già disegnata da render(), in ordine di data
    const ym = month.value;
    const days = [...document.querySelectorAll(`#grid [data-key^="${ym}-"]`)]
      .filter(b => b.dataset.state.startsWith('smart') || b.dataset.state === 'ferie')
      .map(b => [b.dataset.key, b.dataset.state === 'ferie' ? ferie : smart]);
    const stamp = new Date().toISOString().replace(/[-:]|\.\d+/g, ''); // "20261010T083000Z"
    download(`smart-move-${ym}.ics`, 'text/calendar', toIcs(days, stamp));
  });
}

export function initFiles() { initBackup(); initIcs(); }
