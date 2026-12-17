import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import bcrypt from "bcryptjs";
import dotenv from "dotenv";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
dotenv.config({ path: path.join(root, "server", ".env") });
const { PrismaClient } = await import("@prisma/client");
const prisma = new PrismaClient();
const app = (await import("../server/src/app.js")).default;
const testServer = app.listen(0, "127.0.0.1");
await new Promise((resolve, reject) => {
  testServer.once("listening", resolve);
  testServer.once("error", reject);
});
const base = `http://127.0.0.1:${testServer.address().port}/api`;
const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
const fixtures = { users: [], products: [], categories: [], orders: [], addresses: [] };
const password = "WoodCraftOrderTest7!";

function phoneFor(index) {
  return `+1555${String(Date.now()).slice(-8)}${String(index).padStart(2, "0")}`;
}

async function request(pathname, options = {}, cookie = "") {
  const headers = { ...(options.body ? { "Content-Type": "application/json" } : {}), ...options.headers };
  if (cookie) headers.Cookie = cookie;
  const response = await fetch(`${base}${pathname}`, { ...options, headers });
  return { response, body: await response.json() };
}

async function createUser(role, index) {
  const user = await prisma.user.create({
    data: {
      name: `Order Test ${role} ${index}`,
      email: `order-test-${role.toLowerCase()}-${index}-${suffix}@example.test`,
      phone: phoneFor(index),
      passwordHash: await bcrypt.hash(password, 10),
      role,
    },
  });
  fixtures.users.push(user.id);
  const login = await request("/auth/login", {
    method: "POST",
    body: JSON.stringify({ identity: user.email, password }),
  });
  assert.equal(login.response.status, 200);
  return { user, cookie: login.response.headers.get("set-cookie").split(";")[0] };
}

const address = {
  fullName: "Order Test Customer",
  phone: "+91 98765 43210",
  addressLine1: "12 Walnut Road",
  addressLine2: "Second floor",
  city: "Bengaluru",
  state: "Karnataka",
  postalCode: "560001",
};

