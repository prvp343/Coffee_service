const express = require("express");
const mongoose = require("mongoose");
const Product = require("../models/Product");
const { adminAuth } = require("../auth/adminAuth");

const router = express.Router();

const productFields = ["name", "category", "description", "price", "imageUrl"];

function validateProduct(request, response, next) {
  const data = request.body;

  if (!data || typeof data !== "object" || Array.isArray(data) || !Object.keys(data).length) {
    return response.status(400).json({ message: "Вкажіть дані товару" });
  }

  for (const [field, value] of Object.entries(data)) {
    if (!productFields.includes(field)) {
      return response.status(400).json({ message: "Невідоме поле товару" });
    }

    const expectedType = field === "price" ? "number" : "string";
    if (typeof value !== expectedType) {
      return response.status(400).json({ message: "Некоректний тип даних товару" });
    }
  }

  next();
}

function productError(response, error) {
  if (error instanceof mongoose.Error.ValidationError) {
    const messages = {
      name: "Вкажіть назву товару до 120 символів",
      category: "Вкажіть категорію до 60 символів",
      description: "Опис не може перевищувати 2000 символів",
      price: "Вкажіть невід’ємну ціну з точністю до двох знаків після коми",
      imageUrl: "Вкажіть коректне HTTP або HTTPS посилання на фото",
    };

    const field = Object.keys(error.errors)[0];
    return response.status(400).json({ message: messages[field] || "Некоректні дані товару" });
  }

  return response.status(500).json({ message: "Не вдалося зберегти товар" });
}

router.get("/", async (request, response) => {
  try {
    const products = await Product.find().sort({ category: 1, name: 1 });
    response.json(products);
  } catch {
    response.status(500).json({ message: "Не вдалося отримати товари" });
  }
});

router.post("/", adminAuth, validateProduct, async (request, response) => {
  try {
    const product = await Product.create(request.body);
    response.status(201).json(product);
  } catch (error) {
    return productError(response, error);
  }
});

router.put("/:id", adminAuth, validateProduct, async (request, response) => {
  try {
    if (!mongoose.isObjectIdOrHexString(request.params.id)) {
      return response.status(400).json({ message: "Некоректний ідентифікатор товару" });
    }

    const product = await Product.findByIdAndUpdate(
      request.params.id,
      { $set: request.body },
      { returnDocument: "after", runValidators: true }
    );

    return product
      ? response.json(product)
      : response.status(404).json({ message: "Товар не знайдено" });
  } catch (error) {
    return productError(response, error);
  }
});

router.delete("/:id", adminAuth, async (request, response) => {
  try {
    const product = await Product.findByIdAndDelete(request.params.id);
    return product
      ? response.json({ message: "Товар видалено" })
      : response.status(404).json({ message: "Товар не знайдено" });
  } catch {
    return response.status(400).json({ message: "Не вдалося видалити товар" });
  }
});

module.exports = router;
