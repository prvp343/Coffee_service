const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env") });

if (!process.env.ADMIN_PASSWORD?.trim()) {
  console.error("Для запуску сервера задайте ADMIN_PASSWORD");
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
  "img-src 'self' https: http:",
  "object-src 'none'",
  "base-uri 'none'",
  "frame-ancestors 'none'",
  "form-action 'self'",
].join("; ");

app.disable("x-powered-by");

app.use((request, response, next) => {
  response.set({
    "Content-Security-Policy": contentSecurityPolicy,
    "X-Frame-Options": "DENY",
    "X-Content-Type-Options": "nosniff",
  });
  next();
});

app.use("/api", (request, response, next) => {
  const startTime = Date.now();

  response.on("finish", () => {
    const duration = Date.now() - startTime;
    const route = typeof request.route?.path === "string" ? request.route.path : "";
    const endpoint = request.baseUrl ? request.baseUrl + route : "/api";
    console.log(`${request.method} ${endpoint} -> ${response.statusCode} (${duration} мс)`);
  });

  next();
});

app.use(express.json());
app.use("/api/admin", adminRouter);
app.use("/api/products", productsRouter);
app.use("/api/orders", ordersRouter);

app.get("/api", (request, response) => {
  response.json({ message: "API працює" });
});

app.use("/api", (request, response) => {
  response.status(404).json({ message: "Маршрут API не знайдено" });
});

app.use(express.static(frontendFolder));
app.get(/.*/, (request, response) => {
  response.sendFile(path.join(frontendFolder, "index.html"));
});

app.use((error, request, response, next) => {
  if (response.headersSent) return next(new Error("Помилка відповіді"));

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
  response.status(code).json({ message: messages[code] });
});

async function startServer() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("MongoDB підключено");

    app.listen(port, () => {
      console.log(`Сервер працює: http://localhost:${port}`);
    });
  } catch {
    console.error("Помилка підключення до MongoDB");
  }
}

startServer();
