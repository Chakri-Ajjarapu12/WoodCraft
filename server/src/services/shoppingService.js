import { prisma } from "../config/database.js";

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const cartInclude = {
  items: {
    include: {
      product: { include: { category: true, images: { orderBy: { displayOrder: "asc" }, take: 1 } } },
      customization: { include: { woodType: true } },
    },
    orderBy: { createdAt: "asc" },
  },
};

export class ShoppingError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function requireUuid(value, label) {
  if (typeof value !== "string" || !uuidPattern.test(value)) {
    throw new ShoppingError(400, `${label} must be a valid ID.`);
  }
  return value;
}

function requireQuantity(quantity) {
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
    throw new ShoppingError(400, "Quantity must be a whole number between 1 and 99.");
  }
  return quantity;
}

export function getDelivery(subtotal) {
  return subtotal === 0 || subtotal > 30000 ? 0 : 1500;
}

function roundCurrency(amount) {
  return Math.round((amount + Number.EPSILON) * 100) / 100;
}

function serializeCart(cart) {
  const items = cart.items.map((item) => {
    const unitPrice = Number(item.unitPrice);
    const quantity = item.quantity;
    const customization = item.customization
      ? {
          id: item.customization.id,
          width: Number(item.customization.width),
          height: Number(item.customization.height),
          depth: Number(item.customization.depth),
          unit: item.customization.measurementUnit,
          woodType: item.customization.woodType
            ? { id: item.customization.woodType.id, name: item.customization.woodType.name }
            : null,
          color: item.customization.color,
          finish: item.customization.finish,
          notes: item.customization.additionalNotes,
        }
      : null;
    return {
      id: item.id,
      product: {
        id: item.product.id,
        name: item.product.name,
        image: item.product.images[0]?.imageUrl || item.product.thumbnail,
        category: item.product.category.name,
        isActive: item.product.isActive,
        stock: item.product.stock,
      },
      customization,
      unitPrice,
      quantity,
      lineSubtotal: roundCurrency(unitPrice * quantity),
    };
  });
  const subtotal = roundCurrency(items.reduce((sum, item) => sum + item.lineSubtotal, 0));
  const delivery = getDelivery(subtotal);
  return { items, subtotal, delivery, total: subtotal + delivery, count: items.reduce((sum, item) => sum + item.quantity, 0) };
}

async function getCart(transaction, userId) {
  return transaction.cart.upsert({
    where: { userId },
    create: { userId },
    update: {},
    include: cartInclude,
  });
}

function normalizeCustomization(input, productId, userId) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new ShoppingError(400, "Customization details are invalid.");
  }
  const unit = input.unit === "inch" ? "inch" : input.unit === "cm" ? "cm" : null;
  if (!unit) throw new ShoppingError(400, "Measurement unit must be cm or inch.");

  const dimensions = {};
  const limits = unit === "inch"
    ? { width: [12, 118], height: [12, 118], depth: [8, 79] }
    : { width: [30, 300], height: [30, 300], depth: [20, 200] };
  for (const key of ["width", "height", "depth"]) {
    const value = Number(input[key]);
    if (!Number.isFinite(value) || value < limits[key][0] || value > limits[key][1]) {
      throw new ShoppingError(400, `${key} must be within the supported ${unit} range.`);
    }
    dimensions[key] = value;
  }

  const optionalText = (value, label, maximum) => {
    if (value === undefined || value === null || value === "") return null;
    if (typeof value !== "string" || value.trim().length > maximum) {
      throw new ShoppingError(400, `${label} is invalid.`);
    }
    return value.trim();
  };
  const optionCount = (value, label, maximum) => {
    const count = value === undefined ? 0 : Number(value);
    if (!Number.isInteger(count) || count < 0 || count > maximum) {
      throw new ShoppingError(400, `${label} must be a valid whole number.`);
    }
    return count;
  };
  const notes = optionalText(input.notes, "Notes", 500);
  const options = [
    ["drawers", optionCount(input.drawers, "Drawers", 12)],
    ["doors", optionCount(input.doors, "Doors", 12)],
    ["shelves", optionCount(input.shelves, "Shelves", 20)],
  ];
  const optionNote = options.some(([, count]) => count > 0)
    ? `Configuration options: ${options.map(([name, count]) => `${name} ${count}`).join(", ")}.`
    : "";
  const additionalNotes = [notes, optionNote].filter(Boolean).join("\n");

  return {
    productId,
    customerId: userId,
    ...dimensions,
    measurementUnit: unit,
    woodTypeId: input.woodTypeId ? requireUuid(input.woodTypeId, "Wood type ID") : null,
    color: optionalText(input.color, "Color", 80),
    finish: optionalText(input.finish, "Finish", 80),
    additionalNotes: additionalNotes || null,
  };
}

