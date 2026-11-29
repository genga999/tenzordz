import { useMemo, useState, useEffect } from "react";

const ALL_TIME_SLOTS = [
  "10:00",
  "11:00",
  "12:00",
  "13:00",
  "14:00",
  "15:00",
  "16:00",
  "17:00",
];

const BUSY_PATTERNS = [
  ["11:00", "13:00"],
  ["10:00", "12:00", "16:00"],
  ["14:00"],
  ["15:00", "17:00"],
];

const MONTH_FORMATTER = new Intl.DateTimeFormat("ru-RU", {
  month: "long",
  year: "numeric",
});

const FULL_DATE_FORMATTER = new Intl.DateTimeFormat("ru-RU", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});

export default function App() {
  const today = useMemo(() => startOfDay(new Date()), []);

  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [selectedDate, setSelectedDate] = useState(today);
  const [selectedTime, setSelectedTime] = useState(null);

  useEffect(() => {
    const firstAvailableDate = findFirstSelectableDateInMonth(viewYear, viewMonth, today);

    if (!firstAvailableDate) {
      setSelectedDate(null);
      setSelectedTime(null);
      return;
    }

    const canKeepCurrent =
      selectedDate &&
      selectedDate.getFullYear() === viewYear &&
      selectedDate.getMonth() === viewMonth &&
      !isPastDate(selectedDate, today);

    if (!canKeepCurrent) {
      setSelectedDate(firstAvailableDate);
      setSelectedTime(null);
    }
  }, [viewYear, viewMonth, selectedDate, today]);

  const monthTitle = capitalize(MONTH_FORMATTER.format(new Date(viewYear, viewMonth, 1)));

  const leadingEmptyCells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1);
    return (firstDay.getDay() + 6) % 7;
  }, [viewYear, viewMonth]);

  const days = useMemo(() => {
    const count = daysInMonth(viewYear, viewMonth);

    return Array.from({ length: count }, (_, index) => {
      const dayNumber = index + 1;
      const date = new Date(viewYear, viewMonth, dayNumber);

      return {
        dayNumber,
        date,
        disabled: isPastDate(date, today),
        selected: selectedDate ? isSameDay(selectedDate, date) : false,
      };
    });
  }, [viewYear, viewMonth, selectedDate, today]);

  const slots = useMemo(() => {
    if (!selectedDate) {
      return [];
    }

    return ALL_TIME_SLOTS.map((slot) => {
      const busy = isTimeBusy(selectedDate, slot);
      return {
        value: slot,
        busy,
        selected: selectedTime === slot,
      };
    });
  }, [selectedDate, selectedTime]);

  const bookingNote = useMemo(() => {
    if (!selectedDate || !selectedTime) {
      return "Выберите удобную дату и время визита";
    }

    const formattedDate = capitalize(FULL_DATE_FORMATTER.format(selectedDate));
    return `Выбрано: ${formattedDate}, ${selectedTime}`;
  }, [selectedDate, selectedTime]);

  function handleMonthChange(delta) {
    const nextDate = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(nextDate.getFullYear());
    setViewMonth(nextDate.getMonth());
  }

  function handleDaySelect(date) {
    setSelectedDate(date);
    setSelectedTime(null);
  }

  function handleTimeSelect(time) {
    setSelectedTime(time);
  }

  return (
    <div className="page">
      <header className="site-header">
        <a className="logo" href="#" aria-label="На главную">
          BORODADA
        </a>

        <nav aria-label="Основная навигация">
          <ul className="nav-links">
            <li><a href="#" className="nav-link">Услуги</a></li>
            <li><a href="#" className="nav-link">Фото</a></li>
            <li><a href="#" className="nav-link">Мастера</a></li>
            <li><a href="#" className="nav-link">Отзывы</a></li>
            <li><a href="#" className="nav-link">Контакты</a></li>
          </ul>
        </nav>
      </header>

      <div className="steps" aria-label="Этапы записи">
        <ol className="steps-list">
          <li className="step"><span className="step-dot">1</span><span className="step-line"></span></li>
          <li className="step"><span className="step-dot">2</span><span className="step-line"></span></li>
          <li className="step"><span className="step-dot">3</span><span className="step-line"></span></li>
          <li className="step step--done"><span className="step-dot">4</span><span className="step-line"></span></li>
          <li className="step step--done"><span className="step-dot">5</span></li>
        </ol>
      </div>

      <main className="main-content">
        <section className="booking">
          <div className="booking-header">
            <button className="btn btn-back" type="button">← К выбору услуг</button>
            <h1 className="title">На какую дату планируем?</h1>
          </div>

          <div className="booking-grid">
            <article className="card calendar-card" aria-label="Календарь">
              <div className="card-top">
                <h2 className="card-title">{monthTitle}</h2>
                <div className="month-controls">
                  <button
                    className="icon-btn"
                    type="button"
                    aria-label="Предыдущий месяц"
                    onClick={() => handleMonthChange(-1)}
                  >
                    ‹
                  </button>
                  <button
                    className="icon-btn"
                    type="button"
                    aria-label="Следующий месяц"
                    onClick={() => handleMonthChange(1)}
                  >
                    ›
                  </button>
                </div>
              </div>

              <div className="weekdays" aria-hidden="true">
                <span>Пн</span><span>Вт</span><span>Ср</span><span>Чт</span><span>Пт</span><span>Сб</span><span>Вс</span>
              </div>

              <div className="days-grid">
                {Array.from({ length: leadingEmptyCells }, (_, index) => (
                  <span key={`empty-${index}`} className="day-placeholder" aria-hidden="true" />
                ))}

                {days.map((day) => (
                  <button
                    key={day.dayNumber}
                    className={[
                      "day",
                      day.disabled ? "day--disabled" : "",
                      day.selected ? "day--selected" : "",
                    ]
                      .filter(Boolean)
                      .join(" ")}
                    type="button"
                    disabled={day.disabled}
                    onClick={() => handleDaySelect(day.date)}
                  >
                    {day.dayNumber}
                  </button>
                ))}
              </div>
            </article>

            <article className="card time-card" aria-label="Доступное время">
              <h2 className="card-title">Доступное время</h2>
              <div className="time-grid">
                {selectedDate ? (
                  slots.map((slot) => (
                    <button
                      key={slot.value}
                      className={[
                        "time-slot",
                        slot.busy ? "time-slot--busy" : "",
                        slot.selected ? "time-slot--selected" : "",
                      ]
                        .filter(Boolean)
                        .join(" ")}
                      type="button"
                      disabled={slot.busy}
                      onClick={() => handleTimeSelect(slot.value)}
                    >
                      {slot.value}
                    </button>
                  ))
                ) : (
                  <p className="booking-note">В этом месяце нет доступных дат.</p>
                )}
              </div>
            </article>
          </div>

          <div className="booking-footer">
            <p className="booking-note">{bookingNote}</p>
            <button className="btn btn-primary" type="button">Ввести данные</button>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="footer-cols">
          <section className="footer-col">
            <a className="logo" href="#" aria-label="На главную">BORODADA</a>
            <p className="muted">Дружелюбное описание услуг</p>
          </section>

          <section className="footer-col">
            <h3 className="footer-title">КОНТАКТЫ</h3>
            <p className="contact-item"><span className="contact-icon">•</span>ул. Садовая, 15, Москва</p>
            <p className="contact-item contact-phone"><span className="contact-icon">•</span>+7 (495) 123-45-67</p>
          </section>

          <section className="footer-col">
            <h3 className="footer-title">РЕЖИМ РАБОТЫ</h3>
            <p>Пн–Пт: 9:00 – 21:00</p>
            <p>Сб–Вс: 10:00 – 19:00</p>
          </section>
        </div>

        <div className="footer-bottom">
          <small>© 2026. Все права защищены.</small>
          <a href="#" className="privacy-link">Политика конфиденциальности</a>
        </div>
      </footer>
    </div>
  );
}

function isTimeBusy(date, slot) {
  const busySet = getBusyTimesSet(date);
  return busySet.has(slot);
}

function getBusyTimesSet(date) {
  const seed = date.getDate() + date.getMonth() + date.getFullYear();
  const pattern = BUSY_PATTERNS[seed % BUSY_PATTERNS.length];
  return new Set(pattern);
}

function findFirstSelectableDateInMonth(year, month, today) {
  const count = daysInMonth(year, month);

  for (let day = 1; day <= count; day += 1) {
    const date = new Date(year, month, day);
    if (!isPastDate(date, today)) {
      return date;
    }
  }

  return null;
}

function isPastDate(date, today) {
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

