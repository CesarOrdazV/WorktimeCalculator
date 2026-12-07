/**
 * Working-hours calculator (ported from WorktimeCalculator/Utilities/WorktimeCalculator.cs).
 * No DOM. Safe to load as a classic <script> or require() from Node.
 */
(function (root) {
  "use strict";

  var HOURS_PER_DAY = 8;
  var VACATION_DAYS_PER_YEAR = 14;
  var MS_PER_DAY = 24 * 60 * 60 * 1000;

  // Optional list of extra ISO dates ("YYYY-MM-DD") for one-off decrees or company holidays.
  var EXTRA_HOLIDAYS = [];

  function parseIsoDate(iso) {
    if (typeof iso !== "string") return null;
    var match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
    if (!match) return null;
    var y = Number(match[1]);
    var m = Number(match[2]);
    var d = Number(match[3]);
    if (m < 1 || m > 12 || d < 1 || d > 31) return null;
    var utcMs = Date.UTC(y, m - 1, d);
    var date = new Date(utcMs);
    if (
      date.getUTCFullYear() !== y ||
      date.getUTCMonth() !== m - 1 ||
      date.getUTCDate() !== d
    ) {
      return null;
    }
    return utcMs;
  }

  function toIsoDate(utcMs) {
    return new Date(utcMs).toISOString().slice(0, 10);
  }

  /** Gregorian Easter Sunday (Meeus/Jones/Butcher algorithm) as UTC midnight ms. */
  function easterSundayUtc(year) {
    var a = year % 19;
    var b = Math.floor(year / 100);
    var c = year % 100;
    var d = Math.floor(b / 4);
    var e = b % 4;
    var f = Math.floor((b + 8) / 25);
    var g = Math.floor((b - f + 1) / 3);
    var h = (19 * a + b - d - g + 15) % 30;
    var i = Math.floor(c / 4);
    var k = c % 4;
    var l = (32 + 2 * e + 2 * i - h - k) % 7;
    var m = Math.floor((a + 11 * h + 22 * l) / 451);
    var month = Math.floor((h + l - 7 * m + 114) / 31);
    var day = ((h + l - 7 * m + 114) % 31) + 1;
    return Date.UTC(year, month - 1, day);
  }

  /** Nth occurrence (1-based) of weekday (0 Sun … 6 Sat) in a 1-based month. */
  function nthWeekdayUtc(year, month, weekday, n) {
    var firstDow = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
    var offset = (weekday - firstDow + 7) % 7;
    var day = 1 + offset + (n - 1) * 7;
    return Date.UTC(year, month - 1, day);
  }

  /**
   * Mexican federal holidays under Art. 74 LFT plus Holy Thursday and Good Friday,
   * merged with any optional extraHolidays ("YYYY-MM-DD") for the given year.
   */
  function getHolidaysForYear(year, extraHolidays) {
    var y = Number(year);
    if (!Number.isInteger(y) || y < 1583 || y > 9999) return [];

    var easter = easterSundayUtc(y);
    var list = [
      { date: y + "-01-01", name: "Año Nuevo" },
      { date: toIsoDate(nthWeekdayUtc(y, 2, 1, 1)), name: "Día de la Constitución" },
      { date: toIsoDate(nthWeekdayUtc(y, 3, 1, 3)), name: "Natalicio de Benito Juárez" },
      { date: toIsoDate(easter - 3 * MS_PER_DAY), name: "Jueves Santo" },
      { date: toIsoDate(easter - 2 * MS_PER_DAY), name: "Viernes Santo" },
      { date: y + "-05-01", name: "Día del Trabajo" },
      { date: y + "-09-16", name: "Día de la Independencia" },
      { date: toIsoDate(nthWeekdayUtc(y, 11, 1, 3)), name: "Revolución Mexicana" },
      { date: y + "-12-25", name: "Navidad" },
    ];

    // Art. 74 fr. VII: Oct 1 every 6 years starting 2024; Dec 1 every 6 years prior to 2024.
    if (y >= 2024 && (y - 2024) % 6 === 0) {
      list.push({ date: y + "-10-01", name: "Transmisión del Poder Ejecutivo Federal" });
    } else if (y < 2024 && y >= 1934 && (y - 1934) % 6 === 0) {
      list.push({ date: y + "-12-01", name: "Transmisión del Poder Ejecutivo Federal" });
    }

    var seen = {};
    for (var i = 0; i < list.length; i++) seen[list[i].date] = true;

    var extras = extraHolidays == null ? EXTRA_HOLIDAYS : extraHolidays;
    var prefix = y + "-";
    for (var j = 0; j < extras.length; j++) {
      var item = extras[j];
      var iso = typeof item === "string" ? item : item && item.date;
      if (iso && iso.indexOf(prefix) === 0 && parseIsoDate(iso) != null && !seen[iso]) {
        seen[iso] = true;
        list.push({
          date: iso,
          name: typeof item === "object" && item.name ? item.name : "Festivo adicional",
        });
      }
    }

    list.sort(function (a, b) {
      return a.date < b.date ? -1 : a.date > b.date ? 1 : 0;
    });
    return list;
  }

  function getHolidaysInRange(startIso, endIso, extraHolidays) {
    var start = parseIsoDate(startIso);
    var end = parseIsoDate(endIso);
    if (start == null || end == null || start > end) return [];

    var startYear = new Date(start).getUTCFullYear();
    var endYear = new Date(end).getUTCFullYear();
    var startNorm = toIsoDate(start);
    var endNorm = toIsoDate(end);
    var result = [];

    for (var y = startYear; y <= endYear; y++) {
      var yearly = getHolidaysForYear(y, extraHolidays);
      for (var i = 0; i < yearly.length; i++) {
        if (yearly[i].date >= startNorm && yearly[i].date <= endNorm) {
          result.push(yearly[i]);
        }
      }
    }
    return result;
  }

  function buildHolidayMap(startIso, endIso, holidays) {
    var map = {};
    var source = holidays == null ? getHolidaysInRange(startIso, endIso) : holidays;
    for (var i = 0; i < source.length; i++) {
      var item = source[i];
      if (typeof item === "string") {
        map[item] = { date: item, name: "Festivo" };
      } else if (item && item.date) {
        map[item.date] = item;
      }
    }
    return map;
  }

  function countWorkingDays(startIso, endIso, holidays) {
    var start = parseIsoDate(startIso);
    var end = parseIsoDate(endIso);
    if (start == null || end == null) return null;
    if (start > end) return null;

    var holidayMap = buildHolidayMap(startIso, endIso, holidays);

    var days = 0;
    for (var t = start; t <= end; t += MS_PER_DAY) {
      var iso = toIsoDate(t);
      var dow = new Date(t).getUTCDay(); // 0 Sun … 6 Sat
      if (dow === 0 || dow === 6 || holidayMap[iso]) continue;
      days++;
    }
    return days;
  }

  function countCalendarMonths(startIso, endIso) {
    var start = parseIsoDate(startIso);
    var end = parseIsoDate(endIso);
    if (start == null || end == null) return null;
    if (start > end) return null;
    var startDate = new Date(start);
    var endDate = new Date(end);
    return (
      (endDate.getUTCFullYear() - startDate.getUTCFullYear()) * 12 +
      (endDate.getUTCMonth() - startDate.getUTCMonth()) +
      1
    );
  }

  function expectedHours(startIso, endIso, holidays, hoursPerDay) {
    var days = countWorkingDays(startIso, endIso, holidays);
    var months = countCalendarMonths(startIso, endIso);
    if (days == null || months == null) return null;
    var perDay = hoursPerDay == null ? HOURS_PER_DAY : hoursPerDay;
    var vacationDays = months * (VACATION_DAYS_PER_YEAR / 12);
    return (days - vacationDays) * perDay;
  }

  /** Parse "h:mm" (any number of hour digits, two-digit minutes 00–59) into decimal hours. Empty string → 0. Invalid → null. */
  function parseHmm(text) {
    var raw = String(text == null ? "" : text).trim();
    if (raw === "") return 0;
    var m = /^(\d+):([0-5]\d)$/.exec(raw);
    if (!m) return null;
    return Number(m[1]) + Number(m[2]) / 60;
  }

  function formatHmm(totalHours) {
    if (totalHours == null || !isFinite(totalHours)) return "—";
    var totalMinutes = Math.round(Math.abs(totalHours) * 60);
    var sign = totalHours < 0 && totalMinutes > 0 ? "−" : "";
    var h = Math.floor(totalMinutes / 60);
    var min = totalMinutes % 60;
    return sign + h + ":" + String(min).padStart(2, "0");
  }

  function formatDays(totalDays) {
    if (totalDays == null || !isFinite(totalDays)) return "—";
    var tenths = Math.round(Math.abs(totalDays) * 10 + 1e-12);
    var sign = totalDays < 0 && tenths > 0 ? "−" : "";
    return sign + (tenths / 10).toFixed(1);
  }

  function calculate(startIso, endIso, workedText, holidays) {
    var start = parseIsoDate(startIso);
    var end = parseIsoDate(endIso);
    var worked = parseHmm(workedText);

    if (start == null || end == null) {
      return {
        ok: false,
        error: "date",
        days: 0,
        months: 0,
        vacationHours: null,
        expected: null,
        worked: worked,
        difference: null,
        differenceDays: null,
        daily: null,
        holidaysInRange: [],
      };
    }

    if (start > end) {
      return {
        ok: false,
        error: "range",
        days: 0,
        months: 0,
        vacationHours: null,
        expected: null,
        worked: worked,
        difference: null,
        differenceDays: null,
        daily: null,
        holidaysInRange: [],
      };
    }

    var holidayMap = buildHolidayMap(startIso, endIso, holidays);
    var days = 0;
    var holidaysInRange = [];
    for (var t = start; t <= end; t += MS_PER_DAY) {
      var iso = toIsoDate(t);
      var dow = new Date(t).getUTCDay();
      if (dow === 0 || dow === 6) continue;
      if (holidayMap[iso]) {
        holidaysInRange.push(holidayMap[iso]);
        continue;
      }
      days++;
    }

    var months = countCalendarMonths(startIso, endIso);
    var vacationHours = months * (VACATION_DAYS_PER_YEAR / 12) * HOURS_PER_DAY;
    var expected = (days - months * (VACATION_DAYS_PER_YEAR / 12)) * HOURS_PER_DAY;

    if (worked == null) {
      return {
        ok: false,
        error: "hours",
        days: days,
        months: months,
        vacationHours: vacationHours,
        expected: expected,
        worked: null,
        difference: null,
        differenceDays: null,
        daily: null,
        holidaysInRange: holidaysInRange,
      };
    }

    var difference = worked - expected;
    var differenceDays = difference / HOURS_PER_DAY;
    var daily = days === 0 ? null : worked / days;
    return {
      ok: true,
      error: null,
      days: days,
      months: months,
      vacationHours: vacationHours,
      expected: expected,
      worked: worked,
      difference: difference,
      differenceDays: differenceDays,
      daily: daily,
      holidaysInRange: holidaysInRange,
    };
  }

  var api = {
    HOURS_PER_DAY: HOURS_PER_DAY,
    VACATION_DAYS_PER_YEAR: VACATION_DAYS_PER_YEAR,
    EXTRA_HOLIDAYS: EXTRA_HOLIDAYS,
    parseIsoDate: parseIsoDate,
    getHolidaysForYear: getHolidaysForYear,
    getHolidaysInRange: getHolidaysInRange,
    countWorkingDays: countWorkingDays,
    countCalendarMonths: countCalendarMonths,
    expectedHours: expectedHours,
    parseHmm: parseHmm,
    formatHmm: formatHmm,
    formatDays: formatDays,
    calculate: calculate,
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    root.Worktime = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this);