export function customUnitPrice(basePrice, woodMultiplier, customization) {
  const base = Number(basePrice);
  const multiplier = Number(woodMultiplier);
  const woodAdjustment = Number.isFinite(multiplier) && multiplier > 0 ? base * (multiplier - 1) : 0;
  const factor = customization.measurementUnit === "inch" ? 2.54 : 1;
  const volume = customization.width * factor * customization.height * factor * customization.depth * factor;
  const standardVolume = 180 * 160 * 45;
  const dimensionAdjustment = Math.max(-base * 0.15, base * 0.025 * ((volume - standardVolume) / standardVolume));
  return Math.max(base, Math.round(base + woodAdjustment * 0.5 + dimensionAdjustment));
}

async function findAvailableProduct(transaction, productId, quantity) {
  const product = await transaction.product.findUnique({
    where: { id: productId },
    include: { category: true },
  });
  if (!product || !product.isActive) throw new ShoppingError(404, "Product is unavailable.");
  if (product.stock < quantity) throw new ShoppingError(409, "Requested quantity exceeds available stock.");
  return product;
}

export async function getCustomerCart(userId) {
  const cart = await getCart(prisma, userId);
  return serializeCart(cart);
}

export async function addCartItem(userId, input) {
  const productId = requireUuid(input?.productId, "Product ID");
  const quantity = requireQuantity(input?.quantity ?? 1);
  const cart = await prisma.$transaction(async (transaction) => {
    const product = await findAvailableProduct(transaction, productId, quantity);
    const currentCart = await getCart(transaction, userId);
    let customization = null;
    let unitPrice = Number(product.basePrice);

    if (input.customization !== undefined && input.customization !== null) {
      if (!product.isCustomizable) throw new ShoppingError(400, "This product cannot be customized.");
      const data = normalizeCustomization(input.customization, product.id, userId);
      let woodMultiplier = 1;
      if (data.woodTypeId) {
        const woodType = await transaction.woodType.findFirst({
          where: { id: data.woodTypeId, isActive: true },
          select: { priceMultiplier: true },
        });
        if (!woodType) throw new ShoppingError(400, "Selected wood type is unavailable.");
        woodMultiplier = Number(woodType.priceMultiplier);
      }
      customization = await transaction.customization.create({ data });
      unitPrice = customUnitPrice(product.basePrice, woodMultiplier, data);
    }

    const existing = customization
      ? null
      : await transaction.cartItem.findFirst({
          where: { cartId: currentCart.id, productId, customizationId: null },
        });
    const nextQuantity = (existing?.quantity || 0) + quantity;
    if (nextQuantity > product.stock) throw new ShoppingError(409, "Requested quantity exceeds available stock.");

    if (existing) {
      await transaction.cartItem.update({
        where: { id: existing.id },
        data: { quantity: nextQuantity, unitPrice },
      });
    } else {
      await transaction.cartItem.create({
        data: {
          cartId: currentCart.id,
          productId,
          customizationId: customization?.id || null,
          quantity,
          unitPrice,
        },
      });
    }
    return getCart(transaction, userId);
  });
  return serializeCart(cart);
}

export async function updateCartItem(userId, itemId, quantityInput) {
  const id = requireUuid(itemId, "Cart item ID");
  const quantity = requireQuantity(quantityInput);
  const cart = await prisma.$transaction(async (transaction) => {
    const item = await transaction.cartItem.findFirst({
      where: { id, cart: { userId } },
      include: { product: true },
    });
    if (!item) throw new ShoppingError(404, "Cart item not found.");
    if (!item.product.isActive) throw new ShoppingError(409, "This product is unavailable.");
    if (quantity > item.product.stock) throw new ShoppingError(409, "Requested quantity exceeds available stock.");
    await transaction.cartItem.update({ where: { id }, data: { quantity } });
    return getCart(transaction, userId);
  });
  return serializeCart(cart);
}

