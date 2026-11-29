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
];

export function getInitialData() {
  return {
    today: formatDate(new Date()),
  };
}

export function getSlotsByDate(dateKey) {
  const date = parseDateKey(dateKey);

  if (!date) {
    throw new Error("Неверный формат даты. Ожидается YYYY-MM-DD.");
  }

  const seed = date.getDate() + date.getMonth() + date.getFullYear();
  const busyPattern = BUSY_PATTERNS[seed % BUSY_PATTERNS.length];

  return {
    date: dateKey,
    slots: ALL_TIME_SLOTS.map((time) => ({
      time,
      busy: busyPattern.includes(time),
    })),
  };
}

export function shouldFailForDate(dateKey) {
  const date = parseDateKey(dateKey);

  if (!date) {
    return false;
  }

  return date.getDate() === 13;
}

function parseDateKey(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null;
  }

  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return date;
}

function formatDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

