const { test, expect } = require("@jest/globals");
const Order = require("../models/Order");

test("Validates order status", async () => {
  const statuses = ["pending", "preparing", "completed", "cancelled"];

  for (const status of statuses) {
    await new Order({ status }).validate(["status"]);
  }

  expect(new Order().status).toBe("pending");

  const invalid = new Order({ status: "done" });

  await expect(invalid.validate(["status"]))
    .rejects.toHaveProperty("errors.status.kind", "enum");
});