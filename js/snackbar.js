// ============================================================
// AVVISO IN BASSO ("snackbar"): dice in una riga cosa è successo, con "Annulla" se si può tornare indietro.
// Sparisce da solo dopo qualche secondo. È un popover "manual": sta sopra a tutto, anche alle finestre, e non chiude il menu del giorno.
// ============================================================
import { L } from './lang.js';

const bar = document.getElementById('snack'), undoBtn = document.getElementById('snackUndo');
const SECONDS = 7;
let timer;

export function hideSnack() {
  clearTimeout(timer);
  if (bar.matches(':popover-open')) bar.hidePopover();
}
// Mostra un testo; canUndo = col pulsante "Annulla"
export function snack(text, canUndo = false) {
  hideSnack();
  undoBtn.hidden = !canUndo;
  bar.showPopover();
  bar.firstElementChild.textContent = text; // dopo l'apertura: così i lettori di schermo lo annunciano (role="status")
  timer = setTimeout(hideSnack, SECONDS * 1000);
}
// Dopo una modifica al piano: cosa hai fatto e quanti altri smart si sono spostati (moved, da render())
export const snackChange = (what, moved) => snack(moved ? `${what}. ${L.moved(moved)}` : what, true);

// undo = la funzione che annulla l'ultima modifica (app.js)
export function initSnack(undo) {
  undoBtn.addEventListener('click', undo);
}
