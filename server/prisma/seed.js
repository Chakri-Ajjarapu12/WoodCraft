import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const categories = [
  {
    name: "Beds",
    slug: "beds",
    description: "Solid-wood beds and bed frames for restful bedrooms.",
    image: "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1000&q=85",
  },
  {
    name: "Sofas",
    slug: "sofas",
    description: "Handcrafted wooden sofas for comfortable living spaces.",
    image: "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=1000&q=85",
  },
  {
    name: "Dining Tables",
    slug: "dining-tables",
    description: "Dining tables made for everyday meals and gatherings.",
    image: "https://images.unsplash.com/photo-1617806118233-18e1de247200?auto=format&fit=crop&w=1000&q=85",
  },
  {
    name: "Chairs",
    slug: "chairs",
    description: "Wooden dining, lounge and accent chairs.",
    image: "https://images.unsplash.com/photo-1598300056393-4aac492f4344?auto=format&fit=crop&w=1000&q=85",
  },
  {
    name: "Wardrobes",
    slug: "wardrobes",
    description: "Durable wardrobes with adaptable storage layouts.",
    image: "https://images.unsplash.com/photo-1595428774223-ef52624120d2?auto=format&fit=crop&w=1000&q=85",
  },
  {
    name: "TV Units",
    slug: "tv-units",
    description: "Stylish wooden media units for modern homes.",
    image: "https://images.unsplash.com/photo-1615529182904-14819c35db37?auto=format&fit=crop&w=1000&q=85",
  },
  {
    name: "Doors",
    slug: "doors",
    description: "Solid and decorative wooden doors.",
    image: "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1000&q=85",
  },
  {
    name: "Office Furniture",
    slug: "office-furniture",
    description: "Wooden desks and work furniture for productive spaces.",
    image: "https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=1000&q=85",
  },
];

const woodTypes = [
  ["Teak Wood", "Dense, durable hardwood with excellent weather resistance.", "1.3000"],
  ["Neem Wood", "Hard, naturally resilient timber with a warm appearance.", "1.0500"],
  ["Sheesham Wood", "Rich-grained hardwood known for strength and character.", "1.1800"],
  ["Mango Wood", "Renewable hardwood with varied natural grain and warm tones.", "1.0000"],
  ["Pine Wood", "Lightweight softwood with a clean, rustic look.", "0.8500"],
];

const productsByCategory = {
  beds: [
    ["Queen Platform Bed", "queen-platform-bed", "Minimal solid-wood queen platform bed with a low profile.", "36500.00"],
    ["Classic Storage Bed", "classic-storage-bed", "King-size demonstration bed with a sturdy frame and storage-ready design.", "48500.00"],
  ],
  sofas: [
    ["Three Seater Sofa", "three-seater-sofa", "Solid-wood three-seater sofa with classic proportions.", "42000.00"],
    ["Compact Two Seater Sofa", "compact-two-seater-sofa", "Space-conscious wooden loveseat for apartments and lounges.", "29500.00"],
  ],
  "dining-tables": [
    ["Six Seater Dining Table", "six-seater-dining-table", "Rectangular solid-wood dining table for family meals.", "38900.00"],
    ["Round Dining Table", "round-dining-table", "Pedestal dining table with a warm, inviting round top.", "34500.00"],
  ],
  chairs: [
    ["Dining Chair", "dining-chair", "Comfortable wooden dining chair with a supportive backrest.", "8900.00"],
    ["Lounge Accent Chair", "lounge-accent-chair", "Handcrafted accent chair for living rooms and reading corners.", "12500.00"],
  ],
  wardrobes: [
    ["Three Door Wardrobe", "three-door-wardrobe", "Three-door wardrobe with hanging and shelf storage.", "57500.00"],
    ["Sliding Door Wardrobe", "sliding-door-wardrobe", "Space-saving wardrobe with smooth sliding doors.", "52000.00"],
  ],
  "tv-units": [
    ["Wall Mounted TV Unit", "wall-mounted-tv-unit", "Modern wall-mounted wooden TV unit with storage.", "18500.00"],
    ["Floor Standing TV Console", "floor-standing-tv-console", "Long wooden media console with display and concealed storage.", "26500.00"],
  ],
  doors: [
    ["Panelled Teak Door", "panelled-teak-door", "Decorative panelled main-door design for durable entrances.", "22500.00"],
    ["Fluted Interior Door", "fluted-interior-door", "Contemporary fluted interior door with a natural wood finish.", "16800.00"],
  ],
  "office-furniture": [
    ["Executive Writing Desk", "executive-writing-desk", "Spacious wooden desk for executive and home offices.", "27900.00"],
    ["Compact Office Workstation", "compact-office-workstation", "Compact workstation with integrated storage.", "21500.00"],
  ],
};

