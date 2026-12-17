import { prisma } from "../config/database.js";

const asPositiveInteger = (value, fallback, maximum) => {
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed) || parsed < 1) return fallback;
  return Math.min(parsed, maximum);
};

const getSort = (sort) => {
  const sorts = {
    price_asc: { basePrice: "asc" },
    price_desc: { basePrice: "desc" },
    newest: { createdAt: "desc" },
    name_asc: { name: "asc" },
  };
  return sorts[sort] || { createdAt: "desc" };
};

const serializeProduct = (product) => ({
  ...product,
  basePrice: product.basePrice?.toString(),
  price: product.basePrice?.toString(),
});

export async function getProducts(request, response, next) {
  try {
    const page = asPositiveInteger(request.query.page, 1, 10000);
    const limit = asPositiveInteger(request.query.limit, 12, 100);
    const minPrice = request.query.minPrice ? Number(request.query.minPrice) : undefined;
    const maxPrice = request.query.maxPrice ? Number(request.query.maxPrice) : undefined;

    if ((minPrice !== undefined && (!Number.isFinite(minPrice) || minPrice < 0)) ||
        (maxPrice !== undefined && (!Number.isFinite(maxPrice) || maxPrice < 0)) ||
        (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice)) {
      return response.status(400).json({
        success: false,
        message: "Invalid price range.",
      });
    }

    const search = typeof request.query.search === "string" ? request.query.search.trim() : "";
    const category = typeof request.query.category === "string" ? request.query.category.trim() : "";
    const woodType = typeof request.query.woodType === "string" ? request.query.woodType.trim() : "";
    const availability = request.query.availability;

    const where = {
      isActive: true,
      ...(availability === "in_stock" ? { stock: { gt: 0 } } : {}),
      ...(category ? { category: { slug: category } } : {}),
      ...(minPrice !== undefined || maxPrice !== undefined
        ? { basePrice: { ...(minPrice !== undefined ? { gte: minPrice } : {}), ...(maxPrice !== undefined ? { lte: maxPrice } : {}) } }
        : {}),
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: "insensitive" } },
              { description: { contains: search, mode: "insensitive" } },
              { category: { name: { contains: search, mode: "insensitive" } } },
            ],
          }
        : {}),
      ...(woodType
        ? { customizations: { some: { woodType: { name: { equals: woodType, mode: "insensitive" } } } } }
        : {}),
    };

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        include: {
          category: true,
          images: { orderBy: { displayOrder: "asc" } },
          reviews: { select: { rating: true } },
        },
        orderBy: getSort(request.query.sort),
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.product.count({ where }),
    ]);

    const data = products.map((product) => {
      const ratings = product.reviews.map((review) => review.rating);
      const rating = ratings.length
        ? ratings.reduce((sum, value) => sum + value, 0) / ratings.length
        : null;
      return {
        ...serializeProduct(product),
        category: product.category,
        categoryName: product.category.name,
        woodType: "Available wood options",
        rating,
        reviewCount: ratings.length,
        oldPrice: null,
      };
    });

    return response.status(200).json({
      success: true,
      data,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function getProductById(request, response, next) {
  try {
    const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (!uuidPattern.test(request.params.id)) {
      return response.status(404).json({
        success: false,
        message: "Product not found.",
      });
    }

    const product = await prisma.product.findUnique({
      where: { id: request.params.id },
      include: {
        category: true,
        images: { orderBy: { displayOrder: "asc" } },
        reviews: {
          include: { user: { select: { name: true } } },
          orderBy: { createdAt: "desc" },
          take: 10,
        },
      },
    });

    if (!product || !product.isActive) {
      return response.status(404).json({
        success: false,
        message: "Product not found.",
      });
    }

    const ratings = product.reviews.map((review) => review.rating);
    const rating = ratings.length
      ? ratings.reduce((sum, value) => sum + value, 0) / ratings.length
      : null;

    const [woodTypes, relatedProducts] = await Promise.all([
      prisma.woodType.findMany({
        where: { isActive: true },
        orderBy: { name: "asc" },
      }),
      prisma.product.findMany({
        where: { isActive: true, categoryId: product.categoryId, id: { not: product.id } },
        include: { category: true, images: { orderBy: { displayOrder: "asc" } }, reviews: true },
        take: 4,
      }),
    ]);

    return response.status(200).json({
      success: true,
      data: {
        ...serializeProduct(product),
        categoryName: product.category.name,
        category: product.category,
        woodTypes: woodTypes.map((wood) => ({ ...wood, priceMultiplier: wood.priceMultiplier.toString() })),
        rating,
        reviewCount: ratings.length,
        relatedProducts: relatedProducts.map(serializeProduct),
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function getCategories(_request, response, next) {
  try {
    const categories = await prisma.category.findMany({
      where: { isActive: true },
      include: { _count: { select: { products: { where: { isActive: true } } } } },
      orderBy: { name: "asc" },
    });
    return response.status(200).json({
      success: true,
      data: categories.map((category) => ({
        ...category,
        productCount: category._count.products,
      })),
    });
  } catch (error) {
    next(error);
  }
}

export async function getWoodTypes(_request, response, next) {
  try {
    const woodTypes = await prisma.woodType.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
    });
    return response.status(200).json({
      success: true,
      data: woodTypes.map((wood) => ({ ...wood, priceMultiplier: wood.priceMultiplier.toString() })),
    });
  } catch (error) {
    next(error);
  }
}
