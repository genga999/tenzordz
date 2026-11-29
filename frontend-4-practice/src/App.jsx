import { useMemo, useState, useEffect, useRef, useCallback } from "react";
import { fetchInitialData, fetchSlots } from "./api";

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
  const fallbackToday = useMemo(() => startOfDay(new Date()), []);
  const slotsRequestIdRef = useRef(0);

  const [today, setToday] = useState(fallbackToday);
  const [viewYear, setViewYear] = useState(fallbackToday.getFullYear());
  const [viewMonth, setViewMonth] = useState(fallbackToday.getMonth());

  const [selectedDate, setSelectedDate] = useState(null);
  const [selectedTime, setSelectedTime] = useState(null);
  const [slots, setSlots] = useState([]);

  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [initialError, setInitialError] = useState("");

  const [isSlotsLoading, setIsSlotsLoading] = useState(false);
  const [slotsError, setSlotsError] = useState("");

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

  const bookingNote = useMemo(() => {
    if (!selectedDate || !selectedTime) {
      return "Выберите удобную дату и время визита";
    }

    const formattedDate = capitalize(FULL_DATE_FORMATTER.format(selectedDate));
    return `Выбрано: ${formattedDate}, ${selectedTime}`;
  }, [selectedDate, selectedTime]);

  const loadSlotsForDate = useCallback(async (date, previousTime = null) => {
    const requestId = slotsRequestIdRef.current + 1;
    slotsRequestIdRef.current = requestId;

    setIsSlotsLoading(true);
    setSlotsError("");
    setSelectedTime(null);

    try {
      const data = await fetchSlots(toDateKey(date));

      if (requestId !== slotsRequestIdRef.current) {
        return;
      }

      setSlots(data.slots);

      const timeToKeep = previousTime && isFreeSlot(data.slots, previousTime) ? previousTime : null;
      const firstFreeTime = findFirstFreeTime(data.slots);
      setSelectedTime(timeToKeep || firstFreeTime);
    } catch (error) {
      if (requestId !== slotsRequestIdRef.current) {
        return;
      }

      setSlots([]);
      setSelectedTime(null);
      setSlotsError(
        error instanceof Error ? error.message : "Не удалось загрузить слоты. Попробуйте снова."
      );
    } finally {
      if (requestId === slotsRequestIdRef.current) {
        setIsSlotsLoading(false);
      }
    }
  }, []);

  const loadInitialData = useCallback(async () => {
    setIsInitialLoading(true);
    setInitialError("");

    try {
      const data = await fetchInitialData();
      const serverToday = parseDateKey(data.today) || fallbackToday;

      setToday(serverToday);
      setViewYear(serverToday.getFullYear());
      setViewMonth(serverToday.getMonth());

      const firstAvailableDate = findFirstSelectableDateInMonth(
        serverToday.getFullYear(),
        serverToday.getMonth(),
        serverToday
      );

      setSelectedDate(firstAvailableDate);
      setSelectedTime(null);

      if (firstAvailableDate) {
        await loadSlotsForDate(firstAvailableDate);
      } else {
        setSlots([]);
      }
    } catch (error) {
      setInitialError(
        error instanceof Error
          ? error.message
          : "Не удалось загрузить данные. Попробуйте обновить страницу."
      );
    } finally {
      setIsInitialLoading(false);
    }
  }, [fallbackToday, loadSlotsForDate]);

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  function handleMonthChange(delta) {
    const nextDate = new Date(viewYear, viewMonth + delta, 1);
    const nextYear = nextDate.getFullYear();
    const nextMonth = nextDate.getMonth();

    setViewYear(nextYear);
    setViewMonth(nextMonth);

    const firstAvailableDate = findFirstSelectableDateInMonth(nextYear, nextMonth, today);
    setSelectedDate(firstAvailableDate);

    if (firstAvailableDate) {
      loadSlotsForDate(firstAvailableDate);
      return;
    }

    setSlots([]);
    setSlotsError("");
    setSelectedTime(null);
    setIsSlotsLoading(false);
  }

  function handleDaySelect(date) {
    setSelectedDate(date);
    loadSlotsForDate(date);
  }

  function handleTimeSelect(time) {
    setSelectedTime(time);
  }

  function retrySlotsLoading() {
    if (!selectedDate) {
      return;
    }

    loadSlotsForDate(selectedDate, selectedTime);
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

          {isInitialLoading ? (
            <p className="status-box">Загрузка...</p>
          ) : initialError ? (
            <div className="status-box">
              <p className="booking-note">Ошибка: {initialError}</p>
              <button className="btn btn-primary" type="button" onClick={loadInitialData}>
                Повторить
              </button>
            </div>
          ) : (
            <>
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
                    {isSlotsLoading ? (
                      <p className="booking-note">Загрузка слотов...</p>
                    ) : slotsError ? (
                      <div className="time-status">
                        <p className="booking-note">Ошибка: {slotsError}</p>
                        <button className="btn btn-back" type="button" onClick={retrySlotsLoading}>
                          Повторить
                        </button>
                      </div>
                    ) : selectedDate ? (
                      slots.map((slot) => (
                        <button
                          key={slot.time}
                          className={[
                            "time-slot",
                            slot.busy ? "time-slot--busy" : "",
                            selectedTime === slot.time ? "time-slot--selected" : "",
                          ]
                            .filter(Boolean)
                            .join(" ")}
                          type="button"
                          disabled={slot.busy}
                          onClick={() => handleTimeSelect(slot.time)}
                        >
                          {slot.time}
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
            </>
          )}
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
            <p>Пн-Пт: 9:00 - 21:00</p>
            <p>Сб-Вс: 10:00 - 19:00</p>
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

function findFirstFreeTime(slots) {
  const firstFreeSlot = slots.find((slot) => !slot.busy);
  return firstFreeSlot ? firstFreeSlot.time : null;
}

function isFreeSlot(slots, time) {
  return slots.some((slot) => slot.time === time && !slot.busy);
}

function parseDateKey(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null;
  }

  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? null : date;
}

function toDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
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
