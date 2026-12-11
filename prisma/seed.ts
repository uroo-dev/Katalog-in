import fs from "fs/promises";
import path from "path";
import bcrypt from "bcryptjs";
import sharp from "sharp";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function ensureSeedImage(
  storeId: string,
  filename: string,
  bgHex: string,
  label: string
): Promise<string> {
  const dir = path.resolve(process.cwd(), "storage", "uploads", storeId);
  await fs.mkdir(dir, { recursive: true });
  const targetPath = path.join(dir, filename);

  const safeLabel = label
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

  const svg = `<svg width="800" height="800" xmlns="http://www.w3.org/2000/svg">
    <rect width="800" height="800" fill="${bgHex}"/>
    <circle cx="400" cy="360" r="150" fill="rgba(255,255,255,0.16)"/>
    <text x="400" y="610" text-anchor="middle" fill="#ffffff" font-size="42" font-family="sans-serif" font-weight="bold">${safeLabel}</text>
  </svg>`;

  const webpBuffer = await sharp(Buffer.from(svg)).webp({ quality: 85 }).toBuffer();
  await fs.writeFile(targetPath, webpBuffer);
  return `/api/uploads/${storeId}/${filename}`;
}

async function main() {
  const passwordHash = await bcrypt.hash("katalogin123", 10);

  const owner1 = await prisma.user.upsert({
    where: { email: "senja@katalogin.id" },
    update: {},
    create: {
      name: "Bima Pratama",
      email: "senja@katalogin.id",
      passwordHash,
    },
  });

  const owner2 = await prisma.user.upsert({
    where: { email: "rara@katalogin.id" },
    update: {},
    create: {
      name: "Rara Wijaya",
      email: "rara@katalogin.id",
      passwordHash,
    },
  });

  const store1 = await prisma.store.upsert({
    where: { slug: "kopi-senja" },
    update: {},
    create: {
      ownerId: owner1.id,
      name: "Kopi Senja Nusantara",
      slug: "kopi-senja",
      waNumber: "6281234567890",
      bio: "Kopi susu aren racikan segar setiap pagi. Pengiriman area Jakarta Selatan atau ambil di kedai.",
      isOpen: true,
      openHours: { summary: "Setiap hari, 08.00 - 21.00 WIB" },
      minOrder: 0,
      orderExpiryHours: 24,
      paymentInfo: {
        bank: "BCA",
        account_no: "5420987612",
        account_name: "Bima Pratama",
      },
    },
  });

  const store2 = await prisma.store.upsert({
    where: { slug: "dapur-rara" },
    update: {},
    create: {
      ownerId: owner2.id,
      name: "Dapur Rara Bakehouse",
      slug: "dapur-rara",
      waNumber: "6281987654321",
      bio: "Kue kering rumahan dan hampers lebaran tanpa pengawet. Made fresh by order.",
      isOpen: true,
      openHours: { summary: "Senin - Sabtu, 09.00 - 17.00 WIB" },
      minOrder: 25000,
      orderExpiryHours: 24,
    },
  });

  const [logo1, imgKopi, imgMatcha, imgBrownies, logo2, imgNastar] = await Promise.all([
    ensureSeedImage(store1.id, "00000000-0000-0000-0000-000000000001.webp", "#065f46", "KOPI SENJA"),
    ensureSeedImage(store1.id, "00000000-0000-0000-0000-000000000002.webp", "#78350f", "KOPI AREN"),
    ensureSeedImage(store1.id, "00000000-0000-0000-0000-000000000003.webp", "#15803d", "MATCHA"),
    ensureSeedImage(store1.id, "00000000-0000-0000-0000-000000000004.webp", "#451a03", "BROWNIES"),
    ensureSeedImage(store2.id, "00000000-0000-0000-0000-000000000011.webp", "#9a3412", "DAPUR RARA"),
    ensureSeedImage(store2.id, "00000000-0000-0000-0000-000000000012.webp", "#b45309", "NASTAR"),
  ]);

  await prisma.store.update({
    where: { id: store1.id },
    data: { logoPath: logo1 },
  });
  await prisma.store.update({
    where: { id: store2.id },
    data: { logoPath: logo2 },
  });

  const existingLinks = await prisma.storeLink.count({ where: { storeId: store1.id } });
  if (existingLinks === 0) {
    await prisma.storeLink.createMany({
      data: [
        {
          storeId: store1.id,
          type: "instagram",
          label: "Instagram @kopisenja.jkt",
          url: "https://instagram.com/kopisenja.jkt",
          sortOrder: 0,
          isVisible: true,
        },
        {
          storeId: store1.id,
          type: "wa",
          label: "Tanya Pesanan Partai Besar",
          url: "https://wa.me/6281234567890",
          sortOrder: 1,
          isVisible: true,
        },
        {
          storeId: store1.id,
          type: "website",
          label: "Lokasi Kedai Kemang",
          url: "https://maps.google.com/?q=Kemang+Jakarta+Selatan",
          sortOrder: 2,
          isVisible: true,
        },
      ],
    });
  }

  const catMinuman = await prisma.category.upsert({
    where: { storeId_slug: { storeId: store1.id, slug: "minuman" } },
    update: {},
    create: { storeId: store1.id, name: "Minuman", slug: "minuman", sortOrder: 0 },
  });
  const catSnack = await prisma.category.upsert({
    where: { storeId_slug: { storeId: store1.id, slug: "pendamping" } },
    update: {},
    create: { storeId: store1.id, name: "Pendamping", slug: "pendamping", sortOrder: 1 },
  });

  const existingProducts1 = await prisma.product.count({ where: { storeId: store1.id } });
  if (existingProducts1 === 0) {
    await prisma.product.create({
      data: {
        storeId: store1.id,
        categoryId: catMinuman.id,
        name: "Es Kopi Susu Aren",
        slug: "es-kopi-susu-aren",
        description: "House blend arabika dan robusta dengan susu segar serta gula aren organik.",
        basePrice: 22000,
        isActive: true,
        images: { create: [{ path: imgKopi, sortOrder: 0 }] },
        variants: {
          create: [
            { name: "250ml", price: 22000, stock: 12, sortOrder: 0 },
            { name: "1 Liter", price: 78000, stock: 3, sortOrder: 1 },
          ],
        },
      },
    });

    await prisma.product.create({
      data: {
        storeId: store1.id,
        categoryId: catMinuman.id,
        name: "Uji Matcha Latte",
        slug: "uji-matcha-latte",
        description: "Ceremonial matcha Jepang dengan susu oat atau fresh milk.",
        basePrice: 28000,
        isActive: true,
        images: { create: [{ path: imgMatcha, sortOrder: 0 }] },
        variants: {
          create: [
            { name: "Fresh Milk", price: 28000, stock: 8, sortOrder: 0 },
            { name: "Oat Milk", price: 34000, stock: 2, sortOrder: 1 },
          ],
        },
      },
    });

    await prisma.product.create({
      data: {
        storeId: store1.id,
        categoryId: catSnack.id,
        name: "Fudge Brownies Panggang",
        slug: "fudge-brownies-panggang",
        description: "Dibuat segar berdasarkan pesanan (made-to-order) setiap sore.",
        basePrice: 45000,
        isActive: true,
        images: { create: [{ path: imgBrownies, sortOrder: 0 }] },
        variants: {
          create: [{ name: "Standar", price: null, stock: null, sortOrder: 0 }],
        },
      },
    });
  }

  const existingProducts2 = await prisma.product.count({ where: { storeId: store2.id } });
  if (existingProducts2 === 0) {
    await prisma.product.create({
      data: {
        storeId: store2.id,
        name: "Nastar Wijsman Toples 500g",
        slug: "nastar-wijsman-500g",
        description: "Selai nanas madu buatan sendiri dengan mentega Wijsman asli.",
        basePrice: 125000,
        isActive: true,
        images: { create: [{ path: imgNastar, sortOrder: 0 }] },
        variants: {
          create: [{ name: "Standar", price: null, stock: 5, sortOrder: 0 }],
        },
      },
    });
  }

  console.log("Seed selesai: toko kopi-senja dan dapur-rara siap digunakan.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
