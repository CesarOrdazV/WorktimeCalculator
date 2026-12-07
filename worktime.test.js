const test = require("node:test");
const assert = require("node:assert/strict");
const W = require("./worktime.js");

test("Jan 2–3 2025 (Thu–Fri) is 2 working days and subtracts 1 month of vacation (9:20) → 6:40", () => {
  assert.equal(W.countWorkingDays("2025-01-02", "2025-01-03"), 2);
  assert.equal(W.formatHmm(W.expectedHours("2025-01-02", "2025-01-03")), "6:40");
});

test("Jan 1 2025 (holiday) is 0 working days", () => {
  assert.equal(W.countWorkingDays("2025-01-01", "2025-01-01"), 0);
  assert.equal(W.formatHmm(W.expectedHours("2025-01-01", "2025-01-01")), "−9:20");
});

test("Jan 4–5 2025 (weekend) is 0 working days", () => {
  assert.equal(W.countWorkingDays("2025-01-04", "2025-01-05"), 0);
});

test("Jan 1–7 2025 excludes New Year and the weekend (4 days / 22:40 after 1 month vacation)", () => {
  // 1=Wed holiday, 2–3 work, 4–5 weekend, 6–7 work -> 32:00 - 9:20 = 22:40
  assert.equal(W.countWorkingDays("2025-01-01", "2025-01-07"), 4);
  assert.equal(W.formatHmm(W.expectedHours("2025-01-01", "2025-01-07")), "22:40");
});

test("May 1 2025 (Thu holiday) is excluded", () => {
  assert.equal(W.countWorkingDays("2025-04-30", "2025-05-02"), 2);
});

test("Jan 1 2026 (Thu holiday) is 0 working days", () => {
  assert.equal(W.countWorkingDays("2026-01-01", "2026-01-01"), 0);
  assert.equal(W.formatHmm(W.expectedHours("2026-01-01", "2026-01-01")), "−9:20");
});

test("Jan 1–7 2026 excludes New Year and the weekend (4 days / 22:40 after 1 month vacation)", () => {
  // 1=Thu holiday, 2 work, 3–4 weekend, 5–7 work -> 32:00 - 9:20 = 22:40
  assert.equal(W.countWorkingDays("2026-01-01", "2026-01-07"), 4);
  assert.equal(W.formatHmm(W.expectedHours("2026-01-01", "2026-01-07")), "22:40");
});

test("Feb 2 2026 (Mon holiday) is excluded", () => {
  assert.equal(W.countWorkingDays("2026-02-02", "2026-02-02"), 0);
  assert.equal(W.countWorkingDays("2026-02-02", "2026-02-03"), 1);
});

test("Mar 16 2026 (Mon holiday) is excluded", () => {
  assert.equal(W.countWorkingDays("2026-03-16", "2026-03-16"), 0);
});

test("Apr 2–3 2026 (Holy Thursday and Good Friday) are excluded", () => {
  assert.equal(W.countWorkingDays("2026-04-01", "2026-04-03"), 1);
});

test("May 1 2026 (Fri holiday) is excluded", () => {
  assert.equal(W.countWorkingDays("2026-04-30", "2026-05-04"), 2);
});

test("Nov 16 2026 (Mon holiday) is excluded", () => {
  assert.equal(W.countWorkingDays("2026-11-16", "2026-11-16"), 0);
});

test("start after end is invalid", () => {
  assert.equal(W.countWorkingDays("2025-02-01", "2025-01-01"), null);
  assert.equal(W.countCalendarMonths("2025-02-01", "2025-01-01"), null);
  const r = W.calculate("2025-02-01", "2025-01-01", "8:00");
  assert.equal(r.ok, false);
  assert.equal(r.error, "range");
});

test("parse and format h:mm (including multi-digit hours > 24)", () => {
  assert.equal(W.parseHmm("160:30"), 160.5);
  assert.equal(W.parseHmm("1920:45"), 1920.75);
  assert.equal(W.parseHmm("0:05"), 5 / 60);
  assert.equal(W.parseHmm(""), 0);
  assert.equal(W.parseHmm("10:5"), null);
  assert.equal(W.parseHmm("10:60"), null);
  assert.equal(W.parseHmm("160"), null);
  assert.equal(W.parseHmm("nope"), null);
  assert.equal(W.formatHmm(160.5), "160:30");
  assert.equal(W.formatHmm(1920.75), "1920:45");
  assert.equal(W.formatHmm(-2.5), "−2:30");
  assert.equal(W.formatHmm(-0.001), "0:00");
});

test("difference, daily average, and vacation breakdown", () => {
  const r = W.calculate("2025-01-02", "2025-01-03", "15:00");
  assert.equal(r.ok, true);
  assert.equal(r.months, 1);
  assert.equal(W.formatHmm(r.vacationHours), "9:20");
  // 2 working days (16h) minus 1 month vacation (14/12 * 8 = 9.3333...h) = 6.6666...h (6:40)
  assert.equal(W.formatHmm(r.expected), "6:40");
  assert.equal(W.formatHmm(r.difference), "8:20");
  // 8:20 = 8.3333...h / 8h = 1.0416... days → rounds to 1.0
  assert.equal(W.formatDays(r.differenceDays), "1.0");
  assert.equal(r.daily, 7.5);
  assert.equal(W.formatHmm(r.daily), "7:30");
  assert.deepEqual(r.holidaysInRange, []);
});

test("formatDays rounds to one decimal place and avoids −0.0", () => {
  assert.equal(W.formatDays(0), "0.0");
  assert.equal(W.formatDays(1), "1.0");
  assert.equal(W.formatDays(1.24), "1.2");
  assert.equal(W.formatDays(1.25), "1.3");
  assert.equal(W.formatDays(-2.5), "−2.5");
  assert.equal(W.formatDays(-0.04), "0.0");
  assert.equal(W.formatDays(-0.05), "−0.1");
  assert.equal(W.formatDays(null), "—");
  assert.equal(W.formatDays(Infinity), "—");
});

