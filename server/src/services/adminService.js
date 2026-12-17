import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { prisma } from "../config/database.js";

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const orderStatuses = [
  "PENDING",
  "CONFIRMED",
  "CUSTOMIZATION_APPROVED",
  "PROCESSING",
  "IN_PRODUCTION",
  "QUALITY_CHECK",
  "READY_FOR_DELIVERY",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
  "REFUNDED",
];
const orderTransitions = {
  PENDING: ["CONFIRMED", "CUSTOMIZATION_APPROVED", "CANCELLED"],
  CONFIRMED: ["CUSTOMIZATION_APPROVED", "PROCESSING", "IN_PRODUCTION", "CANCELLED"],
  CUSTOMIZATION_APPROVED: ["PROCESSING", "IN_PRODUCTION", "CANCELLED"],
  PROCESSING: ["IN_PRODUCTION", "CANCELLED"],
  IN_PRODUCTION: ["QUALITY_CHECK", "CANCELLED"],
  QUALITY_CHECK: ["READY_FOR_DELIVERY", "CANCELLED"],
  READY_FOR_DELIVERY: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["DELIVERED"],
  DELIVERED: ["REFUNDED"],
  CANCELLED: [],
  REFUNDED: [],
};
const assignmentTransitions = {
  ASSIGNED: ["ACCEPTED", "IN_PROGRESS", "CANCELLED"],
  ACCEPTED: ["IN_PROGRESS", "CANCELLED"],
  IN_PROGRESS: ["COMPLETED", "CANCELLED"],
  COMPLETED: [],
  CANCELLED: [],
};

export class AdminError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function requireUuid(value, label) {
  if (typeof value !== "string" || !uuidPattern.test(value)) {
    throw new AdminError(400, `${label} must be a valid ID.`);
  }
  return value;
}

function requiredText(value, label, maximum) {
  if (typeof value !== "string" || !value.trim() || value.trim().length > maximum) {
    throw new AdminError(400, `${label} is required and must be no more than ${maximum} characters.`);
  }
  return value.trim();
}

function optionalText(value, label, maximum) {
  if (value === undefined) return undefined;
  if (value === null || value === "") return null;
  if (typeof value !== "string" || value.trim().length > maximum) {
    throw new AdminError(400, `${label} must be no more than ${maximum} characters.`);
  }
  return value.trim();
}

function slugify(value) {
  return value.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function validatedSlug(value, fallbackFrom) {
  if (value !== undefined && value !== null && value !== "" && typeof value !== "string") {
    throw new AdminError(400, "Slug must be text.");
  }
  const slug = value === undefined || value === null || value === "" ? slugify(fallbackFrom) : value.trim().toLowerCase();
  if (!slug || slug.length > 150 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    throw new AdminError(400, "Slug must contain lowercase letters, numbers and hyphens.");
  }
  return slug;
}

function positiveNumber(value, label, { minimum = 0, maximum = 9999999999.99 } = {}) {
  const number = Number(value);
  if (!Number.isFinite(number) || number < minimum || number > maximum) {
    throw new AdminError(400, `${label} must be between ${minimum} and ${maximum}.`);
  }
  return number;
}

function positiveInteger(value, label, { minimum = 0, maximum = 1000000 } = {}) {
  const number = Number(value);
  if (!Number.isInteger(number) || number < minimum || number > maximum) {
    throw new AdminError(400, `${label} must be a whole number between ${minimum} and ${maximum}.`);
  }
  return number;
}

function booleanValue(value, label) {
  if (typeof value !== "boolean") throw new AdminError(400, `${label} must be true or false.`);
  return value;
}

function validImageUrl(value, label) {
  const url = requiredText(value, label, 2048);
  if (url.startsWith("/") && !url.startsWith("//")) return url;
  try {
    const parsed = new URL(url);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") return url;
  } catch {
    throw new AdminError(400, `${label} must be an HTTP, HTTPS, or site-relative URL.`);
  }
  throw new AdminError(400, `${label} must be an HTTP, HTTPS, or site-relative URL.`);
}

function pageOptions(query) {
  const page = query.page === undefined ? 1 : Number(query.page);
  const limit = query.limit === undefined ? 20 : Number(query.limit);
  if (!Number.isInteger(page) || page < 1 || page > 100000) throw new AdminError(400, "Page must be a positive whole number.");
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) throw new AdminError(400, "Limit must be between 1 and 100.");
  return { page, limit, skip: (page - 1) * limit };
}

