# Smart Move

Planner for smart working (WFH) days: it proposes them automatically on a year-long calendar, and the user adjusts by hand (time off, pinned smart/office days).

This file holds rules, decisions and pitfalls. **How things work is in the code comments**, at the top of each file and section: read them before editing. Trailer notes are in `video/README.md` and `video-v2/README.md`.

The choices below were made by the owner: don't reverse one without asking.

## Language
- This file is in English. Code comments, commits, PRs and the trailer READMEs are in **Italian**: the owner wants to follow how the code works, so comment every section.
- The app and the README exist in Italian (the original: `index.html`, `README.md`) and English (`js/i18n.js`, `README.en.md`). Update both.
- Terms in code and data: `smart` = WFH day, `office`/ufficio = office day, `ferie` = time off, `auto` = decided by the planner. In the English UI, smart is "WFH" and ferie is "time off".

## Domain rules
- The working week is Mon–Fri. Saturdays and Sundays are only marked by hand, never proposed: a smart day there counts towards the month's quota and the Mon–Sun week.
- **Smart days per month** (`QUOTA`, default 10): time off and holidays don't reduce it. A single month can have fewer (0 to `QUOTA`, with −/+ opened from the month's counter).
- **Weekly maximum** (`WEEK_MAX`, default 3): also applies to weeks that span two months.
- A month turns red (`over`) when its smart days exceed its own quota, including one reduced with −, or when a week exceeds the maximum. Its counter turns amber when some smart days don't fit. A line under the header says why, in both cases.
- **Patterns** (`mode`):
  - `alterni` (default): Mon-Wed-Fri weeks alternate with Tue-Thu weeks. Avoids two smart days on consecutive working days (Fri→Mon counts) and, as far as the limits allow, two office days in a row. With a low quota, office days are spread over the month and the parity may flip mid-month. Users can't choose which week is Mon-Wed-Fri: that option was removed on purpose (`flip` in old data: see `Store.dropFlip`).
  - `weekend`: Mondays and Fridays first, then days next to holidays, time off and other smart days; on a tie, the week with fewer smart days.
- **Fixed weekday** ("ufficio ogni…", "smart ogni…" in the day menu): applies to the chosen day's month only ("solo"), or up to December of that year ("fino a dicembre").
  - Choosing "solo" on a rule that runs to December keeps it in that month and removes it from the later ones.
  - Within a month, the two rules exclude each other on the same weekday. Fixed smart days count towards the limits.
  - A day set by hand beats the rule. "Automatico" on such a day stores `"auto"` in `ov`, as an exception.
- **Today and past days never move by themselves**: any change replans from tomorrow, and past smart days still count towards the quota. They can always be corrected by hand. The snapshot of past days is saved (in `fz`) only together with the first change: see `hold` in `store.js`.
- **Weeks already past keep the weekly maximum of then** (`w` in `fz`): lowering it doesn't turn them red.
- **Finished months are frozen**: pattern, limits and country no longer affect them. Single days can be corrected, but there is no −/+. Freezing is not a user edit, so it stays out of undo. It starts only once onboarding is done.
- **Month "Reset"** removes hand-set days, reduced quota and fixed weekdays. It shows only in months the user touched (`store.touched()`); when hidden it keeps its space, so −/+ don't shift. A frozen month is replanned with today's rules; in the current month, today and past days stay.
- **First day of use** (`since`, set by `Store.begin` until onboarding is done): nothing is known about the days before it, so they stay blank instead of showing smart days never made. That month gets only its share of the quota (`Store.share`), and a line says so. Users who started before 25/12/2026 have no `since`, and nothing changes for them.
- **National holidays** of the chosen country are excluded automatically (rules in `js/holidays.js`, or `none`). For the US, only the six days nearly all private companies give. Users mark patron saint days and regional holidays as time off.
- On the first visit everyone gets Italian and Italy, whatever the browser. Existing users stay in the language they were seeing (`startLang`).

