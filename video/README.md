# Trailer di Smart Move

Progetto [Remotion](https://www.remotion.dev/) del trailer verticale (1080×1920, ~32 s). Il calendario del video usa la stessa logica dell'app (`../js/plan.js`).

```sh
npm i                                  # dipendenze
node scripts/suoni.mjs                 # musica ed effetti → public/sfx/*.wav (sintetizzati, nessun campione esterno)
npx remotion studio                    # anteprima
npx remotion render SmartMovePromo out/smart-move.mp4
cp out/smart-move.mp4 ../docs/trailer.mp4   # il video linkato dal README principale

# Versione inglese (README.en.md): stessa composizione con "EN", testi in src/i18n.ts
npx remotion render SmartMovePromoEN out/smart-move-en.mp4 && cp out/smart-move-en.mp4 ../docs/trailer-en.mp4
```

La GIF del README viene dal promo v2 (`../video-v2`, composizioni `DemoV2Wide`/`DemoV2WideEN`).

- `src/timing.ts`: tempo sulla musica (1 battito = 14 fotogrammi), da tenere uguale a `BEAT`/`BARS` in `scripts/suoni.mjs`
- `src/scenes/`: domanda → logo → demo in 5 momenti → chiusura
- `src/theme.tsx`: colori, font e misure di Material 3 Expressive, copiati da `../style.css` (se cambi la tinta là, aggiorna anche `C`)
- `src/ui.tsx`: pulsanti, giorno fisso, avviso con "Annulla", contatore, segni dei giorni, titolo con la S di pallini e icona
- `src/Sheet.tsx` e `src/Today.tsx`: pannello del giorno (col dito che tocca) e riga "Oggi", come nell'app su telefono
- `src/shapes.tsx` e `src/Background.tsx`: forme ufficiali di Material, che cambiano il colore dello sfondo sul battere e si trasformano a ogni momento della demo
- `src/anim.ts`: le funzioni di base delle animazioni (`lerp`, il "colpo" sui battiti)
- `scripts/strumenti.mjs`: gli strumenti con cui i due `suoni.mjs` compongono musica ed effetti
- `anim.ts`, `theme.tsx`, `ui.tsx`, `shapes.tsx`, `Background.tsx`, `plan.ts`, `COMMON` in `i18n.ts` e `strumenti.mjs` li usa anche `../video-v2`: se li cambi, riguarda tutti e due i trailer
- `src/i18n.ts`: tutte le scritte, in italiano e inglese (la lingua arriva dalla prop `lang` della composizione)

## Note per chi ci lavora

Progetto Remotion a parte (React, ha le sue dipendenze; in git senza `node_modules`, `out` e `public/sfx`): trailer `SmartMovePromo`, verticale 1080×1920, ~32 s (17 battute), montato sulla musica: 1 battito = 14 fotogrammi (`video/src/timing.ts`, da tenere uguale a `BEAT` e `BARS` in `scripts/suoni.mjs`; `Root.tsx` usa `END`; la versione inglese è `SmartMovePromoEN`, con tutte le scritte in `video/src/i18n.ts`). Scene: domanda → drop con logo → demo con un solo calendario fisso, in 5 momenti da 2 battute (limiti scelti con −/+ e smart che cadono, ferie, due schemi, giorno fisso in ufficio, export in calendario) → chiusura. `video/src/plan.ts` importa la logica dell'app (`allowJs` in `video/tsconfig.json`): `changes` fa le modifiche della demo sullo `Store` vero (`../../js/store.js`), con oggi fermo al 1° ottobre 2026. Avviso, riga "Oggi" e giorno fisso prendono i testi da `T` in `../../js/i18n.js`. I comandi Node vanno lanciati nel distrobox `video-box` (Node 22, con accelerazione GPU: `--gl=angle`):
`distrobox enter video-box -- bash -lc 'cd "…/Smart Move/video" && npx remotion studio'` (anteprima) oppure `npx remotion render SmartMovePromo out/smart-move.mp4`.
Musica ed effetti sonori sono sintetizzati da `video/scripts/suoni.mjs` (`node scripts/suoni.mjs` → `video/public/sfx/*.wav`, nessun campione esterno; i `.wav` non sono in git, si rigenerano); dopo un nuovo render copiare il video in `docs/trailer.mp4` (linkato dal README; la versione inglese in `docs/trailer-en.mp4`, linkata da `README.en.md`, con gli screenshot inglesi in `docs/en/`); i momenti e i volumi stanno negli `<Audio>` di `Promo.tsx` e delle scene.

Scelte di stile, valide per i due trailer: stesso stile dell'app (colori, font, segni e forme stanno in `video/src/`), icona circolare (nell'app resta quadrata) e sfondo che si muove appena, un respiro ogni due battiti, fermo dopo il colpo finale. Il trailer verticale è ambientato a ottobre 2026, quello orizzontale nel 2027.

Per alcune aziende Remotion richiede una licenza: [condizioni](https://github.com/remotion-dev/remotion/blob/main/LICENSE.md).

Licenze: il codice di questa cartella è MIT come il resto del repo (`../LICENSE`); il font Google Sans Flex è quello dell'app (`../fonts/`), sotto SIL OFL (`../fonts/OFL.txt`).