export async function removeCartItem(userId, itemId) {
  const id = requireUuid(itemId, "Cart item ID");
  const item = await prisma.cartItem.findFirst({ where: { id, cart: { userId } }, select: { id: true } });
  if (!item) throw new ShoppingError(404, "Cart item not found.");
  await prisma.cartItem.delete({ where: { id } });
  return getCustomerCart(userId);
}

export async function clearCustomerCart(userId) {
  await prisma.cartItem.deleteMany({ where: { cart: { userId } } });
  return getCustomerCart(userId);
}

export async function getCustomerWishlist(userId) {
  const wishlist = await prisma.wishlist.upsert({
    where: { userId },
    create: { userId },
    update: {},
    include: {
      items: {
        include: {
          product: { include: { category: true, images: { orderBy: { displayOrder: "asc" }, take: 1 } } },
        },
        orderBy: { createdAt: "desc" },
      },
    },
  });
  return {
    items: wishlist.items.map((item) => ({
      id: item.id,
      createdAt: item.createdAt,
      product: {
        id: item.product.id,
        name: item.product.name,
        description: item.product.description,
        price: Number(item.product.basePrice),
        image: item.product.images[0]?.imageUrl || item.product.thumbnail,
        category: item.product.category.name,
        stock: item.product.stock,
        isActive: item.product.isActive,
      },
    })),
    count: wishlist.items.length,
  };
}

export async function addWishlistItem(userId, productIdInput) {
  const productId = requireUuid(productIdInput, "Product ID");
  const product = await prisma.product.findFirst({
    where: { id: productId, isActive: true },
    select: { id: true },
  });
  if (!product) throw new ShoppingError(404, "Product is unavailable.");
  const wishlist = await prisma.wishlist.upsert({
    where: { userId },
    create: { userId },
    update: {},
    select: { id: true },
  });
  await prisma.wishlistItem.upsert({
    where: { wishlistId_productId: { wishlistId: wishlist.id, productId } },
    create: { wishlistId: wishlist.id, productId },
    update: {},
  });
  return getCustomerWishlist(userId);
}

export async function removeWishlistItem(userId, productIdInput) {
  const productId = requireUuid(productIdInput, "Product ID");
  await prisma.wishlistItem.deleteMany({ where: { productId, wishlist: { userId } } });
  return getCustomerWishlist(userId);
}

export async function moveWishlistItemToCart(userId, productIdInput, quantityInput = 1) {
  const productId = requireUuid(productIdInput, "Product ID");
  const quantity = requireQuantity(quantityInput);
  const cart = await prisma.$transaction(async (transaction) => {
    const wishlist = await transaction.wishlist.findUnique({ where: { userId }, select: { id: true } });
    if (!wishlist) throw new ShoppingError(404, "Wishlist item not found.");
    const favorite = await transaction.wishlistItem.findUnique({
      where: { wishlistId_productId: { wishlistId: wishlist.id, productId } },
      select: { id: true },
    });
    if (!favorite) throw new ShoppingError(404, "Wishlist item not found.");
    const product = await findAvailableProduct(transaction, productId, quantity);
    const currentCart = await getCart(transaction, userId);
    const existing = await transaction.cartItem.findFirst({
      where: { cartId: currentCart.id, productId, customizationId: null },
    });
    const nextQuantity = (existing?.quantity || 0) + quantity;
    if (nextQuantity > product.stock) throw new ShoppingError(409, "Requested quantity exceeds available stock.");
    if (existing) {
      await transaction.cartItem.update({
        where: { id: existing.id },
        data: { quantity: nextQuantity, unitPrice: product.basePrice },
      });
    } else {
      await transaction.cartItem.create({
        data: { cartId: currentCart.id, productId, quantity, unitPrice: product.basePrice },
      });
    }
    await transaction.wishlistItem.delete({ where: { id: favorite.id } });
    return getCart(transaction, userId);
  });
  return { cart: serializeCart(cart), wishlist: await getCustomerWishlist(userId) };
}
