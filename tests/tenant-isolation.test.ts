import { PrismaClient } from "@prisma/client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { executeCheckout } from "@/lib/checkout";
import { getOwnedOrderDetail, TenantForbiddenError } from "@/lib/tenant-orders";

const dbUrl = process.env.TEST_DATABASE_URL || process.env.DATABASE_URL;
const prisma = new PrismaClient(
  dbUrl ? { datasources: { db: { url: dbUrl } } } : undefined
);

describe("Tenant Isolation for Orders (AC-6, NF-4)", () => {
  let storeAId: string;
  let storeBId: string;
  let userAId: string;
  let userBId: string;
  let orderAId: string;

  beforeAll(async () => {
    await prisma.$connect();
    const suffix = `${Date.now()}-${Math.floor(Math.random() * 10000)}`;

    const [userA, userB] = await Promise.all([
      prisma.user.create({
        data: {
          name: "Penjual A",
          email: `a-${suffix}@katalogin.test`,
          passwordHash: "hash",
        },
      }),
      prisma.user.create({
        data: {
          name: "Penjual B",
          email: `b-${suffix}@katalogin.test`,
          passwordHash: "hash",
        },
      }),
    ]);
    userAId = userA.id;
    userBId = userB.id;

    const storeASlug = `toko-a-${suffix}`.slice(0, 30);
    const storeBSlug = `toko-b-${suffix}`.slice(0, 30);

    const [storeA, storeB] = await Promise.all([
      prisma.store.create({
        data: {
          ownerId: userAId,
          name: "Toko A",
          slug: storeASlug,
          waNumber: "6281111111111",
        },
      }),
      prisma.store.create({
        data: {
          ownerId: userBId,
          name: "Toko B",
          slug: storeBSlug,
          waNumber: "6282222222222",
        },
      }),
    ]);
    storeAId = storeA.id;
    storeBId = storeB.id;

    const prodA = await prisma.product.create({
      data: {
        storeId: storeAId,
        name: "Produk Toko A",
        slug: `produk-a-${suffix}`,
        basePrice: 15000,
        variants: {
          create: [{ name: "Standar", stock: 5 }],
        },
      },
      include: { variants: true },
    });

    const checkout = await executeCheckout(prisma, {
      storeSlug: storeASlug,
      idempotencyKey: `iso-${suffix}`,
      buyerName: "Pembeli Rahasia",
      buyerWa: "6289999999999",
      fulfillment: "pickup",
      items: [
        {
          variantId: prodA.variants[0].id,
          qty: 1,
          expectedUnitPrice: 15000,
        },
      ],
    });
    orderAId = checkout.order.id;
  });

  afterAll(async () => {
    await prisma.store.deleteMany({ where: { id: { in: [storeAId, storeBId] } } });
    await prisma.user.deleteMany({ where: { id: { in: [userAId, userBId] } } });
    await prisma.$disconnect();
  });

  it("allows owner A to access store A order, and blocks owner B with 403", async () => {
    const ownOrder = await getOwnedOrderDetail(prisma, orderAId, storeAId);
    expect(ownOrder.id).toBe(orderAId);

    await expect(getOwnedOrderDetail(prisma, orderAId, storeBId)).rejects.toThrow(
      TenantForbiddenError
    );
    await expect(getOwnedOrderDetail(prisma, orderAId, storeBId)).rejects.toMatchObject({
      statusCode: 403,
    });
  });

  it("returns 404 when order does not exist", async () => {
    await expect(
      getOwnedOrderDetail(prisma, "non-existent-order-id", storeAId)
    ).rejects.toMatchObject({
      statusCode: 404,
    });
  });
});
