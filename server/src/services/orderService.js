import crypto from "node:crypto";
import { prisma } from "../config/database.js";
import { customUnitPrice, getDelivery } from "./shoppingService.js";

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const orderInclude = {
  address: true,
  items: {
    include: { product: { select: { name: true, thumbnail: true } } },
    orderBy: { createdAt: "asc" },
  },
  statusHistory: { orderBy: { createdAt: "asc" } },
};

export class OrderError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function requiredText(value, label, maximum) {
  if (typeof value !== "string" || !value.trim() || value.trim().length > maximum) {
    throw new OrderError(400, `${label} is required and must be no more than ${maximum} characters.`);
  }
  return value.trim();
}

function optionalText(value, label, maximum) {
  if (value === undefined || value === null || value === "") return null;
  if (typeof value !== "string" || value.trim().length > maximum) {
    throw new OrderError(400, `${label} must be no more than ${maximum} characters.`);
  }
  return value.trim();
}

function addressInput(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new OrderError(400, "A delivery address is required.");
  }
  const phone = requiredText(input.phone, "Phone", 30);
  if (!/^[+\d][\d\s()+-]{7,29}$/.test(phone)) throw new OrderError(400, "Enter a valid delivery phone number.");
  return {
    fullName: requiredText(input.fullName, "Full name", 120),
    phone,
    addressLine1: requiredText(input.addressLine1, "Address", 250),
    addressLine2: optionalText(input.addressLine2, "Address line 2", 250),
    city: requiredText(input.city, "City", 100),
    state: requiredText(input.state, "State", 100),
    postalCode: requiredText(input.postalCode, "Postal code", 20),
    country: optionalText(input.country, "Country", 100) || "India",
  };
}

function requireIdempotencyKey(value) {
  if (typeof value !== "string" || !/^[A-Za-z0-9._:-]{8,128}$/.test(value)) {
    throw new OrderError(400, "A valid Idempotency-Key header is required.");
  }
  return value;
}

function orderNumber() {
  return `WC-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(5).toString("hex").toUpperCase()}`;
}

function customizationSnapshot(customization) {
  if (!customization) return {};
  return {
    customizationId: customization.id,
    dimensions: {
      width: Number(customization.width),
      height: Number(customization.height),
      depth: Number(customization.depth),
      unit: customization.measurementUnit,
    },
    woodType: customization.woodType
      ? { id: customization.woodType.id, name: customization.woodType.name }
      : null,
    color: customization.color,
    finish: customization.finish,
    notes: customization.additionalNotes,
  };
}

async function findExistingOrder(userId, key) {
  return prisma.order.findUnique({
    where: { userId_idempotencyKey: { userId, idempotencyKey: key } },
    include: orderInclude,
  });
}

export async function placeCustomerOrder(userId, keyInput, input) {
  if (typeof userId !== "string" || !uuidPattern.test(userId)) throw new OrderError(401, "Authentication required.");
  const idempotencyKey = requireIdempotencyKey(keyInput);
  const address = addressInput(input?.address);
  const existingOrder = await findExistingOrder(userId, idempotencyKey);
  if (existingOrder) return existingOrder;

  try {
    return await prisma.$transaction(async (transaction) => {
      const cart = await transaction.cart.findUnique({
        where: { userId },
        include: {
          items: {
            include: {
              product: true,
              customization: { include: { woodType: true } },
            },
            orderBy: { createdAt: "asc" },
          },
        },
      });
      if (!cart?.items.length) throw new OrderError(409, "Your cart is empty.");

      const lines = [];
      let subtotal = 0;
      let baseSubtotal = 0;
      for (const item of cart.items) {
        const product = item.product;
        if (!product.isActive) throw new OrderError(409, `${product.name} is no longer available.`);
        if (!Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 99) {
          throw new OrderError(409, "The cart contains an invalid quantity.");
        }
        const stockUpdate = await transaction.product.updateMany({
          where: { id: product.id, isActive: true, stock: { gte: item.quantity } },
          data: { stock: { decrement: item.quantity } },
        });
        if (stockUpdate.count !== 1) throw new OrderError(409, `There is not enough stock for ${product.name}.`);

        const basePrice = Number(product.basePrice);
        const configuration = item.customization;
        if (configuration && configuration.customerId !== userId) {
          throw new OrderError(409, "The cart contains a customization that does not belong to you.");
        }
        const unitPrice = configuration
          ? customUnitPrice(
              product.basePrice,
              configuration.woodType?.priceMultiplier ?? 1,
              {
                width: Number(configuration.width),
                height: Number(configuration.height),
                depth: Number(configuration.depth),
                measurementUnit: configuration.measurementUnit,
              },
            )
          : basePrice;
        const lineTotal = Math.round((unitPrice * item.quantity + Number.EPSILON) * 100) / 100;
        subtotal += lineTotal;
        baseSubtotal += basePrice * item.quantity;
        lines.push({
          productId: product.id,
          productName: product.name,
          quantity: item.quantity,
          unitPrice,
          totalPrice: lineTotal,
          customizationDetails: customizationSnapshot(configuration),
        });
      }

      subtotal = Math.round((subtotal + Number.EPSILON) * 100) / 100;
      baseSubtotal = Math.round((baseSubtotal + Number.EPSILON) * 100) / 100;
      const deliveryCharge = getDelivery(subtotal);
      const savedAddress = await transaction.address.create({
        data: { ...address, userId },
      });
      const estimatedDeliveryDate = new Date();
      estimatedDeliveryDate.setDate(estimatedDeliveryDate.getDate() + 21);
      const order = await transaction.order.create({
        data: {
          orderNumber: orderNumber(),
          userId,
          addressId: savedAddress.id,
          idempotencyKey,
          stockDeducted: true,
          subtotal,
          customizationCost: Math.max(0, subtotal - baseSubtotal),
          deliveryCharge,
          totalAmount: subtotal + deliveryCharge,
          estimatedDeliveryDate,
          paymentStatus: "PENDING",
          status: "PENDING",
          items: { create: lines },
          payments: {
            create: {
              provider: "CASH_ON_DELIVERY",
              paymentMethod: "CASH_ON_DELIVERY",
              amount: subtotal + deliveryCharge,
              status: "PENDING",
            },
          },
          statusHistory: { create: { status: "PENDING", notes: "Order placed; payment will be collected on delivery." } },
        },
        include: orderInclude,
      });
      await transaction.cartItem.deleteMany({ where: { cartId: cart.id } });
      return order;
    }, { isolationLevel: "Serializable" });
  } catch (error) {
    if (error.code === "P2002") {
      const duplicate = await findExistingOrder(userId, idempotencyKey);
      if (duplicate) return duplicate;
    }
    if (error.code === "P2034") throw new OrderError(409, "Your order is being processed. Please retry with the same request.");
    throw error;
  }
}

export async function listCustomerOrders(userId) {
  const orders = await prisma.order.findMany({
    where: { userId },
    include: orderInclude,
    orderBy: { createdAt: "desc" },
  });
  return orders;
}

export async function getCustomerOrder(userId, orderIdInput) {
  if (typeof orderIdInput !== "string" || !uuidPattern.test(orderIdInput)) {
    throw new OrderError(400, "Order ID must be a valid ID.");
  }
  const order = await prisma.order.findFirst({
    where: { id: orderIdInput, userId },
    include: orderInclude,
  });
  if (!order) throw new OrderError(404, "Order not found.");
  return order;
}
