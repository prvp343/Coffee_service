const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env") });

if (!process.env.ADMIN_PASSWORD?.trim()) {
  console.error("Для запуску сервера задайте ADMIN_PASSWORD");
  process.exit(1);
}

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const productsRouter = require("./routes/products");
const ordersRouter = require("./routes/orders");
const adminRouter = require("./routes/admin");

const app = express();
const port = process.env.PORT || 5000;
const frontendFolder = path.join(__dirname, "..", "frontend", "dist");

app.use(cors());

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

app.use(express.static(frontendFolder));
app.get(/.*/, (request, response) => {
  response.sendFile(path.join(frontendFolder, "index.html"));
});

app.use((error, request, response, next) => {
  if (response.headersSent) return next(new Error("Помилка відповіді"));

  const status = error.status >= 400 && error.status < 500 ? error.status : 500;
  const message = status === 500 ? "Помилка сервера" : "Некоректний запит";
  response.status(status).json({ message });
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
