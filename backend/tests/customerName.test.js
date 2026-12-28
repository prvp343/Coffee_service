const { test, expect } = require("@jest/globals");
const Order = require("../models/Order");

test("Validates customer names", async () => {
  const valid = new Order({ customerName: "Andrey" });
  const invalid = new Order({ customerName: "Andrey7" });

  await valid.validate(["customerName"]);
  const result = invalid.validate(["customerName"]);

  await expect(result).rejects.toHaveProperty("errors.customerName");
});