test("zero working days does not divide by zero", () => {
  const r = W.calculate("2025-01-04", "2025-01-05", "8:00");
  assert.equal(r.ok, true);
  assert.equal(r.days, 0);
  assert.equal(r.daily, null);
});

test("each initiated calendar month subtracts 14/12 days (9:20) from expected hours", () => {
  assert.equal(W.countCalendarMonths("2026-01-15", "2026-01-20"), 1);
  assert.equal(W.countCalendarMonths("2026-01-31", "2026-02-01"), 2);
  assert.equal(W.countCalendarMonths("2026-01-01", "2026-03-01"), 3);
  assert.equal(W.countCalendarMonths("2026-01-01", "2026-12-31"), 12);

  // Across two calendar months (Apr 30 – May 4 2026: 2 working days = 16:00, minus 2 months * 9:20 = 18:40 → −2:40)
  const twoMonths = W.calculate("2026-04-30", "2026-05-04", "16:00");
  assert.equal(twoMonths.ok, true);
  assert.equal(twoMonths.days, 2);
  assert.equal(twoMonths.months, 2);
  assert.equal(W.formatHmm(twoMonths.vacationHours), "18:40");
  assert.equal(W.formatHmm(twoMonths.expected), "−2:40");
  assert.deepEqual(
    twoMonths.holidaysInRange.map((h) => h.date),
    ["2026-05-01"]
  );

  // Full calendar year 2026: 12 months subtract exactly 14 days * 8h = 112 hours
  const fullYearDays = W.countWorkingDays("2026-01-01", "2026-12-31");
  const fullYearExpected = W.expectedHours("2026-01-01", "2026-12-31");
  assert.equal(fullYearExpected, (fullYearDays - 14) * 8);
});

test("deterministic Mexican LFT Art. 74 + Holy Week holidays across years", () => {
  const dates = (year) => W.getHolidaysForYear(year).map((h) => h.date);

  assert.deepEqual(dates(2024), [
    "2024-01-01",
    "2024-02-05",
    "2024-03-18",
    "2024-03-28",
    "2024-03-29",
    "2024-05-01",
    "2024-09-16",
    "2024-10-01",
    "2024-11-18",
    "2024-12-25",
  ]);

  // 2025: 3rd Monday of November is Nov 17 (not Nov 18)
  assert.deepEqual(dates(2025), [
    "2025-01-01",
    "2025-02-03",
    "2025-03-17",
    "2025-04-17",
    "2025-04-18",
    "2025-05-01",
    "2025-09-16",
    "2025-11-17",
    "2025-12-25",
  ]);
  assert.equal(W.countWorkingDays("2025-11-17", "2025-11-17"), 0);
  assert.equal(W.countWorkingDays("2025-11-18", "2025-11-18"), 1);

  assert.deepEqual(dates(2026), [
    "2026-01-01",
    "2026-02-02",
    "2026-03-16",
    "2026-04-02",
    "2026-04-03",
    "2026-05-01",
    "2026-09-16",
    "2026-11-16",
    "2026-12-25",
  ]);

  assert.deepEqual(dates(2027), [
    "2027-01-01",
    "2027-02-01",
    "2027-03-15",
    "2027-03-25",
    "2027-03-26",
    "2027-05-01",
    "2027-09-16",
    "2027-11-15",
    "2027-12-25",
  ]);

  // 2030 includes Oct 1 presidential transition (Art. 74 fr. VII)
  assert.ok(dates(2030).includes("2030-10-01"));
  // Historical pre-2024 presidential transition was Dec 1 (e.g. 2018)
  assert.ok(dates(2018).includes("2018-12-01"));
});

test("multi-year range excludes holidays from both years", () => {
  // Dec 24 2025 (Wed work), Dec 25 (Thu holiday), Dec 26 (Fri work),
  // Dec 27–28 (weekend), Dec 29–31 (3 work), Jan 1 2026 (Thu holiday), Jan 2 (Fri work) = 6 work days
  const r = W.calculate("2025-12-24", "2026-01-02", "48:00");
  assert.equal(r.ok, true);
  assert.equal(r.days, 6);
  assert.equal(r.months, 2);
  assert.deepEqual(
    r.holidaysInRange.map((h) => h.date),
    ["2025-12-25", "2026-01-01"]
  );
});

test("extra holidays and custom holiday overrides", () => {
  const withExtra = W.getHolidaysForYear(2026, ["2026-11-02"]);
  assert.ok(withExtra.some((h) => h.date === "2026-11-02"));

  // Passing an explicit holidays array overrides the default LFT list
  assert.equal(W.countWorkingDays("2026-01-01", "2026-01-02", []), 2);
  assert.equal(W.countWorkingDays("2026-01-01", "2026-01-02", ["2026-01-02"]), 1);
});

test("invalid or missing ISO dates are rejected cleanly", () => {
  assert.equal(W.parseIsoDate(""), null);
  assert.equal(W.parseIsoDate("2026-02-31"), null);
  assert.equal(W.parseIsoDate("2026-04-31"), null);
  assert.equal(W.parseIsoDate("2026-2-5"), null);
  assert.equal(W.parseIsoDate(null), null);

  const missing = W.calculate("", "2026-01-10", "8:00");
  assert.equal(missing.ok, false);
  assert.equal(missing.error, "date");

  const impossible = W.calculate("2026-02-31", "2026-03-05", "8:00");
  assert.equal(impossible.ok, false);
  assert.equal(impossible.error, "date");
});
