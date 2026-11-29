import { getInitialData, getSlotsByDate, shouldFailForDate } from "./database.js";

export function mockServerPlugin() {
  return {
    name: "mock-server-plugin",
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url || !req.url.startsWith("/api/")) {
          return next();
        }

        const requestUrl = new URL(req.url, "http://localhost");

        if (req.method !== "GET") {
          await delay(200);
          return sendJson(res, 405, { message: "Метод не поддерживается" });
        }

        if (requestUrl.pathname === "/api/initial-data") {
          await delay(900);

          if (requestUrl.searchParams.get("forceError") === "1") {
            return sendJson(res, 500, {
              message: "Не удалось загрузить стартовые данные.",
            });
          }

          return sendJson(res, 200, getInitialData());
        }

        if (requestUrl.pathname === "/api/slots") {
          await delay(900);

          const date = requestUrl.searchParams.get("date");
          if (!date) {
            return sendJson(res, 400, { message: "Параметр date обязателен." });
          }

          if (
            requestUrl.searchParams.get("forceError") === "1" ||
            shouldFailForDate(date)
          ) {
            return sendJson(res, 500, {
              message: "Сервер временно недоступен. Выберите другой день.",
            });
          }

          try {
            return sendJson(res, 200, getSlotsByDate(date));
          } catch (error) {
            return sendJson(res, 400, {
              message: error instanceof Error ? error.message : "Неверный запрос",
            });
          }
        }

        return sendJson(res, 404, { message: "Маршрут не найден" });
      });
    },
  };
}

function sendJson(res, statusCode, data) {
  res.statusCode = statusCode;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(data));
}

function delay(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

