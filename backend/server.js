const path = require("path");
const { once } = require("node:events");
require("dotenv").config({ path: path.join(__dirname, ".env"), quiet: true });

if (!process.env.ADMIN_PASSWORD?.trim()) {
  logError("Для запуску сервера задайте ADMIN_PASSWORD");
  process.exit(1);
}

const express = require("express");
const mongoose = require("mongoose");
const productsRouter = require("./routes/products");
const ordersRouter = require("./routes/orders");
const adminRouter = require("./routes/admin");

const app = express();
const port = process.env.PORT || 5000;
const frontendFolder = path.join(__dirname, "..", "frontend", "dist");

const contentSecurityPolicy = [
  "default-src 'self'",
  "style-src 'self' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' https: http:",
  "object-src 'none'",
  "base-uri 'none'",
  "frame-ancestors 'none'",
  "form-action 'self'",
].join("; ");

// Зберігаємо лише місця викликів у коді застосунку.
function safeStack(stack) {
  const frames = [];
  for (const line of String(stack || "").split("\n").slice(1)) {
    if (!line.startsWith("    at ")) continue;
    const location = line.split(__dirname + path.sep)[1]?.replaceAll("\\", "/");
    const match = location?.match(/^((?:server|(?:routes|models|auth)\/\w+)\.js:\d+:\d+)\)?$/);
    if (match) frames.push("at " + match[1]);
  }
  return frames.join("\n");
}

function logError(message, error) {
  const stack = safeStack(error?.stack) || safeStack(new Error().stack);
  console.error(JSON.stringify({ level: "ERROR", timestamp: new Date().toISOString(), message, stack }));
}

app.disable("x-powered-by");

app.use((request, response, next) => {
  const startTime = performance.now();
  response.set({
    "Content-Security-Policy": contentSecurityPolicy,
    "X-Frame-Options": "DENY",
    "X-Content-Type-Options": "nosniff",
  });

  response.on("finish", () => {
    const route = request.route?.path;
    const prefix = response.locals.routePrefix || "";
    let endpoint = request.path.startsWith("/api") ? "/api/*" : "/*";

    if (typeof route === "string") endpoint = prefix + (route === "/" ? "" : route);
    else if (request.path === "/" || request.path === "/admin") endpoint = request.path;

    console.log(JSON.stringify({
      level: "INFO",
      timestamp: new Date().toISOString(),
      method: request.method,
      route: endpoint,
      ip: request.ip,
      status: response.statusCode,
      durationMs: Number((performance.now() - startTime).toFixed(2)),
    }));
  });

  next();
});

function rememberRoute(request, response, next) {
  response.locals.routePrefix = request.baseUrl;
  next();
}

app.use(express.json());
app.use("/api/admin", rememberRoute, adminRouter);
app.use("/api/products", rememberRoute, productsRouter);
app.use("/api/orders", rememberRoute, ordersRouter);

app.get("/api", (request, response) => {
  response.json({ message: "API працює" });
});

app.get("/api/health", async (request, response) => {
  response.set("Cache-Control", "no-store");

  try {
    const signal = AbortSignal.timeout(2000);
    const result = await mongoose.connection.db.command({ ping: 1 }, { signal });

    if (result.ok !== 1) throw new Error();
    response.json({ status: "ok" });
  } catch (error) {
    logError("MongoDB недоступна", error);
    response.status(503).json({ status: "unavailable" });
  }
});

app.use("/api", (request, response) => {
  response.status(404).json({ message: "Маршрут API не знайдено" });
});

app.use(express.static(frontendFolder));
app.get(/.*/, (request, response) => {
  response.sendFile(path.join(frontendFolder, "index.html"));
});

app.use((error, request, response, next) => {
  if (response.headersSent) {
    logError("Помилка відповіді", error);
    response.destroy();
    return next();
  }

  if (error.type === "entity.parse.failed") {
    return response.status(400).json({ message: "Некоректний формат JSON" });
  }

  const messages = {
    400: "Некоректний запит",
    401: "Потрібна авторизація",
    403: "Доступ заборонено",
    404: "Ресурс не знайдено",
    413: "Завеликий розмір запиту",
    415: "Непідтримуваний формат даних",
    429: "Забагато запитів",
    500: "Помилка сервера",
  };

  const status = error.status ?? error.statusCode;
  const code = Number.isInteger(status) && Object.hasOwn(messages, status) ? status : 500;
  if (code === 500) logError(messages[code], error);
  response.status(code).json({ message: messages[code] });
});

async function startServer() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    await once(app.listen(port), "listening");
    const timestamp = new Date().toISOString();
    console.log(JSON.stringify({ level: "INFO", timestamp, message: "Сервер працює" }));
  } catch (error) {
    const message = mongoose.connection.readyState === 1
      ? "Не вдалося запустити сервер"
      : "Помилка підключення до MongoDB";
    logError(message, error);
    process.exit(1);
  }
}

startServer();
