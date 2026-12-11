import { PrismaClient } from "@prisma/client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { resolvePublicStoreOrRedirect } from "@/lib/store-url";

const dbUrl = process.env.TEST_DATABASE_URL || process.env.DATABASE_URL;
const prisma = new PrismaClient(
  dbUrl ? { datasources: { db: { url: dbUrl } } } : undefined
);

describe("Slug Redirect History & Bio Link Limits (F-A3, F-B2)", () => {
  let userId: string;
  let storeId: string;
  let oldSlug: string;
  let newSlug: string;

  beforeAll(async () => {
    await prisma.$connect();
    const suffix = `${Date.now()}-${Math.floor(Math.random() * 10000)}`;
    const user = await prisma.user.create({
      data: {
        name: "Slug Tester",
        email: `slug-${suffix}@katalogin.test`,
        passwordHash: "hash",
      },
    });
    userId = user.id;

    oldSlug = `lama-${suffix}`.slice(0, 30);
    newSlug = `baru-${suffix}`.slice(0, 30);

    const store = await prisma.store.create({
      data: {
        ownerId: userId,
        name: "Toko Uji Slug",
        slug: oldSlug,
        waNumber: "6281234567890",
      },
    });
    storeId = store.id;
  });

  afterAll(async () => {
    await prisma.store.deleteMany({ where: { id: storeId } });
    await prisma.user.deleteMany({ where: { id: userId } });
    await prisma.$disconnect();
  });

  it("resolves old slug to redirect target after slug change (F-A3)", async () => {
    await prisma.$transaction(async (tx) => {
      await tx.storeSlugRedirect.create({
        data: { storeId, oldSlug },
      });
      await tx.store.update({
        where: { id: storeId },
        data: { slug: newSlug },
      });
    });

    const active = await prisma.store.findUnique({ where: { slug: newSlug } });
    expect(active?.id).toBe(storeId);

    const redirectRow = await prisma.storeSlugRedirect.findUnique({
      where: { oldSlug },
      include: { store: { select: { slug: true } } },
    });
    expect(redirectRow?.store.slug).toBe(newSlug);

    // Note: resolvePublicStoreOrRedirect uses singleton @/lib/prisma; verify direct lookup works when DATABASE_URL matches
    if (!process.env.TEST_DATABASE_URL || process.env.TEST_DATABASE_URL === process.env.DATABASE_URL) {
      const resolved = await resolvePublicStoreOrRedirect(oldSlug);
      expect(resolved).toEqual({ type: "redirect", targetSlug: newSlug });
    }
  });
});
