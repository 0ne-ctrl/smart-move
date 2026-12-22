// Prova dell'app in Chromium headless (scripts/chromium.mjs): i flussi che selfTest() non copre perché stanno in js/app.js
// e hanno bisogno della pagina: onboarding con anteprima, menu del giorno, annulla (pulsante e Ctrl+Z), giorno fisso con
// eccezione, export .ics e .json, lingua e paese, frecce della tastiera, anno e mesi passati, effetti vetro (lente, copia tradotta, interruttore, Reset tutto), un file importato ostile
// (chiavi e valori non validi), service worker. Fallisce anche se la pagina scrive errori o "Assertion failed" in console
// o apre un alert.
// Uso, dalla cartella del progetto: node scripts/smoke.mjs → una riga PASS/FAIL per controllo; esce con codice 1 se qualcosa fallisce.
// Data finta sabato 10/10/2026 (come screenshots.mjs), lingua italiana e festività italiane, suoni spenti.
import { existsSync, readFileSync } from 'node:fs';
import { launch, sleep } from './chromium.mjs';

const { site, cdp, js, onEvent, profile, close } = await launch();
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
const state = key => js(`document.querySelector('#grid [data-key="${key}"]')?.dataset.state`);
// Apre il menu di un giorno della griglia e sceglie una voce (data-set o data-weekly)
const pick = async (key, sel) => { await js(`document.querySelector('#grid [data-key="${key}"]').click()`); await sleep(250); await js(`document.querySelector('#menu ${sel}').click()`); await sleep(700); };
// Tendine delle impostazioni (lingua e paese)
const select = (cls, v) => js(`{ const s = document.querySelector('#settingsDlg select.${cls}'); s.value = '${v}'; s.dispatchEvent(new Event('change')) }`);
const arrow = (key, k) => js(`{ const b = document.querySelector('#grid [data-key="${key}"]'); b.focus(); b.dispatchEvent(new KeyboardEvent('keydown', { key: '${k}', bubbles: true })) }`);

