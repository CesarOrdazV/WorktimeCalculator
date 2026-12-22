# Agent Guide — Horas laborales

This repository is a **static GitHub Pages site**. There is no .NET / MAUI app, no backend, and no bundler.

| Path | Purpose |
|------|---------|
| `index.html` | Single page UI (Spanish) |
| `styles.css` | Page styles |
| `worktime.js` | Working-day count, expected hours, parse/format `h:mm`, day-equivalent formatting |
| `app.js` | Form defaults and live recalculation |
| `favicon.svg` | Site SVG favicon |
| `worktime.test.js` | Node tests for `worktime.js` |
| `.github/workflows/pages.yml` | Deploy to GitHub Pages from `main` |
| `.github/workflows/test.yml` | Run `node --test worktime.test.js` |

## Conventions

- Vanilla HTML/CSS/JS. Classic `<script>` tags (not ES modules) so `file://` and Pages both work.
- Time format: `h:mm` (minutes always two digits; hours can be any non-negative integer, including > 24 for full-year totals).
- Default start date: 1 January of the current calendar year (`app.js`). Default end date: today.
- Working days: Monday–Friday minus holidays computed deterministically for each year by `getHolidaysForYear` (`worktime.js`: Mexican LFT Art. 74 + Holy Thursday & Good Friday, plus any `EXTRA_HOLIDAYS`). Compare `YYYY-MM-DD` strings; iterate in UTC.
- Expected hours: **8 per working day** (`HOURS_PER_DAY`) minus **1/12 of the applicable LFT Art. 76 annual vacation days per initiated calendar month** (`getVacationBreakdown` / `getVacationDaysForMonth` in `worktime.js`, incrementing each October 1 with `VACATION_HIRE_YEAR` / `VACATION_ANNIVERSARY_MONTH`).
- Difference: `worked − expected` displayed in `h:mm` together with its equivalent in working days (`difference / HOURS_PER_DAY`, rounded to one decimal place via `formatDays`) in parentheses.
- UI language: Spanish. README and this file: English.
- Commit messages: English.

## Commands

```bash
node --test worktime.test.js
python3 -m http.server 8080
```

GitHub Pages URL: `https://cesarordazv.github.io/WorktimeCalculator/`

## Common tasks

### Add or update holidays

Standard Mexican federal holidays (Art. 74 LFT) plus Holy Thursday and Good Friday are generated automatically for any year in `getHolidaysForYear` (`worktime.js`). For one-off decrees or company holidays, append `YYYY-MM-DD` strings to `EXTRA_HOLIDAYS` in `worktime.js`.

### Change hours per day or vacation anniversary

Edit `HOURS_PER_DAY`, `VACATION_HIRE_YEAR`, or `VACATION_ANNIVERSARY_MONTH` in `worktime.js`.

### New UI fields

1. Add logic in `worktime.js` (`calculate` / helpers) with no DOM.
2. Cover it in `worktime.test.js`.
3. Bind in `index.html` + `app.js`.

## Pitfalls

- Zero working days: do not divide; show `—` for the daily average.
- Invalid `h:mm` (such as single-digit minutes or minutes over 59), missing/impossible dates (`error: "date"`), and start-after-end (`error: "range"`) must show an error, not silent zeros.
- Avoid negative zero strings (`−0:00`, `−0.0`) when tiny negative values round to zero in `formatHmm` and `formatDays`.
- Relative asset paths only (`styles.css`, not `/styles.css`) so the project Pages URL works.
- Do not reintroduce a MAUI/XAML app unless explicitly requested.

## Out of scope (unless explicitly requested)

- Cloud sync, persistence, or user accounts
- Dynamic holiday APIs
- Build tools or npm dependencies
