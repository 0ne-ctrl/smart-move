<div align="center">

<img src="icons/icon-192.png" width="96" alt="">

**Italiano** · [English](README.en.md)

# Smart Move

**Quando vado in ufficio questo mese?**<br>
Ci pensa Smart Move: propone da solo i giorni di smart working di tutto l'anno, tu sistemi a mano quello che serve.

### [Apri l'app → smart-move.it](https://smart-move.it/)

Gratis, senza account. I dati restano nel tuo browser.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/desktop-dark.webp">
  <img src="docs/desktop-light.webp" alt="Calendario di Smart Move su computer e telefono, con gli smart proposti, le ferie e i festivi">
</picture>

</div>

## In 20 secondi

Lunedì? Mercoledì? Il ponte? Max 3 a settimana, 10 al mese, la settimana a cavallo tra due mesi, Pasquetta, il 4 ottobre, le ferie ad agosto…

Smart Move tiene conto di tutto e ti dà un calendario già pronto: i giorni **tratteggiati** sono gli smart proposti, quelli **pieni** li hai fissati tu, l'**evidenziatore giallo** sono le ferie, in **rosso** i festivi.

Ogni modifica ricalcola l'anno intero in un attimo.

<p align="center"><a href="https://smart-move.it/docs/trailer-v2-wide.mp4"><img src="docs/demo-wide.gif" width="640" alt="Demo animata: il ritmo dei giorni alterni, ferie, weekend lunghi, giorno fisso, export in calendario"></a></p>

▶️ **[Guarda il trailer completo](https://smart-move.it/docs/trailer-v2-wide.mp4)** · [versione verticale](https://smart-move.it/docs/trailer.mp4)

## Cosa fa

### Decidi tu i limiti
Smart al mese e massimo a settimana (di base 10 e 3), anche nelle settimane a cavallo tra due mesi. Li scegli alla prima apertura, in una breve guida con un'anteprima del mese che cambia mentre scegli. Il singolo mese può averne meno toccando il suo contatore.

<p align="center"><img src="docs/onboarding.png" width="420" alt="Primo passo della guida: lingua, festività, giorni di smart al mese e massimo a settimana"></p>

### Segna le ferie
Il piano si ricalcola da solo. Scegli un giorno e segnalo: automatico, smart, ufficio o ferie. Un avviso dice quanti altri smart si sono spostati e in che mese, intanto li vedi segnati sul calendario, e con **Annulla** torni indietro. Per una vacanza intera c'è **ferie per più giorni…**: scegli l'ultimo giorno e i weekend si saltano da soli. Le ferie e i festivi non riducono la quota del mese.

<p align="center"><img src="docs/menu.png" width="420" alt="Menu di un giorno: automatico, smart, ufficio, ferie, ferie per più giorni, ufficio e smart ogni mercoledì, solo ottobre o fino a dicembre"></p>

### Due schemi
- **Giorni alterni**: smart e ufficio a giorni alterni, settimane lun-mer-ven / mar-gio, evitando due smart di fila e (finché la quota lo permette) due giorni di fila in ufficio; con meno smart i giorni in ufficio si distribuiscono nel mese.
- **Vicino al weekend**: prima lunedì e venerdì, poi i giorni attaccati a festivi e ferie, per blocchi lunghi lontano dall'ufficio.

### Un giorno fisso
Ufficio ogni lunedì (o il giorno che vuoi), dal menu del giorno: **solo** in quel mese o **fino a dicembre**. Oppure smart ogni venerdì: conta nella quota e gli altri smart si sistemano attorno. Un singolo giorno scelto a mano vince sempre sulla regola.

### Nel tuo calendario
Esporta un mese in un file `.ics` e importalo in Google Calendar, Outlook o Apple Calendar: ogni smart e ogni giorno di ferie diventa un evento, con il testo che scegli tu. Oppure **condividi il mese come testo** in una chat o in una mail.

<p align="center"><img src="docs/export.png" width="420" alt="Finestra Esporta un mese: calendario, o testo da condividere o copiare"></p>

## E poi

- Festività nazionali già escluse: Italia (compresi Pasquetta e il 4 ottobre dal 2026), Stati Uniti, Regno Unito, Germania, Francia, Spagna e Grecia, da un menu a tendina. Il patrono lo segni come ferie.
- In italiano o in inglese: si parte in italiano con le festività italiane, e lingua e paese si cambiano nella guida iniziale o nelle impostazioni.
- Pensata anche per il telefono, e **installabile come app** ("Aggiungi a schermata Home"): funziona anche offline.
- In alto vedi subito se oggi sei in smart e quando cambia.
- Oggi e i giorni passati restano com'erano, anche se poi cambi schema o limiti. Se cominci a metà mese, i giorni prima restano vuoti e per quel mese conta solo la parte che resta.
- Tema chiaro e scuro, e suoni discreti, se li accendi: sei tipi tra cui scegliere, dal pianoforte attutito al legno.
- Su Android un colpetto di vibrazione conferma le scelte; si spegne dalle impostazioni.
- Niente server: tutto resta nel browser. Con **Esporta / Importa** (nelle impostazioni, l'icona a ingranaggio) porti i dati su un altro dispositivo; prima di importare vedi cosa contiene il file, e dopo puoi annullare.

## Sviluppo

Sito statico in HTML, CSS e JavaScript (moduli ES), senza dipendenze né build.

```sh
python3 -m http.server   # poi apri http://localhost:8000
node js/test.js          # test della logica: nessun "Assertion failed" = tutto ok
node scripts/smoke.mjs   # prova dell'interfaccia in Chromium headless (flatpak): PASS/FAIL per ogni flusso
```

Gli stessi test girano da soli su GitHub a ogni pull request (`.github/workflows/test.yml`).

- `js/plan.js`: l'algoritmo che sceglie i giorni (puro, senza DOM); `js/holidays.js` le festività di ogni paese
- `js/i18n.js`: i testi in inglese, e in italiano quelli scritti da JavaScript (gli altri stanno in `index.html`)
- `js/app.js`: avvio e barra in alto; in `js/` ogni pezzo dell'interfaccia ha il suo file (`store.js` i dati salvati, `calendar.js` il disegno dei mesi)
- `video/`: il trailer verticale, fatto con [Remotion](https://www.remotion.dev/), con musica ed effetti sintetizzati da codice (istruzioni in `video/README.md`)
- `video-v2/`: il secondo trailer, "Un anno in 32 secondi", in verticale e in orizzontale, da cui viene la GIF qui sopra

Codice con licenza [MIT](LICENSE). Font [Google Sans Flex](https://fonts.google.com/specimen/Google+Sans+Flex), licenza SIL OFL (`fonts/OFL.txt`).