try {
  const publicHealth = await request("/health");
  assert.equal(publicHealth.response.status, 200, "The order routes must not protect the public health endpoint.");

  const admin = await createUser("ADMIN", 1);
  const firstCustomer = await createUser("CUSTOMER", 2);
  const secondCustomer = await createUser("CUSTOMER", 3);

  const category = await prisma.category.create({
    data: { name: `Order Test Category ${suffix}`, slug: `order-test-${suffix}` },
  });
  fixtures.categories.push(category.id);
  const product = await prisma.product.create({
    data: {
      categoryId: category.id,
      name: `Order Test Table ${suffix}`,
      slug: `order-test-table-${suffix}`,
      description: "Temporary order placement fixture.",
      basePrice: 1200,
      stock: 3,
      thumbnail: "https://example.test/order-test.jpg",
      isCustomizable: true,
    },
  });
  fixtures.products.push(product.id);

  const emptyCart = await request("/orders", {
    method: "POST",
    headers: { "Idempotency-Key": `empty-cart-${suffix}` },
    body: JSON.stringify({ address }),
  }, firstCustomer.cookie);
  assert.equal(emptyCart.response.status, 409, "An empty cart cannot be checked out.");

  const added = await request("/cart/items", {
    method: "POST",
    body: JSON.stringify({
      productId: product.id,
      quantity: 2,
      customization: {
        width: 160, height: 180, depth: 45, unit: "cm",
        color: "Walnut", finish: "Matte", notes: "Align the grain.", drawers: 2,
      },
    }),
  }, firstCustomer.cookie);
  assert.equal(added.response.status, 201);
  await prisma.cartItem.update({
    where: { id: added.body.data.items[0].id },
    data: { unitPrice: 1 },
  });

  const idempotencyKey = `order-${suffix}-first`;
  const placed = await request("/orders", {
    method: "POST",
    headers: { "Idempotency-Key": idempotencyKey },
    body: JSON.stringify({ address }),
  }, firstCustomer.cookie);
  assert.equal(placed.response.status, 201, "A valid customer cart should create an order.");
  const order = placed.body.data;
  fixtures.orders.push(order.id);
  assert.match(order.orderNumber, /^WC-/);
  assert.equal(order.items[0].quantity, 2);
  assert.equal(Number(order.items[0].unitPrice) >= 1200, true, "The order price must use the current database price, not the cart price.");
  assert.equal(order.items[0].customizationDetails.dimensions.width, 160);
  assert.match(order.items[0].customizationDetails.notes, /drawers 2/);
  assert.equal(order.paymentStatus, "PENDING", "Orders must not be automatically marked paid.");
  assert.equal(order.statusHistory[0].status, "PENDING");
  assert.equal(order.address.addressLine2, "Second floor");

  const payment = await prisma.payment.findFirst({ where: { orderId: order.id } });
  assert.equal(payment.status, "PENDING");
  assert.equal(payment.paymentMethod, "CASH_ON_DELIVERY");
  assert.equal((await request("/cart", {}, firstCustomer.cookie)).body.data.count, 0, "The cart should clear only after a successful order.");

  const repeated = await request("/orders", {
    method: "POST",
    headers: { "Idempotency-Key": idempotencyKey },
    body: JSON.stringify({ address }),
  }, firstCustomer.cookie);
  assert.equal(repeated.response.status, 201);
  assert.equal(repeated.body.data.id, order.id, "Repeated order requests should return the original order.");
  assert.equal(await prisma.order.count({ where: { userId: firstCustomer.user.id } }), 1);

  const otherCustomerRead = await request(`/orders/${order.id}`, {}, secondCustomer.cookie);
  assert.equal(otherCustomerRead.response.status, 404, "Customers may only read their own orders.");

  const outOfStockCart = await request("/cart/items", {
    method: "POST",
    body: JSON.stringify({ productId: product.id, quantity: 1 }),
  }, secondCustomer.cookie);
  assert.equal(outOfStockCart.response.status, 201);
  await prisma.product.update({ where: { id: product.id }, data: { stock: 0 } });
  const rejectedStock = await request("/orders", {
    method: "POST",
    headers: { "Idempotency-Key": `stock-test-${suffix}` },
    body: JSON.stringify({ address }),
  }, secondCustomer.cookie);
  assert.equal(rejectedStock.response.status, 409, "Stock must be revalidated during checkout.");
  assert.equal((await request("/cart", {}, secondCustomer.cookie)).body.data.count, 1, "Failed checkout must preserve the cart.");
  await prisma.product.update({ where: { id: product.id }, data: { stock: 1 } });

  const customerOrders = await request("/orders", {}, firstCustomer.cookie);
  assert.equal(customerOrders.response.status, 200);
  assert.equal(customerOrders.body.data.items[0].id, order.id);
  const forbiddenAdminRead = await request("/orders", {}, admin.cookie);
  assert.equal(forbiddenAdminRead.response.status, 403, "Order history is customer-only.");
  const dateChange = await request(`/admin/orders/${order.id}/delivery-date`, {
    method: "PATCH",
    body: JSON.stringify({ estimatedDeliveryDate: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10) }),
  }, admin.cookie);
  assert.equal(dateChange.response.status, 200, "Admins can set an estimated delivery date.");
  assert.ok(dateChange.body.data.estimatedDeliveryDate);

  const adminApi = (status) => request(`/admin/orders/${order.id}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  }, admin.cookie);
  assert.equal((await adminApi("DELIVERED")).response.status, 409, "Orders cannot be delivered before dispatch.");
  assert.equal((await adminApi("READY_FOR_DELIVERY")).response.status, 409, "Orders cannot skip required production stages.");
  for (const status of ["CONFIRMED", "CUSTOMIZATION_APPROVED", "PROCESSING", "IN_PRODUCTION", "QUALITY_CHECK", "READY_FOR_DELIVERY", "SHIPPED", "DELIVERED"]) {
    const updated = await adminApi(status);
    assert.equal(updated.response.status, 200, `The ${status} tracking transition should be accepted.`);
  }
  const tracking = await request(`/orders/${order.id}`, {}, firstCustomer.cookie);
  assert.equal(tracking.response.status, 200);
  assert.equal(tracking.body.data.status, "DELIVERED");
  assert.ok(tracking.body.data.estimatedDeliveryDate);
  assert.ok(tracking.body.data.statusHistory.some((entry) => entry.status === "QUALITY_CHECK"));

  const cancelledOrder = await request("/orders", {
    method: "POST",
    headers: { "Idempotency-Key": `cancel-test-${suffix}` },
    body: JSON.stringify({ address }),
  }, secondCustomer.cookie);
  assert.equal(cancelledOrder.response.status, 201);
  fixtures.orders.push(cancelledOrder.body.data.id);
  const cancelled = await request(`/admin/orders/${cancelledOrder.body.data.id}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status: "CANCELLED" }),
  }, admin.cookie);
  assert.equal(cancelled.response.status, 200, "An unconfirmed order can be cancelled.");
  assert.equal(await prisma.product.findUnique({ where: { id: product.id }, select: { stock: true } }).then((result) => result.stock), 1, "Cancellation should restore stock deducted for this order.");
  assert.equal((await prisma.order.findUnique({ where: { id: cancelledOrder.body.data.id } })).paymentStatus, "CANCELLED");

  console.log("PASS: COD order placement, backend pricing, customization/address snapshots, empty cart and stock validation, idempotency, cart preservation/clear, customer isolation, all tracking transitions, cancellation, and delivery guard.");
} finally {
  if (fixtures.orders.length) {
    await prisma.workerAssignment.deleteMany({ where: { orderId: { in: fixtures.orders } } });
    await prisma.orderStatusHistory.deleteMany({ where: { orderId: { in: fixtures.orders } } });
    await prisma.payment.deleteMany({ where: { orderId: { in: fixtures.orders } } });
    await prisma.orderItem.deleteMany({ where: { orderId: { in: fixtures.orders } } });
    await prisma.order.deleteMany({ where: { id: { in: fixtures.orders } } });
  }
  if (fixtures.users.length) {
    await prisma.cartItem.deleteMany({ where: { cart: { userId: { in: fixtures.users } } } });
    await prisma.cart.deleteMany({ where: { userId: { in: fixtures.users } } });
    await prisma.address.deleteMany({ where: { userId: { in: fixtures.users } } });
    await prisma.customization.deleteMany({ where: { customerId: { in: fixtures.users } } });
  }
  if (fixtures.products.length) {
    await prisma.productImage.deleteMany({ where: { productId: { in: fixtures.products } } });
    await prisma.product.deleteMany({ where: { id: { in: fixtures.products } } });
  }
  if (fixtures.categories.length) await prisma.category.deleteMany({ where: { id: { in: fixtures.categories } } });
  if (fixtures.users.length) await prisma.user.deleteMany({ where: { id: { in: fixtures.users } } });
  await new Promise((resolve, reject) => testServer.close((error) => error ? reject(error) : resolve()));
  await prisma.$disconnect();
}
