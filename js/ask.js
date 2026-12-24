// ============================================================
// DOMANDE E MESSAGGI in una finestra dell'app (#askDlg), al posto di confirm() e alert() del browser.
//   if (await ask('Cancellare tutto?', 'Cancella')) …      tell('File non valido.')
// ============================================================
import { L } from './lang.js';

const dlg = document.getElementById('askDlg'), [cancel, okBtn] = dlg.querySelectorAll('button');

// Mostra text con "Annulla" e un pulsante ok; true se si preme quello (Esc e "Annulla" = false)
export function ask(text, ok, canCancel = true) {
  if (dlg.open) return Promise.resolve(false); // una domanda alla volta
  document.getElementById('askText').textContent = text;
  okBtn.textContent = ok;
  cancel.hidden = !canCancel;
  dlg.returnValue = ''; // Esc chiude senza cambiarlo: senza questo resterebbe "ok" dalla volta prima
  dlg.showModal();
  return new Promise(done => dlg.addEventListener('close', () => done(dlg.returnValue === 'ok'), { once: true }));
}
// Solo un messaggio, da chiudere
export const tell = text => ask(text, L.gotIt, false);
