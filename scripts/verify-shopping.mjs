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
const password = "WoodCraftTest7!";
const testUsers = [];

async function request(pathname, options = {}, cookie = "") {
  const headers = { ...(options.body ? { "Content-Type": "application/json" } : {}), ...options.headers };
  if (cookie) headers.Cookie = cookie;
  const response = await fetch(`${base}${pathname}`, { ...options, headers });
  const body = await response.json();
  return { response, body, cookie: response.headers.get("set-cookie")?.split(";")[0] || "" };
}

async function createCustomer(index) {
  const user = await prisma.user.create({
    data: {
      name: `Shopping Test Customer ${index}`,
      email: `shopping-${index}-${suffix}@example.test`,
      phone: `+1555${String(Date.now()).slice(-7)}${index}`,
      passwordHash: await bcrypt.hash(password, 10),
      role: "CUSTOMER",
    },
  });
  testUsers.push(user.id);
  const login = await request("/auth/login", {
    method: "POST",
    body: JSON.stringify({ identity: user.email, password }),
  });
  assert.equal(login.response.status, 200, "Test customer should be able to sign in.");
  assert.ok(login.cookie, "Login should set an authentication cookie.");
  return login.cookie;
}

try {
  const health = await request("/health");
  assert.equal(health.response.status, 200, "The public health route must remain public.");
  const catalog = await request("/products?limit=1");
  assert.equal(catalog.response.status, 200, "The product catalog must remain public.");

  const product = await prisma.product.findFirst({
    where: { isActive: true, isCustomizable: true, stock: { gte: 3, lte: 99 } },
    orderBy: { createdAt: "asc" },
  });
  assert.ok(product, "An active customizable product with stock is required for shopping integration tests.");

  const unauthenticated = await request("/cart");
  assert.equal(unauthenticated.response.status, 401, "Cart must require authentication.");

  const customerOne = await createCustomer(1);
  const customerTwo = await createCustomer(2);
  const otherWishlistBefore = await request("/wishlist", {}, customerTwo);
  assert.equal(otherWishlistBefore.response.status, 200);
  assert.equal(otherWishlistBefore.body.data.count, 0);

  const invalidQuantity = await request("/cart/items", {
    method: "POST",
    body: JSON.stringify({ productId: product.id, quantity: 0 }),
  }, customerOne);
  assert.equal(invalidQuantity.response.status, 400, "Invalid quantities must be rejected.");

  const favorite = await request("/wishlist/items", {
    method: "POST",
    body: JSON.stringify({ productId: product.id }),
  }, customerOne);
  assert.equal(favorite.response.status, 201);
  assert.equal(favorite.body.data.count, 1);
  const duplicateFavorite = await request("/wishlist/items", {
    method: "POST",
    body: JSON.stringify({ productId: product.id }),
  }, customerOne);
  assert.equal(duplicateFavorite.response.status, 201);
  assert.equal(duplicateFavorite.body.data.count, 1, "Duplicate wishlist entries must collapse to one item.");
  const wishlistAfterRefresh = await request("/wishlist", {}, customerOne);
  assert.equal(wishlistAfterRefresh.body.data.items[0].product.id, product.id, "Wishlist data should persist across requests.");
  const removedFavorite = await request(`/wishlist/items/${product.id}`, { method: "DELETE" }, customerOne);
  assert.equal(removedFavorite.response.status, 200);
  assert.equal(removedFavorite.body.data.count, 0, "Wishlist items should be removable.");
  const savedAgain = await request("/wishlist/items", {
    method: "POST",
    body: JSON.stringify({ productId: product.id }),
  }, customerOne);
  assert.equal(savedAgain.response.status, 201);

  const moved = await request(`/wishlist/items/${product.id}/move-to-cart`, {
    method: "POST",
    body: JSON.stringify({ quantity: 1 }),
  }, customerOne);
  assert.equal(moved.response.status, 200);
  assert.equal(moved.body.data.cart.items.length, 1);
  assert.equal(moved.body.data.wishlist.count, 0);
  assert.equal(moved.body.data.cart.items[0].unitPrice, Number(product.basePrice), "Cart price must come from the database product.");

  const updated = await request(`/cart/items/${moved.body.data.cart.items[0].id}`, {
    method: "PATCH",
    body: JSON.stringify({ quantity: 2 }),
  }, customerOne);
  assert.equal(updated.response.status, 200);
  assert.equal(updated.body.data.count, 2);
  assert.equal(updated.body.data.subtotal, Number(product.basePrice) * 2);
  assert.equal(updated.body.data.total, updated.body.data.subtotal + updated.body.data.delivery);

  const overStock = await request(`/cart/items/${moved.body.data.cart.items[0].id}`, {
    method: "PATCH",
    body: JSON.stringify({ quantity: product.stock + 1 }),
  }, customerOne);
  assert.equal(overStock.response.status, 409, "Quantity beyond current stock must be rejected.");

  const otherCart = await request("/cart", {}, customerTwo);
  assert.equal(otherCart.response.status, 200);
  assert.equal(otherCart.body.data.count, 0, "One customer's cart must not be visible to another.");
  const otherWishlist = await request("/wishlist", {}, customerTwo);
  assert.equal(otherWishlist.body.data.count, 0, "One customer's wishlist must not be visible to another.");
  const crossCustomerUpdate = await request(`/cart/items/${moved.body.data.cart.items[0].id}`, {
    method: "PATCH",
    body: JSON.stringify({ quantity: 1 }),
  }, customerTwo);
  assert.equal(crossCustomerUpdate.response.status, 404, "Customers must not update another account's cart item.");

  const removed = await request(`/cart/items/${moved.body.data.cart.items[0].id}`, {
    method: "DELETE",
  }, customerOne);
  assert.equal(removed.response.status, 200);
  assert.equal(removed.body.data.count, 0);

  const customAdd = await request("/cart/items", {
    method: "POST",
    body: JSON.stringify({
      productId: product.id,
      quantity: 1,
      customization: {
        width: 160,
        height: 180,
        depth: 45,
        unit: "cm",
        color: "Walnut",
        finish: "Matte",
        notes: "Integration-test configuration",
        drawers: 2,
        estimatedPrice: 1,
        unitPrice: 1,
      },
    }),
  }, customerOne);
  assert.equal(customAdd.response.status, 201);
  const persistedCart = await request("/cart", {}, customerOne);
  const savedConfiguration = persistedCart.body.data.items[0].customization;
  assert.equal(persistedCart.body.data.items[0].unitPrice, Number(product.basePrice), "Frontend-supplied prices must be ignored.");
  assert.equal(savedConfiguration.width, 160);
  assert.equal(savedConfiguration.color, "Walnut");
  assert.match(savedConfiguration.notes, /drawers 2/);

  console.log("PASS: public health/catalog routes, auth guard, add/update/remove, database pricing, wishlist deduplication/persistence, move-to-cart, customization persistence, and customer isolation.");
} finally {
  if (testUsers.length) await prisma.user.deleteMany({ where: { id: { in: testUsers } } });
  await new Promise((resolve, reject) => testServer.close((error) => error ? reject(error) : resolve()));
  await prisma.$disconnect();
}
