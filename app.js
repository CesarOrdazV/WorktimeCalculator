(function () {
  "use strict";

  var form = document.getElementById("calc-form");
  var startInput = document.getElementById("start-date");
  var endInput = document.getElementById("end-date");
  var hoursInput = document.getElementById("worked-hours");
  var errorEl = document.getElementById("form-error");
  var daysEl = document.getElementById("working-days");
  var vacationEl = document.getElementById("vacation-hours");
  var expectedEl = document.getElementById("expected-hours");
  var differenceEl = document.getElementById("hours-difference");
  var dailyEl = document.getElementById("daily-hours");
  var vacationNoteEl = document.getElementById("vacation-note");
  var holidaysNoteEl = document.getElementById("holidays-note");

  var MONTH_NAMES = [
    "ene",
    "feb",
    "mar",
    "abr",
    "may",
    "jun",
    "jul",
    "ago",
    "sep",
    "oct",
    "nov",
    "dic",
  ];

  function todayIso() {
    var now = new Date();
    var y = now.getFullYear();
    var m = String(now.getMonth() + 1).padStart(2, "0");
    var d = String(now.getDate()).padStart(2, "0");
    return y + "-" + m + "-" + d;
  }

  function yearStartIso() {
    return new Date().getFullYear() + "-01-01";
  }

  function setDefaults() {
    if (!startInput.value) startInput.value = yearStartIso();
    if (!endInput.value) endInput.value = todayIso();
    if (!hoursInput.value) hoursInput.value = "0:00";
  }

  function showError(message) {
    errorEl.hidden = !message;
    errorEl.textContent = message || "";
  }

  function formatYearHolidayDates(year) {
    var list = Worktime.getHolidaysForYear(year);
    var labels = [];
    var i = 0;
    while (i < list.length) {
      var parts = list[i].date.split("-");
      var month = Number(parts[1]);
      var dayStart = Number(parts[2]);
      var dayEnd = dayStart;

      while (i + 1 < list.length) {
        var nextParts = list[i + 1].date.split("-");
        var nextMonth = Number(nextParts[1]);
        var nextDay = Number(nextParts[2]);
        if (nextMonth === month && nextDay === dayEnd + 1) {
          dayEnd = nextDay;
          i++;
        } else {
          break;
        }
      }

      var monthName = MONTH_NAMES[month - 1];
      if (dayEnd > dayStart) {
        labels.push(dayStart + "–" + dayEnd + " " + monthName);
      } else {
        labels.push(dayStart + " " + monthName);
      }
      i++;
    }
    return "Festivos " + year + ": " + labels.join(", ") + ".";
  }

  function renderHolidaysNote(startIso, endIso) {
    var startMs = Worktime.parseIsoDate(startIso);
    var endMs = Worktime.parseIsoDate(endIso);
    var currentYear = new Date().getFullYear();

    if (startMs == null || endMs == null || startMs > endMs) {
      holidaysNoteEl.textContent =
        formatYearHolidayDates(currentYear) +
        " Calculados automáticamente (LFT Art. 74 + Jueves y Viernes Santos).";
      return;
    }

    var startYear = new Date(startMs).getUTCFullYear();
    var endYear = new Date(endMs).getUTCFullYear();

    if (endYear - startYear > 2) {
      holidaysNoteEl.textContent =
        "Festivos " +
        startYear +
        "–" +
        endYear +
        " calculados automáticamente (LFT Art. 74 + Jueves y Viernes Santos).";
      return;
    }

    var segments = [];
    for (var y = startYear; y <= endYear; y++) {
      segments.push(formatYearHolidayDates(y));
    }
    holidaysNoteEl.textContent =
      segments.join(" ") + " (LFT Art. 74 + Jueves y Viernes Santos).";
  }

  function formatVacationSummary(result) {
    return (
      Worktime.formatHmm(-result.vacationHours) +
      " (" +
      Worktime.formatDays(result.vacationDays) +
      " días)"
    );
  }

  function renderVacationNote(result) {
    var annivMonthName = MONTH_NAMES[Worktime.VACATION_ANNIVERSARY_MONTH - 1];
    if (!result.vacationTiers || result.vacationTiers.length === 0) {
      vacationNoteEl.textContent =
        "Vacaciones calculadas según la Ley Federal del Trabajo (Art. 76), con incremento cada 1 " +
        annivMonthName +
        ".";
      return;
    }

    var parts = [];
    for (var i = 0; i < result.vacationTiers.length; i++) {
      var tier = result.vacationTiers[i];
      var monthLabel = tier.months === 1 ? "1 mes" : tier.months + " meses";
      parts.push(monthLabel + " a " + tier.daysPerYear + " días/año");
    }
    vacationNoteEl.textContent =
      "Vacaciones (LFT Art. 76, aniversario 1 " +
      annivMonthName +
      "): " +
      parts.join(" + ") +
      ".";
  }

  function formatDifferenceSummary(result) {
    return (
      Worktime.formatHmm(result.difference) +
      " (" +
      Worktime.formatDays(result.differenceDays) +
      " días)"
    );
  }

  function render() {
    var result = Worktime.calculate(
      startInput.value,
      endInput.value,
      hoursInput.value
    );

    renderVacationNote(result);
    renderHolidaysNote(startInput.value, endInput.value);

    if (!result.ok && result.error === "date") {
      showError("Selecciona una fecha inicial y una fecha final válidas.");
      daysEl.textContent = "—";
      vacationEl.textContent = "—";
      expectedEl.textContent = "—";
      differenceEl.textContent = "—";
      differenceEl.classList.remove("is-behind");
      dailyEl.textContent = "—";
      return;
    }

    if (!result.ok && result.error === "range") {
      showError("La fecha inicial no puede ser posterior a la final.");
      daysEl.textContent = "—";
      vacationEl.textContent = "—";
      expectedEl.textContent = "—";
      differenceEl.textContent = "—";
      differenceEl.classList.remove("is-behind");
      dailyEl.textContent = "—";
      return;
    }

    if (!result.ok && result.error === "hours") {
      showError("Usa el formato h:mm con dos dígitos en minutos, por ejemplo 160:30.");
      daysEl.textContent = result.days != null ? String(result.days) : "—";
      vacationEl.textContent = formatVacationSummary(result);
      expectedEl.textContent = Worktime.formatHmm(result.expected);
      differenceEl.textContent = "—";
      differenceEl.classList.remove("is-behind");
      dailyEl.textContent = "—";
      return;
    }

    showError("");
    daysEl.textContent = String(result.days);
    vacationEl.textContent = formatVacationSummary(result);
    expectedEl.textContent = Worktime.formatHmm(result.expected);
    differenceEl.textContent = formatDifferenceSummary(result);
    differenceEl.classList.toggle("is-behind", result.difference < 0);
    dailyEl.textContent = result.daily == null ? "—" : Worktime.formatHmm(result.daily);
  }

  setDefaults();
  render();

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    render();
  });

  startInput.addEventListener("change", render);
  endInput.addEventListener("change", render);
  hoursInput.addEventListener("input", render);
  hoursInput.addEventListener("change", render);
})();
