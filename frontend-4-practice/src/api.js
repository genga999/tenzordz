export async function fetchInitialData() {
  return requestJson("/api/initial-data");
}

export async function fetchSlots(dateKey) {
  const url = `/api/slots?date=${encodeURIComponent(dateKey)}`;
  return requestJson(url);
}

async function requestJson(url) {
  const response = await fetch(url);

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const message = payload?.message || `Ошибка запроса (${response.status})`;
    throw new Error(message);
  }

  return payload;
}