function activeFilter(value) {
  if (value === undefined || value === "") return undefined;
  if (value === "true") return true;
  if (value === "false") return false;
  throw new AdminError(400, "Active filter must be true or false.");
}

function publicProduct(product) {
  return { ...product, basePrice: product.basePrice.toString() };
}

function safeWorker(worker) {
  const { passwordHash, ...safe } = worker;
  return safe;
}

function includesCustomization(order) {
  return order.items.some((item) => {
    const details = item.customizationDetails;
    return details && typeof details === "object" && !Array.isArray(details)
      && (details.customizationId || details.dimensions || details.woodType || details.wood || details.finish || details.color || details.width || details.height || details.depth);
  });
}

const orderInclude = {
  user: { select: { id: true, name: true, email: true, phone: true } },
  address: { select: { id: true, fullName: true, phone: true, addressLine1: true, addressLine2: true, city: true, state: true, postalCode: true, country: true } },
  items: {
    include: { product: { select: { id: true, name: true, thumbnail: true } } },
    orderBy: { createdAt: "asc" },
  },
  workerAssignments: {
    include: { worker: { select: { id: true, name: true, email: true, phone: true, isActive: true } } },
    orderBy: { assignedAt: "desc" },
  },
  statusHistory: {
    include: { changedBy: { select: { id: true, name: true, role: true } } },
    orderBy: { createdAt: "asc" },
  },
};

export async function getDashboard() {
  const [sales, orderCount, customerCount, productCount, pendingCount, groupedOrders, recentOrders] = await Promise.all([
    prisma.order.aggregate({ where: { paymentStatus: "PAID" }, _sum: { totalAmount: true } }),
    prisma.order.count(),
    prisma.user.count({ where: { role: "CUSTOMER" } }),
    prisma.product.count(),
    prisma.order.count({ where: { status: "PENDING" } }),
    prisma.order.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.order.findMany({
      take: 8,
      orderBy: { createdAt: "desc" },
      include: {
        user: { select: { id: true, name: true } },
        items: { select: { id: true } },
      },
    }),
  ]);
  const statusSummary = Object.fromEntries(orderStatuses.map((status) => [status, 0]));
  for (const group of groupedOrders) statusSummary[group.status] = group._count._all;
  return {
    metrics: {
      totalSales: sales._sum.totalAmount?.toString() || "0",
      totalOrders: orderCount,
      totalCustomers: customerCount,
      totalProducts: productCount,
      pendingOrders: pendingCount,
    },
    statusSummary,
    recentOrders,
  };
}

export async function listProducts(query) {
  const { page, limit, skip } = pageOptions(query);
  const active = activeFilter(query.active);
  const search = typeof query.search === "string" ? query.search.trim() : "";
  const categoryId = query.categoryId ? requireUuid(query.categoryId, "Category ID") : undefined;
  const where = {
    ...(active === undefined ? {} : { isActive: active }),
    ...(categoryId ? { categoryId } : {}),
    ...(search ? {
      OR: [
        { name: { contains: search, mode: "insensitive" } },
        { slug: { contains: search, mode: "insensitive" } },
        { description: { contains: search, mode: "insensitive" } },
      ],
    } : {}),
  };
  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      include: { category: true, images: { orderBy: { displayOrder: "asc" } } },
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
    }),
    prisma.product.count({ where }),
  ]);
  return { items: products.map(publicProduct), pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } };
}

