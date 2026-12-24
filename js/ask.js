// ============================================================
// DOMANDE E MESSAGGI in una finestra dell'app (#askDlg), al posto di confirm() e alert() del browser.
//   if (await ask('Cancellare tutto?', 'Cancella')) …      tell('File non valido.')
// openDialog() serve anche alle altre finestre con una risposta (export del mese, easter egg).
// ============================================================
import { L } from './lang.js';

const dlg = document.getElementById('askDlg'), [cancel, okBtn] = dlg.querySelectorAll('button');

// Apre una finestra con un pulsante value="ok" e aspetta che si chiuda: true se si è premuto quello, false con gli altri o con Esc
export function openDialog(dialog) {
  dialog.returnValue = ''; // Esc chiude senza cambiarlo: senza questo resterebbe "ok" dalla volta prima
  dialog.showModal();
  return new Promise(done => dialog.addEventListener('close', () => done(dialog.returnValue === 'ok'), { once: true }));
}
// Mostra text con "Annulla" e un pulsante ok; true se si preme quello
export function ask(text, ok, canCancel = true) {
  if (dlg.open) return Promise.resolve(false); // una domanda alla volta
  document.getElementById('askText').textContent = text;
  okBtn.textContent = ok;
  cancel.hidden = !canCancel;
  return openDialog(dlg);
}
// Solo un messaggio, da chiudere
export const tell = text => ask(text, L.gotIt, false);
