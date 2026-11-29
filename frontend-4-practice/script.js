(function () {
  var monthTitleEl = document.getElementById("month-title");
  var prevMonthBtn = document.getElementById("prev-month");
  var nextMonthBtn = document.getElementById("next-month");
  var daysGridEl = document.getElementById("days-grid");
  var timeGridEl = document.getElementById("time-grid");
  var bookingNoteEl = document.getElementById("booking-note");

  if (
    !monthTitleEl ||
    !prevMonthBtn ||
    !nextMonthBtn ||
    !daysGridEl ||
    !timeGridEl ||
    !bookingNoteEl
  ) {
    return;
  }

  var ALL_TIME_SLOTS = [
    "10:00",
    "11:00",
    "12:00",
    "13:00",
    "14:00",
    "15:00",
    "16:00",
    "17:00",
  ];

  var BUSY_PATTERNS = [
    ["11:00", "13:00"],
    ["10:00", "12:00", "16:00"],
    ["14:00"],
    ["15:00", "17:00"],
  ];

  var MONTH_FORMATTER = new Intl.DateTimeFormat("ru-RU", {
    month: "long",
    year: "numeric",
  });

  var FULL_DATE_FORMATTER = new Intl.DateTimeFormat("ru-RU", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  var today = startOfDay(new Date());

  var state = {
    viewYear: today.getFullYear(),
    viewMonth: today.getMonth(),
    selectedDate: null,
    selectedTime: null,
  };

  prevMonthBtn.addEventListener("click", function () {
    changeMonth(-1);
  });

  nextMonthBtn.addEventListener("click", function () {
    changeMonth(1);
  });

  init();

  function init() {
    ensureSelectionForCurrentMonth();
    render();
  }

  function render() {
    renderMonthTitle();
    renderCalendar();
    renderTimeSlots();
    renderBookingNote();
  }

  function changeMonth(delta) {
    var nextDate = new Date(state.viewYear, state.viewMonth + delta, 1);
    state.viewYear = nextDate.getFullYear();
    state.viewMonth = nextDate.getMonth();

    ensureSelectionForCurrentMonth();
    render();
  }

  function ensureSelectionForCurrentMonth() {
    var firstAvailableDate = findFirstSelectableDateInMonth(
      state.viewYear,
      state.viewMonth
    );

    if (!firstAvailableDate) {
      state.selectedDate = null;
      state.selectedTime = null;
      return;
    }

    var canKeepCurrent =
      state.selectedDate &&
      state.selectedDate.getFullYear() === state.viewYear &&
      state.selectedDate.getMonth() === state.viewMonth &&
      !isPastDate(state.selectedDate);

    state.selectedDate = canKeepCurrent ? state.selectedDate : firstAvailableDate;

    var firstFreeTime = getFirstFreeTime(state.selectedDate);
    if (!firstFreeTime) {
      state.selectedTime = null;
      return;
    }

    if (!state.selectedTime || isTimeBusy(state.selectedDate, state.selectedTime)) {
      state.selectedTime = firstFreeTime;
    }
  }

  function renderMonthTitle() {
    var formatted = MONTH_FORMATTER.format(
      new Date(state.viewYear, state.viewMonth, 1)
    );
    monthTitleEl.textContent = capitalize(formatted);
  }

  function renderCalendar() {
    daysGridEl.innerHTML = "";

    var firstDay = new Date(state.viewYear, state.viewMonth, 1);
    var leadingEmpty = (firstDay.getDay() + 6) % 7;

    for (var i = 0; i < leadingEmpty; i += 1) {
      var emptyCell = document.createElement("span");
      emptyCell.className = "day-placeholder";
      emptyCell.setAttribute("aria-hidden", "true");
      daysGridEl.appendChild(emptyCell);
    }

    var daysCount = daysInMonth(state.viewYear, state.viewMonth);

    for (var dayNumber = 1; dayNumber <= daysCount; dayNumber += 1) {
      var date = new Date(state.viewYear, state.viewMonth, dayNumber);
      var dayBtn = document.createElement("button");
      dayBtn.type = "button";
      dayBtn.className = "day";
      dayBtn.textContent = String(dayNumber);

      var isDisabled = isPastDate(date);
      if (isDisabled) {
        dayBtn.classList.add("day--disabled");
        dayBtn.disabled = true;
      }

      if (state.selectedDate && isSameDay(state.selectedDate, date)) {
        dayBtn.classList.add("day--selected");
      }

      if (!isDisabled) {
        dayBtn.addEventListener("click", onDaySelect.bind(null, date));
      }

      daysGridEl.appendChild(dayBtn);
    }
  }

  function onDaySelect(date) {
    state.selectedDate = date;
    state.selectedTime = getFirstFreeTime(date);
    render();
  }

  function renderTimeSlots() {
    timeGridEl.innerHTML = "";

    if (!state.selectedDate) {
      var empty = document.createElement("p");
      empty.className = "booking-note";
      empty.textContent = "В этом месяце нет доступных дат.";
      timeGridEl.appendChild(empty);
      return;
    }

    for (var i = 0; i < ALL_TIME_SLOTS.length; i += 1) {
      var slot = ALL_TIME_SLOTS[i];
      var slotBtn = document.createElement("button");
      slotBtn.type = "button";
      slotBtn.className = "time-slot";
      slotBtn.textContent = slot;

      if (isTimeBusy(state.selectedDate, slot)) {
        slotBtn.classList.add("time-slot--busy");
        slotBtn.disabled = true;
      } else {
        slotBtn.addEventListener("click", onTimeSelect.bind(null, slot));
      }

      if (state.selectedTime === slot) {
        slotBtn.classList.add("time-slot--selected");
      }

      timeGridEl.appendChild(slotBtn);
    }
  }

  function onTimeSelect(slot) {
    state.selectedTime = slot;
    renderTimeSlots();
    renderBookingNote();
  }

  function renderBookingNote() {
    if (!state.selectedDate || !state.selectedTime) {
      bookingNoteEl.textContent = "Выберите удобную дату и время визита";
      return;
    }

    var formattedDate = FULL_DATE_FORMATTER.format(state.selectedDate);
    bookingNoteEl.textContent =
      "Выбрано: " + capitalize(formattedDate) + ", " + state.selectedTime;
  }

  function getFirstFreeTime(date) {
    for (var i = 0; i < ALL_TIME_SLOTS.length; i += 1) {
      if (!isTimeBusy(date, ALL_TIME_SLOTS[i])) {
        return ALL_TIME_SLOTS[i];
      }
    }

    return null;
  }

  function isTimeBusy(date, slot) {
    var busySet = getBusyTimesSet(date);
    return busySet.has(slot);
  }

  function getBusyTimesSet(date) {
    var seed = date.getDate() + date.getMonth() + date.getFullYear();
    var pattern = BUSY_PATTERNS[seed % BUSY_PATTERNS.length];
    return new Set(pattern);
  }

  function findFirstSelectableDateInMonth(year, month) {
    var count = daysInMonth(year, month);

    for (var day = 1; day <= count; day += 1) {
      var date = new Date(year, month, day);
      if (!isPastDate(date)) {
        return date;
      }
    }

    return null;
  }

  function isPastDate(date) {
    return startOfDay(date).getTime() < today.getTime();
  }

  function isSameDay(a, b) {
    return (
      a.getFullYear() === b.getFullYear() &&
      a.getMonth() === b.getMonth() &&
      a.getDate() === b.getDate()
    );
  }

  function daysInMonth(year, month) {
    return new Date(year, month + 1, 0).getDate();
  }

  function startOfDay(date) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
  }

  function capitalize(value) {
    if (!value) {
      return value;
    }

    return value.charAt(0).toUpperCase() + value.slice(1);
  }
})();