## Structure
Static site, ES modules, no dependencies and no build. Serve it over http (`python3 -m http.server`), not `file://`. `js/app.js` starts everything and lists all modules in its header.
- `index.html` holds the markup and the Italian text; `style.css` all the styles.
- **Pure modules, no DOM**: `dates.js` (the only place that builds dates; keys are "YYYY-MM-DD" and "YYYY-MM"), `plan.js` (the algorithm), `holidays.js`, `ics.js`, `sounds.js`. The trailers import `plan.js` too.
- `store.js`: the user's data (`Store`, instance `store`) and `prefs`. Only this file touches `localStorage`, except the small theme script in the `<head>`, which runs before the first paint.
- `calendar.js`: `render()` redraws everything on every change; after a change to the plan, `renderChange()` also says what moved.
- Dependencies go one way only: pure modules → `store` → `lang`/`audio`/`haptics` → `today`/`snackbar`/`ask` → `calendar` → `ferie`/`files` → `day-menu`/`onboarding` → `settings` → `app`.
- Importing a module has no side effects beyond looking up DOM elements. Only `app.js` and `test.js` run code.

## When you add or change something
- **Text in the HTML**: `data-i18n` plus an entry in `EN` (`js/i18n.js`). Text written by JavaScript goes in both `T.it` and `T.en`.
- **An HTML block used in two dialogs** (limits, language and country, legend): write it once; the other dialog copies it with `data-copy="selector"`.
- **A site file**: also add it to `FILES` in `sw.js`, except `js/test.js`, `docs/` and `scripts/`.
- **An edit to the plan**: a `Store` method that ends with `save()`, so saving and undo come for free.
- **A saved field**: validate it in `load()`, because it can come from an imported file and ends up in the HTML. Key order in `data()` matters for undo.
- **The algorithm**: add a case to `selfTest()` (`js/test.js`). If the rules change, update the guide (`#tutorial`) and onboarding text in both languages. If the signature of `Store.months` or `moves` changes, check `video/src/plan.ts` and `video-v2/src/plan.ts`: the trailers use the app's own `Store`.
- **A UI flow**: add a check to `scripts/smoke.mjs`.
- **A visible change**: redo the README screenshots. If it touches the day menu, snackbar, "Oggi" row, counter or colours, the trailers show it too (`video/src/`, shared with `video-v2/`): tell the owner they need updating.
- **A sound family**: `SOUNDS` in `js/sounds.js` and the `#soundSet` dropdown.
- **The title's dotted S**: also redo `icons/icon.svg` (the command for the PNGs is in its comment), `icons/og.png`, and `S_DAYS` and `AppIcon` in `video/src/ui.tsx`.
- **The title's weight** (500: heavier letters overpower the dotted S): `h1` in `style.css`, `scripts/og.html`, and `Title` in `video/src/ui.tsx`.

## Saved data
`localStorage` key `smartmove.v1` → `{ ov, mode, quota, weekMax, mq, wd, ws, country, fz, since }`; each field is explained above `class Store`. Data without `country` predates the international version → `IT`.

Preferences sit next to it (`smartmove.v1.lang|theme|haptics|sound|soundset|tutorial|ics`): they are not undoable, and "Reset tutto" clears only the data, `tutorial` and `ics`.

Another tab can write the same data: `store.sync()` rereads it (see `refresh()` in `app.js`).

"Importa" checks the file before asking (`contents()`), says what is in it, and can be undone like any other change (`Store.replace`). On the first change of a visit the page asks the browser not to evict the data (`prefs.keep`).

