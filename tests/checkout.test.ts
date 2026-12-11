import { PrismaClient } from "@prisma/client";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  CheckoutError,
  executeCheckout,
  validateCartForStore,
} from "@/lib/checkout";

const dbUrl = process.env.TEST_DATABASE_URL || process.env.DATABASE_URL;
const prisma = new PrismaClient(
  dbUrl ? { datasources: { db: { url: dbUrl } } } : undefined
);

describe("Checkout, Row Locking, Price Re-validation & Idempotency", () => {
  let storeId: string;
  let storeSlug: string;
  let finiteVariantId: string;
  let unlimitedVariantId: string;

  beforeAll(async () => {
    await prisma.$connect();

    const suffix = `${Date.now()}-${Math.floor(Math.random() * 10000)}`;
    const user = await prisma.user.create({
      data: {
        name: "Test Merchant",
        email: `merchant-${suffix}@katalogin.test`,
        passwordHash: "hashed",
      },
    });

    storeSlug = `toko-uji-${suffix}`.slice(0, 30);
    const store = await prisma.store.create({
      data: {
        ownerId: user.id,
        name: "Toko Uji Konkurensi",
        slug: storeSlug,
        waNumber: "6281234567890",
        isOpen: true,
        minOrder: 0,
        orderExpiryHours: 24,
      },
    });
    storeId = store.id;

    const product = await prisma.product.create({
      data: {
        storeId,
        name: "Kopi Susu Spesial",
        slug: `kopi-susu-${suffix}`,
        basePrice: 20000,
        isActive: true,
        variants: {
          create: [
            { name: "250ml", price: 22000, stock: 1, isActive: true, sortOrder: 0 },
            { name: "Pre-Order", price: 30000, stock: null, isActive: true, sortOrder: 1 },
          ],
        },
      },
      include: { variants: { orderBy: { sortOrder: "asc" } } },
    });

    finiteVariantId = product.variants[0].id;
    unlimitedVariantId = product.variants[1].id;
  });

  beforeEach(async () => {
    await prisma.order.deleteMany({ where: { storeId } });
    await prisma.store.update({
      where: { id: storeId },
      data: { isOpen: true, minOrder: 0 },
    });
    await prisma.variant.update({
      where: { id: finiteVariantId },
      data: { price: 22000, stock: 1, isActive: true },
    });
  });

  afterAll(async () => {
    const store = await prisma.store.findUnique({
      where: { id: storeId },
      select: { ownerId: true },
    });
    await prisma.store.deleteMany({ where: { id: storeId } });
    if (store) {
      await prisma.user.deleteMany({ where: { id: store.ownerId } });
    }
    await prisma.$disconnect();
  });

  it("AC-1: allows only 1 order and returns 409 when 2 buyers checkout last 1 stock concurrently", async () => {
    const results = await Promise.allSettled([
      executeCheckout(prisma, {
        storeSlug,
        idempotencyKey: `key-a-${Date.now()}`,
        buyerName: "Pembeli Satu",
        buyerWa: "6281111111111",
        fulfillment: "pickup",
        items: [{ variantId: finiteVariantId, qty: 1, expectedUnitPrice: 22000 }],
      }),
      executeCheckout(prisma, {
        storeSlug,
        idempotencyKey: `key-b-${Date.now()}`,
        buyerName: "Pembeli Dua",
        buyerWa: "6282222222222",
        fulfillment: "pickup",
        items: [{ variantId: finiteVariantId, qty: 1, expectedUnitPrice: 22000 }],
      }),
    ]);

    const fulfilled = results.filter((r) => r.status === "fulfilled");
    const rejected = results.filter((r) => r.status === "rejected");

    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);

    const err = (rejected[0] as PromiseRejectedResult).reason;
    expect(err).toBeInstanceOf(CheckoutError);
    expect((err as CheckoutError).statusCode).toBe(409);
    expect((err as CheckoutError).code).toBe("INSUFFICIENT_STOCK");

    const updatedVariant = await prisma.variant.findUnique({
      where: { id: finiteVariantId },
    });
    expect(updatedVariant?.stock).toBe(0);
  });

  it("AC-8: detects server price change and blocks checkout until buyer confirms updated price", async () => {
    await prisma.variant.update({
      where: { id: finiteVariantId },
      data: { price: 28000 },
    });

    const cartCheck = await validateCartForStore(prisma, storeSlug, [
      { variantId: finiteVariantId, qty: 1, expectedUnitPrice: 22000 },
    ]);
    expect(cartCheck.valid).toBe(false);
    expect(cartCheck.priceChanges).toHaveLength(1);
    expect(cartCheck.priceChanges[0]).toMatchObject({
      expectedUnitPrice: 22000,
      actualUnitPrice: 28000,
    });

    await expect(
      executeCheckout(prisma, {
        storeSlug,
        idempotencyKey: `key-price-old-${Date.now()}`,
        buyerName: "Pembeli Tiga",
        buyerWa: "6283333333333",
        fulfillment: "pickup",
        items: [{ variantId: finiteVariantId, qty: 1, expectedUnitPrice: 22000 }],
      })
    ).rejects.toMatchObject({
      statusCode: 409,
      code: "PRICE_CHANGED",
    });

    const ordersCountAfterReject = await prisma.order.count({ where: { storeId } });
    expect(ordersCountAfterReject).toBe(0);

    // After buyer confirms updated price (28000), order succeeds
    const confirmed = await executeCheckout(prisma, {
      storeSlug,
      idempotencyKey: `key-price-new-${Date.now()}`,
      buyerName: "Pembeli Tiga",
      buyerWa: "6283333333333",
      fulfillment: "pickup",
      items: [{ variantId: finiteVariantId, qty: 1, expectedUnitPrice: 28000 }],
    });
    expect(confirmed.order.total).toBe(28000);
    expect(confirmed.order.items[0].unitPrice).toBe(28000);
  });

  it("AC-10: creates only one order when two submits share the same idempotencyKey", async () => {
    const key = `idem-key-${Date.now()}`;
    const [first, second] = await Promise.all([
      executeCheckout(prisma, {
        storeSlug,
        idempotencyKey: key,
        buyerName: "Pembeli Empat",
        buyerWa: "6284444444444",
        fulfillment: "pickup",
        items: [{ variantId: finiteVariantId, qty: 1, expectedUnitPrice: 22000 }],
      }),
      executeCheckout(prisma, {
        storeSlug,
        idempotencyKey: key,
        buyerName: "Pembeli Empat",
        buyerWa: "6284444444444",
        fulfillment: "pickup",
        items: [{ variantId: finiteVariantId, qty: 1, expectedUnitPrice: 22000 }],
      }),
    ]);

    expect(first.order.id).toBe(second.order.id);
    expect(first.order.code).toBe(second.order.code);

    const totalOrders = await prisma.order.count({ where: { storeId } });
    expect(totalOrders).toBe(1);

    const variant = await prisma.variant.findUnique({ where: { id: finiteVariantId } });
    expect(variant?.stock).toBe(0);
  });

  it("supports unlimited (null) stock and rejects when store is closed (F-C4, F-B4)", async () => {
    const unlimitedOrder = await executeCheckout(prisma, {
      storeSlug,
      idempotencyKey: `key-unlimited-${Date.now()}`,
      buyerName: "Pembeli Lima",
      buyerWa: "6285555555555",
      fulfillment: "pickup",
      items: [{ variantId: unlimitedVariantId, qty: 5, expectedUnitPrice: 30000 }],
    });
    expect(unlimitedOrder.order.total).toBe(150000);

    const stillNull = await prisma.variant.findUnique({
      where: { id: unlimitedVariantId },
    });
    expect(stillNull?.stock).toBeNull();

    await prisma.store.update({
      where: { id: storeId },
      data: { isOpen: false },
    });

    await expect(
      executeCheckout(prisma, {
        storeSlug,
        idempotencyKey: `key-closed-${Date.now()}`,
        buyerName: "Pembeli Enam",
        buyerWa: "6286666666666",
        fulfillment: "pickup",
        items: [{ variantId: unlimitedVariantId, qty: 1, expectedUnitPrice: 30000 }],
      })
    ).rejects.toMatchObject({
      statusCode: 409,
      code: "STORE_CLOSED",
    });
  });
});
