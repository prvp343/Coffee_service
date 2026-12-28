const { test, expect, jest: mocks, afterEach } = require("@jest/globals");
const orders = require("../routes/orders");
const Product = require("../models/Product");
const Order = require("../models/Order");

afterEach(() => mocks.restoreAllMocks());

test("Calculates total from menu prices", async () => {
  const coffee = new Product({ price: 0.1 });
  const tea = new Product({ price: 0.2 });

  const body = {
    customerName: "Anna",
    pickupTime: new Date(Date.now() + 3600000).toISOString(),
    items: [
      { product: coffee.id, quantity: 3, price: 1 },
      { product: tea.id, quantity: 2, price: 1 }
    ],
    totalPrice: 5
  };

  mocks.spyOn(Product, "find").mockReturnValue({
    select: () => ({ lean: async () => [tea, coffee] })
  });

  mocks.spyOn(Order, "create").mockImplementation(async order => order);

  const response = await new Promise((resolve, reject) => {
    const res = {
      status: code => ({
        json: data => resolve({ code, data })
      })
    };

    orders.handle({ method: "POST", url: "/", body }, res, reject);
  });

  expect(response.code).toBe(201);
  expect(Order.create).toHaveBeenCalledWith(
    expect.objectContaining({ totalPrice: 0.7 })
  );
  expect(response.data.items.map(item => item.price)).toEqual([0.1, 0.2]);
});