export async function getProduct(productId) {
  const id = requireUuid(productId, "Product ID");
  const product = await prisma.product.findUnique({
    where: { id },
    include: { category: true, images: { orderBy: { displayOrder: "asc" } } },
  });
  if (!product) throw new AdminError(404, "Product not found.");
  return publicProduct(product);
}

function productInput(input, current = {}) {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new AdminError(400, "Product details are required.");
  const merged = { ...current, ...input };
  const categoryId = requireUuid(merged.categoryId, "Category ID");
  const name = requiredText(merged.name, "Product name", 120);
  const slug = validatedSlug(merged.slug, name);
  const description = requiredText(merged.description, "Description", 5000);
  const basePrice = positiveNumber(merged.basePrice, "Price", { minimum: 0.01 });
  const stock = positiveInteger(merged.stock, "Stock");
  const thumbnail = validImageUrl(merged.thumbnail, "Thumbnail");
  const isCustomizable = booleanValue(merged.isCustomizable, "Customizable");
  const isActive = merged.isActive === undefined ? undefined : booleanValue(merged.isActive, "Active");
  let images;
  if (input.images !== undefined) {
    if (!Array.isArray(input.images) || input.images.length > 10) {
      throw new AdminError(400, "Provide at most 10 product images.");
    }
    images = input.images.map((image, index) => {
      if (!image || typeof image !== "object" || Array.isArray(image)) {
        throw new AdminError(400, `Image ${index + 1} is invalid.`);
      }
      return {
        imageUrl: validImageUrl(image.imageUrl, `Image ${index + 1} URL`),
        altText: optionalText(image.altText, `Image ${index + 1} alt text`, 200) ?? null,
        displayOrder: positiveInteger(image.displayOrder ?? index, "Image order", { maximum: 100 }),
      };
    });
  }
  return { categoryId, name, slug, description, basePrice, stock, thumbnail, isCustomizable, ...(isActive === undefined ? {} : { isActive }), images };
}

export async function saveProduct(productId, input) {
  const id = productId ? requireUuid(productId, "Product ID") : null;
  const existing = id ? await prisma.product.findUnique({ where: { id } }) : null;
  if (id && !existing) throw new AdminError(404, "Product not found.");
  const data = productInput(input, existing || {});
  const category = await prisma.category.findFirst({ where: { id: data.categoryId, isActive: true }, select: { id: true } });
  if (!category) throw new AdminError(400, "Select an active category.");
  const duplicateSlug = await prisma.product.findFirst({
    where: { slug: data.slug, ...(id ? { id: { not: id } } : {}) },
    select: { id: true },
  });
  if (duplicateSlug) throw new AdminError(409, "A product already uses this slug.");

  const product = await prisma.$transaction(async (transaction) => {
    const { images, ...productData } = data;
    if (!existing) {
      const created = await transaction.product.create({ data: productData });
      if (images?.length) {
        await transaction.productImage.createMany({ data: images.map((image) => ({ ...image, productId: created.id })) });
      }
      return created;
    }
    const updated = await transaction.product.update({ where: { id }, data: productData });
    if (images !== undefined) {
      await transaction.productImage.deleteMany({ where: { productId: id } });
      if (images.length) {
        await transaction.productImage.createMany({ data: images.map((image) => ({ ...image, productId: id })) });
      }
    }
    return updated;
  });
  return getProduct(product.id);
}

export async function deactivateProduct(productId) {
  const id = requireUuid(productId, "Product ID");
  const product = await prisma.product.findUnique({ where: { id }, select: { id: true } });
  if (!product) throw new AdminError(404, "Product not found.");
  await prisma.product.update({ where: { id }, data: { isActive: false } });
  return { id, isActive: false };
}