const productImageByCategory = {
  beds: "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1000&q=85",
  sofas: "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=1000&q=85",
  "dining-tables": "https://images.unsplash.com/photo-1617806118233-18e1de247200?auto=format&fit=crop&w=1000&q=85",
  chairs: "https://images.unsplash.com/photo-1598300056393-4aac492f4344?auto=format&fit=crop&w=1000&q=85",
  wardrobes: "https://images.unsplash.com/photo-1595428774223-ef52624120d2?auto=format&fit=crop&w=1000&q=85",
  "tv-units": "https://images.unsplash.com/photo-1615529182904-14819c35db37?auto=format&fit=crop&w=1000&q=85",
  doors: "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1000&q=85",
  "office-furniture": "https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=1000&q=85",
};

async function main() {
  for (const category of categories) {
    await prisma.category.upsert({
      where: { slug: category.slug },
      update: {
        name: category.name,
        description: category.description,
        image: category.image,
        isActive: true,
      },
      create: { ...category, isActive: true },
    });
  }

  for (const [name, description, priceMultiplier] of woodTypes) {
    await prisma.woodType.upsert({
      where: { name },
      update: { description, priceMultiplier, isActive: true },
      create: { name, description, priceMultiplier, isActive: true },
    });
  }

  for (const category of categories) {
    const products = productsByCategory[category.slug];

    for (const [name, slug, description, basePrice] of products) {
      await prisma.product.upsert({
        where: { slug },
        update: {
          name,
          description,
          basePrice,
          thumbnail: productImageByCategory[category.slug],
          isCustomizable: true,
          isActive: true,
          category: { connect: { slug: category.slug } },
        },
        create: {
          name,
          slug,
          description,
          basePrice,
          stock: 25,
          thumbnail: productImageByCategory[category.slug],
          isCustomizable: true,
          isActive: true,
          category: { connect: { slug: category.slug } },
        },
      });
    }
  }

  if (process.env.NODE_ENV !== "production") {
    const seedAccounts = [
      {
        email: process.env.ADMIN_SEED_EMAIL,
        password: process.env.ADMIN_SEED_PASSWORD,
        phone: "+910000000001",
        name: "WoodCraft Admin",
        role: "ADMIN",
      },
      {
        email: process.env.WORKER_SEED_EMAIL,
        password: process.env.WORKER_SEED_PASSWORD,
        phone: "+910000000002",
        name: "WoodCraft Worker",
        role: "WORKER",
      },
    ];

    for (const account of seedAccounts) {
      if (!account.email || !account.password || account.password.includes("replace-with")) continue;
      await prisma.user.upsert({
        where: { email: account.email },
        update: { name: account.name, role: account.role, isActive: true },
        create: {
          name: account.name,
          email: account.email,
          phone: account.phone,
          role: account.role,
          isActive: true,
          passwordHash: await bcrypt.hash(account.password, 12),
        },
      });
    }
  }

  console.log("WoodCraft demonstration categories, wood types and products seeded.");
}

main()
  .catch((error) => {
    console.error("WoodCraft seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
