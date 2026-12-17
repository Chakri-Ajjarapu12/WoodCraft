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
const testIds = { users: [], products: [], categories: [], woodTypes: [], orders: [], addresses: [] };
const passwords = { admin: "AdminTest7!", customer: "CustomerTest7!" };

function phoneFor(index) {
  return `+1555${String(Date.now()).slice(-8)}${String(index).padStart(2, "0")}`;
}

async function request(pathname, options = {}, cookie = "") {
  const headers = { ...(options.body ? { "Content-Type": "application/json" } : {}), ...options.headers };
  if (cookie) headers.Cookie = cookie;
  const response = await fetch(`${base}${pathname}`, { ...options, headers });
  const body = await response.json();
  return { response, body, cookie: response.headers.get("set-cookie")?.split(";")[0] || "" };
}

async function createUser(role, name, password, index) {
  const user = await prisma.user.create({
    data: {
      name,
      email: `admin-phase-${role.toLowerCase()}-${suffix}@example.test`,
      phone: phoneFor(index),
      passwordHash: await bcrypt.hash(password, 10),
      role,
    },
  });
  testIds.users.push(user.id);
  return user;
}

async function signIn(email, password) {
  const result = await request("/auth/login", {
    method: "POST",
    body: JSON.stringify({ identity: email, password }),
  });
  assert.equal(result.response.status, 200, "Fixture user should be able to sign in.");
  assert.ok(result.cookie, "Sign in should set the secure session cookie.");
  return result.cookie;
}