export async function listCategories(query) {
  const { page, limit, skip } = pageOptions(query);
  const active = activeFilter(query.active);
  const search = typeof query.search === "string" ? query.search.trim() : "";
  const where = {
    ...(active === undefined ? {} : { isActive: active }),
    ...(search ? { OR: [{ name: { contains: search, mode: "insensitive" } }, { slug: { contains: search, mode: "insensitive" } }] } : {}),
  };
  const [items, total] = await Promise.all([
    prisma.category.findMany({
      where,
      include: { _count: { select: { products: true } } },
      orderBy: { name: "asc" },
      skip,
      take: limit,
    }),
    prisma.category.count({ where }),
  ]);
  return { items: items.map((item) => ({ ...item, productCount: item._count.products })), pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } };
}

export async function saveCategory(categoryId, input) {
  const id = categoryId ? requireUuid(categoryId, "Category ID") : null;
  const existing = id ? await prisma.category.findUnique({ where: { id } }) : null;
  if (id && !existing) throw new AdminError(404, "Category not found.");
  const merged = { ...existing, ...input };
  const name = requiredText(merged.name, "Category name", 100);
  const slug = validatedSlug(merged.slug, name);
  const description = optionalText(merged.description, "Description", 1000) ?? null;
  const image = merged.image ? validImageUrl(merged.image, "Category image") : null;
  if (merged.isActive !== undefined) booleanValue(merged.isActive, "Active");
  const duplicate = await prisma.category.findFirst({ where: { slug, ...(id ? { id: { not: id } } : {}) }, select: { id: true } });
  if (duplicate) throw new AdminError(409, "A category already uses this slug.");
  const data = { name, slug, description, image, ...(merged.isActive === undefined ? {} : { isActive: merged.isActive }) };
  return existing
    ? prisma.category.update({ where: { id }, data })
    : prisma.category.create({ data });
}

export async function deleteCategory(categoryId) {
  const id = requireUuid(categoryId, "Category ID");
  const category = await prisma.category.findUnique({ where: { id }, include: { _count: { select: { products: true } } } });
  if (!category) throw new AdminError(404, "Category not found.");
  if (category._count.products) throw new AdminError(409, "This category is used by products. Deactivate it instead of deleting it.");
  await prisma.category.delete({ where: { id } });
  return { id, deleted: true };
}

export async function listWoodTypes(query) {
  const { page, limit, skip } = pageOptions(query);
  const active = activeFilter(query.active);
  const search = typeof query.search === "string" ? query.search.trim() : "";
  const where = {
    ...(active === undefined ? {} : { isActive: active }),
    ...(search ? { name: { contains: search, mode: "insensitive" } } : {}),
  };
  const [items, total] = await Promise.all([
    prisma.woodType.findMany({
      where,
      include: { _count: { select: { customizations: true } } },
      orderBy: { name: "asc" },
      skip,
      take: limit,
    }),
    prisma.woodType.count({ where }),
  ]);
  return { items: items.map((item) => ({ ...item, priceMultiplier: item.priceMultiplier.toString(), customizationCount: item._count.customizations })), pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } };
}

export async function saveWoodType(woodTypeId, input) {
  const id = woodTypeId ? requireUuid(woodTypeId, "Wood type ID") : null;
  const existing = id ? await prisma.woodType.findUnique({ where: { id } }) : null;
  if (id && !existing) throw new AdminError(404, "Wood type not found.");
  const merged = { ...existing, ...input };
  const name = requiredText(merged.name, "Wood type name", 100);
  const description = optionalText(merged.description, "Description", 1000) ?? null;
  const priceMultiplier = positiveNumber(merged.priceMultiplier, "Price multiplier", { minimum: 0.0001, maximum: 9999.9999 });
  if (merged.isActive !== undefined) booleanValue(merged.isActive, "Active");
  const duplicate = await prisma.woodType.findFirst({ where: { name: { equals: name, mode: "insensitive" }, ...(id ? { id: { not: id } } : {}) }, select: { id: true } });
  if (duplicate) throw new AdminError(409, "A wood type already uses this name.");
  const data = { name, description, priceMultiplier, ...(merged.isActive === undefined ? {} : { isActive: merged.isActive }) };
  const saved = existing
    ? await prisma.woodType.update({ where: { id }, data })
    : await prisma.woodType.create({ data });
  return { ...saved, priceMultiplier: saved.priceMultiplier.toString() };
}

