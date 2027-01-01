// ============================================================
// AUTOVERIFICA
// ============================================================
// Controlli eseguiti a ogni caricamento in locale (app.js importa questo file prima di caricare i dati), sempre con i limiti
// predefiniti 10/3: quelli scelti dall'utente vengono applicati subito dopo. Se qualcosa si rompe
// modificando il codice, nella console del browser (F12 → Console) compare "Assertion failed".
// Fuori dal browser: node js/test.js
import { dayOf, addMonths, nextUp } from './dates.js';
import { QUOTA, WEEK_MAX, COUNTRY, setLimits, setCountry, holidayOn, holidays, planMonth, workdays, isSmart, smartWi, withWeekly, week, dowOf, moves } from './plan.js';
import { Store, contents } from './store.js';
import { SOUNDS, NOTES, synth } from './sounds.js';
import { toIcs, toText } from './ics.js';

// Come console.assert, ma fuori dal browser (node js/test.js) fa anche finire il comando con errore (codice 1):
// così uno script o un hook di git si accorgono di un controllo fallito senza leggere l'output
const assert = (ok, ...msg) => { console.assert(ok, ...msg); if (!ok && globalThis.process) process.exitCode = 1; };

function selfTest() {
  // Suoni: ogni famiglia ha tutti i suoni, con numeri validi, senza silenzi e mai oltre 1,6
  for (const family in SOUNDS) for (const name of ['click', 'switch', 'whoosh', 'ferie', ...NOTES.map((_, i) => 'pop' + i)]) {
    const a = synth(family, name, 8000), peak = a.reduce((p, x) => Math.max(p, Math.abs(x)), 0);
    assert(a.length > 0 && a.every(Number.isFinite) && peak > 0.1 && peak <= 1.6001, 'suono ' + family + ' ' + name);
  }
  assert(holidayOn('2026-04-06') === 'E+1' && holidayOn('2027-03-29') === 'E+1' && !holidayOn('2026-04-07'), 'Pasquetta 2026 e 2027');
  // Festività degli altri paesi (giorni sostitutivi compresi), poi si torna all'Italia per gli altri controlli
  const has = (c, y, ...ks) => { setCountry(c); return ks.every(k => holidays(y).has(k)); };
  assert(has('US', 2021, '2021-12-31') && !has('US', 2022, '2022-01-01'), 'US: 1° gennaio 2022 (sabato) festeggiato il 31/12');
  assert(has('US', 2026, '2026-07-03', '2026-11-26', '2026-05-25', '2026-09-07'), 'US 2026: 4 luglio sostitutivo, Thanksgiving, Memorial, Labor Day');
  assert(['2026-01-19', '2026-02-16', '2026-06-19', '2026-10-12', '2026-11-11'].every(k => !has('US', 2026, k)), 'US: niente MLK, Presidents, Juneteenth, Columbus, Veterans');
  assert(has('GB', 2027, '2027-12-27', '2027-12-28', '2027-03-26', '2027-08-30'), 'GB 2027: Natale e Santo Stefano sostitutivi, Venerdì santo, Summer');
  assert(has('DE', 2026, '2026-05-14', '2026-05-25', '2026-10-03'), 'DE 2026: Ascensione, Pentecoste, 3 ottobre');
  assert(has('FR', 2026, '2026-07-14', '2026-05-08'), 'FR 2026');
  assert(has('ES', 2026, '2026-04-03', '2026-10-12'), 'ES 2026: Venerdì santo, 12 ottobre');
  assert(has('GR', 2026, '2026-02-23', '2026-03-25', '2026-04-10', '2026-04-13', '2026-10-28') && !has('GR', 2026, '2026-04-06'),
    'GR 2026: Lunedì puro, 25 marzo, Pasqua ortodossa (12 aprile) e non quella cattolica');
  assert(has('GR', 2027, '2027-05-03') && has('GR', 2025, '2025-04-21'), 'GR: Pasquetta ortodossa 2027 e 2025');
  setCountry('none'); assert(holidays(2026).size === 0, 'nessun paese: nessuna festività');
  setCountry('IT');
  const smartOf = ds => ds.filter(isSmart);
  // Ottobre 2026 senza modifiche: quota piena e nessuno smart attaccato a un altro
  const oct = smartOf(planMonth(2026, 9, {}));
  assert(oct.length === QUOTA, 'ottobre: quota piena', oct.length);
  assert(oct.every((x, i) => i === 0 || x.wi - oct[i - 1].wi >= 2), 'ottobre: niente smart consecutivi');
  // Weekend segnato a mano: sabato 10 smart conta nella quota (uno proposto in meno) e nella settimana 5–11;
  // un "auto" importato su domenica 11 non la rende un giorno lavorativo
  const sat = planMonth(2026, 9, { '2026-10-10': 'smart', '2026-10-11': 'auto' });
  assert(sat[9].state === 'smart' && sat[10].state === 'weekend', 'weekend: sabato smart, domenica auto → weekend');
  assert(smartOf(sat).length === QUOTA, 'weekend: quota con lo smart di sabato', smartOf(sat).length);
  assert(smartOf(sat).filter(x => x.d >= 5 && x.d <= 11).length <= WEEK_MAX && !sat.some(x => x.over), 'weekend: massimo settimanale');
  // Viaggio: una settimana di ferie con smart fissati prima e dopo → quota comunque piena
  const trip = { '2026-10-09': 'smart', '2026-10-19': 'smart' };
  for (let d = 12; d <= 16; d++) trip[`2026-10-${d}`] = 'ferie';
  assert(smartOf(planMonth(2026, 9, trip)).length === QUOTA, 'ottobre con ferie: quota piena');
  // Quota del mese ridotta con −: ne propone di meno; con 0 restano solo gli smart fissati
  assert(smartOf(planMonth(2026, 9, {}, [], 8)).length === 8, 'ottobre con quota 8');
  assert(smartOf(planMonth(2026, 9, { '2026-10-09': 'smart' }, [], 0)).length === 1, 'quota 0: resta il fissato');
  // Modalità "vicino al weekend": ottobre 2026 ha 5 venerdì e 4 lunedì → tutti smart, più 1 attaccato
  const wk = smartOf(planMonth(2026, 9, {}, [], QUOTA, 'weekend'));
  assert(wk.length === QUOTA, 'weekend: quota piena', wk.length);
  assert(wk.filter(x => [0, 4].includes(dowOf(x.wi))).length === 9, 'weekend: tutti i lun e ven', wk.map(x => x.d));
  // Festivo di martedì (2 giugno 2026): il lunedì 1 fa ponte
  assert(smartOf(planMonth(2026, 5, {}, [], QUOTA, 'weekend')).some(x => x.d === 1), 'weekend: ponte lun 1 giugno');
  // Ferie lunedì 2 novembre (mese dopo): venerdì 30 ottobre deve restare smart, attaccato al ponte
  assert(smartOf(planMonth(2026, 9, { '2026-11-02': 'ferie' }, [], QUOTA, 'weekend')).some(x => x.d === 30), 'weekend: ven 30 ottobre');
  // Tutto il 2026, mese dopo mese, con entrambe le modalità: quota piena e nessuna settimana oltre il massimo
  for (const mode of ['alterni', 'weekend']) {
    const perWeek = {};
    let prev = [];
    for (let m = 0; m < 12; m++) {
      prev = smartWi(planMonth(2026, m, {}, prev, QUOTA, mode));
      assert(prev.length === QUOTA, `2026 ${mode}: quota piena nel mese ${m + 1}`, prev.length);
      prev.forEach(wi => perWeek[week(wi)] = (perWeek[week(wi)] || 0) + 1);
    }
    assert(Object.values(perWeek).every(c => c <= WEEK_MAX), `2026 ${mode}: max 3 a settimana`);
  }
  // Schema alterni con limiti più bassi (quota 8, o massimo 2 a settimana): smart e ufficio restano alternati,
  // mai due smart di fila e mai più di 2 giorni di fila in ufficio in tutto il 2026 (anche a cavallo dei mesi);
  // con 10/3 mai nemmeno 2 giorni di fila in ufficio dentro un mese. Prima si riempivano le prime settimane e restavano buchi
  for (const [q, w] of [[10, 3], [8, 3], [8, 2]]) {
    setLimits(q, w);
    let prev = smartWi(planMonth(2025, 11, {}, [], q)), run = 0, mx = 0, fila = 0, prima = false;
    for (let m = 0; m < 12; m++) {
      const ds = planMonth(2026, m, {}, prev, q);
      prev = smartWi(ds);
      assert(prev.length === q, `alterni ${q}/${w}: quota piena nel mese ${m + 1}`, prev.length);
      for (const x of ds) {
        if (x.state === 'weekend') continue;
        if (x.state === 'auto') { run++; mx = Math.max(mx, run); prima = false; }
        else if (x.state === 'smart-auto') { fila += prima; prima = true; run = 0; }
        else { run = 0; prima = false; }
      }
    }
    assert(mx <= 2 && !fila, `alterni ${q}/${w}: alternati, al massimo 2 giorni di fila in ufficio`, mx, fila);
  }
  setLimits(10, 2);
  const oct2 = planMonth(2026, 9, {}, [], 10).filter(x => x.wi !== null).map(x => x.state === 'auto' ? '.' : 's').join('');
  assert(!oct2.includes('...'), 'ottobre con massimo 2 a settimana: niente 3 giorni di fila in ufficio', oct2);
  setLimits(10, 3);
  // Aprile 2025 (Pasquetta 21 e 25 aprile festivi): niente più blocco di smart di fila all'inizio del mese
  const apr25 = smartOf(planMonth(2025, 3, {}));
  assert(apr25.length === QUOTA && apr25.every((x, i) => i === 0 || x.wi - apr25[i - 1].wi >= 2), 'aprile 2025: niente smart di fila', apr25.map(x => x.d));
  // 4 smart fissati a mano nella stessa settimana → devono essere segnalati
  const four = { '2026-10-05': 'smart', '2026-10-06': 'smart', '2026-10-07': 'smart', '2026-10-08': 'smart' };
  assert(planMonth(2026, 9, four).some(x => x.over), '4 smart fissati in una settimana segnalati');
  // Settimana a cavallo: settembre 2026 finisce mer 30, gio 1 e ven 2 ottobre fissati smart → a settembre ne resta 1
  assert(smartOf(planMonth(2026, 8, { '2026-10-01': 'smart', '2026-10-02': 'smart' }, [], QUOTA, 'weekend')).filter(x => x.d >= 28).length === 1, 'settimana a cavallo: smart fissati nel mese dopo');
  // Smart fissato lunedì 2 novembre, settimane invertite: venerdì 30 ottobre non va proposto (sarebbero attaccati)
  const nov2 = smartOf(planMonth(2026, 9, { '2026-11-02': 'smart' }, [], QUOTA, 'alterni', null, true));
  assert(nov2.length === QUOTA && !nov2.some(x => x.d === 30), 'smart fissato nel mese dopo: niente smart il giorno prima', nov2.map(x => x.d));
  // Ferie da un intervallo di date: 24–28 dicembre 2026 → solo gio 24 e lun 28 (25 festivo, 26–27 weekend)
  assert(workdays('2026-12-28', '2026-12-24').join() === '2026-12-24,2026-12-28', 'ferie 24-28 dicembre');
  assert(workdays('2026-12-07').join() === '2026-12-07', 'ferie di un giorno solo');
  // Martedì sempre in ufficio: nessuno smart di martedì, quota comunque piena, in entrambi gli schemi;
  // un martedì segnato a mano (smart o "auto") fa eccezione alla regola
  for (const mode of ['alterni', 'weekend']) {
    const tue = smartOf(planMonth(2026, 9, withWeekly({}, { '2026-10': [2] }, 2026), [], QUOTA, mode));
    assert(tue.length === QUOTA && tue.every(x => dayOf(x.key) !== 2), `martedì in ufficio (${mode})`, tue.length);
  }
  const fixed = withWeekly({ '2026-10-13': 'smart', '2026-10-20': 'auto' }, { '2025-12': [2], '2026-10': [2], '2027-01': [2] }, 2026);
  assert(fixed['2026-10-06'] === 'office' && fixed['2026-10-13'] === 'smart' && fixed['2026-10-20'] === 'auto' && fixed['2025-12-30'] === 'office' && fixed['2027-01-26'] === 'office', 'giorno fisso: eccezioni e anni vicini');
  // Venerdì sempre in smart: tutti i 5 venerdì di ottobre 2026 sono smart fissati e contano nella quota
  // (in totale restano QUOTA smart, nessuna settimana oltre il massimo), in entrambi gli schemi
  for (const mode of ['alterni', 'weekend']) {
    const fri = planMonth(2026, 9, withWeekly({}, {}, 2026, { '2026-10': [5] }), [], QUOTA, mode);
    assert(fri.filter(x => x.state === 'smart').map(x => x.d).join() === '2,9,16,23,30' && smartOf(fri).length === QUOTA && !fri.some(x => x.over),
      `venerdì in smart (${mode})`, smartOf(fri).map(x => x.d));
  }
  // Venerdì in smart e ven 1 maggio 2026 festivo: nella settimana 27 aprile – 1 maggio il festivo non conta come smart,
  // quindi aprile resta senza smart consecutivi (prima risultava 1, 2, 3 aprile)
  const apr = smartOf(planMonth(2026, 3, withWeekly({}, {}, 2026, { '2026-04': [5], '2026-05': [5] })));
  assert(apr.length === QUOTA && apr.every((x, i) => i === 0 || x.wi - apr[i - 1].wi >= 2), 'smart fisso su un festivo del mese dopo', apr.map(x => x.d));
  const both = withWeekly({ '2026-10-16': 'auto' }, { '2026-10': [2] }, 2026, { '2026-10': [5], '2027-01': [5] });
  assert(both['2026-10-13'] === 'office' && both['2026-10-09'] === 'smart' && both['2026-10-16'] === 'auto' && both['2027-01-29'] === 'smart', 'smart fisso: eccezioni e anni vicini');
  // I giorni fissi valgono solo nel loro mese: venerdì di ottobre smart e martedì di novembre in ufficio,
  // ma nessuna regola su settembre, sui venerdì di novembre o sui martedì di ottobre
  const perMonth = withWeekly({}, { '2026-11': [2] }, 2026, { '2026-10': [5] });
  assert(perMonth['2026-10-30'] === 'smart' && perMonth['2026-11-10'] === 'office' && !perMonth['2026-09-25'] && !perMonth['2026-11-06'] && !perMonth['2026-10-13'],
    'giorni fissi: solo nel loro mese');
  // Store (js/store.js) con uno storage finto: pulizia di un file ostile, migrazione dei vecchi wd/ws a elenco, regole fisse, undo
  const mem = {}, fake = { set: (k, v) => { mem[k] = v; return true; } };
  const st = new Store(fake);
  st.load({ ov: { '2026-10-09': 'smart', '2026-10-12': '"><img src=x onerror=alert(1)>', '<b>': 'ferie' }, mq: { '2026-10': 4, '2026-11': '<b>', x: 1 }, quota: '7', weekMax: 9,
    wd: ['2', 2, 7], ws: [2, 5, 'x'], country: '__proto__', mode: 'zzz', flip: 'yes' });
  const yNow = new Date().getFullYear();
  assert(JSON.stringify(st.ov) === '{"2026-10-09":"smart"}' && JSON.stringify(st.mq) === '{"2026-10":4}' && st.wd[`${yNow}-03`]?.join() === '2'
    && st.ws[`${yNow}-01`]?.join() === '5' && QUOTA === 10 && WEEK_MAX === 5 && COUNTRY === 'IT' && st.mode === 'alterni',
    'store: dati ostili ripuliti, vecchi wd/ws diventano la regola dei mesi di quest\'anno, paese non valido → Italia');
  assert(mem[''] === JSON.stringify(st.data()), 'store: migrazione dei giorni fissi salvata subito');
  st.load({ country: 'US' }); st.load({}); setLimits(10, 3);
  assert(COUNTRY === 'IT' && !st.canUndo, 'store: dati nuovi → Italia');
  st.toggleWeekly('2026-10-13', 'office');                      // ogni martedì di ottobre in ufficio
  st.toggleWeekly('2026-11-03', 'office');                      // e di novembre
  st.setDay('2026-10-20', 'auto');                              // eccezione alla regola
  assert(st.ov['2026-10-20'] === 'auto', 'store: "automatico" su un giorno fisso resta come eccezione');
  st.toggleWeekly('2026-10-06', 'smart');                       // martedì di ottobre in smart: toglie l'ufficio di ottobre
  assert(!st.wd['2026-10'] && st.ws['2026-10'].join() === '2' && !st.weeklyOn('2026-10-06', 'office') && st.weeklyOn('2026-11-03', 'office')
    && !st.ov['2026-10-20'], 'store: le due regole si escludono nel mese, e cancellano le eccezioni "auto" del mese');
  // Regola fino a dicembre: da ottobre in poi, non prima; dove c'era l'altra la sostituisce; riscelta si spegne ovunque
  const st3 = new Store(fake); st3.load({ country: 'IT' });
  st3.toggleWeekly('2026-11-06', 'office');                     // venerdì in ufficio solo a novembre
  st3.toggleWeekly('2026-10-09', 'smart');                      // venerdì in smart a ottobre…
  st3.toggleWeekly('2026-10-09', 'smart', true);                // …allargato fino a dicembre
  assert(JSON.stringify(st3.ws) === '{"2026-10":[5],"2026-11":[5],"2026-12":[5]}' && !Object.keys(st3.wd).length && st3.weeklyOn('2026-10-09', 'smart', true),
    'store: giorno fisso fino a dicembre', st3.ws, st3.wd);
  st3.toggleWeekly('2026-11-06', 'smart');                      // "solo a novembre": si toglie da dicembre, ottobre non cambia
  assert(st3.ws['2026-10'] && st3.ws['2026-11'] && !st3.ws['2026-12'], 'store: ristretto a un mese solo');
  st3.toggleWeekly('2026-11-06', 'smart');                      // riscelto: spento a novembre
  assert(st3.ws['2026-10'] && !st3.ws['2026-11'] && !st3.weeklyOn('2026-10-09', 'smart', true), 'store: tolto da un mese solo');
  st3.toggleWeekly('2026-10-09', 'smart', true); st3.toggleWeekly('2026-10-09', 'smart', true);
  assert(!Object.keys(st3.ws).length, 'store: spento in tutti i mesi');
  setLimits(10, 3); setCountry('US');
  assert(st.touched('2026-10') && st.touched('2026-11') && !st.touched('2026-12'), 'store: mesi toccati (giorni fissi)');
  st.stepMonthQuota(2026, 9, -1); st.resetMonth(2026, 9);
  assert(!st.touched('2026-10') && st.touched('2026-11'), 'store: dopo il reset il mese non è più toccato');
  assert(!st.ws['2026-10'] && !st.mq['2026-10'] && st.wd['2026-11'], 'store: reset del mese toglie quota ridotta e giorni fissi solo di quel mese');
  st.undo(); st.undo();
  assert(st.ws['2026-10'].join() === '2' && !st.mq['2026-10'] && st.undos.length === 4, 'store: undo');
  setLimits(10, 3); setCountry('IT');
  // Mesi finiti: congelati com'erano. Cambiare schema, limiti o paese li lascia uguali e cambia solo quelli dopo
  const disk = {}, st2 = new Store({ get: k => disk[k] ?? null, set: (k, v) => { disk[k] = v; return true; } });
  const plan = y => st2.months(y).map(x => x.days.map(d => d.state).join());
  st2.load({ ov: { '2026-03-10': 'ferie' }, country: 'IT' });
  const was = plan(2026);
  st2.freezePast('2026-10');
  assert(Object.keys(st2.fz).length === 9 && !st2.canUndo && JSON.parse(disk['']).fz['2026-09'], 'congelati: gennaio–settembre, salvati, niente undo', Object.keys(st2.fz));
  st2.setMode('weekend'); assert(!st2.stepLimit('quota', -2) && st2.stepLimit('week', 9) && !st2.stepLimit('week', -2), 'limiti: dice quando si arriva in fondo'); st2.setCountry('US');
  const now = plan(2026);
  assert(was.slice(0, 9).join() === now.slice(0, 9).join() && was[9] !== now[9], 'congelati: schema, limiti e paese non li toccano, ottobre sì');
  st2.freezePast('2026-11');                                     // finisce ottobre: si congela con le regole nuove
  assert(plan(2026).join() === now.join() && st2.fz['2026-10'].q === 8, 'congelati: ottobre si aggiunge con le sue regole');
  st2.setDay('2026-05-13', 'ferie');
  const may = plan(2026)[4].split(','), may0 = was[4].split(',');
  assert(may[12] === 'ferie' && may.every((s, i) => i === 12 || s === may0[i]), 'congelati: correggere un giorno cambia solo quello');
  st2.undo(); st2.undo();                                        // annulla ferie e paese: i mesi congelati restano
  assert(COUNTRY === 'IT' && st2.fz['2026-10'] && plan(2026)[4] === was[4], 'congelati: restano dopo undo');
  st2.resetMonth(2026, 2);                                       // Reset di marzo: ripianificato con le regole di adesso (8 smart)
  assert(st2.fz['2026-03'].q === 8 && st2.fz['2026-03'].s.length === 8, 'congelati: il Reset ripianifica il mese', st2.fz['2026-03']);
  st2.freezePast('2027-03');                                     // app non aperta per mesi, a cavallo dell'anno
  assert(['2026-11', '2026-12', '2027-01', '2027-02'].every(k => st2.fz[k]) && !st2.fz['2027-03'], 'congelati: recupera i mesi saltati');
  st2.load({ fz: { '2026-01': { q: 99, w: '<b>', s: [1, '<b>', 40], h: 'x' }, '<b>': { s: [] }, '2026-02': 5 }, country: 'IT' });
  assert(JSON.stringify(st2.fz) === '{"2026-01":{"q":23,"w":3,"s":[1],"h":[]}}', 'congelati: dati ostili ripuliti', st2.fz);
  // Mese in corso: oggi è mercoledì 14 ottobre 2026, i giorni fino a oggi restano com'erano qualunque cosa cambi
  const st4 = new Store({ set: () => true }), octo = () => st4.months(2026)[9];
  const today = d => st4.hold(octo(), `2026-10-${d}`), until = d => octo().days.slice(0, d).map(x => x.state).join();
  for (const mode of ['alterni', 'weekend']) {
    st4.load({ country: 'IT', mode, quota: 10, weekMax: 3, ws: { '2026-10': [1] } });   // lunedì sempre in smart: 5 e 12 già fatti
    const before = until(31), past = until(14);
    today(14);
    assert(until(31) === before && !st4.fz['2026-10'], `giorni passati (${mode}): senza modifiche non cambia niente`);
    for (const change of [() => st4.setDay('2026-10-30', 'ferie'), () => st4.toggleWeekly('2026-10-19', 'smart'), () => st4.toggleWeekly('2026-10-20', 'smart'),
      () => st4.setMode(mode === 'alterni' ? 'weekend' : 'alterni'), () => st4.stepLimit('week', -1), () => st4.setCountry('US'), () => st4.stepMonthQuota(2026, 9, -1)]) {
      change(); today(14);
      assert(until(14) === past, `giorni passati (${mode}): restano fermi`, String(change), until(14), past);
    }
    assert(smartOf(octo().days).length === 9, `giorni passati (${mode}): contano nella quota`, smartOf(octo().days).map(x => x.d));
    st4.setDay('2026-10-13', 'office'); today(14); st4.resetMonth(2026, 9); today(14);
    assert(st4.ov['2026-10-13'] === 'office' && !st4.ov['2026-10-30'] && !st4.touched('2026-10'), `giorni passati (${mode}): il Reset non li tocca`);
    while (st4.canUndo) { st4.undo(); today(14); }
    assert(until(31) === before && !st4.fz['2026-10'], `giorni passati (${mode}): annullando tutto il mese torna com'era`);
  }
  // Un giorno passato corretto a mano e rimesso "automatico" torna com'era
  const thu = octo().days.find(x => x.d < 14 && x.state === 'smart-auto').key;
  st4.setDay(thu, 'office'); today(14); st4.setDay(thu, 'auto'); today(14);
  assert(octo().days.find(x => x.key === thu).state === 'smart-auto', 'giorni passati: "automatico" rimette quello di allora');
  // Annullare il giorno dopo: ciò che nel frattempo è passato resta. Finito il mese, si congela com'era, regole tolte comprese
  st4.setMode('alterni'); today(16); const lived = until(16);
  st4.undo(); assert(until(16) === lived, 'giorni passati: annulla non riscrive quelli passati dopo la modifica');
  const all = until(31);
  st4.freezePast('2026-11');
  assert(until(31) === all && st4.isFrozen('2026-10') && st4.fz['2026-10'].f.join() === '5,12', 'giorni passati: a fine mese si congela tutto', st4.fz['2026-10']);
  // Pagina aperta a cavallo del mese: annullare una modifica di ottobre quando è già finito non lo riapre
  st4.load({ country: 'IT' }); today(14); st4.setDay('2026-10-20', 'ferie'); today(14); st4.setMode('weekend');
  st4.freezePast('2026-11'); const closed = JSON.stringify(st4.fz['2026-10']);
  st4.undo();
  assert(st4.mode === 'alterni' && JSON.stringify(st4.fz['2026-10']) === closed, 'congelati: annullare dopo la fine del mese non lo riapre', st4.fz['2026-10']);
  setLimits(10, 3);
  st4.load({ country: 'IT', fz: { '2026-10': { t: 14, s: [1, '<b>'], h: [], f: 'x', o: [2] }, '2026-11': { t: '<b>', s: [] } } });
  assert(JSON.stringify(st4.fz) === '{"2026-10":{"t":14,"f":[],"o":[2],"w":3,"s":[1],"h":[]},"2026-11":{"q":10,"w":3,"s":[],"h":[]}}', 'giorni passati: dati ostili ripuliti', st4.fz);
  setLimits(10, 3); setCountry('IT');
  // Massimo a settimana abbassato a 1 venerdì 16: le settimane con due smart già fatti (7 e 9, 13 e 15) non diventano rosse
  const st6 = new Store({ set: () => true }), oct6 = () => st6.months(2026)[9], red = () => oct6().days.filter(x => x.over).map(x => x.d).join();
  st6.load({ country: 'IT' }); st6.hold(oct6(), '2026-10-16');
  assert(smartOf(oct6().days).map(x => x.d).join().startsWith('2,7,9,13,15,'), 'ottobre: due smart in entrambe le settimane', smartOf(oct6().days).map(x => x.d));
  st6.stepLimit('week', -1); st6.hold(oct6(), '2026-10-16'); st6.stepLimit('week', -1);
  assert(red() === '' && st6.fz['2026-10'].w === 3, 'settimane passate: restano col massimo di allora', red());
  st6.freezePast('2026-11');
  assert(red() === '' && st6.fz['2026-10'].w === 3, 'settimane passate: anche a mese finito', red());
  setLimits(10, 3);
  // Prima visita venerdì 25 dicembre 2026: niente smart inventati nei giorni prima, e per dicembre solo la parte di quota che resta
  // (4 giorni lavorativi su 21: 2 smart). Da gennaio è tutto come sempre
  const st7 = new Store(fake), dec = () => st7.months(2026)[11], done7 = () => dec().days.filter(x => x.d < 25);
  st7.load({}); st7.begin('2026-12-24'); st7.begin('2026-12-25');
  assert(!st7.canUndo && !done7().some(isSmart) && dec().q === 2 && smartOf(dec().days).length === 2 && st7.months(2027)[0].q === 10, 'prima visita: i giorni prima restano senza segno', dec().q);
  st7.saveQuietly(); st7.hold(dec(), '2026-12-25');
  st7.setDay('2026-12-10', 'smart');
  assert(dec().q === 3 && st7.fz['2026-12'].t === 25 && done7().filter(isSmart).length === 1, 'prima visita: uno smart segnato prima si aggiunge alla quota', dec().q);
  st7.stepMonthQuota(2026, 11, -1); const less7 = st7.mq['2026-12']; st7.stepMonthQuota(2026, 11, 1);
  assert(less7 === 2 && !st7.mq['2026-12'], 'prima visita: tornando alla quota di base la voce sparisce');
  st7.load(JSON.parse(mem[''])); st7.freezePast('2027-02');
  assert(st7.since === '2026-12-25' && Object.keys(st7.fz).join() === '2026-12,2027-01' && st7.fz['2026-12'].q === 3, 'prima visita: i mesi prima non si congelano', st7.fz);
  st7.resetMonth(2026, 11);
  assert(st7.fz['2026-12'].q === 2 && done7().filter(isSmart).map(x => x.d).join() === '' && !st7.ov['2026-12-10'], 'prima visita: il Reset lascia vuoti i giorni prima', st7.fz['2026-12']);
  st7.load({ since: '2027-03-10' }); st7.freezePast('2027-02');
  assert(!st7.since, 'prima visita: un giorno nel futuro non vale');
  st7.load({ ov: { '2026-12-10': 'ferie' } }); st7.begin('2026-12-25');
  assert(!st7.since, 'prima visita: chi ha già segnato giorni passati li tiene');
  st7.load({ ov: { '2026-12-16': 'ferie' }, since: '2026-12-14' }); st7.begin('2026-12-25');
  assert(st7.since === '2026-12-14' && st7.fz['2026-12'].t === 13, 'prima visita: onboarding lasciato a metà, si riparte dal primo giorno');
  st7.load({}); st7.begin('2026-12-01');
  assert(!Object.keys(st7.fz).length && dec().q === 10, 'prima visita il primo del mese: niente da lasciare vuoto');
  // Importare un file si annulla: torna tutto, anche i mesi finiti. Di un altro .json si accorge prima di importarlo
  st7.load({ ov: { '2026-12-10': 'ferie' }, country: 'IT', fz: { '2026-11': { q: 7, w: 3, s: [2], h: [] } } }); st7.undos = []; const mine = st7.last;
  st7.replace({ ov: { '2026-12-11': 'smart' }, quota: 8, country: 'DE', since: '2026-12-01', fz: { '2026-10': { q: 8, w: 3, s: [], h: [] } } });
  assert(QUOTA === 8 && COUNTRY === 'DE' && JSON.parse(mem['']).ov['2026-12-11'] === 'smart' && st7.undos.length === 1, 'importazione: dati del file al posto dei tuoi');
  st7.undo();
  assert(st7.last === mine && mem[''] === mine && QUOTA === 10 && COUNTRY === 'IT', 'importazione annullata: tutto com\'era', st7.last);
  assert(JSON.stringify(contents({ ov: { '2026-12-10': 'ferie', '2026-12-11': 'smart', '2026-12-14': 'office', '2026-12-15': 'auto', x: 'ferie' } })) === '{"ferie":1,"fixed":2}'
    && [null, [], {}, { ov: [] }, { name: 'altro' }].every(x => contents(x) === null), 'importazione: cosa c\'è nel file');
  // Impostazioni: più tocchi, un annulla solo; tornati com'era non resta niente da annullare
  st7.undos = []; st7.startGroup(); st7.stepLimit('quota', -1); st7.stepLimit('quota', -1); st7.stepLimit('week', -1); st7.endGroup(true);
  assert(st7.undos.length === 1 && st7.undo() && QUOTA === 10 && WEEK_MAX === 3, 'impostazioni: un annulla per tutti i tocchi');
  st7.setMode('weekend'); st7.startGroup();
  assert(!st7.canUndo, 'impostazioni: Ctrl+Z lì dentro non tocca le modifiche di prima');
  st7.stepLimit('quota', -1); st7.stepLimit('quota', 1); st7.endGroup(false);
  assert(st7.undos.length === 1 && st7.undo() && st7.mode === 'alterni', 'impostazioni: tornati com\'era resta l\'annulla di prima');
  // La pila degli annulla è piena: i tocchi nelle impostazioni restano comunque una modifica sola
  for (let i = 0; i < 60; i++) st7.setMode(i % 2 ? 'alterni' : 'weekend');
  st7.startGroup(); st7.stepLimit('quota', -1); st7.stepLimit('quota', -1); st7.endGroup(true); st7.undo();
  assert(QUOTA === 10 && st7.canUndo, 'impostazioni: un annulla solo anche con la pila piena');
  // Scegliere lo stato che un giorno ha già non cambia niente, quindi non c'è niente da annullare
  st7.setDay('2026-12-29', 'ferie'); const did = st7.changed; st7.setDay('2026-12-29', 'ferie');
  assert(did && !st7.changed, 'modifica che non cambia niente: niente annulla');
  setLimits(10, 3); setCountry('IT');
  // Avviso: quanti smart hanno cambiato giorno, dove sono arrivati, da dove sono partiti e in quali mesi
  const plan1 = new Map([['2026-10-01', 'smart-auto'], ['2026-10-02', 'auto'], ['2026-10-05', 'smart-auto'], ['2026-11-03', 'auto'], ['2026-11-04', 'smart-auto']]);
  const diff = o => moves(plan1, new Map([...plan1, ...Object.entries(o)]));
  assert(JSON.stringify(diff({ '2026-10-01': 'ferie', '2026-10-02': 'smart-auto', '2026-11-03': 'smart-auto', '2026-11-04': 'auto' }))
    === '{"n":2,"to":["2026-10-02","2026-11-03"],"from":["2026-11-04"],"months":["2026-10","2026-11"]}', 'avviso: due smart spostati tra ottobre e novembre');
  assert(diff({ '2026-10-02': 'smart-auto' }).n === 0 && diff({ '2026-10-05': 'auto' }).n === 0 && diff({ '2026-12-01': 'smart-auto' }).to.length === 0,
    'avviso: uno smart aggiunto o tolto non si è spostato, un mese appena aperto non conta');
  assert(diff({ '2026-10-05': 'smart' }).n === 0 && diff({ '2026-10-02': 'smart', '2026-10-05': 'auto' }).n === 1 && diff({}).months.join() === ',', 'avviso: fissare uno smart proposto non lo sposta');
  // Lo stesso giorno in un altro mese, e il mese che interessa: negli ultimi sette giorni già il prossimo
  assert(addMonths('2027-01-31', 1) === '2027-02-28' && addMonths('2027-01-15', -1) === '2026-12-15' && addMonths('2026-12-31', 2) === '2027-02-28', 'date: mesi avanti e indietro');
  assert(nextUp('2026-12-24') === '2026-12' && nextUp('2026-12-25') === '2027-01' && nextUp('2026-10-10') === '2026-10', 'date: mese che interessa');
  // Settimane invertite nei dati vecchi: la scelta sparisce, ma i mesi finiti, i giorni fino a oggi e quelli scelti a mano restano com'erano
  const olds = { country: 'IT', flip: true, ov: { '2026-10-22': 'smart', '2026-11-10': 'office' } }, st5 = new Store(fake);
  const states5 = () => st5.months(2026).flatMap(x => x.days);
  st5.load(olds); const inv = states5();
  st5.freezePast('2026-10'); st5.dropFlip('2026-10-14');
  const now5 = states5(), moved = now5.filter((x, i) => x.state !== inv[i].state).map(x => x.key);
  assert(moved.length && moved.every(d => d > '2026-10-14' && !olds.ov[d]) && !('flip' in JSON.parse(mem[''])) && !st5.canUndo, 'settimane invertite: cambiano solo i giorni futuri', moved[0]);
  st5.load(JSON.parse(mem['']));
  assert(states5().map(x => x.state).join() === now5.map(x => x.state).join(), 'settimane invertite: riaprendo resta uguale');
  // Due schede sullo stesso browser: prima di modificare, la seconda rilegge quello che ha salvato la prima
  const a = new Store(st2.storage), b = new Store(st2.storage);
  delete disk['']; a.load({}); b.load({}); a.setDay('2026-10-12', 'ferie');
  assert(b.sync() && !b.sync() && !b.canUndo, 'due schede: la seconda prende i dati nuovi, una volta sola');
  b.setDay('2026-10-13', 'ferie');
  assert(JSON.stringify(JSON.parse(disk['']).ov) === '{"2026-10-12":"ferie","2026-10-13":"ferie"}', 'due schede: restano le modifiche di entrambe');
  // Gennaio è uguale visto in fondo all'anno prima o nel suo anno
  assert(JSON.stringify(b.months(2026, 14).slice(12)) === JSON.stringify(b.months(2027).slice(0, 2)), 'gennaio e febbraio uguali dai due anni');
  setLimits(10, 3); setCountry('IT');
  // Calendario .ics: evento di un giorno intero che finisce il giorno dopo (anche a cavallo d'anno), righe CRLF
  const cal = toIcs([['2026-12-31', 'Ferie']], '20261010T000000Z');
  assert(cal.includes('\r\nDTSTART;VALUE=DATE:20261231\r\nDTEND;VALUE=DATE:20270101\r\n') && cal.endsWith('END:VCALENDAR\r\n'), 'ics: 31 dicembre');
  // Lo stesso mese come testo
  assert(toText('Gennaio 2027', [['2027-01-05', 'Smart'], ['2027-01-08', 'Ferie'], ['2027-01-11', 'Smart']], 'it') === 'Gennaio 2027\nSmart: mar 5, lun 11\nFerie: ven 8', 'mese come testo');
  // Titolo scritto dall'utente con caratteri speciali del formato
  assert(toIcs([['2026-10-09', 'Casa; via Roma, 1\\2']], '').includes('\r\nSUMMARY:Casa\\; via Roma\\, 1\\\\2\r\n'), 'ics: titolo escapato');
}
selfTest();