try {
  await cdp('Page.enable'); await cdp('Runtime.enable'); await cdp('Log.enable');
  await cdp('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: profile });
  // Data finta; alert = errore (nessun controllo lo aspetta); confirm = sì (Importa, Reset tutto)
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `{const R=Date;let T=new R(2026,9,10,10).getTime(); window.setNow=(...a)=>{T=new R(...a).getTime()};
    class D extends R{constructor(...a){a.length?super(...a):super(T)} static now(){return T}} Date=D;
    window.alert=m=>console.error('alert: '+m); window.confirm=()=>true;}` });
  // Prima apertura: nessun dato salvato, tranne lingua, paese e suoni, per non dipendere dal browser
  await cdp('Page.navigate', { url: site }); await sleep(500);
  await js(`localStorage.clear(); localStorage.setItem('smartmove.v1', '{"country":"IT"}'); localStorage.setItem('smartmove.v1.lang', 'it'); localStorage.setItem('smartmove.v1.sound', '0'); localStorage.setItem('smartmove.v1.glass', '1'); location.reload()`);
  await sleep(2000);

  // la legenda alla prima visita parte aperta (coi nomi)
  const lg = `[document.getElementById('legend').hidden, document.getElementById('legend').classList.contains('away'), document.getElementById('legend').getAttribute('aria-expanded')].join()`;
  check('legenda: aperta alla prima visita', await js(lg) === 'false,false,true');

  // ONBOARDING: si apre da solo, l'anteprima è cliccabile e il menu si apre dentro la finestra
  check('onboarding aperto alla prima visita', await js(`document.getElementById('onboard').open`));
  check('anteprima con il mese corrente', await js(`document.querySelector('#preview .month h2')?.textContent`) === 'Ottobre');
  await js(`document.querySelector('#preview [data-key="2026-10-14"]').click()`); await sleep(250);
  check("menu aperto dentro l'onboarding", await js(`document.getElementById('menu').matches(':popover-open') && document.getElementById('onboard').contains(document.getElementById('menu'))`));
  await js(`document.querySelector('#menu [data-set="ferie"]').click()`); await sleep(700);
  check("ferie dall'anteprima", await js(`document.querySelector('#preview [data-key="2026-10-14"]').dataset.state`) === 'ferie');
  for (let i = 0; i < 5; i++) { await js(`document.getElementById('obNext').click()`); await sleep(200); }
  check('onboarding chiuso dopo 5 passi', !(await js(`document.getElementById('onboard').open`)));
  check('onboarding segnato come visto', await js(`localStorage.getItem('smartmove.v1.tutorial')`) === '1');

  // MENU DEL GIORNO E ANNULLA
  const before = await state('2026-10-13');
  await pick('2026-10-13', '[data-set="smart"]');
  check('giorno fissato smart', await state('2026-10-13') === 'smart');
  check('contatore di ottobre', await js(`document.querySelector('#current .count').textContent`) === 'smart 10/10 · ferie 1');
  await js(`document.getElementById('undo').click()`); await sleep(700);
  check('annulla col pulsante', await state('2026-10-13') === before, before);
  // Lettori di schermo: voce attuale del menu, giorno della settimana, oggi
  await js(`document.querySelector('#grid [data-key="2026-10-13"]').click()`); await sleep(200);
  check('menu: voce attuale annunciata', await js(`document.querySelectorAll('#menu [aria-current="true"]').length`) === 1);
  await js(`document.getElementById('menu').hidePopover()`); await sleep(200);
  check('giorni: nome col giorno della settimana, oggi segnato', (await js(`document.querySelector('#grid [data-key="2026-10-13"]').getAttribute('aria-label')`)).startsWith('martedì 13 ottobre, ')
    && await js(`document.querySelector('#grid [aria-current="date"]').dataset.key`) === '2026-10-10');
  await pick('2026-10-13', '[data-set="office"]');
  await js(`document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'z', ctrlKey: true, bubbles: true }))`); await sleep(700);
  check('annulla con Ctrl+Z', await state('2026-10-13') === before);
  check('focus sul giorno dopo Ctrl+Z', await js(`document.activeElement.dataset.key`) === '2026-10-13');

  // GIORNO FISSO: ufficio ogni martedì, con un'eccezione "automatico"
  await pick('2026-10-13', '[data-weekly="office"]');
  check('tutti i martedì di ottobre in ufficio', await js(`['06', '13', '20', '27'].every(d => document.querySelector('#grid [data-key="2026-10-' + d + '"]').dataset.state === 'office')`));
  check('solo in ottobre', await state('2026-09-29') !== 'office' && await state('2026-11-03') !== 'office');
  await pick('2026-10-20', '[data-set="auto"]');
  check('eccezione alla regola', await state('2026-10-20') !== 'office' && await state('2026-10-27') === 'office');
  check('nessun mese oltre i limiti', !(await js(`!!document.querySelector('#grid .month.over')`)));
  // SMART FISSO: vale solo nel mese del giorno cliccato, e la voce del menu lo dice
  await js(`document.querySelector('#grid [data-key="2026-10-16"]').click()`); await sleep(200);
  check('voce: smart ogni venerdì di ottobre', await js(`document.querySelector('#menu [data-weekly="smart"]').textContent`) === 'smart ogni venerdì di ottobre');
  await js(`document.querySelector('#menu [data-weekly="smart"]').click()`); await sleep(400);
  check('tutti i venerdì di ottobre in smart', await js(`['02', '09', '16', '23', '30'].every(d => document.querySelector('#grid [data-key="2026-10-' + d + '"]').dataset.state === 'smart')`));
  check('smart solo in ottobre', await state('2026-09-25') !== 'smart' && await state('2026-11-06') !== 'smart');
  // Quota di ottobre ridotta a 4 con −: i 5 venerdì fissi la superano, il mese va in rosso; poi si annulla tutto
  // "Reset" si vede solo nei mesi toccati; usato sparisce, e il focus va sul giorno del mese
  const resetShown = k => js(`getComputedStyle(document.querySelector('#grid [data-reset="${k}"]')).visibility`);
  check('reset: visibile a ottobre, non a dicembre mai toccato', await resetShown('2026-10') === 'visible' && await resetShown('2026-12') === 'hidden');
  await js(`document.querySelector('#grid [data-step="2026-12:-1"]').click(); { const b = document.querySelector('#grid [data-reset="2026-12"]'); b.focus(); b.click(); }`); await sleep(300);
  check('reset usato: sparisce e il focus resta nel mese', await resetShown('2026-12') === 'hidden' && (await js(`document.activeElement.dataset.key`))?.startsWith('2026-12-'));
  await js(`document.getElementById('undo').click(); document.getElementById('undo').click()`); await sleep(300);
  await js(`for (let i = 0; i < 6; i++) document.querySelector('#grid [data-step="2026-10:-1"]').click()`); await sleep(300);
  const octCount = await js(`document.querySelector('#current').classList.contains('over') && document.querySelector('#current .count').textContent`);
  check('ottobre in rosso sopra la quota ridotta', String(octCount).startsWith('smart 5/4'), octCount);
  await js(`for (let i = 0; i < 6; i++) document.getElementById('undo').click()`); await sleep(300);
  check('annullate le 6 riduzioni', !(await js(`document.querySelector('#current').classList.contains('over')`)));

  // ANCHE NEI MESI DOPO: il menu resta aperto e le voci cambiano; la regola vale fino a dicembre; un solo annulla la toglie
  await js(`document.querySelector('#grid [data-key="2026-10-16"]').click()`); await sleep(200);
  await js(`document.getElementById('toDec').click()`); await sleep(100);
  check('anche nei mesi dopo: voce fino a dicembre, menu aperto', await js(`document.getElementById('menu').matches(':popover-open') && document.querySelector('#menu [data-weekly="smart"]').textContent`) === 'smart ogni venerdì fino a dicembre');
  await js(`document.querySelector('#menu [data-weekly="smart"]').click()`); await sleep(700);
  check('smart ogni venerdì fino a dicembre', await state('2026-11-06') === 'smart' && await state('2026-12-18') === 'smart' && await state('2026-09-25') !== 'smart');
  await js(`document.getElementById('undo').click()`); await sleep(700);
  check('annullato in tutti i mesi', await state('2026-11-06') !== 'smart' && await state('2026-10-16') === 'smart');
  await js(`document.querySelector('#grid [data-key="2026-12-18"]').click()`); await sleep(200);
  check('a dicembre la voce non c\'è', await js(`getComputedStyle(document.getElementById('toDec')).display`) === 'none');
  await js(`document.getElementById('menu').hidePopover()`);

  // FERIE PER PIÙ GIORNI: dal menu di giovedì 5 novembre fino a martedì 10; il weekend si salta, un solo annulla le toglie
  await js(`document.querySelector('#grid [data-key="2026-11-05"]').click()`); await sleep(200);
  await js(`document.getElementById('toRange').click()`); await sleep(300);
  check('ferie per più giorni: si apre dal giorno cliccato', await js(`[document.getElementById('ferieDlg').open, document.getElementById('feFrom').value, document.activeElement.id].join()`) === 'true,2026-11-05,feTo');
  await js(`document.getElementById('feFrom').value = '2026-11-07'; document.getElementById('feTo').value = '2026-11-08'; document.getElementById('feMark').click()`); await sleep(200);
  check('solo weekend: lo dice e resta aperta', await js(`document.getElementById('ferieDlg').open && document.getElementById('feMsg').textContent`).then(t => String(t).startsWith('In quel periodo non ci sono')));
  await js(`document.getElementById('feFrom').value = '2026-11-05'; document.getElementById('feTo').value = '2026-11-10'; document.getElementById('feMark').click()`); await sleep(700);
  const novFerie = () => js(`[...document.querySelectorAll('#grid [data-key^="2026-11"][data-state="ferie"]')].map(b => +b.textContent).join()`);
  check('periodo segnato senza il weekend, finestra chiusa', await novFerie() === '5,6,9,10' && !(await js(`document.getElementById('ferieDlg').open`)));
  check('focus sul giorno da cui sei partito', await js(`document.activeElement.dataset.key`) === '2026-11-05');
  await js(`document.getElementById('undo').click()`); await sleep(700);
  check('periodo annullato in un colpo', await novFerie() === '');

  // COPIA COME TESTO: finto clipboard, prima che funziona e poi che rifiuta
  await js(`Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async t => { window.copied = t; } } });
    document.getElementById('ics').click(); document.getElementById('icsMonth').value = '2026-10'; document.getElementById('icsCopy').click()`); await sleep(300);
  const copied = await js('window.copied');
  check('mese copiato come testo', /^Ottobre 2026\nSmart working: .*ven 2.*\nFerie: mer 14$/.test(copied) && (await js(`document.getElementById('icsMsg').textContent`)) === 'Copiato:\n' + copied, copied);
  await js(`navigator.clipboard.writeText = async () => { throw new Error('no') }; document.getElementById('icsCopy').click()`); await sleep(300);
  check('copia rifiutata: il testo resta da selezionare', await js(`document.getElementById('icsMsg').textContent`).then(t => t.startsWith('Il browser non permette') && t.endsWith(copied)));
  await js(`document.getElementById('icsDlg').close('')`);

  // EXPORT: calendario .ics di ottobre e dati .json
  await js(`document.getElementById('ics').click()`); await sleep(300);
  await js(`{ const d = document.getElementById('icsDlg'); document.getElementById('icsMonth').value = '2026-10'; d.returnValue = 'ok'; d.close() }`);
  const ics = await downloaded('smart-move-2026-10.ics');
  const nEvents = await js(`[...document.querySelectorAll('#grid [data-key^="2026-10-"]')].filter(b => b.dataset.state.startsWith('smart') || b.dataset.state === 'ferie').length`);
  check('ics: un evento per ogni smart e ferie', ics.split('BEGIN:VEVENT').length - 1 === nEvents, nEvents);
  check('ics: ferie del 14 col testo predefinito', ics.includes('DTSTART;VALUE=DATE:20261014\r\nDTEND;VALUE=DATE:20261015\r\nSUMMARY:Ferie'));
  check('ics: niente martedì in ufficio', !ics.includes('DTSTART;VALUE=DATE:20261013') && !ics.includes('DTSTART;VALUE=DATE:20261027'));
  await js(`document.getElementById('export').click()`);
  const json = JSON.parse(await downloaded('smart-move.json'));
  check('json esportato', json.wd?.['2026-10']?.join() === '2' && json.ws?.['2026-10']?.join() === '5' && json.ov?.['2026-10-14'] === 'ferie' && json.ov?.['2026-10-20'] === 'auto' && json.country === 'IT', json);

  // TASTIERA: frecce tra i giorni, saltando i festivi (8 dicembre)
  await arrow('2026-10-13', 'ArrowRight');
  check('freccia destra: giorno dopo', await js(`document.activeElement.dataset.key`) === '2026-10-14');
  await arrow('2026-12-07', 'ArrowRight');
  check('freccia destra salta il festivo', await js(`document.activeElement.dataset.key`) === '2026-12-09');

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
  // LEGENDA: capsula aperta alla prima visita; scorrendo in giù scivola via e si chiude, risalendo torna;
  // l'interruttore #lgBtn nelle impostazioni la toglie (scelta salvata) e la rimette
  await js(`scrollTo(0, 0)`); await sleep(300); await js(`scrollTo(0, 600)`); await sleep(300);
  check('legenda: via scorrendo in giù, chiusa', await js(lg) === 'false,true,false' && await js(`localStorage.getItem('smartmove.v1.legend')`) === 'on');
  await js(`scrollTo(0, 200)`); await sleep(300);
  check('legenda: torna risalendo', await js(lg) === 'false,false,false');
  await js(`document.getElementById('lgBtn').click()`); await sleep(100);
  check('legenda: tolta con l\'interruttore', await js(lg).then(v => v.startsWith('true')) && await js(`localStorage.getItem('smartmove.v1.legend')`) === 'off'
    && await js(`document.getElementById('lgBtn').getAttribute('aria-pressed')`) === 'false');
  await js(`document.getElementById('lgBtn').click(); scrollTo(0, 0)`); await sleep(300);
  check('legenda: rimessa con l\'interruttore, aperta', await js(lg) === 'false,false,true');

  // TEMA: l'interruttore forza il tema e lascia attivo solo il meta theme-color di quel tema
  await js(`document.getElementById('theme').click()`); await sleep(200);
  const theme = await js(`document.documentElement.dataset.theme`);
  check('tema forzato con il suo theme-color', ['light', 'dark'].includes(theme) && await js(`[...document.querySelectorAll('meta[name="theme-color"]')].map(m => m.dataset.theme + ':' + m.media).join()`) === (theme === 'dark' ? 'light:not all,dark:all' : 'light:all,dark:not all'), theme);

  // DUE SCHEDE: un'altra pagina dello stesso sito (qui un iframe) salva una ferie: questa la mostra, e salvando non la cancella
  await js(`{ const f = document.createElement('iframe'); document.body.append(f); const s = f.contentWindow.localStorage, d = JSON.parse(s.getItem('smartmove.v1'));
    d.ov['2026-11-16'] = 'ferie'; s.setItem('smartmove.v1', JSON.stringify(d)); }`); await sleep(400);
  check('due schede: arriva la modifica dell\'altra', await state('2026-11-16') === 'ferie');
  await pick('2026-11-17', '[data-set="ferie"]');
  check('due schede: salvando restano entrambe', await js(`{ const o = JSON.parse(localStorage.getItem('smartmove.v1')).ov; o['2026-11-16'] + o['2026-11-17'] }`) === 'ferieferie');
  await js(`document.querySelector('iframe').remove()`);

  // PAGINA LASCIATA APERTA E MESI FINITI: passa il tempo, la pagina torna in primo piano
  const months = `[...document.querySelectorAll('#grid .month:not([hidden]) h2')].map(h => h.textContent).join()`;
  const statesOf = k => js(`[...document.querySelectorAll('#grid [data-key^="${k}-"]')].map(b => b.dataset.state).join()`);
  const go = async (...d) => { await js(`setNow(${d.join()}); dispatchEvent(new Event('focus'))`); await sleep(400); };
  const oct = await statesOf('2026-10');
  await go(2026, 11, 21, 10);
  check('cambio del giorno: oggi è il 21 dicembre', await js(`document.querySelector('#grid .today').dataset.key`) === '2026-12-21');
  check('a dicembre si vedono tre mesi', await js(months) === 'Dicembre,Gennaio 2027,Febbraio 2027', await js(months));
  await pick('2027-01-11', '[data-set="ferie"]');
  await js(`document.querySelector('#grid [data-step="2027-01:-1"]').click()`); await sleep(300);
  check('gennaio dell\'anno dopo si modifica da qui', await state('2027-01-11') === 'ferie' && await js(`JSON.parse(localStorage.getItem('smartmove.v1')).mq['2027-01']`) === 9);
  await js(`document.querySelector('.seg [value="weekend"]').click()`); await sleep(300);
  check('mesi finiti: cambiare schema non li tocca', await statesOf('2026-10') === oct && !(await js(`!!document.querySelector('#grid [data-step^="2026-10"]')`)));
  await js(`document.querySelector('.seg [value="alterni"]').click()`); await sleep(1000);
  await go(2027, 0, 1, 10);
  check('Capodanno: passa al 2027', await js(`document.getElementById('year').textContent + document.querySelector('#current h2').textContent`) === '2027Gennaio' && await state('2027-01-11') === 'ferie');
  // Si torna al 10 ottobre, coi dati di prima, per i controlli dopo
  await js(`document.querySelector('#grid [data-reset="2027-01"]').click()`); await go(2026, 9, 10, 10);
  await js(`document.getElementById('year').textContent === '2027' && document.getElementById('prev').click()`); await sleep(300);

  // EFFETTI VETRO (accesi all'inizio): su Chromium la lente piega lo sfondo; la pillola dello schema ha la copia delle scritte,
  // anche dopo il cambio di lingua; l'interruttore li spegne tutti (anche le sfocature) e la scelta resta salvata
  check('vetro: lente sullo sfondo della legenda', await js(`document.documentElement.dataset.lens === 'backdrop' && getComputedStyle(document.querySelector('body > .legend')).backdropFilter.includes('url(')`));
  // aprendo e chiudendo la legenda le lenti non si accumulano, e a misura ferma la lente c'è
  const nLens = () => js(`document.querySelectorAll('filter').length`), lens0 = await nLens();
  for (let i = 0; i < 6; i++) { await js(`document.getElementById('legend').click()`); await sleep(700); }
  check('vetro: le lenti non si accumulano', await nLens() <= lens0 + 2 && (await js(`document.getElementById('legend').style.getPropertyValue('--lens')`)).startsWith('url('), [lens0, await nLens()]);
  // anche su touch (telefono) la lente sullo sfondo c'è
  await cdp('Emulation.setTouchEmulationEnabled', { enabled: true }); await sleep(100);
  check('vetro: lente sullo sfondo anche su touch', (await js(`getComputedStyle(document.querySelector('body > .legend')).backdropFilter`)).includes('url('));
  await cdp('Emulation.setTouchEmulationEnabled', { enabled: false });
  // la pillola piega le scritte solo mentre scivola: ferma niente filtro
  const pillFilter = `getComputedStyle(document.querySelector('.seg .lens .bend')).filter`;
  check('vetro: pillola ferma senza piega', (await js(`document.querySelector('.seg .lens .bend').style.getPropertyValue('--pill-lens')`)).startsWith('url(') && await js(pillFilter) === 'none');
  check('vetro: riflesso disegnato sul bordo dei mesi', (await js(`getComputedStyle(document.querySelector('#grid .month')).borderImageSource`)).startsWith('url("data:image/png'));
  await js(`document.querySelector('.seg [value="weekend"]').click()`); await sleep(100);
  const moving = await js(pillFilter);
  await sleep(1000);
  check('inverti settimane sparisce con "vicino al weekend"', await js(`document.getElementById('flip').hidden && getComputedStyle(document.getElementById('flip')).display === 'none'`));
  check('vetro: piega solo durante la corsa', moving.includes('url(') && await js(pillFilter) === 'none', moving);
  await js(`document.querySelector('.seg [value="alterni"]').click()`); await sleep(1000);
  check('inverti settimane ricompare con "giorni alterni"', await js(`!document.getElementById('flip').hidden && getComputedStyle(document.getElementById('flip')).display === 'flex'`));
  const segTexts = `[...document.querySelectorAll('.seg label > span')].map(s => s.textContent).join() + ' = ' + [...document.querySelectorAll('.seg .lens .ink [data-i18n]')].map(s => s.textContent).join()`;
  await select('lang', 'en'); await sleep(300);
  const segEn = await js(segTexts);
  check('vetro: copia delle scritte tradotta', segEn.split(' = ')[0] === segEn.split(' = ')[1] && segEn.includes('weekend'), segEn);
  await select('lang', 'it'); await sleep(300);
  await js(`document.getElementById('glass').click()`); await sleep(200);
  check('vetro spento: niente lente né sfocatura', await js(`document.documentElement.dataset.glass === 'off' && document.getElementById('glass').getAttribute('aria-pressed') === 'false'
    && getComputedStyle(document.querySelector('body > .legend')).backdropFilter === 'none' && getComputedStyle(document.querySelector('.seg .lens')).display === 'none'
    && localStorage.getItem('smartmove.v1.glass') === '0'`));

  // ANNO E MESI PASSATI
  await js(`document.getElementById('next').click()`); await sleep(300);
  check('anno dopo', await js(`document.getElementById('year').textContent`) === '2027' && await js(`document.getElementById('past').hidden`));
  check('negli altri anni "Vai al mese corrente" porta a gennaio', (await js(`document.querySelector('#current h2')?.textContent`))?.match(/^(Gennaio|January)$/));
  await js(`document.getElementById('prev').click(); document.getElementById('past').click()`); await sleep(300);
  check('mesi passati mostrati', await js(`[...document.querySelectorAll('#grid .month.past')].every(m => !m.hidden)`));

  // FILE IMPORTATO OSTILE: stessa strada di Importa (localStorage + ricaricamento); il caricamento deve ripulire tutto
  const bad = { ov: { '2026-10-12': '"><img src=x onerror=alert(1)>', '<b>': 'ferie', '2026-10-15': 'ferie' }, mq: { '2026-10': '<b>', '2026-11': 99, '2026-12': -3 },
    quota: '7', weekMax: 9, wd: ['2', 2, 7], ws: [2, 5, 'x'], country: '__proto__', mode: 'zzz', flip: 'yes' };
  await js(`localStorage.setItem('smartmove.v1', ${JSON.stringify(JSON.stringify(bad))}); location.reload()`); await sleep(2000);
  check('importato: niente HTML estraneo nella pagina', !(await js(`document.body.innerHTML.includes('<img')`)));
  check('importato: le ferie valide restano', await state('2026-10-15') === 'ferie');
  check('importato: limiti riportati nei bordi', await js(`document.querySelector('#settingsDlg [data-q="month"]').textContent + '/' + document.querySelector('#settingsDlg [data-q="week"]').textContent`) === '10/5');
  check('importato: quote dei mesi riportate tra 0 e 10', await js(`document.querySelectorAll('#grid .count')[10].textContent + ' | ' + document.querySelectorAll('#grid .count')[11].textContent`) === 'smart 10/10 | smart 3/0');
  check('importato: martedì ufficio, venerdì smart', await state('2026-10-13') === 'office' && await state('2026-10-16') === 'smart');
  check('importato: paese e schema predefiniti', await js(`document.querySelector('#settingsDlg select.country').value + '|' + document.querySelector('[name="mode"]:checked').value`) === 'IT|alterni');
  // Il service worker controlla la pagina (ricaricata dopo la registrazione) e ha salvato la copia dei file
  check('service worker attivo', await js(`!!navigator.serviceWorker.controller`));
  check('service worker: copia di app.js in cache', await js(`caches.open('smart-move').then(c => c.match('js/app.js')).then(r => !!r)`));
  // La copia si aggiorna a ogni visita: al posto di un file ne metto uno vecchio, e ricaricando deve tornare quello del sito
  await js(`caches.open('smart-move').then(c => c.put('js/plan.js', new Response('vecchio')))`);
  // (clearBrowserCache: ricaricando subito, Chromium riuserebbe i file che ha in memoria senza passare dal service worker)
  await cdp('Network.enable'); await cdp('Network.clearBrowserCache'); await cdp('Page.reload'); await sleep(2000);
  check('service worker: copia aggiornata ricaricando', await js(`caches.open('smart-move').then(c => c.match('js/plan.js')).then(r => r.text()).then(t => t.includes('planMonth'))`));
  // COMPONENTI: niente blu pieno; nelle finestre l'azione principale è vetro col testo blu, "Annulla" e "No" col testo normale
  const cs = (sel, p) => js(`getComputedStyle(document.querySelector('${sel}'))['${p}']`);
  const glassBg = await cs('#icsDlg button[value=""]', 'backgroundColor');
  check('pulsanti: tutti di vetro, il principale col testo blu', await cs('#icsDlg button[value="ok"]', 'backgroundColor') === glassBg
    && await cs('#car button[value="si"]', 'backgroundColor') === glassBg
    && await cs('#icsDlg button[value="ok"]', 'color') !== await cs('#icsDlg button[value=""]', 'color'), glassBg);
  check('vetro: resta spento dopo il ricaricamento', await js(`document.documentElement.dataset.glass`) === 'off');
  // RESET TUTTO: cancella i dati e riapre l'onboarding, ma non la scelta sugli effetti vetro
  await js(`document.getElementById('resetAll').click()`); await sleep(2000);
  check('reset tutto: onboarding riaperto, vetro ancora spento', await js(`document.getElementById('onboard').open && document.documentElement.dataset.glass === 'off'`));
} catch (e) { console.log('ERRORE', e.message); failed++; }
finally {
  check('nessun errore in console', !logs.length, logs.length ? logs : undefined);
  await close();
  process.exit(failed ? 1 : 0);
}