export async function deleteWoodType(woodTypeId) {
  const id = requireUuid(woodTypeId, "Wood type ID");
  const woodType = await prisma.woodType.findUnique({ where: { id }, include: { _count: { select: { customizations: true } } } });
  if (!woodType) throw new AdminError(404, "Wood type not found.");
  if (woodType._count.customizations) throw new AdminError(409, "This wood type is used by existing customizations. Deactivate it instead of deleting it.");
  await prisma.woodType.delete({ where: { id } });
  return { id, deleted: true };
}

export async function listOrders(query, customOnly = false) {
  const { page, limit, skip } = pageOptions(query);
  const search = typeof query.search === "string" ? query.search.trim() : "";
  if (query.status && !orderStatuses.includes(query.status)) throw new AdminError(400, "Order status is invalid.");
  const where = {
    ...(query.status ? { status: query.status } : {}),
    ...(search ? {
      OR: [
        { orderNumber: { contains: search, mode: "insensitive" } },
        { user: { name: { contains: search, mode: "insensitive" } } },
        { user: { email: { contains: search, mode: "insensitive" } } },
      ],
    } : {}),
  };
  if (customOnly) {
    const orders = await prisma.order.findMany({
      where,
      include: orderInclude,
      orderBy: { createdAt: "desc" },
    });
    const items = orders.filter(includesCustomization);
    return { items: items.slice(skip, skip + limit), pagination: { page, limit, total: items.length, totalPages: Math.ceil(items.length / limit) } };
  }
  const [items, total] = await Promise.all([
    prisma.order.findMany({ where, include: orderInclude, orderBy: { createdAt: "desc" }, skip, take: limit }),
    prisma.order.count({ where }),
  ]);
  return { items, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } };
}

export async function getOrder(orderId) {
  const id = requireUuid(orderId, "Order ID");
  const order = await prisma.order.findUnique({ where: { id }, include: orderInclude });
  if (!order) throw new AdminError(404, "Order not found.");
  return { ...order, allowedTransitions: orderTransitions[order.status] };
}