try {
  const admin = await createUser("ADMIN", "Admin Phase Test", passwords.admin, 1);
  const customer = await createUser("CUSTOMER", "Customer Phase Test", passwords.customer, 2);
  const adminCookie = await signIn(admin.email, passwords.admin);
  const customerCookie = await signIn(customer.email, passwords.customer);

  const unauthenticated = await request("/admin/dashboard");
  assert.equal(unauthenticated.response.status, 401, "Admin APIs require authentication.");
  const customerDenied = await request("/admin/dashboard", {}, customerCookie);
  assert.equal(customerDenied.response.status, 403, "Customers must not access admin APIs.");

  const dashboard = await request("/admin/dashboard", {}, adminCookie);
  assert.equal(dashboard.response.status, 200);
  for (const field of ["totalSales", "totalOrders", "totalCustomers", "totalProducts", "pendingOrders"]) {
    assert.ok(Object.hasOwn(dashboard.body.data.metrics, field), `Dashboard must return ${field}.`);
  }

  const categoryResult = await request("/admin/categories", {
    method: "POST",
    body: JSON.stringify({ name: `Admin Test Category ${suffix}`, slug: `admin-test-${suffix}` }),
  }, adminCookie);
  assert.equal(categoryResult.response.status, 201);
  const category = categoryResult.body.data;
  testIds.categories.push(category.id);

  const productResult = await request("/admin/products", {
    method: "POST",
    body: JSON.stringify({
      name: `Admin Test Product ${suffix}`,
      slug: `admin-product-${suffix}`,
      description: "Temporary integration test product",
      basePrice: 1250,
      stock: 7,
      thumbnail: "https://example.test/admin-test.jpg",
      categoryId: category.id,
      isCustomizable: true,
      images: [{ imageUrl: "https://example.test/admin-test-detail.jpg", displayOrder: 0 }],
    }),
  }, adminCookie);
  assert.equal(productResult.response.status, 201);
  const product = productResult.body.data;
  testIds.products.push(product.id);
  assert.equal(product.basePrice, "1250");
  assert.equal(product.images.length, 1);

  const listProduct = await request(`/admin/products?search=${encodeURIComponent(product.name)}`, {}, adminCookie);
  assert.equal(listProduct.response.status, 200);
  assert.equal(listProduct.body.data.items[0].id, product.id);

  const updateProduct = await request(`/admin/products/${product.id}`, {
    method: "PATCH",
    body: JSON.stringify({ basePrice: 1400, stock: 9 }),
  }, adminCookie);
  assert.equal(updateProduct.response.status, 200);
  assert.equal(updateProduct.body.data.basePrice, "1400");

  const blockedCategoryDelete = await request(`/admin/categories/${category.id}`, { method: "DELETE" }, adminCookie);
  assert.equal(blockedCategoryDelete.response.status, 409, "Categories used by products must not be deleted.");
  const updateCategory = await request(`/admin/categories/${category.id}`, {
    method: "PATCH",
    body: JSON.stringify({ description: "Updated safely" }),
  }, adminCookie);
  assert.equal(updateCategory.response.status, 200);

  const woodResult = await request("/admin/wood-types", {
    method: "POST",
    body: JSON.stringify({ name: `Admin Test Wood ${suffix}`, priceMultiplier: 1.25 }),
  }, adminCookie);
  assert.equal(woodResult.response.status, 201);
  const woodType = woodResult.body.data;
  testIds.woodTypes.push(woodType.id);
  const updateWood = await request(`/admin/wood-types/${woodType.id}`, {
    method: "PATCH",
    body: JSON.stringify({ priceMultiplier: 1.5 }),
  }, adminCookie);
  assert.equal(updateWood.response.status, 200);
  assert.equal(updateWood.body.data.priceMultiplier, "1.5");

  const workerResult = await request("/admin/workers", {
    method: "POST",
    body: JSON.stringify({
      name: "Admin Phase Worker",
      email: `admin-phase-worker-${suffix}@example.test`,
      phone: phoneFor(3),
    }),
  }, adminCookie);
  assert.equal(workerResult.response.status, 201);
  const worker = workerResult.body.data.worker;
  const workerPassword = workerResult.body.data.temporaryPassword;
  testIds.users.push(worker.id);
  assert.ok(workerPassword, "Worker creation must return a one-time temporary password.");
  assert.equal(await bcrypt.compare(workerPassword, (await prisma.user.findUnique({ where: { id: worker.id } })).passwordHash), true);

  const workerList = await request("/admin/workers", {}, adminCookie);
  assert.equal(workerList.response.status, 200);
  assert.ok(workerList.body.data.items.some((entry) => entry.id === worker.id));
  assert.ok(!Object.hasOwn(workerList.body.data.items.find((entry) => entry.id === worker.id), "passwordHash"));
  const workerCookie = await signIn(worker.email, workerPassword);
  const workerDenied = await request("/admin/dashboard", {}, workerCookie);
  assert.equal(workerDenied.response.status, 403, "Workers must not access admin APIs.");

  const address = await prisma.address.create({
    data: {
      userId: customer.id,
      fullName: customer.name,
      phone: customer.phone,
      addressLine1: "1 Test Lane",
      city: "Bengaluru",
      state: "Karnataka",
      postalCode: "560001",
    },
  });
  testIds.addresses.push(address.id);
  const order = await prisma.order.create({
    data: {
      orderNumber: `ADMIN-TEST-${suffix}`,
      userId: customer.id,
      addressId: address.id,
      subtotal: 1400,
      customizationCost: 0,
      deliveryCharge: 0,
      totalAmount: 1400,
      items: {
        create: {
          productId: product.id,
          productName: product.name,
          quantity: 1,
          unitPrice: 1400,
          totalPrice: 1400,
          customizationDetails: { dimensions: { width: 100, height: 80, depth: 40, unit: "cm" }, woodType: { name: woodType.name }, finish: "Matte" },
        },
      },
    },
  });
  testIds.orders.push(order.id);

  const customOrders = await request("/admin/custom-orders", {}, adminCookie);
  assert.equal(customOrders.response.status, 200);
  assert.ok(customOrders.body.data.items.some((entry) => entry.id === order.id));

  const approve = await request(`/admin/orders/${order.id}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status: "CUSTOMIZATION_APPROVED", notes: "Specifications reviewed." }),
  }, adminCookie);
  assert.equal(approve.response.status, 200);
  assert.equal(approve.body.data.status, "CUSTOMIZATION_APPROVED");
  assert.equal(approve.body.data.statusHistory.at(-1).notes, "Specifications reviewed.");

  const assignment = await request(`/admin/orders/${order.id}/assignments`, {
    method: "POST",
    body: JSON.stringify({ workerId: worker.id, notes: "Prepare prototype." }),
  }, adminCookie);
  assert.equal(assignment.response.status, 201);
  const duplicateAssignment = await request(`/admin/orders/${order.id}/assignments`, {
    method: "POST",
    body: JSON.stringify({ workerId: worker.id }),
  }, adminCookie);
  assert.equal(duplicateAssignment.response.status, 409, "Duplicate worker/order assignments must be rejected.");

  const activeWorkerDelete = await request(`/admin/workers/${worker.id}`, { method: "DELETE" }, adminCookie);
  assert.equal(activeWorkerDelete.response.status, 409, "Workers with active assignments cannot be deactivated.");
  const assignmentProgress = await request(`/admin/assignments/${assignment.body.data.id}`, {
    method: "PATCH",
    body: JSON.stringify({ status: "IN_PROGRESS" }),
  }, adminCookie);
  assert.equal(assignmentProgress.response.status, 200);
  await prisma.workerAssignment.update({
    where: { id: assignment.body.data.id },
    data: { qualityStatus: "FAILED", qualityNotes: "Fixture failure", qualityCheckedAt: new Date() },
  });
  const failedQualityComplete = await request(`/admin/assignments/${assignment.body.data.id}`, {
    method: "PATCH",
    body: JSON.stringify({ status: "COMPLETED" }),
  }, adminCookie);
  assert.equal(failedQualityComplete.response.status, 409, "Failed quality inspections must block completion.");
  await prisma.workerAssignment.update({
    where: { id: assignment.body.data.id },
    data: { qualityStatus: "PASSED", qualityNotes: "Fixture corrective action verified", qualityCheckedAt: new Date() },
  });
  const assignmentComplete = await request(`/admin/assignments/${assignment.body.data.id}`, {
    method: "PATCH",
    body: JSON.stringify({ status: "COMPLETED" }),
  }, adminCookie);
  assert.equal(assignmentComplete.response.status, 200);

  const customerDetails = await request(`/admin/customers/${customer.id}`, {}, adminCookie);
  assert.equal(customerDetails.response.status, 200);
  assert.ok(!Object.hasOwn(customerDetails.body.data, "passwordHash"));
  assert.equal(customerDetails.body.data.orders[0].id, order.id);
  const deactivateWorker = await request(`/admin/workers/${worker.id}`, { method: "DELETE" }, adminCookie);
  assert.equal(deactivateWorker.response.status, 200);

  const deactivateProduct = await request(`/admin/products/${product.id}`, { method: "DELETE" }, adminCookie);
  assert.equal(deactivateProduct.response.status, 200);
  assert.equal(deactivateProduct.body.data.isActive, false);
  const reactivateProduct = await request(`/admin/products/${product.id}`, {
    method: "PATCH",
    body: JSON.stringify({ isActive: true }),
  }, adminCookie);
  assert.equal(reactivateProduct.response.status, 200);
  assert.equal(reactivateProduct.body.data.isActive, true);

  const deleteWood = await request(`/admin/wood-types/${woodType.id}`, { method: "DELETE" }, adminCookie);
  assert.equal(deleteWood.response.status, 200);

  console.log("PASS: admin authorization, real dashboard data, product/category/wood CRUD safeguards, worker creation and secret handling, custom-order approval/history, assignment validation and transitions, customer privacy, and safe deactivation.");
} finally {
  if (testIds.orders.length) {
    await prisma.workerAssignment.deleteMany({ where: { orderId: { in: testIds.orders } } });
    await prisma.orderStatusHistory.deleteMany({ where: { orderId: { in: testIds.orders } } });
    await prisma.orderItem.deleteMany({ where: { orderId: { in: testIds.orders } } });
    await prisma.order.deleteMany({ where: { id: { in: testIds.orders } } });
  }
  if (testIds.products.length) {
    await prisma.productImage.deleteMany({ where: { productId: { in: testIds.products } } });
    await prisma.product.deleteMany({ where: { id: { in: testIds.products } } });
  }
  if (testIds.addresses.length) await prisma.address.deleteMany({ where: { id: { in: testIds.addresses } } });
  if (testIds.categories.length) await prisma.category.deleteMany({ where: { id: { in: testIds.categories } } });
  if (testIds.woodTypes.length) await prisma.woodType.deleteMany({ where: { id: { in: testIds.woodTypes } } });
  if (testIds.users.length) await prisma.user.deleteMany({ where: { id: { in: testIds.users } } });
  await new Promise((resolve, reject) => testServer.close((error) => error ? reject(error) : resolve()));
  await prisma.$disconnect();
}
