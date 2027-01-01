// Prova dell'app in Chromium headless (scripts/chromium.mjs): i flussi che selfTest() non copre perché stanno in js/app.js
// e hanno bisogno della pagina: onboarding con anteprima, prima visita, menu del giorno, avviso coi giorni spostati, annulla (pulsante e
// Ctrl+Z), giorno fisso con eccezione, export .ics e .json, testo da condividere, impostazioni, lingua e paese, tastiera, anno e mesi passati,
// aspetto dei comandi, Reset tutto, un file importato ostile (chiavi e valori non validi), service worker. Fallisce anche se la pagina scrive errori o "Assertion failed" in console
// o apre un alert.
// Uso, dalla cartella del progetto: node scripts/smoke.mjs → una riga PASS/FAIL per controllo; esce con codice 1 se qualcosa fallisce.
// Data finta sabato 10/10/2026 (scripts/chromium.mjs), lingua italiana e festività italiane.
import { existsSync, readFileSync } from 'node:fs';
import { launch, sleep } from './chromium.mjs';

const { site, cdp, js, click, onEvent, profile, close } = await launch();
let failed = 0;
const check = (name, ok, extra) => { console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${extra === undefined ? '' : ' → ' + JSON.stringify(extra)}`); if (!ok) failed++; };
// Errori della pagina: console.error/assert, eccezioni, errori di rete (file mancanti)
const logs = [];
onEvent(m => {
  if (m.method === 'Runtime.consoleAPICalled' && ['error', 'assert'].includes(m.params.type)) logs.push(m.params.type + ': ' + m.params.args.map(a => a.value ?? a.description).join(' '));
  if (m.method === 'Runtime.exceptionThrown') logs.push('eccezione: ' + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text));
  if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') logs.push('log: ' + m.params.entry.text + ' ' + (m.params.entry.url || ''));
});
// Aspetta un file scaricato (i download finiscono nel profilo, dove il flatpak può scrivere)
const downloaded = async name => { const f = `${profile}/${name}`; for (let i = 0; i < 20 && !existsSync(f); i++) await sleep(250); return readFileSync(f, 'utf8'); };
const text = sel => js(`document.querySelector(${JSON.stringify(sel)}).textContent`);
const state = key => js(`document.querySelector('#grid [data-key="${key}"]')?.dataset.state`);
// Testo dell'avviso in basso, vuoto se non si vede
const notice = () => js(`document.querySelector('#snack:popover-open span')?.textContent ?? ''`);
// Apre il menu di un giorno della griglia e sceglie una voce (data-set o data-weekly)
const pick = async (key, sel) => { await click(`#grid [data-key="${key}"]`, 250); await click(`#menu ${sel}`, 700); };
// Tendine delle impostazioni (lingua e paese)
const select = (cls, v) => js(`{ const s = document.querySelector('#settingsDlg select.${cls}'); s.value = '${v}'; s.dispatchEvent(new Event('change')) }`);
const press = (key, k) => js(`{ const b = document.querySelector('#grid [data-key="${key}"]'); b.focus(); b.dispatchEvent(new KeyboardEvent('keydown', { key: '${k}', bubbles: true })) }`);

try {
  await cdp('Runtime.enable'); await cdp('Log.enable');
  await cdp('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: profile });
  // alert = errore: i messaggi dell'app sono nella sua finestra (js/ask.js). Condivisione finta: Chromium su Linux non ce l'ha
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `window.alert = m => console.error('alert: ' + m); navigator.share = async d => { window.shared = d; }` });
  // LINGUA E PAESE DI PARTENZA, con un browser in inglese: italiano e Italia alla prima visita; chi usava già la pagina
  // senza aver scelto la lingua resta in inglese
  await cdp('Emulation.setUserAgentOverride', { userAgent: await js('navigator.userAgent'), acceptLanguage: 'en-GB' });
  await cdp('Page.navigate', { url: site }); await sleep(500);
  const start = () => js(`navigator.language + ' ' + document.documentElement.lang + ' ' + document.querySelector('#onboard select.country').value`);
  await js(`localStorage.clear(); localStorage.setItem('smartmove.v1.tutorial', '1'); location.reload()`); await sleep(1500);
  check('chi usava già la pagina resta nella lingua del browser', (await start()).startsWith('en-GB en '), await start());
  // Prima apertura: nessun dato salvato
  await js(`localStorage.clear(); location.reload()`); await sleep(2000);
  check('prima visita: italiano e Italia', await start() === 'en-GB it IT', await start());

  // ONBOARDING: si apre da solo, l'anteprima è cliccabile e il menu si apre dentro la finestra
  check('onboarding aperto alla prima visita', await js(`document.getElementById('onboard').open`));
  check('anteprima col primo mese intero', await js(`document.querySelector('#preview .month h2')?.textContent`) === 'Novembre');
  await click('#preview [data-key="2026-11-11"]', 250);
  check("menu aperto dentro l'onboarding", await js(`document.getElementById('menu').matches(':popover-open') && document.getElementById('onboard').contains(document.getElementById('menu'))`));
  await click('#menu [data-set="ferie"]', 700);
  check("ferie dall'anteprima", await js(`document.querySelector('#preview [data-key="2026-11-11"]').dataset.state`) === 'ferie');
  check("nell'onboarding niente avviso: il suo pulsante non si potrebbe premere", await notice() === '');
  check('legenda nella guida e nell\'onboarding', await js(`['#tutorial', '#onboard'].every(d => document.querySelectorAll(d + ' .legend i').length === 6)`));
  // Esc e il gesto indietro di Android ("cancel") tornano al passo prima, senza chiudere
  await js(`document.getElementById('obNext').click(); document.getElementById('onboard').dispatchEvent(new Event('cancel', { cancelable: true }))`);
  check('onboarding: indietro torna al passo prima', await js(`document.getElementById('onboard').open && document.getElementById('obStep').textContent`) === 'Passo 1 di 4' && await js(`localStorage.getItem('smartmove.v1.tutorial')`) === null);
  for (let i = 0; i < 4; i++) await click('#obNext', 200);
  check('onboarding chiuso dopo 4 passi', !(await js(`document.getElementById('onboard').open`)));
  check('onboarding segnato come visto', await js(`localStorage.getItem('smartmove.v1.tutorial')`) === '1');

  // PRIMA VISITA: il piano comincia oggi. Prima niente segni, per ottobre la parte di quota che resta (15 giorni lavorativi su 22), niente passato
  check('prima visita: vuoti i giorni prima di oggi', await js(`[...document.querySelectorAll('#current .before')].map(b => b.textContent).join()`) === '1,2,5,6,7,8,9'
    && await js(`document.querySelector('#current .before').ariaLabel`) === 'giovedì 1 ottobre, prima di iniziare');
  check('prima visita: quota in proporzione, e perché', await text('#current .count') === 'smart 7/7' && await text('#current .why') === 'Mese già iniziato: 7 smart invece di 10', await text('#current'));
  check('prima visita: niente mesi passati', await js(`document.getElementById('past').hidden && JSON.parse(localStorage.getItem('smartmove.v1')).since`) === '2026-10-10');
  // DA QUI IN POI chi usa la pagina da mesi: dati di prima che si salvasse il primo giorno, con una ferie a ottobre
  await js(`localStorage.setItem('smartmove.v1', '{"ov":{"2026-10-14":"ferie"},"country":"IT"}'); location.reload()`); await sleep(1500);
  check('riga di oggi: sabato, domani e il primo giorno di lavoro', /^Oggi weekend Domani weekend · Prossimo (smart|ufficio): lun 12$/.test(await text('#now p')), await text('#now p'));

  // MESI MOSTRATI: 12 da quello corrente, altri 12 in fondo, quelli passati e l'anno prima dai pulsanti sopra; "Oggi" riporta al mese corrente
  const heads = () => js(`(h => h.length + ' ' + h[0].textContent + ' – ' + h.at(-1).textContent)([...document.querySelectorAll('#grid h2')])`);
  check('mesi: 12 da ottobre', await heads() === '12 Ottobre – Settembre 2027', await heads());
  await click('#more', 200);
  check('mesi: altri 12', await heads() === '24 Ottobre – Settembre 2028', await heads());
  await js(`scrollTo(0, 0)`); await click('#past', 1200);
  check('mesi passati: si vede subito settembre, col focus', await js(`{ const m = document.getElementById('current').previousElementSibling, { top } = m.getBoundingClientRect();
    [m.querySelector('h2').textContent, top >= 0 && top < 100, m.contains(document.activeElement)].join() }`) === 'Settembre,true,true');
  await js(`document.getElementById('older').click()`); await sleep(200);
  check('mesi passati e anno prima', await heads() === '45 Gennaio 2025 – Settembre 2028' && await text('#older') === 'Mostra il 2024', await heads());
  await js(`document.getElementById('past').click(); document.getElementById('past').click(); scrollTo(0, 0)`); await sleep(300);
  check('mesi passati: da gennaio', (await heads()).startsWith('33 Gennaio – ') && await js(`document.getElementById('past').textContent.trim()`) === 'Nascondi mesi passati');
  await js(`scrollTo(0, document.body.scrollHeight)`); await sleep(300);
  const away = await js(`!document.getElementById('toToday').hidden`);
  await click('#toToday', 1200);
  check('pulsante "Oggi": riporta al mese corrente e sparisce', away && await js(`document.getElementById('toToday').hidden`));

  // MENU DEL GIORNO E ANNULLA
  const before = await state('2026-10-13');
  await pick('2026-10-13', '[data-set="smart"]');
  check('giorno fissato smart', await state('2026-10-13') === 'smart');
  check('contatore di ottobre', await text('#current .count') === 'smart 10/10 · ferie 1');
  // Finché l'avviso si vede sono segnati i giorni dove gli smart sono arrivati (moved) e quelli che hanno lasciato (left)
  const marks = () => js(`['moved', 'left'].map(c => [...document.querySelectorAll('#grid .' + c)].map(b => b.dataset.key).join()).join(' ')`);
  check('avviso: cosa è cambiato e in che mese', await notice() === 'Martedì 13 ottobre: smart. 1 smart spostato a ottobre', await notice());
  check('avviso: segnato il giorno lasciato dallo smart', await marks() === ' 2026-10-15', await marks());
  await click('#snackUndo', 700);
  check('annulla dall\'avviso, che si chiude e toglie i segni', await notice() === '' && await marks() === ' ');
  check('annulla dall\'avviso: focus sul giorno', await js(`document.activeElement.dataset.key`) === '2026-10-13');
  check('annulla col pulsante', await state('2026-10-13') === before, before);
  // Lettori di schermo: voce attuale del menu, giorno della settimana, oggi
  await click('#grid [data-key="2026-10-13"]', 200);
  check('menu: voce attuale annunciata', await js(`document.querySelectorAll('#menu [aria-current="true"]').length`) === 1);
  await js(`document.getElementById('menu').hidePopover()`); await sleep(200);
  check('giorni: nome col giorno della settimana, oggi segnato', (await js(`document.querySelector('#grid [data-key="2026-10-13"]').getAttribute('aria-label')`)).startsWith('martedì 13 ottobre, ')
    && await js(`document.querySelector('#grid [aria-current="date"]').dataset.key`) === '2026-10-10');
  await pick('2026-10-14', '[data-set="ferie"]');
  check('stato che il giorno aveva già: avviso senza "Annulla", che toglierebbe la modifica prima', (await notice()).endsWith('Nessun altro giorno cambia') && await js(`document.getElementById('snackUndo').hidden`), await notice());
  await pick('2026-10-13', '[data-set="office"]');
  await js(`document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'z', ctrlKey: true, bubbles: true }))`); await sleep(700);
  check('annulla con Ctrl+Z', await state('2026-10-13') === before);
  check('focus sul giorno dopo Ctrl+Z', await js(`document.activeElement.dataset.key`) === '2026-10-13');

  // GIORNO FISSO: ufficio ogni martedì, con un'eccezione "automatico"
  await pick('2026-10-13', '[data-weekly="office"]');
  check('i martedì di ottobre da oggi in poi in ufficio, quello passato no', await js(`['13', '20', '27'].every(d => document.querySelector('#grid [data-key="2026-10-' + d + '"]').dataset.state === 'office')`) && await state('2026-10-06') !== 'office');
  check('solo in ottobre', await state('2026-09-29') !== 'office' && await state('2026-11-03') !== 'office');
  await pick('2026-10-20', '[data-set="auto"]');
  check('eccezione alla regola', await state('2026-10-20') !== 'office' && await state('2026-10-27') === 'office');
  check('nessun mese oltre i limiti', !(await js(`!!document.querySelector('#grid .month.over')`)));
  // SMART FISSO: vale solo nel mese del giorno cliccato, e la voce del menu lo dice
  await click('#grid [data-key="2026-10-16"]', 200);
  check('voce: smart ogni venerdì, solo ottobre', await text('#menu .weekly:last-child') === 'smart ogni venerdìsolo ottobrefino a dicembre');
  await click('#menu [data-weekly="smart"]', 400);
  check('i venerdì di ottobre da oggi in poi in smart', await js(`['16', '23', '30'].every(d => document.querySelector('#grid [data-key="2026-10-' + d + '"]').dataset.state === 'smart')`));
  check('smart solo in ottobre', await state('2026-09-25') !== 'smart' && await state('2026-11-06') !== 'smart');
  // Quota di ottobre ridotta a 4 con −: i 3 venerdì fissi e i 4 smart già passati la superano, il mese va in rosso; poi si annulla tutto
  // "Reset" si vede solo nei mesi toccati; usato sparisce, e il focus va sul giorno del mese
  const resetShown = k => js(`getComputedStyle(document.querySelector('#grid [data-reset="${k}"]')).visibility`);
  check('reset: visibile a ottobre, non a dicembre mai toccato', await resetShown('2026-10') === 'visible' && await resetShown('2026-12') === 'hidden');
  await js(`document.querySelector('#grid [data-ctl="2026-12"]').click(); document.querySelector('#grid [data-step="2026-12:-1"]').click(); { const b = document.querySelector('#grid [data-reset="2026-12"]'); b.focus(); b.click(); }`); await sleep(300);
  check('reset usato: sparisce e il focus resta nel mese', await resetShown('2026-12') === 'hidden' && (await js(`document.activeElement.dataset.key`))?.startsWith('2026-12-'));
  await js(`document.getElementById('undo').click(); document.getElementById('undo').click()`); await sleep(300);
  await js(`for (let i = 0; i < 6; i++) document.querySelector('#grid [data-step="2026-10:-1"]').click()`); await sleep(300);
  const octCount = await js(`document.querySelector('#current').classList.contains('over') && document.querySelector('#current .count').textContent`);
  check('ottobre in rosso sopra la quota ridotta', String(octCount).startsWith('smart 7/4'), octCount);
  await js(`for (let i = 0; i < 6; i++) document.getElementById('undo').click()`); await sleep(300);
  check('annullate le 6 riduzioni', !(await js(`document.querySelector('#current').classList.contains('over')`)));

  // FINO A DICEMBRE: la regola vale anche nei mesi dopo; un solo annulla la toglie
  await click('#grid [data-key="2026-10-16"]', 200);
  check('giorno fisso: premuto solo il pulsante della regola attiva', await js(`[...document.querySelectorAll('#menu [data-weekly="smart"]')].map(b => b.textContent + ' ' + b.ariaPressed).join()`) === 'solo ottobre true,fino a dicembre false');
  await click('#menu [data-weekly="smart"][data-dec]', 700);
  check('smart ogni venerdì fino a dicembre', await state('2026-11-06') === 'smart' && await state('2026-12-18') === 'smart' && await state('2026-09-25') !== 'smart');
  await click('#undo', 700);
  check('annullato in tutti i mesi', await state('2026-11-06') !== 'smart' && await state('2026-10-16') === 'smart');
  await click('#grid [data-key="2026-12-18"]', 200);
  check('a dicembre la voce non c\'è', await js(`getComputedStyle(document.querySelector('#menu [data-dec]')).display`) === 'none');
  await js(`document.getElementById('menu').hidePopover()`);

  // FERIE PER PIÙ GIORNI: dal menu di giovedì 5 novembre fino a martedì 10; il weekend si salta, un solo annulla le toglie
  await click('#grid [data-key="2026-11-05"]', 200);
  await click('#toRange', 300);
  check('ferie per più giorni: si apre dal giorno cliccato', await js(`[document.getElementById('ferieDlg').open, document.getElementById('feFrom').value, document.activeElement.id].join()`) === 'true,2026-11-05,feTo');
  await js(`document.getElementById('feFrom').value = '2026-11-07'; document.getElementById('feTo').value = '2026-11-08'; document.getElementById('feMark').click()`); await sleep(200);
  check('solo weekend: lo dice e resta aperta', await js(`document.getElementById('ferieDlg').open && document.getElementById('feMsg').textContent`).then(t => String(t).startsWith('In quel periodo non ci sono')));
  await js(`document.getElementById('feFrom').value = '2026-11-05'; document.getElementById('feTo').value = '2026-11-10'; document.getElementById('feMark').click()`); await sleep(700);
  const novFerie = () => js(`[...document.querySelectorAll('#grid [data-key^="2026-11"][data-state="ferie"]')].map(b => +b.textContent).join()`);
  check('periodo segnato senza il weekend, finestra chiusa', await novFerie() === '5,6,9,10' && !(await js(`document.getElementById('ferieDlg').open`)));
  check('focus sul giorno da cui sei partito', await js(`document.activeElement.dataset.key`) === '2026-11-05');
  await click('#undo', 700);
  check('periodo annullato in un colpo', await novFerie() === '');
  // Quasi tutto novembre in ferie: resta solo lunedì 30, e la riga sotto il mese dice perché mancano gli altri smart
  await click('#grid [data-key="2026-11-02"]', 200); await click('#toRange', 300);
  await js(`document.getElementById('feTo').value = '2026-11-27'; document.getElementById('feMark').click()`); await sleep(500);
  const novWhy = () => js(`document.querySelector('#grid [data-key="2026-11-02"]').closest('.month').querySelector('.why')?.textContent ?? ''`);
  check('mese in ambra: dice perché', await novWhy() === "Non c'è posto per altri 9 smart", await novWhy());
  await click('#undo', 500);
  check('mese in ambra: annullato, la riga sparisce', await novWhy() === '');

  // MESE COME TESTO: condiviso, poi copiato con un finto clipboard, prima che funziona e poi che rifiuta
  await js(`Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async t => { window.copied = t; } } });
    document.getElementById('ics').click(); document.getElementById('icsMonth').value = '2026-10'; document.getElementById('icsCopy').click()`); await sleep(300);
  const copied = await js('window.copied');
  check('mese copiato come testo', /^Ottobre 2026\nSmart working: .*ven 2.*\nFerie: mer 14$/.test(copied) && (await text('#icsMsg')) === 'Copiato:\n' + copied, copied);
  await js(`navigator.clipboard.writeText = async () => { throw new Error('no') }; document.getElementById('icsCopy').click()`); await sleep(300);
  check('copia rifiutata: il testo resta da selezionare', await text('#icsMsg').then(t => t.startsWith('Il browser non permette') && t.endsWith(copied)));
  await click('#icsShare', 100);
  check('condividi: lo stesso testo', await js('shared.text') === copied);
  await js(`document.getElementById('icsDlg').close('')`);

  // EXPORT: calendario .ics di ottobre e dati .json
  await click('#ics', 300);
  await js(`{ const d = document.getElementById('icsDlg'); document.getElementById('icsMonth').value = '2026-10'; d.returnValue = 'ok'; d.close() }`);
  const ics = await downloaded('smart-move-2026-10.ics');
  const nEvents = await js(`[...document.querySelectorAll('#grid [data-key^="2026-10-"]')].filter(b => b.dataset.state.startsWith('smart') || b.dataset.state === 'ferie').length`);
  check('ics: un evento per ogni smart e ferie', ics.split('BEGIN:VEVENT').length - 1 === nEvents, nEvents);
  check('ics: ferie del 14 col testo predefinito', ics.includes('DTSTART;VALUE=DATE:20261014\r\nDTEND;VALUE=DATE:20261015\r\nSUMMARY:Ferie'));
  check('ics: niente martedì in ufficio', !ics.includes('DTSTART;VALUE=DATE:20261013') && !ics.includes('DTSTART;VALUE=DATE:20261027'));
  await click('#export');
  const json = JSON.parse(await downloaded('smart-move.json'));
  check('json esportato', json.wd?.['2026-10']?.join() === '2' && json.ws?.['2026-10']?.join() === '5' && json.ov?.['2026-10-14'] === 'ferie' && json.ov?.['2026-10-20'] === 'auto' && json.country === 'IT', json);

  // TASTIERA: frecce tra i giorni e Pag giù tra i mesi, saltando i festivi (8 dicembre)
  for (const [key, k, to, name] of [['2026-10-13', 'ArrowRight', '2026-10-14', 'freccia destra: giorno dopo'], ['2026-12-07', 'ArrowRight', '2026-12-09', 'freccia destra: salta il festivo'],
    ['2026-10-13', 'PageDown', '2026-11-13', 'pag giù: stesso giorno del mese dopo'], ['2026-11-08', 'PageDown', '2026-12-09', 'pag giù: salta il festivo'], ['2026-10-13', 'PageUp', '2026-09-13', 'pag su: stesso giorno del mese prima']]) {
    await press(key, k);
    check(name, await js(`document.activeElement.dataset.key`) === to);
  }

  // IMPOSTAZIONI: si aprono col focus sul titolo; chiuse, un avviso solo dice tutto quello che è cambiato, e un solo annulla lo toglie
  await click('#settings', 300);
  check('impostazioni: focus sul titolo', await js(`document.activeElement.id`) === 'setTitle');
  for (const l of ['quota:-1', 'quota:-1', 'week:-1']) await click(`#settingsDlg [data-limit="${l}"]`, 50);
  await click('#settingsDlg form button', 500);
  check('impostazioni: avviso alla chiusura', /^8 smart al mese, massimo 2 a settimana\. \d+ smart spostati da ottobre in poi$/.test(await notice()), await notice());
  await click('#snackUndo', 500);
  check('impostazioni: annullate in un colpo', await js(`document.querySelector('#settingsDlg [data-q="month"]').textContent + '/' + document.querySelector('#settingsDlg [data-q="week"]').textContent`) === '10/3');
  // Ctrl+Z con la finestra aperta toglie i tocchi fatti lì, non le modifiche di prima al calendario
  const planNow = () => js(`localStorage.getItem('smartmove.v1')`), planBefore = await planNow();
  await click('#settings', 300); await click('#settingsDlg [data-limit="quota:-1"]', 50);
  for (let i = 0; i < 2; i++) await js(`document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'z', ctrlKey: true, bubbles: true }))`);
  check('impostazioni: Ctrl+Z si ferma a com\'era all\'apertura', await planNow() === planBefore);
  await click('#settingsDlg form button', 300);
  check('impostazioni: senza modifiche niente avviso', await notice() === '');

  // LINGUA E PAESE
  await select('lang', 'en'); await sleep(400);
  check('lingua inglese', await js(`document.documentElement.lang + '|' + document.querySelector('#tutorial h2').textContent + '|' + document.querySelector('#current .count').textContent`) === 'en|How it works|WFH 10/10 · off 1');
  await select('lang', 'it'); await sleep(400);
  await select('country', 'US'); await sleep(700);
  // Pasquetta è in un mese finito, congelato con le festività italiane: resta festiva; l'8 dicembre no
  check('festività US: Thanksgiving festivo, 8 dicembre no, mesi finiti uguali', await state('2026-11-26') === undefined && await state('2026-12-08') !== undefined && await state('2026-04-06') === undefined);
  await select('country', 'IT'); await sleep(700);
  check('festività IT: 8 dicembre festivo', await state('2026-12-08') === undefined);

  // Pagina fino ai bordi (barra dei gesti di Android, tacca dell'iPhone): viewport-fit=cover e fissi lontani dalle zone di sistema
  check('viewport-fit=cover', (await js(`document.querySelector('meta[name="viewport"]').content`)).includes('viewport-fit=cover'));
  // FESTIVI: al tocco dicono come si chiamano
  await click('#grid [data-holiday^="martedì 8 dicembre"]', 200);
  check('festivo: il nome nell\'avviso', await notice() === 'Martedì 8 dicembre: Immacolata' && await js(`document.getElementById('snackUndo').hidden`));

  // TEMA: l'interruttore forza il tema e lascia attivo solo il meta theme-color di quel tema
  await click('#theme', 200);
  const theme = await js(`document.documentElement.dataset.theme`);
  check('tema forzato con il suo theme-color', ['light', 'dark'].includes(theme) && await js(`[...document.querySelectorAll('meta[name="theme-color"]')].map(m => m.dataset.theme + ':' + m.media).join()`) === (theme === 'dark' ? 'light:not all,dark:all' : 'light:all,dark:not all'), theme);

  // SUONI: spenti all'inizio, senza la scelta del tipo; accesi, si parte da Feltro e la scelta si salva
  const soundSet = () => js(`getComputedStyle(document.getElementById('soundSetRow')).display + '|' + document.getElementById('soundSet').value`);
  check('suoni spenti: niente tipo di suoni', await soundSet() === 'none|felt');
  await click('#sound', 200);
  check('suoni accesi: si sceglie il tipo, parte da Feltro', await soundSet() === 'flex|felt');
  await js(`{ const s = document.getElementById('soundSet'); s.value = 'glass'; s.dispatchEvent(new Event('change')) }`);
  check('tipo di suoni salvato', await js(`localStorage.getItem('smartmove.v1.soundset')`) === 'glass');
  await click('#sound', 200);

  // DUE SCHEDE: un'altra pagina dello stesso sito (qui un iframe) salva una ferie: questa la mostra, e salvando non la cancella
  await js(`{ const f = document.createElement('iframe'); document.body.append(f); const s = f.contentWindow.localStorage, d = JSON.parse(s.getItem('smartmove.v1'));
    d.ov['2026-11-16'] = 'ferie'; s.setItem('smartmove.v1', JSON.stringify(d)); }`); await sleep(400);
  check('due schede: arriva la modifica dell\'altra', await state('2026-11-16') === 'ferie');
  await pick('2026-11-17', '[data-set="ferie"]');
  check('due schede: salvando restano entrambe', await js(`{ const o = JSON.parse(localStorage.getItem('smartmove.v1')).ov; o['2026-11-16'] + o['2026-11-17'] }`) === 'ferieferie');
  await js(`document.querySelector('iframe').remove()`);

  // PAGINA LASCIATA APERTA E MESI FINITI: passa il tempo, la pagina torna in primo piano
  const statesOf = k => js(`[...document.querySelectorAll('#grid [data-key^="${k}-"]')].map(b => b.dataset.state).join()`);
  const go = async (...d) => { await js(`setNow(${d.join()}); dispatchEvent(new Event('focus'))`); await sleep(400); };
  const oct = await statesOf('2026-10');
  await go(2026, 11, 21, 10);
  check('cambio del giorno: oggi è il 21 dicembre', await js(`document.querySelector('#grid .today').dataset.key`) === '2026-12-21');
  check('oggi resta com\'era', await text('#now b') === (/smart/.test(await state('2026-12-21')) ? 'Oggi smart' : 'Oggi in ufficio'), await text('#now'));
  // RIGA DI OGGI: la vigilia di Natale domani è festivo, e su un telefono da 360px resta una riga; il 27, domenica, domani si lavora e basta dirlo
  await go(2026, 11, 24, 10);
  await cdp('Emulation.setDeviceMetricsOverride', { width: 360, height: 800, deviceScaleFactor: 1, mobile: true });
  check('domani festivo, e il prossimo giorno di lavoro diverso', /^Domani festivo · Prossimo (smart|ufficio): \S+ \d+/.test(await text('.then')), await text('.then'));
  check('domani: una riga sola sul telefono', await js(`document.querySelector('.then').getClientRects().length === 1 && getComputedStyle(document.querySelector('.then .wide')).display === 'none'`));
  await cdp('Emulation.clearDeviceMetricsOverride');
  await go(2026, 11, 27, 10);
  check('domani si lavora: niente "Prossimo"', /^Domani (smart|in ufficio)$/.test(await text('.then')), await text('.then'));
  await go(2026, 11, 21, 10);
  await pick('2027-01-11', '[data-set="ferie"]');
  await click('#grid [data-step="2027-01:-1"]', 300);
  check('gennaio dell\'anno dopo si modifica da qui', await state('2027-01-11') === 'ferie' && await js(`JSON.parse(localStorage.getItem('smartmove.v1')).mq['2027-01']`) === 9);
  await click('.seg [value="weekend"]', 300);
  check('mesi finiti: cambiare schema non li tocca', await statesOf('2026-10') === oct && !(await js(`!!document.querySelector('#grid [data-step^="2026-10"]')`)));
  await click('.seg [value="alterni"]', 1000);
  await press('2027-02-10', 'ArrowRight'); // l'ultimo giorno usato non è a gennaio: il Tab lì parte da zero
  await go(2027, 0, 1, 10);
  check('Capodanno: il mese corrente è gennaio', await text('#current h2') === 'Gennaio' && await state('2027-01-11') === 'ferie');
  // Oggi è festivo e non si modifica: col Tab si arriva al primo giorno da cui le frecce partono, e oggi resta annunciato
  const stop = await js(`document.querySelector('#current [tabindex="0"]').dataset.key`);
  await press(stop, 'ArrowRight');
  check('oggi festivo: la tastiera funziona lo stesso', stop === '2027-01-02' && await js(`document.activeElement.dataset.key`) === '2027-01-03'
    && await js(`document.querySelector('#current [aria-current="date"]').textContent`) === '1', stop);
  // Si torna al 10 ottobre, coi dati di prima, per i controlli dopo
  await click('#grid [data-reset="2027-01"]'); await go(2026, 9, 10, 10);

  // SCHEMA: il segmento scelto è pieno, l'altro no.
  const segBg = v => js(`getComputedStyle(document.querySelector('.seg label:has([value="${v}"])')).backgroundColor`);
  const filled = await segBg('alterni');
  check('schema: pieno solo il segmento scelto', filled !== await segBg('weekend'), filled);
  await click('.seg [value="weekend"]', 600);
  check('schema: il pieno passa all\'altro segmento', await segBg('weekend') === filled && await segBg('alterni') !== filled);
  await click('.seg [value="alterni"]', 600);

  // VIBRAZIONE: sul computer l'interruttore non c'è. Ricaricando come telefono finto (il dito al posto del mouse,
  // e una vibrazione che scrive in "buzzed" cosa riceve) parte accesa: colpetto sul giorno e su Annulla, tic su −/+, doppio in fondo; spenta tace
  check('vibrazione: niente interruttore sul computer', await js(`document.getElementById('haptics').hidden`));
  const phone = await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `{ const mm = window.matchMedia.bind(window);
    window.matchMedia = q => q === '(pointer: coarse)' ? { matches: true } : mm(q);
    window.buzzed = []; navigator.vibrate = p => buzzed.push(p); }` });
  await cdp('Page.reload'); await sleep(2000);
  const buzzed = () => js(`JSON.stringify(buzzed.splice(0))`);
  check('vibrazione: interruttore acceso sul telefono', await js(`(b => !b.hidden && b.ariaPressed)(document.getElementById('haptics'))`) === 'true');
  await pick('2026-10-13', '[data-set="ferie"]');
  await click('#grid [data-step="2026-10:-1"]', 100); await click('#grid [data-step="2026-10:1"]', 100);
  for (let i = 0; i < 3; i++) await click('#undo', 100);
  check('vibrazione: giorno, −, + in fondo, tre annulla', await buzzed() === '[20,15,[15,70,15],20,20,20]');
  await click('#haptics', 100); await pick('2026-10-13', '[data-set="ferie"]'); await click('#undo', 100);
  check('vibrazione: spenta tace, e resta spenta', await buzzed() === '[]' && await js(`localStorage.getItem('smartmove.v1.haptics')`) === '0');
  await click('#haptics', 100);
  check('vibrazione: riaccesa, un colpetto di esempio', await buzzed() === '[20]');
  await cdp('Page.removeScriptToEvaluateOnNewDocument', { identifier: phone.identifier });

  // IMPORTA: un file che non è di Smart Move non cambia niente; uno ostile lo ripulisce il caricamento, e si annulla come una modifica
  const importa = async (o, ok) => {
    await js(`{ const files = new DataTransfer(), f = document.getElementById('import'); files.items.add(new File([${JSON.stringify(JSON.stringify(o))}], 'dati.json'));
      document.getElementById('settings').click(); f.files = files.files; f.dispatchEvent(new Event('change')); }`); await sleep(300);
    const asked = await text('#askText');
    await click(`#askDlg button[value="${ok}"]`, 700);
    return asked;
  };
  const saved = await js(`localStorage.getItem('smartmove.v1')`);
  check('importa: riconosce un altro file', (await importa({ name: 'altro' }, 'ok')).startsWith('In questo file non ci sono dati di Smart Move') && await js(`localStorage.getItem('smartmove.v1')`) === saved);
  await click('#settingsDlg form button', 200);
  const bad = { ov: { '2026-10-12': '"><img src=x onerror=alert(1)>', '<b>': 'ferie', '2026-10-15': 'ferie' }, mq: { '2026-10': '<b>', '2026-11': 99, '2026-12': -3 },
    quota: '7', weekMax: 9, wd: ['2', 2, 7], ws: [2, 5, 'x'], country: '__proto__', mode: 'zzz', flip: 'yes' };
  const asked = await importa(bad, 'ok');
  check('importa: dice cosa contiene il file', asked.startsWith('Nel file: 1 giorno di ferie, 0 giorni fissati.') && await notice() === 'Dati importati', asked);
  check('importato: niente HTML estraneo nella pagina', !(await js(`document.body.innerHTML.includes('<img')`)));
  check('importato: le ferie valide restano', await state('2026-10-15') === 'ferie');
  check('importato: limiti riportati nei bordi', await js(`document.querySelector('#settingsDlg [data-q="month"]').textContent + '/' + document.querySelector('#settingsDlg [data-q="week"]').textContent`) === '10/5');
  check('importato: quote dei mesi riportate tra 0 e 10', await js(`document.querySelectorAll('#grid .count')[1].textContent + ' | ' + document.querySelectorAll('#grid .count')[2].textContent`) === 'smart 10/10 | smart 3/0');
  check('importato: martedì ufficio, venerdì smart', await state('2026-10-13') === 'office' && await state('2026-10-16') === 'smart');
  check('importato: paese e schema predefiniti', await js(`document.querySelector('#settingsDlg select.country').value + '|' + document.querySelector('[name="mode"]:checked').value`) === 'IT|alterni');
  const ovOf = t => JSON.stringify(JSON.parse(t).ov);
  await click('#snackUndo', 500);
  check('importato: annullato, tornano i dati di prima', ovOf(await js(`localStorage.getItem('smartmove.v1')`)) === ovOf(saved));
  await importa(bad, 'ok'); await cdp('Page.reload'); await sleep(2000);
  // Il service worker controlla la pagina (ricaricata dopo la registrazione) e ha salvato la copia dei file
  check('service worker attivo', await js(`!!navigator.serviceWorker.controller`));
  check('service worker: copia di app.js in cache', await js(`caches.open('smart-move').then(c => c.match('js/app.js')).then(r => !!r)`));
  // La copia si aggiorna a ogni visita: al posto di un file ne metto uno vecchio, e ricaricando deve tornare quello del sito
  await js(`caches.open('smart-move').then(c => c.put('js/plan.js', new Response('vecchio')))`);
  // (clearBrowserCache: ricaricando subito, Chromium riuserebbe i file che ha in memoria senza passare dal service worker)
  await cdp('Network.enable'); await cdp('Network.clearBrowserCache'); await cdp('Page.reload'); await sleep(2000);
  check('service worker: copia aggiornata ricaricando', await js(`caches.open('smart-move').then(c => c.match('js/plan.js')).then(r => r.text()).then(t => t.includes('planMonth'))`));
  // PULSANTI: nelle finestre l'azione principale è piena, "Annulla" e "No" sono solo testo
  const bg = sel => js(`getComputedStyle(document.querySelector('${sel}')).backgroundColor`);
  const main = await bg('#icsDlg button[value="ok"]'), none = 'rgba(0, 0, 0, 0)';
  check('pulsanti: pieno il principale, di testo gli altri', main !== none && await bg('#car button[value="ok"]') === main
    && await bg('#icsDlg button[value=""]') === none && await bg('#car button[value=""]') === none, main);
  check('font caricato', await js(`document.fonts.check('16px "Google Sans Flex"') && [...document.fonts].some(f => f.status === 'loaded')`));
  // RESET TUTTO: cancella i dati e riapre l'onboarding, ma non la scelta del tema
  await js(`document.getElementById('resetAll').click(); document.querySelector('#askDlg button[value=""]').click()`); await sleep(500);
  check('reset tutto: "Annulla" non tocca niente', await state('2026-10-15') === 'ferie');
  await js(`document.getElementById('resetAll').click(); document.querySelector('#askDlg button[value="ok"]').click()`); await sleep(2000);
  check('reset tutto: onboarding riaperto, tema ancora scelto', await js(`document.getElementById('onboard').open`) && await js(`document.documentElement.dataset.theme`) === theme);
} catch (e) { console.log('ERRORE', e.message); failed++; }
finally {
  check('nessun errore in console', !logs.length, logs.length ? logs : undefined);
  await close();
  process.exit(failed ? 1 : 0);
}