export async function updateOrderStatus(orderId, status, adminId, notesInput) {
  const id = requireUuid(orderId, "Order ID");
  if (!orderStatuses.includes(status)) throw new AdminError(400, "Order status is invalid.");
  const notes = optionalText(notesInput, "Status notes", 500) ?? null;
  return prisma.$transaction(async (transaction) => {
    const order = await transaction.order.findUnique({
      where: { id },
      select: {
        id: true,
        status: true,
        stockDeducted: true,
        items: { select: { productId: true, quantity: true, customizationDetails: true } },
        paymentStatus: true,
        workerAssignments: { select: { status: true, qualityStatus: true } },
      },
    });
    if (!order) throw new AdminError(404, "Order not found.");
    if (status === "CUSTOMIZATION_APPROVED" && !includesCustomization(order)) {
      throw new AdminError(409, "Only orders with custom furniture specifications can be approved as customized.");
    }
    if (!orderTransitions[order.status].includes(status)) {
      throw new AdminError(409, `Cannot change order status from ${order.status} to ${status}.`);
    }
    if (status === "QUALITY_CHECK" || status === "READY_FOR_DELIVERY") {
      const unfinishedAssignments = order.workerAssignments.some((assignment) =>
        !["COMPLETED", "CANCELLED"].includes(assignment.status)
        || (assignment.status === "COMPLETED" && assignment.qualityStatus !== "PASSED"));
      if (unfinishedAssignments) {
        throw new AdminError(409, "Every active worker assignment must be completed after passing quality inspection before the order can progress to delivery.");
      }
    }
    if (status === "DELIVERED" && order.status !== "SHIPPED") {
      throw new AdminError(409, "An order can only be delivered after it is out for delivery.");
    }
    const updated = await transaction.order.updateMany({
      where: { id, status: order.status },
      data: {
        status,
        ...(status === "CANCELLED" && order.paymentStatus === "PENDING" ? { paymentStatus: "CANCELLED" } : {}),
        ...(status === "CANCELLED" && order.stockDeducted ? { stockDeducted: false } : {}),
      },
    });
    if (!updated.count) throw new AdminError(409, "The order status changed; reload the order and try again.");
    if (status === "CANCELLED") {
      if (order.stockDeducted) {
        for (const item of order.items) {
          await transaction.product.update({
            where: { id: item.productId },
            data: { stock: { increment: item.quantity } },
          });
        }
      }
      if (order.paymentStatus === "PENDING") {
        await transaction.payment.updateMany({
          where: { orderId: id, status: "PENDING" },
          data: { status: "CANCELLED" },
        });
      }
      await transaction.workerAssignment.updateMany({
        where: { orderId: id, status: { in: ["ASSIGNED", "ACCEPTED", "IN_PROGRESS"] } },
        data: { status: "CANCELLED" },
      });
    }
    await transaction.orderStatusHistory.create({
      data: { orderId: id, status, notes, changedById: adminId },
    });
    return transaction.order.findUnique({ where: { id }, include: orderInclude });
  });
}

export async function updateEstimatedDeliveryDate(orderIdInput, dateInput, adminId) {
  const id = requireUuid(orderIdInput, "Order ID");
  const date = dateInput === null || dateInput === "" ? null : new Date(dateInput);
  if (date && !Number.isFinite(date.getTime())) throw new AdminError(400, "Estimated delivery date is invalid.");
  const order = await prisma.order.findUnique({ where: { id }, select: { id: true, status: true, createdAt: true } });
  if (!order) throw new AdminError(404, "Order not found.");
  if (["CANCELLED", "DELIVERED", "REFUNDED"].includes(order.status)) {
    throw new AdminError(409, "The delivery estimate cannot be changed for a closed order.");
  }
  if (date && date < new Date(order.createdAt.toDateString())) {
    throw new AdminError(400, "Estimated delivery date cannot be before the order date.");
  }
  return prisma.$transaction(async (transaction) => {
    const updated = await transaction.order.update({
      where: { id },
      data: { estimatedDeliveryDate: date },
    });
    await transaction.orderStatusHistory.create({
      data: {
        orderId: id,
        status: order.status,
        changedById: adminId,
        notes: `Estimated delivery date ${date ? `set to ${date.toLocaleDateString()}` : "cleared"}.`,
      },
    });
    return transaction.order.findUnique({ where: { id: updated.id }, include: orderInclude });
  });
}