## Look and behaviour
- **Material 3 Expressive**, following Google's guidelines. Take sizes, shapes, shadows and springs from the `@material/web` tokens (`labs/gb` folder of the npm package), never by eye.
- Colours are Material roles computed from the blue `#0066cc` with `@material/material-color-utilities` (`DynamicScheme`, variant `VIBRANT`, `specVersion: '2025'`). To change the hue, recompute them all. The yellow for time off is outside the palette on purpose. Each colour is written once, in `:root`, with `light-dark()`: this sets the minimum browsers (Safari 17.5, Chrome 123, Firefox 120).
- Solid surfaces separated by colour: no transparency, blur or gradients. Shadows only on what floats.
- Buttons: filled only for the main action and the active choice, tonal for the rest, text-only for cancelling. When pressed they change shape and get a veil (`--veil`).
- Minimal calendar, just numbers and marks: proposed = dashed, pinned smart = round stamp, pinned office = square stamp, time off = highlighter, automatic office = no mark. State names match the CSS classes.
- The legend appears only in the guide and in onboarding step 3. The "?" guide stays short: only what the page itself doesn't make clear.
- Phones: touch targets at least 40–44px high, the title on one line from 360px, fields at 16px (below that Safari zooms the page).
- Day menu: up to 640px wide it is a bottom sheet with no scrim, so the calendar stays usable; on wider screens it sits next to the day. Same HTML.
- Months shown: 12 from the current one, 12 more with "Mostra altri mesi"; past ones with "Mostra mesi passati", then one year back at a time. They open above the current month: the page scrolls just enough to show the last one, and the others are further up. The button is there only if there is a real past to show (`since`). "Oggi" appears once the current month has scrolled away.
- After every plan change, a snackbar says what changed, how many smart days moved and in which months, and offers "Annulla" (`renderChange`). While it is visible, a ring marks the days that got a smart day and a dashed shadow the ones that lost it. Not inside dialogs, where the page behind is inert: for the settings it comes when they close, with one "Annulla" for all the taps.
- Sounds are off by default.
- Vibration (`js/haptics.js`): only when a day is marked from the menu, on each −/+ step (double at the limit) and on "Annulla"; never on every tap or while scrolling. On by default and separate from sounds. Its switch shows only where it works (Android, not iPhone).
- Wording must suit touch and mouse: "scegli" or "premi", never "clicca". Keyboard hints get the class `keys`, iPhone hints `ios-only`.

## Pitfalls
- **Onboarding** has four steps; time off was left out on purpose (it's marked from the day menu). It is done only with "Inizia" or "Salta". Esc and Android's back gesture (`cancel` event) go back one step. Chrome lets a page block closing only once between two taps: a second gesture in a row closes it, and it comes back on the next visit.
- `#onboard` comes before `#grid` in the DOM: that keeps focus inside the dialog after the day menu closes.
- The onboarding preview shows the first month with a full quota: in one already started, the effect of −/+ wouldn't show.
- While onboarding is open, the day menu must be moved inside `#onboard`, otherwise it is inert.
- **Android gesture bar** (installed app): takes `theme_color` from the manifest, the same in both themes. An installed app must be reinstalled to show a new colour.
- **iPhone**: the Home Screen app has its own `localStorage`, separate from Safari's. Safari deletes data after 7 days without visits; the app doesn't.

## Tests
- `node js/test.js`: the logic. Silent = passed; otherwise "Assertion failed" and exit code 1. It also runs on every page load on localhost.
- `node scripts/smoke.mjs`: UI flows in the browser, one PASS/FAIL line per check; console errors fail it too. It uses headless Chromium from flatpak; for another one set `CHROME=<command>` (as root, a wrapper script that adds `--no-sandbox`).
- `node scripts/screenshots.mjs`: rebuilds the images in `docs/`, `docs/en/` and `icons/og.png`. It worked only if it prints both "it ok" and "en ok": the exit code is always 0. Don't run it together with `smoke.mjs`: they use the same ports.
- GitHub runs the first two on every PR and every push to `main` (`.github/workflows/test.yml`).
- WebKit, on the owner's computer only: WebKitGTK in the `webkit-box` distrobox (GNOME Web, or `python3-gi` + `gir1.2-webkit-6.0` under `xvfb-run`).

## Publishing and conventions
- GitHub Pages serves `main` at https://smart-move.it/: **every push or merge to `main` goes live**, so ask the owner first.
- No dependencies or build step unless explicitly asked. Split a file when that makes the code easier to read.
- README: no images beside text, they squeeze it on phones.
- Before every PR, check: no spaghetti code, comments up to date, no unused functions, no repeated code.
