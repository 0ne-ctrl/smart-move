<div align="center">

<img src="icons/icon-192.png" width="96" alt="">

[Italiano](README.md) · **English**

# Smart Move

**When am I in the office this month?**<br>
Smart Move has it covered: it plans your work-from-home days for the whole year, and you fine-tune whatever you need.

### [Open the app → smart-move.it](https://smart-move.it/)

Free, no account. Your data stays in your browser.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/en/desktop-dark.webp">
  <img src="docs/en/desktop-light.webp" alt="Smart Move calendar on desktop and phone, with suggested WFH days, time off and public holidays">
</picture>

</div>

## In 20 seconds

Monday? Wednesday? The long weekend? Max 3 a week, 10 a month, the week split between two months, Thanksgiving, bank holidays, your summer vacation…

Smart Move takes care of all of it and hands you a ready-made calendar: **dashed** days are suggested WFH days, **solid** ones are the ones you fixed, the **yellow highlighter** is time off, public holidays are in **red**.

Every change recalculates the whole year in an instant.

<p align="center"><a href="https://smart-move.it/docs/trailer-v2-wide-en.mp4"><img src="docs/demo-wide-en.gif" width="640" alt="Animated demo: the alternate-day rhythm, time off, long weekends, fixed office day, calendar export"></a></p>

▶️ **[Watch the full trailer](https://smart-move.it/docs/trailer-v2-wide-en.mp4)** · [vertical version](https://smart-move.it/docs/trailer-en.mp4)

## What it does

### You set the limits
WFH days per month and max per week (10 and 3 by default), even in weeks split between two months. You choose them the first time you open the app, in a short guide with a preview of the month that changes as you go. A single month can have fewer from its counter.

<p align="center"><img src="docs/en/onboarding.png" width="420" alt="First step of the guide: language, public holidays, WFH days per month and max per week"></p>

### Mark your time off
The plan recalculates itself. Pick a day and mark it: automatic, WFH, office or time off. A message tells you how many other WFH days moved and in which month, you see them marked on the calendar meanwhile, and **Undo** takes you back. For a longer break there's **several days off…**: pick the last day, weekends are skipped. Time off and public holidays don't reduce the month's quota.

<p align="center"><img src="docs/en/menu.png" width="420" alt="Day menu: automatic, WFH, office, time off, several days off, office and WFH every Wednesday, October only or until December"></p>

### Two patterns
- **Alternate days**: WFH and office on alternate days, Mon-Wed-Fri / Tue-Thu weeks, avoiding back-to-back WFH days and (as far as the quota allows) back-to-back office days; with fewer WFH days, office days are spread across the month.
- **Near the weekend**: Mondays and Fridays first, then days next to holidays and time off, for long stretches away from the office.

### A fixed day
Office every Monday (or whichever day you like), from the day menu: that month **only** or **until December**. Or WFH every Friday: it counts toward the quota and the other WFH days fit around it. A single day you set by hand always wins over the rule.

### In your calendar
Export a month as an `.ics` file and import it into Google Calendar, Outlook or Apple Calendar: every WFH day and every day off becomes an event, with the text you choose. Or **share the month as text** in a chat or an email.

<p align="center"><img src="docs/en/export.png" width="420" alt="Export a month dialog: calendar, or text to share or copy"></p>

## And also

- Public holidays built in for Italy, the United States, the United Kingdom (England & Wales), Germany, France, Spain and Greece, picked from a drop-down (or none). For the US: the six holidays nearly all employers observe (New Year's Day, Memorial Day, July 4, Labor Day, Thanksgiving, Christmas). Regional and local holidays, or any extra day off: mark them as time off.
- English or Italian: it starts in Italian with Italy's public holidays, and both can be changed in the first-run guide or in the settings.
- Designed for phones too, and **installable as an app** ("Add to Home Screen"): it works offline.
- At the top you see right away whether today is a WFH day, and when that changes.
- Today and past days stay as they were, even if you later change pattern or limits. If you start halfway through a month, the days before stay blank and only the rest of that month counts.
- Light and dark theme, and subtle sounds, if you turn them on: six styles to choose from, from felt piano to wood.
- On Android a light vibration confirms your choices; you can turn it off in the settings.
- No server: everything stays in your browser. Use **Export / Import** (in the settings, the gear icon) to move your data to another device; before importing you see what the file contains, and you can undo it afterwards.

## Development

A static site in HTML, CSS and JavaScript (ES modules), with no dependencies and no build step.

```sh
python3 -m http.server   # then open http://localhost:8000
node js/test.js          # logic tests: no "Assertion failed" = all good
node scripts/smoke.mjs   # UI check in headless Chromium (flatpak): PASS/FAIL for each flow
```

The same tests run on GitHub on every pull request (`.github/workflows/test.yml`).

- `js/plan.js`: the algorithm that picks the days (pure, no DOM); `js/holidays.js`: each country's public holidays
- `js/app.js`: startup and top bar; each part of the interface has its own file in `js/` (`store.js` saved data, `calendar.js` drawing the months); `js/i18n.js`: English texts, plus the Italian ones written by JavaScript (the rest lives in `index.html`)
- `video/`: the vertical trailer, made with [Remotion](https://www.remotion.dev/), with music and sound effects synthesized in code (instructions in `video/README.md`, in Italian)
- `video-v2/`: the second trailer, "A year in 32 seconds", vertical and horizontal, where the GIF above comes from

Code comments are in Italian.

Code under the [MIT](LICENSE) license. Font [Google Sans Flex](https://fonts.google.com/specimen/Google+Sans+Flex), SIL OFL license (`fonts/OFL.txt`).
