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
const testIds = { users: [], categories: [], products: [], orders: [] };
const password = "WorkerPhase10Test7!";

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

async function createUser(role, name, index) {
  const user = await prisma.user.create({
    data: {
      name,
      email: `worker-phase10-${role.toLowerCase()}-${index}-${suffix}@example.test`,
      phone: phoneFor(index),
      passwordHash: await bcrypt.hash(password, 10),
      role,
    },
  });
  testIds.users.push(user.id);
  return user;
}

async function signIn(user) {
  const result = await request("/auth/login", {
    method: "POST",
    body: JSON.stringify({ identity: user.email, password }),
  });
  assert.equal(result.response.status, 200, `${user.role} fixture should sign in.`);
  assert.ok(result.cookie, "Sign in should set the HTTP-only session cookie.");
  return result.cookie;
}

try {
  const admin = await createUser("ADMIN", "Phase 10 Admin", 1);
  const customer = await createUser("CUSTOMER", "Phase 10 Customer", 2);
  const workerOne = await createUser("WORKER", "Phase 10 Worker One", 3);
  const workerTwo = await createUser("WORKER", "Phase 10 Worker Two", 4);
  const adminCookie = await signIn(admin);
  const customerCookie = await signIn(customer);
  const workerOneCookie = await signIn(workerOne);
  const workerTwoCookie = await signIn(workerTwo);

  const unauthenticated = await request("/worker/dashboard");
  assert.equal(unauthenticated.response.status, 401, "Worker API must require authentication.");
  assert.equal((await request("/worker/dashboard", {}, customerCookie)).response.status, 403, "Customers must not access worker APIs.");
  assert.equal((await request("/worker/dashboard", {}, adminCookie)).response.status, 403, "Admins must not access worker APIs.");
  assert.equal((await request("/admin/dashboard", {}, adminCookie)).response.status, 200, "Admin dashboard access must remain available.");

  const category = await prisma.category.create({
    data: { name: `Worker Test Category ${suffix}`, slug: `worker-test-${suffix}` },
  });
  testIds.categories.push(category.id);
  const product = await prisma.product.create({
    data: {
      categoryId: category.id,
      name: `Worker Test Furniture ${suffix}`,
      slug: `worker-furniture-${suffix}`,
      description: "Temporary worker panel integration fixture",
      basePrice: 1000,
      stock: 5,
      thumbnail: "https://example.test/worker-furniture.jpg",
      isCustomizable: true,
    },
  });
  testIds.products.push(product.id);
  const address = await prisma.address.create({
    data: {
      userId: customer.id,
      fullName: customer.name,
      phone: customer.phone,
      addressLine1: "10 Workshop Test Road",
      city: "Bengaluru",
      state: "Karnataka",
      postalCode: "560001",
    },
  });
  const order = await prisma.order.create({
    data: {
      orderNumber: `WORKER-TEST-${suffix}`,
      userId: customer.id,
      addressId: address.id,
      subtotal: 1000,
      customizationCost: 0,
      deliveryCharge: 0,
      totalAmount: 1000,
      status: "CONFIRMED",
      items: {
        create: {
          productId: product.id,
          productName: product.name,
          quantity: 2,
          unitPrice: 500,
          totalPrice: 1000,
          customizationDetails: {
            dimensions: { width: 140, height: 75, depth: 55, unit: "cm" },
            woodType: { name: "Sheesham" },
            color: "Walnut",
            finish: "Matte",
            drawers: 2,
            doors: 1,
            shelves: 3,
            notes: "Keep the grain aligned.",
          },
        },
      },
    },
  });
  testIds.orders.push(order.id);

  const assignmentOne = await prisma.workerAssignment.create({
    data: { workerId: workerOne.id, orderId: order.id, assignedById: admin.id, notes: "Use the approved shop drawing." },
  });
  const assignmentTwo = await prisma.workerAssignment.create({
    data: { workerId: workerTwo.id, orderId: order.id, assignedById: admin.id },
  });

  const dashboard = await request("/worker/dashboard", {}, workerOneCookie);
  assert.equal(dashboard.response.status, 200);
  assert.equal(dashboard.body.data.metrics.totalAssigned, 1);
  assert.equal(dashboard.body.data.metrics.pending, 1);
  assert.equal(dashboard.body.data.recentAssignments[0].id, assignmentOne.id);

  const workerOneList = await request("/worker/assignments", {}, workerOneCookie);
  assert.equal(workerOneList.response.status, 200);
  assert.deepEqual(workerOneList.body.data.items.map((item) => item.id), [assignmentOne.id]);
  const workerTwoList = await request("/worker/assignments", {}, workerTwoCookie);
  assert.deepEqual(workerTwoList.body.data.items.map((item) => item.id), [assignmentTwo.id]);

  const wrongWorkerRead = await request(`/worker/assignments/${assignmentOne.id}`, {}, workerTwoCookie);
  assert.equal(wrongWorkerRead.response.status, 404, "Workers must not read another worker's assignment.");
  const wrongWorkerUpdate = await request(`/worker/assignments/${assignmentOne.id}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status: "ACCEPTED", workerId: workerTwo.id }),
  }, workerTwoCookie);
  assert.equal(wrongWorkerUpdate.response.status, 404, "A frontend-supplied worker ID must not override the authenticated identity.");

  const detail = await request(`/worker/assignments/${assignmentOne.id}`, {}, workerOneCookie);
  assert.equal(detail.response.status, 200);
  assert.equal(detail.body.data.order.address.city, "Bengaluru");
  assert.equal(detail.body.data.order.items[0].customizationDetails.dimensions.width, 140);
  assert.equal(detail.body.data.order.items[0].quantity, 2);

  const skippedAcceptance = await request(`/worker/assignments/${assignmentOne.id}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status: "IN_PROGRESS" }),
  }, workerOneCookie);
  assert.equal(skippedAcceptance.response.status, 409, "Workers must accept an assignment before starting production.");
  const accepted = await request(`/worker/assignments/${assignmentOne.id}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status: "ACCEPTED" }),
  }, workerOneCookie);
  assert.equal(accepted.response.status, 200);
  assert.equal(accepted.body.data.status, "ACCEPTED");

  const started = await request(`/worker/assignments/${assignmentOne.id}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status: "IN_PROGRESS" }),
  }, workerOneCookie);
  assert.equal(started.response.status, 200);
  assert.equal(started.body.data.order.status, "IN_PRODUCTION");

  const progress = await request(`/worker/assignments/${assignmentOne.id}/notes`, {
    method: "POST",
    body: JSON.stringify({ kind: "PROGRESS", note: "Frame assembled and joints checked." }),
  }, workerOneCookie);
  assert.equal(progress.response.status, 201);
  assert.match(progress.body.data.notes, /Frame assembled/);
  const defect = await request(`/worker/assignments/${assignmentOne.id}/notes`, {
    method: "POST",
    body: JSON.stringify({ kind: "DEFECT", note: "Minor surface split found on one panel." }),
  }, workerOneCookie);
  assert.equal(defect.response.status, 201);
  assert.ok(defect.body.data.order.statusHistory.some((entry) => entry.notes.includes("Production problem")));

  const failedInspection = await request(`/worker/assignments/${assignmentOne.id}/quality`, {
    method: "PATCH",
    body: JSON.stringify({ result: "FAILED", notes: "Surface split requires replacement." }),
  }, workerOneCookie);
  assert.equal(failedInspection.response.status, 200);
  assert.equal(failedInspection.body.data.qualityStatus, "FAILED");
  const prematureCompletion = await request(`/worker/assignments/${assignmentOne.id}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status: "COMPLETED" }),
  }, workerOneCookie);
  assert.equal(prematureCompletion.response.status, 409, "A failed inspection must block completion.");

  await request(`/worker/assignments/${assignmentOne.id}/notes`, {
    method: "POST",
    body: JSON.stringify({ kind: "PROGRESS", note: "Replaced the panel and refinished the surface." }),
  }, workerOneCookie);
  const passedInspection = await request(`/worker/assignments/${assignmentOne.id}/quality`, {
    method: "PATCH",
    body: JSON.stringify({ result: "PASSED", notes: "Replacement panel inspected; surface is defect-free." }),
  }, workerOneCookie);
  assert.equal(passedInspection.response.status, 200);
  assert.match(passedInspection.body.data.qualityNotes, /Corrective action/);
  const completedOne = await request(`/worker/assignments/${assignmentOne.id}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status: "COMPLETED" }),
  }, workerOneCookie);
  assert.equal(completedOne.response.status, 200);
  assert.equal(completedOne.body.data.status, "COMPLETED");
  assert.equal(completedOne.body.data.order.status, "IN_PRODUCTION");

  const prematureDelivery = await request(`/worker/assignments/${assignmentOne.id}/ready-for-delivery`, { method: "POST" }, workerOneCookie);
  assert.equal(prematureDelivery.response.status, 409, "All active worker assignments must be complete before delivery preparation.");

  const secondAccepted = await request(`/worker/assignments/${assignmentTwo.id}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status: "ACCEPTED" }),
  }, workerTwoCookie);
  assert.equal(secondAccepted.response.status, 200);
  const secondStarted = await request(`/worker/assignments/${assignmentTwo.id}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status: "IN_PROGRESS" }),
  }, workerTwoCookie);
  assert.equal(secondStarted.response.status, 200);
  const secondInspection = await request(`/worker/assignments/${assignmentTwo.id}/quality`, {
    method: "PATCH",
    body: JSON.stringify({ result: "PASSED", notes: "Final assembly and finish inspection passed." }),
  }, workerTwoCookie);
  assert.equal(secondInspection.response.status, 200);
  const completedTwo = await request(`/worker/assignments/${assignmentTwo.id}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status: "COMPLETED" }),
  }, workerTwoCookie);
  assert.equal(completedTwo.response.status, 200);
  assert.equal(completedTwo.body.data.order.status, "QUALITY_CHECK", "Passing the final assignment inspection should advance the order into quality check.");
  const ready = await request(`/worker/assignments/${assignmentTwo.id}/ready-for-delivery`, { method: "POST" }, workerTwoCookie);
  assert.equal(ready.response.status, 200);
  assert.equal(ready.body.data.order.status, "READY_FOR_DELIVERY");
  assert.ok(ready.body.data.order.statusHistory.some((entry) => entry.status === "READY_FOR_DELIVERY"));
  const customerTracking = await request(`/orders/${order.id}`, {}, customerCookie);
  assert.equal(customerTracking.response.status, 200);
  assert.ok(customerTracking.body.data.statusHistory.some((entry) => entry.status === "QUALITY_CHECK"));
  assert.ok(customerTracking.body.data.statusHistory.some((entry) => entry.status === "READY_FOR_DELIVERY"));

  console.log("PASS: worker login and role guards, assignment isolation, details and specifications, accept/start/complete transitions, progress/defect history, failed and passing quality checks, multi-worker delivery readiness, and existing admin access.");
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
  if (testIds.categories.length) await prisma.category.deleteMany({ where: { id: { in: testIds.categories } } });
  if (testIds.users.length) await prisma.user.deleteMany({ where: { id: { in: testIds.users } } });
  await new Promise((resolve, reject) => testServer.close((error) => error ? reject(error) : resolve()));
  await prisma.$disconnect();
}
