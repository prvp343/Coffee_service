const express = require("express");
const mongoose = require("mongoose");
const Product = require("../models/Product");
const Order = require("../models/Order");
const { adminAuth } = require("../auth/adminAuth");

const router = express.Router();

// Попередні версії клієнта передають ціни, але сервер обчислює їх сам.
const orderFields = ["customerName", "pickupTime", "items", "totalPrice"];
const itemFields = ["product", "quantity", "price"];
const orderStatuses = Order.schema.path("status").enumValues;

function hasOnlyFields(value, fields) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  return Object.keys(value).every((key) => fields.includes(key));
}

function isPickupTime(value) {
  if (typeof value !== "string") return false;

  const format = /^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d{1,3})?)?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/;
  if (!format.test(value)) return false;

  const timestamp = Date.parse(value);
  if (!Number.isFinite(timestamp) || timestamp <= Date.now()) return false;

  // Date.parse може перенести неіснуючу дату на наступний місяць.
  const day = value.slice(0, 10);
  return new Date(day).toISOString().slice(0, 10) === day;
}

router.post("/", async (request, response) => {
  try {
    if (!hasOnlyFields(request.body, orderFields)) {
      return response.status(400).json({ message: "Некоректні поля замовлення" });
    }

    const { customerName, pickupTime, items } = request.body;

    if (typeof customerName !== "string") {
      return response.status(400).json({ message: "Вкажіть ім’я клієнта" });
    }

    if (!isPickupTime(pickupTime)) {
      return response.status(400).json({ message: "Вкажіть коректний майбутній час отримання" });
    }

    if (!Array.isArray(items) || items.length === 0) {
      return response.status(400).json({
        message: "Кошик не може бути порожнім"
      });
    }

    for (const item of items) {
      if (!hasOnlyFields(item, itemFields)) {
        return response.status(400).json({ message: "Некоректні поля позиції кошика" });
      }

      if (
        typeof item.product !== "string" ||
        !mongoose.isObjectIdOrHexString(item.product)
      ) {
        return response.status(400).json({
          message: "Некоректний ідентифікатор товару"
        });
      }

      if (!Number.isSafeInteger(item.quantity) || item.quantity < 1) {
        return response.status(400).json({
          message: "Кількість має бути додатним цілим числом"
        });
      }
    }

    const ids = items.map((item) => item.product);

    const products = await Product.find({ _id: { $in: ids } })
      .select("price")
      .lean();

    const byId = new Map(
      products.map((product) => [product._id.toString(), product])
    );

    // Розрахунок вартості в копійках для уникнення похибок округлення.
    const orderItems = [];
    let totalKopiyky = 0;

    for (const item of items) {
      const product = byId.get(item.product.toLowerCase());

      if (!product) {
        return response.status(404).json({
          message: "Одного з товарів уже немає в меню"
        });
      }

      if (!Product.isValidPrice(product.price)) {
        throw new Error("Некоректна ціна товару в меню");
      }

      const unitKopiyky = Math.round(product.price * 100);
      totalKopiyky += unitKopiyky * item.quantity;

      if (!Number.isSafeInteger(totalKopiyky)) {
        return response.status(400).json({
          message: "Завелика сума замовлення"
        });
      }

      orderItems.push({
        product: product._id,
        quantity: item.quantity,
        price: product.price
      });
    }

    const order = await Order.create({
      customerName,
      pickupTime,
      items: orderItems,
      totalPrice: totalKopiyky / 100,
    });

    response.status(201).json(order);
  } catch (error) {
    if (!(error instanceof mongoose.Error.ValidationError)) throw error;

    const message = error.errors.customerName
      ? "Перевірте ім’я клієнта (до 100 символів)"
      : "Перевірте дані замовлення";

    response.status(400).json({ message });
  }
});

router.get("/", adminAuth, async (request, response) => {
  const orders = await Order.find()
    .populate("items.product", "name")
    .sort({ createdAt: -1 });
  response.json(orders);
});

router.patch("/:id/status", adminAuth, async (request, response) => {
  if (!mongoose.isObjectIdOrHexString(request.params.id)) {
    return response.status(400).json({ message: "Некоректний ідентифікатор замовлення" });
  }

  const status = request.body?.status;
  if (!hasOnlyFields(request.body, ["status"]) || !orderStatuses.includes(status)) {
    return response.status(400).json({ message: "Некоректний статус замовлення" });
  }

  const order = await Order.findByIdAndUpdate(
    request.params.id,
    { $set: { status } },
    { returnDocument: "after", runValidators: true }
  );

  return order
    ? response.json({ _id: order._id, status: order.status })
    : response.status(404).json({ message: "Замовлення не знайдено" });
});

module.exports = router;
