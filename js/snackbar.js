// ============================================================
// AVVISO IN BASSO ("snackbar"): dice in una riga cosa è successo, con "Annulla" se si può tornare indietro.
// Sparisce da solo dopo qualche secondo. È un popover "manual": sta sopra a tutto, anche alle finestre, e non chiude il menu del giorno.
// Dopo una modifica al piano lo mostra renderChange (calendar.js).
// ============================================================
const bar = document.getElementById('snack'), undoBtn = document.getElementById('snackUndo');
let timer, onHide, back; // back = dov'era il focus quando l'avviso è comparso

export function hideSnack() {
  clearTimeout(timer);
  onHide?.(); onHide = undefined;
  if (bar.matches(':popover-open')) bar.hidePopover();
}
// Mostra un testo; canUndo = col pulsante "Annulla". whenHidden = da chiamare quando sparisce: c'è se nel calendario sono segnati i
// giorni spostati, e allora resta 10 secondi (il massimo per Material) invece di 7, per avere il tempo di guardarli
export function snack(text, canUndo = false, whenHidden) {
  hideSnack();
  onHide = whenHidden; back = document.activeElement;
  undoBtn.hidden = !canUndo;
  bar.showPopover();
  bar.firstElementChild.textContent = text; // dopo l'apertura: così i lettori di schermo lo annunciano (role="status")
  timer = setTimeout(hideSnack, whenHidden ? 10000 : 7000);
}

// undo = la funzione che annulla l'ultima modifica (app.js). Prima il focus torna dov'era, di solito sul giorno appena cambiato:
// il pulsante sta per sparire, e chi usa la tastiera ripartirebbe da inizio pagina. Col dito la pagina non scorre
export function initSnack(undo) {
  undoBtn.addEventListener('click', () => {
    back.focus({ preventScroll: !undoBtn.matches(':focus-visible') });
    undo();
  });
}