export async function listCustomers(query) {
  const { page, limit, skip } = pageOptions(query);
  const search = typeof query.search === "string" ? query.search.trim() : "";
  const where = {
    role: "CUSTOMER",
    ...(search ? {
      OR: [
        { name: { contains: search, mode: "insensitive" } },
        { email: { contains: search, mode: "insensitive" } },
        { phone: { contains: search } },
      ],
    } : {}),
  };
  const [items, total] = await Promise.all([
    prisma.user.findMany({
      where,
      select: {
        id: true, name: true, email: true, phone: true, isActive: true, createdAt: true,
        _count: { select: { orders: true } },
      },
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
    }),
    prisma.user.count({ where }),
  ]);
  return {
    items: items.map(({ _count, ...user }) => ({ ...user, orderCount: _count.orders })),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}

export async function getCustomer(customerId) {
  const id = requireUuid(customerId, "Customer ID");
  const customer = await prisma.user.findFirst({
    where: { id, role: "CUSTOMER" },
    select: {
      id: true, name: true, email: true, phone: true, isActive: true, createdAt: true,
      orders: {
        select: { id: true, orderNumber: true, status: true, paymentStatus: true, totalAmount: true, createdAt: true },
        orderBy: { createdAt: "desc" },
      },
    },
  });
  if (!customer) throw new AdminError(404, "Customer not found.");
  return {
    ...customer,
    orders: customer.orders.map((order) => ({ ...order, totalAmount: order.totalAmount.toString() })),
  };
}

export async function listWorkers(query) {
  const { page, limit, skip } = pageOptions(query);
  const active = activeFilter(query.active);
  const search = typeof query.search === "string" ? query.search.trim() : "";
  const where = {
    role: "WORKER",
    ...(active === undefined ? {} : { isActive: active }),
    ...(search ? {
      OR: [
        { name: { contains: search, mode: "insensitive" } },
        { email: { contains: search, mode: "insensitive" } },
        { phone: { contains: search } },
      ],
    } : {}),
  };
  const [workers, total] = await Promise.all([
    prisma.user.findMany({
      where,
      select: {
        id: true, name: true, email: true, phone: true, isActive: true, createdAt: true,
        _count: { select: { assignedWorkers: true } },
      },
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
    }),
    prisma.user.count({ where }),
  ]);
  return {
    items: workers.map(({ _count, ...worker }) => ({ ...worker, assignmentCount: _count.assignedWorkers })),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}

function normalizeEmail(value) {
  const email = requiredText(value, "Email", 254).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new AdminError(400, "Enter a valid email address.");
  return email;
}

function normalizePhone(value) {
  const phone = typeof value === "string" ? value.replace(/[^\d+]/g, "") : "";
  if (!/^\+?\d{10,15}$/.test(phone)) throw new AdminError(400, "Enter a valid phone number.");
  return phone;
}

export async function createWorker(input) {
  const name = requiredText(input?.name, "Worker name", 120);
  const email = normalizeEmail(input?.email);
  const phone = normalizePhone(input?.phone);
  const temporaryPassword = `${crypto.randomBytes(18).toString("base64url")}A7!`;
  const passwordHash = await bcrypt.hash(temporaryPassword, 12);
  const worker = await prisma.user.create({
    data: { name, email, phone, passwordHash, role: "WORKER", isActive: true },
    select: { id: true, name: true, email: true, phone: true, role: true, isActive: true, createdAt: true },
  });
  return { worker, temporaryPassword };
}

export async function updateWorker(workerId, input) {
  const id = requireUuid(workerId, "Worker ID");
  const worker = await prisma.user.findFirst({ where: { id, role: "WORKER" } });
  if (!worker) throw new AdminError(404, "Worker not found.");
  const data = {};
  if (input?.name !== undefined) data.name = requiredText(input.name, "Worker name", 120);
  if (input?.email !== undefined) data.email = normalizeEmail(input.email);
  if (input?.phone !== undefined) data.phone = normalizePhone(input.phone);
  if (input?.isActive !== undefined) {
    const active = booleanValue(input.isActive, "Active");
    if (!active && worker.isActive) {
      const activeAssignments = await prisma.workerAssignment.count({
        where: { workerId: id, status: { in: ["ASSIGNED", "IN_PROGRESS"] } },
      });
      if (activeAssignments) throw new AdminError(409, "Reassign or cancel this worker's active assignments before deactivating the account.");
    }
    data.isActive = active;
  }
  if (!Object.keys(data).length) throw new AdminError(400, "Provide at least one worker field to update.");
  return safeWorker(await prisma.user.update({ where: { id }, data }));
}

export async function deactivateWorker(workerId) {
  return updateWorker(workerId, { isActive: false });
}

export async function createAssignment(orderIdInput, input) {
  const orderId = requireUuid(orderIdInput, "Order ID");
  const workerId = requireUuid(input?.workerId, "Worker ID");
  const expectedCompletionDate = input?.expectedCompletionDate
    ? new Date(input.expectedCompletionDate)
    : null;
  if (expectedCompletionDate && !Number.isFinite(expectedCompletionDate.getTime())) {
    throw new AdminError(400, "Expected completion date is invalid.");
  }
  const notes = optionalText(input?.notes, "Assignment notes", 500) ?? null;
  const [order, worker] = await Promise.all([
    prisma.order.findUnique({ where: { id: orderId }, select: { id: true, status: true } }),
    prisma.user.findFirst({ where: { id: workerId, role: "WORKER", isActive: true }, select: { id: true } }),
  ]);
  if (!order) throw new AdminError(404, "Order not found.");
  if (["QUALITY_CHECK", "READY_FOR_DELIVERY", "SHIPPED", "DELIVERED", "CANCELLED", "REFUNDED"].includes(order.status)) {
    throw new AdminError(409, "This order cannot be assigned in its current status.");
  }
  if (!worker) throw new AdminError(400, "Select an active worker.");
  const existing = await prisma.workerAssignment.findUnique({ where: { workerId_orderId: { workerId, orderId } } });
  if (existing && existing.status !== "CANCELLED") throw new AdminError(409, "This worker is already assigned to the order.");
  if (existing) {
    return prisma.workerAssignment.update({
      where: { id: existing.id },
      data: {
        status: "ASSIGNED",
        assignedById: input.adminId,
        assignedAt: new Date(),
        expectedCompletionDate,
        completedAt: null,
        qualityStatus: null,
        qualityNotes: null,
        qualityCheckedAt: null,
        notes,
      },
      include: { worker: { select: { id: true, name: true, email: true } } },
    });
  }
  return prisma.workerAssignment.create({
    data: { orderId, workerId, assignedById: input.adminId, expectedCompletionDate, notes },
    include: { worker: { select: { id: true, name: true, email: true } } },
  });
}

export async function updateAssignment(assignmentIdInput, input) {
  const id = requireUuid(assignmentIdInput, "Assignment ID");
  const assignment = await prisma.workerAssignment.findUnique({ where: { id } });
  if (!assignment) throw new AdminError(404, "Assignment not found.");
  const data = {};
  if (input?.status !== undefined) {
    if (!Object.hasOwn(assignmentTransitions, input.status)) throw new AdminError(400, "Assignment status is invalid.");
    if (!assignmentTransitions[assignment.status].includes(input.status)) {
      throw new AdminError(409, `Cannot change assignment status from ${assignment.status} to ${input.status}.`);
    }
    if (input.status === "COMPLETED" && assignment.qualityStatus !== "PASSED") {
      throw new AdminError(409, "A passing quality inspection is required before completing this assignment.");
    }
    data.status = input.status;
    if (input.status === "COMPLETED") data.completedAt = new Date();
    if (input.status === "ASSIGNED") data.completedAt = null;
  }
  if (input?.expectedCompletionDate !== undefined) {
    const date = input.expectedCompletionDate ? new Date(input.expectedCompletionDate) : null;
    if (date && !Number.isFinite(date.getTime())) throw new AdminError(400, "Expected completion date is invalid.");
    data.expectedCompletionDate = date;
  }
  if (input?.notes !== undefined) data.notes = optionalText(input.notes, "Assignment notes", 500) ?? null;
  if (!Object.keys(data).length) throw new AdminError(400, "Provide an assignment field to update.");
  return prisma.workerAssignment.update({
    where: { id },
    data,
    include: { worker: { select: { id: true, name: true, email: true } } },
  });
}

export async function cancelAssignment(assignmentIdInput) {
  return updateAssignment(assignmentIdInput, { status: "CANCELLED" });
}
