const express = require("express");
const mongoose = require("mongoose");
const Product = require("../models/Product");
const Order = require("../models/Order");
const { adminAuth } = require("../auth/adminAuth");

const router = express.Router();

router.post("/", async (request, response) => {
  try {
    const { customerName, pickupTime, items } = request.body ?? {};

    if (!Array.isArray(items) || items.length === 0) {
      return response.status(400).json({
        message: "Кошик не може бути порожнім"
      });
    }

    for (const item of items) {
      if (
        typeof item?.product !== "string" ||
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

      const unitKopiyky = Math.round(product.price * 100);

      if (
        !Number.isSafeInteger(unitKopiyky) ||
        unitKopiyky < 0 ||
        unitKopiyky / 100 !== product.price
      ) {
        return response.status(500).json({
          message: "Некоректна ціна товару в меню"
        });
      }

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
    if (!(error instanceof mongoose.Error.ValidationError)) {
      return response.status(500).json({
        message: "Не вдалося створити замовлення"
      });
    }

    response.status(400).json({
      message: "Не вдалося створити замовлення",
      error: error.message,
    });
  }
});

router.get("/", adminAuth, async (request, response) => {
  try {
    const orders = await Order.find()
      .populate("items.product", "name")
      .sort({ createdAt: -1 });
    response.json(orders);
  } catch {
    response.status(500).json({ message: "Не вдалося отримати замовлення" });
  }
});

module.exports = router;
