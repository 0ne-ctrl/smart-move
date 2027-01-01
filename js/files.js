// ============================================================
// FILE: Esporta/Importa dei dati (.json) e calendario del mese (.ics).
// ============================================================
import { toIcs, toText } from './ics.js';
import { todayKey, nextUp } from './dates.js';
import { isSmart } from './plan.js';
import { store, prefs, parse, contents } from './store.js';
import { lang, L, MONTHS, cap, showLang } from './lang.js';
import { play } from './audio.js';
import { shownMonths, render } from './calendar.js';
import { snack } from './snackbar.js';
import { ask, openDialog, tell } from './ask.js';

// Fa scaricare un file di testo con il nome dato
function download(name, type, text) {
  const a = document.createElement('a');
  a.href = `data:${type},` + encodeURIComponent(text);
  a.download = name;
  a.click();
}

// ---------- Esporta e Importa (impostazioni) ----------
// Esporta: scarica i dati come smart-move.json (copia di sicurezza, o per passarli a un altro browser).
// Importa: guarda se il file è di Smart Move, dice cosa contiene e, dopo una conferma, lo mette al posto dei dati attuali.
// Come ogni modifica si può annullare. Il controllo dei singoli valori lo fa il normale caricamento (store.load).
function initBackup() {
  document.getElementById('export').addEventListener('click', () =>
    download('smart-move.json', 'application/json', JSON.stringify(store.data())));
  const importFile = document.getElementById('import');
  document.getElementById('importBtn').addEventListener('click', () => importFile.click());
  importFile.addEventListener('change', async () => {
    const f = importFile.files[0];
    importFile.value = ''; // così si può reimportare lo stesso file
    if (!f) return;
    const d = parse(await f.text().catch(() => '')), days = contents(d); // '' = file che non si riesce a leggere
    if (!days) return tell(L.badFile);
    if (!await ask(L.importAsk(days.ferie, days.fixed), L.importOk)) return;
    // Il pulsante "Annulla" dell'avviso si può premere solo fuori dalle finestre: prima si chiudono le impostazioni (se lì è cambiato
    // qualcosa, sayChanges di settings.js lo mette da parte prima, come modifica a sé)
    const dlg = document.getElementById('settingsDlg');
    dlg.addEventListener('close', () => {
      prefs.set('tutorial', '1'); // chi importa ha già scelto le sue regole
      store.replace(d);
      showLang(); render(); play('whoosh', 0.3);
      snack(L.imported, true);
    }, { once: true });
    dlg.close();
  });
}

// ---------- Un mese come calendario (.ics) o come testo ----------
// La finestra #icsDlg chiede il mese (tra quelli mostrati) e il testo degli eventi, poi scarica smart (fissati
// e proposti) e ferie di quel mese come smart-move-AAAA-MM.ics, o li dà come testo da condividere o copiare.
// I testi scelti restano in smartmove.v1.ics per la volta dopo.
function initIcs() {
  const dlg = document.getElementById('icsDlg'), month = document.getElementById('icsMonth'),
        smartIn = document.getElementById('icsSmart'), ferieIn = document.getElementById('icsFerie'), msg = document.getElementById('icsMsg');
  // Salva i testi dei campi per la volta dopo
  const saveTexts = () => prefs.set('ics', JSON.stringify({ smart: smartIn.value.trim(), ferie: ferieIn.value.trim() }));
  // I giorni del mese scelto coi testi dei campi, [["AAAA-MM-GG", testo], …]
  function chosenDays() {
    // Campo vuoto → il testo suggerito (placeholder)
    const smart = smartIn.value.trim() || smartIn.placeholder, ferie = ferieIn.value.trim() || ferieIn.placeholder;
    // I giorni li legge dalla griglia già disegnata da render(), in ordine di data
    return [...document.querySelectorAll(`#grid [data-key^="${month.value}-"]`)]
      .filter(b => isSmart(b.dataset) || b.dataset.state === 'ferie')
      .map(b => [b.dataset.key, b.dataset.state === 'ferie' ? ferie : smart]);
  }
  // Il mese scelto come testo (vedi toText). Se non c'è niente da scrivere lo dice, e non restituisce niente
  function monthText() {
    saveTexts();
    const days = chosenDays();
    if (days.length) return toText(month.selectedOptions[0].textContent, days, lang);
    msg.textContent = L.noText;
  }
  // Apre la finestra: mese corrente (negli ultimi giorni il prossimo) e testi della volta prima. "Scarica" (ok) crea il file
  document.getElementById('ics').addEventListener('click', async () => {
    month.innerHTML = shownMonths().map(x => `<option value="${x.k}">${cap(MONTHS[x.m])} ${x.y}</option>`).join('');
    month.value = nextUp(todayKey()); // tra i mesi mostrati c'è sempre
    const t = parse(prefs.get('ics')) || {};
    smartIn.value = typeof t.smart === 'string' ? t.smart : '';
    ferieIn.value = typeof t.ferie === 'string' ? t.ferie : '';
    msg.textContent = '';
    if (!await openDialog(dlg)) return;
    saveTexts();
    const days = chosenDays();
    if (!days.length) return tell(L.noText); // un calendario vuoto non servirebbe a niente
    const stamp = new Date().toISOString().replace(/[-:]|\.\d+/g, ''); // "20261010T083000Z"
    download(`smart-move-${month.value}.ics`, 'text/calendar', toIcs(days, stamp));
  });
  // Condividi: apre il pannello di condivisione del telefono col testo già pronto. Il pulsante c'è solo dove il browser sa farlo
  const share = document.getElementById('icsShare');
  share.hidden = !navigator.share;
  share.addEventListener('click', () => {
    const text = monthText();
    if (text) navigator.share({ title: month.selectedOptions[0].textContent, text }).catch(() => {}); // chiuso senza scegliere un'app
  });
  // Copia come testo: la finestra resta aperta e mostra cosa è stato copiato. Se il browser non lascia copiare, si seleziona da lì
  document.getElementById('icsCopy').addEventListener('click', async () => {
    const text = monthText();
    if (!text) return;
    let ok = true;
    try { await navigator.clipboard.writeText(text); } catch { ok = false; }
    msg.textContent = (ok ? L.copied : L.notCopied) + '\n' + text;
    msg.scrollIntoView({ block: 'center' }); // su telefono finirebbe sotto i pulsanti in fondo alla finestra
    play('pop5', 0.4);
  });
  for (const e of [month, smartIn, ferieIn]) e.addEventListener('input', () => msg.textContent = ''); // non è più quello copiato
}

export function initFiles() { initBackup(); initIcs(); }
