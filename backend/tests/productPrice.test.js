const { test, expect } = require("@jest/globals");
const Product = require("../models/Product");

test("Accepts valid prices", () => {
  const prices = [0, 72.25];

  const results = prices.map(Product.isValidPrice);

  expect(results).toEqual([true, true]);
});

test("Rejects invalid prices", () => {
  const prices = [-0.01, 72.251];

  const results = prices.map(Product.isValidPrice);

  expect(results).toEqual([false, false]);
});
