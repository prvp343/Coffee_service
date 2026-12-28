const { test, expect, jest: mocks, afterEach } = require("@jest/globals");
const Order = require("../models/Order");

afterEach(() => mocks.restoreAllMocks());

test("Requires future pickup", async () => {
  const now = Date.parse("2030-01-01T10:00:00Z");
  mocks.spyOn(Date, "now").mockReturnValue(now);

  const past = new Order({ pickupTime: new Date(now - 1) });
  const present = new Order({ pickupTime: new Date(now) });
  const future = new Order({ pickupTime: new Date(now + 1) });

  await expect(past.validate(["pickupTime"]))
    .rejects.toHaveProperty("errors.pickupTime");

  await expect(present.validate(["pickupTime"]))
    .rejects.toHaveProperty("errors.pickupTime");

  await expect(future.validate(["pickupTime"]))
    .resolves.toBeUndefined();
});