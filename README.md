# Horas laborales

Static site that answers **how many hours you should have logged** between two dates: 8 hours per working day (Monday–Friday, minus the holiday list).

There is no backend, build, or package manager. GitHub Pages serves the files as-is.

Live site (after Pages is enabled on `main`):

https://cesarordazv.github.io/WorktimeCalculator/

## Local use

Open `index.html` in a browser, or:

```bash
python3 -m http.server 8080
```

Then visit `http://localhost:8080`.

The start date defaults to **1 January of the current year**; the end date defaults to today.

## GitHub Pages

1. Merge this to `main`.
2. Repo → **Settings** → **Pages**.
3. **Source**: GitHub Actions (see `.github/workflows/pages.yml`).
4. Wait for the **Deploy to GitHub Pages** workflow.

Alternative: **Deploy from a branch** → `main` → `/` (root). Asset paths are relative, so the project site under `/WorktimeCalculator/` works.

## Rules

- Date range is **inclusive**.
- A working day is Monday–Friday and **not** a Mexican holiday (`getHolidaysForYear` in `worktime.js`).
- Expected hours = `8 × (working days − Σ annual_vacation_days(month) / 12)` across each initiated calendar month in the range (deducted vacation hours, day equivalent, and monthly tier breakdown are shown in the results).
- Vacation allowance follows **Article 76 of Mexico's Federal Labor Law (LFT)** (12, 14, 16, 18, 20 days for years 1–5, then +2 days every 5 years), stepping up each **October 1** starting from October 2024 (with a one-year employer-granted offset in favor of the employee, so `2026-10-01` starts the 16-day tier; configured via `VACATION_HIRE_YEAR` and `VACATION_ANNIVERSARY_MONTH` in `worktime.js`).
- Difference = hours worked − expected (minus sign and red when behind), followed in parentheses by the equivalent in 8-hour days rounded to one decimal place (for example `−20:00 (−2.5 días)`).
- Daily average = worked ÷ working days (`—` if there are no working days).
- Time format: `h:mm` (for example `160:30` or `1920:00`) with two-digit minutes. Hours can exceed 24 to cover full-year totals.

Holidays are computed offline for **any year** in `worktime.js` according to **Article 74 of Mexico's Federal Labor Law (LFT)** plus Holy Thursday and Good Friday:

- Fixed dates: Jan 1, May 1, Sep 16, Dec 25.
- Monday observances: 1st Monday of February, 3rd Monday of March, 3rd Monday of November.
- Holy Thursday & Good Friday: derived from Gregorian Easter Sunday (Meeus/Jones/Butcher algorithm).
- Presidential transition (Art. 74-VII): Oct 1 every 6 years starting in 2024 (`2024`, `2030`, `2036`…); Dec 1 every 6 years prior to 2024.

To add one-off decrees or company-specific holidays, append ISO dates (`YYYY-MM-DD`) to `EXTRA_HOLIDAYS` in `worktime.js`. Change hours per day with `HOURS_PER_DAY` or the vacation anniversary baseline with `VACATION_HIRE_YEAR` / `VACATION_ANNIVERSARY_MONTH` in the same file.

## Files

| File | Role |
|------|------|
| `index.html` | Page |
| `styles.css` | Layout |
| `worktime.js` | Calculation (no DOM) |
| `app.js` | Form |
| `favicon.svg` | Site favicon |
| `.nojekyll` | Skip Jekyll on Pages |
| `.github/workflows/pages.yml` | Publish |
| `.github/workflows/test.yml` | `node --test worktime.test.js` |

## Tests

```bash
node --test worktime.test.js
```
