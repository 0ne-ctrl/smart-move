# Smart Move

Pianificatore dello smart working: propone in automatico i giorni di smart su un calendario annuale, modificabile a mano (ferie, smart/ufficio fissati).

Qui ci sono regole, decisioni e trappole. **Il come sta nei commenti del codice**, in testa a ogni file e a ogni sezione: leggi quelli prima di modificare. Le note sui video sono in `video/README.md` e `video-v2/README.md`.

## Regole di dominio
- Settimana lavorativa lun–ven. Sabato e domenica si segnano solo a mano, mai proposti: uno smart lì conta nella quota del mese e nella settimana lun–dom.
- **Smart al mese** (`QUOTA`, default 10): ferie e festività non riducono la quota. Il singolo mese può averne meno (−/+, aperti dal contatore nell'intestazione, da 0 a `QUOTA`).
- **Massimo a settimana** (`WEEK_MAX`, default 3), anche nelle settimane a cavallo tra due mesi.
- Un mese va in rosso (`over`) se gli smart superano la sua quota, anche ridotta con −, o una settimana supera il massimo (deciso l'8/12/2026). Sotto l'intestazione una riga dice perché.
- **Schemi** (`mode`):
  - `alterni` (predefinito): settimane lun-mer-ven / mar-gio. Evita due smart in giorni lavorativi di fila (ven→lun conta) e, finché i limiti lo permettono, due giorni di fila in ufficio. Con quota bassa i giorni in ufficio si distribuiscono nel mese, e la parità può cambiare a metà mese (deciso l'8/12/2026, sostituisce la decisione dell'11/10/2026). Quale settimana sia lun-mer-ven non si sceglie (tolto il 24/12/2026: con limiti bassi spesso non valeva; per giorni precisi ci sono le scelte a mano e i giorni fissi). `flip` nei dati vecchi: vedi `Store.dropFlip`.
  - `weekend`: prima lunedì e venerdì, poi giorni attaccati a festivi, ferie e altri smart; a parità, la settimana con meno smart.
- **Giorno fisso** ("ufficio ogni…", "smart ogni…", nel menu del giorno): "solo" il mese del giorno scelto (deciso l'8/12/2026) o "fino a dicembre" dello stesso anno (21/12/2026). Se vale fino a dicembre e si sceglie "solo", resta in quel mese e si toglie da quelli dopo (24/12/2026). Nello stesso mese le due regole si escludono sullo stesso giorno. Lo smart fisso conta nei limiti. Un giorno scelto a mano vince sulla regola; "automatico" su quel giorno scrive `"auto"` in `ov` come eccezione.
- **Oggi e i giorni passati non si spostano da soli** (24/12/2026): cambiando qualunque cosa si ricalcola da domani, e gli smart già passati contano nella quota. A mano si correggono sempre. La fotografia dei giorni passati si salva (in `fz`) solo insieme alla prima modifica: vedi `hold` in `store.js`.
- **Mesi finiti congelati** (21/12/2026): schema, limiti e paese non li toccano più. Si correggono i singoli giorni, senza −/+. Non è una modifica dell'utente, quindi non va nell'undo. Si congela solo a onboarding finito.
- **"Reset" del mese**: toglie giorni scelti, quota ridotta e giorni fissi. Si vede solo nei mesi toccati (`store.touched()`, 22/12/2026) e nascosto tiene il suo posto, così −/+ non si spostano. Un mese congelato viene ripianificato con le regole di adesso; di quello in corso restano com'erano oggi e i giorni passati.
- **Festività nazionali** escluse in automatico, del paese scelto (IT, US, GB, DE, FR, ES, GR o `none`; regole in `js/holidays.js`). US: solo le sei date libere da quasi tutte le aziende private. Patrono e festività regionali li segna l'utente come ferie.
- **Lingua** italiano o inglese (smart → "WFH", ferie → "time off"). Alla prima visita italiano e Italia per tutti, qualunque sia il browser (24/12/2026); chi usava già la pagina resta nella lingua che vedeva (`startLang`).

## Struttura
Sito statico senza dipendenze né build, a moduli ES: va aperto via http (`python3 -m http.server`), non da `file://`.
- `index.html`: markup, testi in italiano e il piccolo script nell'`<head>` che applica il tema prima del disegno.
- `style.css`: tutti gli stili; font Google Sans Flex in `fonts/` (un file variabile: peso e punte arrotondate `ROND`).
- Moduli puri, senza DOM: `js/dates.js` (chiavi "AAAA-MM-GG" e "AAAA-MM": le date si fanno solo da qui), `js/plan.js` (algoritmo: `planMonth`, `withWeekly`, `freeze`, `ferieRange`…; lo importano anche i video), `js/holidays.js`, `js/ics.js`, `js/sounds.js`.
- `js/store.js`: dati dell'utente (`Store`, istanza `store`) e `prefs`, unico punto che tocca `localStorage`.
- `js/i18n.js` (testi inglesi e testi scritti dal JavaScript), `js/lang.js` (lingua attuale), `js/audio.js`, `js/haptics.js` (vibrazione).
- `js/calendar.js`: `render()` ridisegna tutto a ogni modifica. `js/day-menu.js`: click e tastiera sui giorni, menu.
- `js/today.js` (riga e pulsante "Oggi"), `js/snackbar.js` (avviso con "Annulla"), `js/ask.js` (domande al posto di `confirm`/`alert`, e `openDialog` per le finestre con OK/Annulla), `js/files.js`, `js/ferie.js` (ferie da un intervallo di date), `js/onboarding.js`, `js/settings.js`; `js/app.js` avvia tutto e contiene la barra in alto.
- `js/test.js`: `selfTest()`. `sw.js`: service worker "prima la rete", con una copia per l'uso offline.
- Le dipendenze vanno in una sola direzione: moduli puri → `store` → `lang`/`audio`/`haptics` → `today`/`snackbar`/`ask` → `calendar` → `ferie` → `day-menu`/`onboarding` → `settings` → `app`. Nessun modulo fa qualcosa all'import, salvo leggere elementi del DOM.

## Quando aggiungi qualcosa
- **Un testo nell'HTML**: `data-i18n` e la voce in `EN` (`js/i18n.js`). I testi scritti dal JavaScript vanno in `T.it` e `T.en`.
- **Un blocco HTML che serve in due finestre** (limiti, lingua e paese, legenda): si scrive una volta sola, e l'altra ne prende una copia con `data-copy="selettore"` (`js/app.js`).
- **Un file del sito**: anche in `FILES` di `sw.js`. Non ci vanno `js/test.js`, `docs/` e `scripts/`.
- **Una modifica al piano**: un metodo di `Store` che finisce con `save()`, così si salva e si annulla da sola.
- **Un dato salvato**: `load()` deve controllarlo, perché può arrivare da un file importato e finisce nell'HTML. L'ordine delle chiavi in `data()` conta per l'undo.
- **Una modifica all'algoritmo**: un caso in `selfTest()`, e i testi di guida (`#tutorial`) e onboarding in italiano e inglese se cambiano le regole. Se cambia la firma di `planMonth` o `withWeekly`, aggiorna i tipi in `video-v2/src/plan.ts`; il trailer verticale usa direttamente `Store` (`changes` in `video/src/plan.ts`).
- **Un flusso nell'interfaccia**: un controllo in `scripts/smoke.mjs` (data finta e clic stanno in `scripts/chromium.mjs`).
- **Una modifica visibile**: rifai gli screenshot del README.
- **La guida "?"** resta corta: solo quello che non si capisce guardando la pagina (accorciata il 22/12/2026).

## Dati salvati
`localStorage`, chiave `smartmove.v1` → `{ ov, mode, quota, weekMax, mq, wd, ws, country, fz }`: il significato di ogni campo è in testa a `Store`. Dati senza `country` = salvati prima della versione internazionale → `IT`. Le preferenze stanno accanto (`smartmove.v1.lang|theme|haptics|sound|soundset|tutorial|ics`): non si annullano, e "Reset tutto" cancella solo i dati, `tutorial` e `ics`.

Un'altra scheda può scrivere gli stessi dati: `store.sync()` li rilegge (vedi `refresh()` in `app.js`).

## Aspetto
- **Material You (Material 3 Expressive)**, deciso il 24/12/2026 al posto di Liquid Glass. Misure, forme, ombre e molle vengono dai token di `@material/web` (cartella `labs/gb` del pacchetto npm), non a occhio.
- I colori sono i ruoli di Material (`--primary`/`--on-primary`…), calcolati dal blu `#0066cc` con `@material/material-color-utilities`: `DynamicScheme`, variante `VIBRANT`, `specVersion: '2025'`. Per cambiare tinta si ricalcolano tutti insieme. Giallo (ferie) è fuori tinta apposta. Ogni colore è scritto una volta sola in `:root` con `light-dark()` (Safari 17.5+, Chrome 123+, Firefox 120+).
- Calendario minimale: solo numeri e segni. Proposto = tratteggio, smart fissato = timbro tondo, ufficio fissato = timbro quadrato, ferie = evidenziatore, ufficio automatico = nessun segno. I nomi degli stati coincidono con le classi CSS.
- Pulsanti: pieno solo per l'azione principale e la scelta attiva, tonale per gli altri, di solo testo per annullare. Premuti cambiano forma (da capsula a quadrato arrotondato) e prendono un velo del colore del testo (`--veil`).
- Superfici piene, staccate dal colore: niente trasparenze, sfocature o sfumature. Ombra solo a ciò che galleggia.
- Su telefono tutto ciò che si tocca è alto almeno 40–44px, il titolo sta su una riga da 360px e i campi sono a 16px (sotto, Safari ingrandisce la pagina).
- Icona (24/12/2026): la S tra i giorni del mese, a colori pieni di Material (niente sfumature), uguale nei due temi.
- La S del titolo è fatta di 10 cerchi, nel colore del testo (24/12/2026). Se la cambi, rifai `icons/icon.svg` (il comando per i PNG è nel suo commento), `icons/og.png`, `S_DAYS` e `AppIcon` in `video/src/ui.tsx` (li usano tutti e due i trailer).
- Il titolo ha peso 500 (24/12/2026, prima 700): è quello dei titoli in evidenza di Material, e le lettere non coprono la S a puntini. Lo stesso valore sta in `style.css` (`h1`), `scripts/og.html` e `Title` in `video/src/ui.tsx`.
- Il trailer orizzontale è ambientato nel 2027, quello verticale a ottobre 2026 (24/12/2026).
- Nei trailer lo sfondo si muove appena: un respiro ogni due battiti, e si ferma dopo il colpo finale (24/12/2026).
- I due trailer hanno lo stesso stile dell'app (24/12/2026): colori, font, segni e forme stanno in `video/src/` e `video-v2/` li importa da lì. Nei video l'icona è circolare. Mostrano l'app di oggi: se cambiano menu del giorno, avviso, riga "Oggi" o contatore, vanno aggiornati (`video/src/ui.tsx`, `Sheet.tsx`, `Today.tsx`).
- **Mesi mostrati** (24/12/2026, al posto del selettore dell'anno): 12 da quello corrente, altri 12 con "Mostra altri mesi" in fondo; quelli passati con "Mostra mesi passati", e da lì un anno indietro alla volta. Fuori dallo schermo il mese corrente, compare "Oggi".
- **Menu del giorno** (24/12/2026): su telefono (fino a 640px) è un pannello dal basso, senza velo dietro, così il calendario resta utilizzabile; altrove sta accanto al giorno. Stesso HTML.
- **Dopo ogni modifica al piano** un avviso in basso dice cosa è cambiato, con "Annulla" (24/12/2026): vedi `snackChange`. Non nelle finestre, dove la pagina dietro è inerte.
- La legenda sta solo nella guida e nel passo 3 dell'onboarding (24/12/2026). I suoni partono spenti (24/12/2026).
- Sei famiglie di suoni in `js/sounds.js` (24/12/2026): Feltro (predefinita, anche nei trailer), Classic (quelli di prima), Legno, Bolle, Vetro e Carta. Si scelgono nelle impostazioni, coi suoni accesi. Una famiglia nuova va anche nella tendina `#soundSet`.
- Vibrazione (24/12/2026): solo quando si segna un giorno dal menu, a ogni passo di −/+ (doppia in fondo) e con "Annulla"; mai a ogni tocco o scorrendo. Accesa in partenza, separata dai suoni; l'interruttore si vede solo dove funziona (Android, non iPhone).
- Testi validi per dito e mouse: "scegli" o "premi", non "clicca". Gli aiuti per la tastiera hanno la classe `keys`, quelli per iPhone `ios-only`.

## Trappole
- **Onboarding**: quattro passi, senza le ferie (tolte il 24/12/2026 per snellire: si segnano dal menu del giorno). È "fatto" solo con "Inizia" o "Salta". Esc e il gesto indietro di Android (evento `cancel`) tornano al passo prima. Chrome lascia bloccare la chiusura una volta sola tra due tocchi: al secondo gesto di fila si chiude, e si ripresenta alla prossima apertura.
- **Barra dei gesti su Android** (app installata): prende il `theme_color` del manifest, uguale nei due temi. Un'app già installata va reinstallata per vedere il colore nuovo.
- **iPhone**: l'app sulla schermata Home ha un `localStorage` suo, separato da Safari. Safari cancella i dati dopo 7 giorni senza visite, l'app no.
- `#onboard` sta prima di `#grid` nel DOM: è quello che tiene il focus dentro la finestra dopo il menu del giorno.
- Con l'onboarding aperto il menu del giorno va spostato dentro `#onboard`, altrimenti è inerte.

## Test
- `node js/test.js`: la logica. Silenzioso = tutto ok, altrimenti "Assertion failed" e codice 1. Gira anche a ogni apertura in locale, non sul sito pubblicato.
- `node scripts/smoke.mjs`: i flussi nel browser, una riga PASS/FAIL per controllo; fallisce anche per errori in console. Usa Chromium in flatpak headless; con un altro Chromium `CHROME=<comando>` (come root, uno script che aggiunge `--no-sandbox`).
- `node scripts/screenshots.mjs`: rifà le immagini di `docs/`, `docs/en/` e `icons/og.png`. Non insieme a `smoke.mjs`: usano le stesse porte. Nel README niente immagini affiancate al testo: su telefono lo stringono.
- `.github/workflows/test.yml` lancia i primi due a ogni PR e a ogni push su `main`.
- WebKit si prova con WebKitGTK nel distrobox `webkit-box` (GNOME Web, o `python3-gi` + `gir1.2-webkit-6.0` sotto `xvfb-run`).

## Pubblicazione
GitHub Pages da `main` / root, dominio https://smart-move.it/ (file `CNAME`): **ogni push su `main` va online**. Chiedere all'utente prima di fare push.

## Convenzioni
- Niente dipendenze né build, salvo richiesta esplicita. Se rende il codice più leggibile, meglio dividerlo in più file.
- Codice commentato in italiano a ogni sezione: l'utente vuole capirne il funzionamento.
- Prima di ogni PR (21/12/2026): niente spaghetti code, commenti a posto, nessuna funzione inutilizzata, niente codice ripetuto.
