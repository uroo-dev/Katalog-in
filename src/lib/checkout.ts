import crypto from "crypto";
import { Prisma, type PrismaClient } from "@prisma/client";
import type { FulfillmentType } from "@/lib/validators";

export type CheckoutErrorCode =
  | "STORE_NOT_FOUND"
  | "STORE_CLOSED"
  | "ITEM_UNAVAILABLE"
  | "PRICE_CHANGED"
  | "INSUFFICIENT_STOCK"
  | "MIN_ORDER_NOT_MET";

export interface InsufficientStockDetail {
  variantId: string;
  productName: string;
  variantName: string;
  requestedQty: number;
  availableStock: number;
}

export interface PriceChangeDetail {
  variantId: string;
  productName: string;
  variantName: string;
  expectedUnitPrice: number;
  actualUnitPrice: number;
}

export interface UnavailableItemDetail {
  variantId: string;
}

export class CheckoutError extends Error {
  constructor(
    public statusCode: number,
    public code: CheckoutErrorCode,
    message: string,
    public details?: {
      insufficientStockItems?: InsufficientStockDetail[];
      priceChanges?: PriceChangeDetail[];
      unavailableItems?: UnavailableItemDetail[];
      minOrder?: number;
      currentTotal?: number;
    }
  ) {
    super(message);
    this.name = "CheckoutError";
  }
}

interface LockedVariantRow {
  variantId: string;
  variantName: string;
  variantPrice: number | null;
  stock: number | null;
  variantActive: boolean;
  productId: string;
  storeId: string;
  productName: string;
  basePrice: number;
  productActive: boolean;
}

export interface CartValidationItemInput {
  variantId: string;
  qty: number;
  expectedUnitPrice?: number;
}

export interface CartValidationResult {
  valid: boolean;
  isOpen: boolean;
  minOrder: number;
  subtotal: number;
  items: Array<{
    variantId: string;
    productId: string;
    productName: string;
    variantName: string;
    unitPrice: number;
    qty: number;
    lineTotal: number;
    stock: number | null;
    priceChanged: boolean;
    expectedUnitPrice?: number;
  }>;
  unavailableVariantIds: string[];
  priceChanges: PriceChangeDetail[];
  insufficientStockItems: InsufficientStockDetail[];
}

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function generateOrderCode(length = 10): string {
  const bytes = crypto.randomBytes(length);
  let out = "";
  for (let i = 0; i < length; i++) {
    out += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  }
  return out;
}

/**
 * Aggregates duplicate variantIds into combined quantities so lock checks and stock updates are exact.
 */
function mergeCartItems(
  items: CartValidationItemInput[]
): Array<{ variantId: string; qty: number; expectedUnitPrice?: number }> {
  const map = new Map<string, { variantId: string; qty: number; expectedUnitPrice?: number }>();
  for (const item of items) {
    const existing = map.get(item.variantId);
    if (existing) {
      existing.qty += item.qty;
      if (item.expectedUnitPrice !== undefined) {
        existing.expectedUnitPrice = item.expectedUnitPrice;
      }
    } else {
      map.set(item.variantId, {
        variantId: item.variantId,
        qty: item.qty,
        expectedUnitPrice: item.expectedUnitPrice,
      });
    }
  }
  return Array.from(map.values()).sort((a, b) => a.variantId.localeCompare(b.variantId));
}

/**
 * Re-validates buyer cart items against authoritative server pricing, activity, and stock (PRD F-D3, AC-8).
 */
export async function validateCartForStore(
  db: PrismaClient,
  storeSlug: string,
  rawItems: CartValidationItemInput[]
): Promise<CartValidationResult> {
  const store = await db.store.findUnique({
    where: { slug: storeSlug },
    select: { id: true, isOpen: true, minOrder: true },
  });

  if (!store) {
    throw new CheckoutError(404, "STORE_NOT_FOUND", "Toko tidak ditemukan");
  }

  const merged = mergeCartItems(rawItems);
  const variants = await db.variant.findMany({
    where: { id: { in: merged.map((i) => i.variantId) } },
    include: {
      product: {
        select: {
          id: true,
          storeId: true,
          name: true,
          basePrice: true,
          isActive: true,
        },
      },
    },
  });

  const variantMap = new Map(variants.map((v) => [v.id, v]));
  const unavailableVariantIds: string[] = [];
  const priceChanges: PriceChangeDetail[] = [];
  const insufficientStockItems: InsufficientStockDetail[] = [];
  const validItems: CartValidationResult["items"] = [];
  let subtotal = 0;

  for (const reqItem of merged) {
    const variant = variantMap.get(reqItem.variantId);
    if (
      !variant ||
      variant.product.storeId !== store.id ||
      !variant.isActive ||
      !variant.product.isActive
    ) {
      unavailableVariantIds.push(reqItem.variantId);
      continue;
    }

    const unitPrice = variant.price ?? variant.product.basePrice;
    const priceChanged =
      reqItem.expectedUnitPrice !== undefined && reqItem.expectedUnitPrice !== unitPrice;

    if (priceChanged) {
      priceChanges.push({
        variantId: variant.id,
        productName: variant.product.name,
        variantName: variant.name,
        expectedUnitPrice: reqItem.expectedUnitPrice!,
        actualUnitPrice: unitPrice,
      });
    }

    if (variant.stock !== null && variant.stock < reqItem.qty) {
      insufficientStockItems.push({
        variantId: variant.id,
        productName: variant.product.name,
        variantName: variant.name,
        requestedQty: reqItem.qty,
        availableStock: variant.stock,
      });
    }

    const lineTotal = unitPrice * reqItem.qty;
    subtotal += lineTotal;

    validItems.push({
      variantId: variant.id,
      productId: variant.product.id,
      productName: variant.product.name,
      variantName: variant.name,
      unitPrice,
      qty: reqItem.qty,
      lineTotal,
      stock: variant.stock,
      priceChanged,
      expectedUnitPrice: reqItem.expectedUnitPrice,
    });
  }

  const valid =
    store.isOpen &&
    unavailableVariantIds.length === 0 &&
    priceChanges.length === 0 &&
    insufficientStockItems.length === 0 &&
    subtotal >= store.minOrder &&
    validItems.length > 0;

  return {
    valid,
    isOpen: store.isOpen,
    minOrder: store.minOrder,
    subtotal,
    items: validItems,
    unavailableVariantIds,
    priceChanges,
    insufficientStockItems,
  };
}

export interface ExecuteCheckoutParams {
  storeSlug: string;
  idempotencyKey: string;
  buyerName: string;
  buyerWa: string;
  fulfillment: FulfillmentType;
  address?: string | null;
  note?: string | null;
  items: Array<{
    variantId: string;
    qty: number;
    expectedUnitPrice: number;
  }>;
}

export interface ExecuteCheckoutResult {
  order: {
    id: string;
    code: string;
    seqNo: number;
    storeId: string;
    buyerName: string;
    buyerWa: string;
    fulfillment: FulfillmentType;
    address: string | null;
    note: string | null;
    subtotal: number;
    total: number;
    status: string;
    expiresAt: Date;
    items: Array<{
      id: string;
      variantId: string | null;
      productName: string;
      variantName: string;
      unitPrice: number;
      qty: number;
      lineTotal: number;
    }>;
  };
  store: {
    id: string;
    name: string;
    slug: string;
    waNumber: string;
  };
  isIdempotentReplay: boolean;
}

/**
 * Executes order creation in a single DB transaction using SELECT ... FOR UPDATE row locking
 * (PRD section 11, AC-1, AC-8, AC-10).
 */
export async function executeCheckout(
  db: PrismaClient,
  params: ExecuteCheckoutParams
): Promise<ExecuteCheckoutResult> {
  const store = await db.store.findUnique({
    where: { slug: params.storeSlug },
    select: {
      id: true,
      name: true,
      slug: true,
      waNumber: true,
      isOpen: true,
      orderExpiryHours: true,
      minOrder: true,
    },
  });

  if (!store) {
    throw new CheckoutError(404, "STORE_NOT_FOUND", "Toko tidak ditemukan");
  }

  // Fast-path idempotency check (AC-10)
  const existingOrder = await db.order.findUnique({
    where: {
      storeId_idempotencyKey: {
        storeId: store.id,
        idempotencyKey: params.idempotencyKey,
      },
    },
    include: { items: true },
  });

  if (existingOrder) {
    return {
      order: {
        ...existingOrder,
        fulfillment: existingOrder.fulfillment as FulfillmentType,
      },
      store: {
        id: store.id,
        name: store.name,
        slug: store.slug,
        waNumber: store.waNumber,
      },
      isIdempotentReplay: true,
    };
  }

  if (!store.isOpen) {
    throw new CheckoutError(409, "STORE_CLOSED", "Toko sedang tutup");
  }

  const mergedItems = mergeCartItems(params.items);
  const variantIds = mergedItems.map((i) => i.variantId);

  try {
    const createdOrder = await db.$transaction(
      async (tx) => {
        // Lock store row first to serialize concurrent requests & seq_no safely without deadlocks
        const lockedStore = await tx.$queryRaw<Array<{ id: string; isOpen: boolean }>>`
          SELECT id, is_open AS "isOpen"
          FROM stores
          WHERE id = ${store.id}
          FOR UPDATE
        `;
        if (!lockedStore[0]) {
          throw new CheckoutError(404, "STORE_NOT_FOUND", "Toko tidak ditemukan");
        }

        // Re-check idempotency AFTER acquiring the store lock so ReadCommitted sees any just-committed order (AC-10)
        const insideExisting = await tx.order.findUnique({
          where: {
            storeId_idempotencyKey: {
              storeId: store.id,
              idempotencyKey: params.idempotencyKey,
            },
          },
          include: { items: true },
        });
        if (insideExisting) {
          return { order: insideExisting, replay: true };
        }

        if (!lockedStore[0].isOpen) {
          throw new CheckoutError(409, "STORE_CLOSED", "Toko sedang tutup");
        }

        // Lock variant rows in sorted id order (PRD section 11 step 1)
        const lockedVariants = await tx.$queryRaw<LockedVariantRow[]>`
          SELECT
            v.id AS "variantId",
            v.name AS "variantName",
            v.price AS "variantPrice",
            v.stock AS "stock",
            v.is_active AS "variantActive",
            p.id AS "productId",
            p.store_id AS "storeId",
            p.name AS "productName",
            p.base_price AS "basePrice",
            p.is_active AS "productActive"
          FROM variants v
          INNER JOIN products p ON p.id = v.product_id
          WHERE v.id IN (${Prisma.join(variantIds)})
          ORDER BY v.id ASC
          FOR UPDATE OF v
        `;

        const variantMap = new Map(lockedVariants.map((r) => [r.variantId, r]));
        const unavailableItems: UnavailableItemDetail[] = [];
        const priceChanges: PriceChangeDetail[] = [];
        const insufficientStockItems: InsufficientStockDetail[] = [];

        const preparedItems: Array<{
          variantId: string;
          productName: string;
          variantName: string;
          unitPrice: number;
          qty: number;
          lineTotal: number;
          hasFiniteStock: boolean;
        }> = [];

        for (const reqItem of mergedItems) {
          const row = variantMap.get(reqItem.variantId);
          if (!row || row.storeId !== store.id || !row.variantActive || !row.productActive) {
            unavailableItems.push({ variantId: reqItem.variantId });
            continue;
          }

          const unitPrice = row.variantPrice ?? row.basePrice;
          if (
            reqItem.expectedUnitPrice !== undefined &&
            reqItem.expectedUnitPrice !== unitPrice
          ) {
            priceChanges.push({
              variantId: row.variantId,
              productName: row.productName,
              variantName: row.variantName,
              expectedUnitPrice: reqItem.expectedUnitPrice,
              actualUnitPrice: unitPrice,
            });
          }

          if (row.stock !== null && row.stock < reqItem.qty) {
            insufficientStockItems.push({
              variantId: row.variantId,
              productName: row.productName,
              variantName: row.variantName,
              requestedQty: reqItem.qty,
              availableStock: row.stock,
            });
          }

          preparedItems.push({
            variantId: row.variantId,
            productName: row.productName,
            variantName: row.variantName,
            unitPrice,
            qty: reqItem.qty,
            lineTotal: unitPrice * reqItem.qty,
            hasFiniteStock: row.stock !== null,
          });
        }

        if (unavailableItems.length > 0) {
          throw new CheckoutError(
            409,
            "ITEM_UNAVAILABLE",
            "Beberapa produk atau varian sudah tidak tersedia",
            { unavailableItems }
          );
        }

        if (priceChanges.length > 0) {
          throw new CheckoutError(
            409,
            "PRICE_CHANGED",
            "Harga produk telah diperbarui oleh penjual, silakan konfirmasi harga terbaru",
            { priceChanges }
          );
        }

        if (insufficientStockItems.length > 0) {
          const summary = insufficientStockItems
            .map(
              (item) =>
                `${item.productName}${item.variantName !== "Standar" ? ` (${item.variantName})` : ""} (sisa ${item.availableStock})`
            )
            .join(", ");
          throw new CheckoutError(
            409,
            "INSUFFICIENT_STOCK",
            `Stok tidak mencukupi untuk: ${summary}`,
            { insufficientStockItems }
          );
        }

        const subtotal = preparedItems.reduce((sum, item) => sum + item.lineTotal, 0);
        const total = subtotal;

        if (total < store.minOrder) {
          throw new CheckoutError(
            400,
            "MIN_ORDER_NOT_MET",
            `Minimal order untuk toko ini adalah Rp${new Intl.NumberFormat("id-ID").format(store.minOrder)}`,
            { minOrder: store.minOrder, currentTotal: total }
          );
        }

        // Decrement stock for finite-stock items
        for (const item of preparedItems) {
          if (item.hasFiniteStock) {
            await tx.variant.update({
              where: { id: item.variantId },
              data: { stock: { decrement: item.qty } },
            });
          }
        }

        const maxSeqResult = await tx.order.aggregate({
          where: { storeId: store.id },
          _max: { seqNo: true },
        });
        const nextSeqNo = (maxSeqResult._max.seqNo ?? 0) + 1;

        let orderCode = generateOrderCode(10);
        for (let attempt = 0; attempt < 5; attempt++) {
          const exists = await tx.order.findUnique({
            where: { code: orderCode },
            select: { id: true },
          });
          if (!exists) break;
          orderCode = generateOrderCode(10);
        }

        const expiresAt = new Date(
          Date.now() + store.orderExpiryHours * 60 * 60 * 1000
        );

        const created = await tx.order.create({
          data: {
            storeId: store.id,
            code: orderCode,
            seqNo: nextSeqNo,
            buyerName: params.buyerName,
            buyerWa: params.buyerWa,
            fulfillment: params.fulfillment,
            address: params.fulfillment === "delivery" ? (params.address ?? null) : null,
            note: params.note?.trim() || null,
            subtotal,
            total,
            status: "menunggu",
            expiresAt,
            idempotencyKey: params.idempotencyKey,
            items: {
              create: preparedItems.map((item) => ({
                variantId: item.variantId,
                productName: item.productName,
                variantName: item.variantName,
                unitPrice: item.unitPrice,
                qty: item.qty,
                lineTotal: item.lineTotal,
              })),
            },
            statusLogs: {
              create: {
                fromStatus: null,
                toStatus: "menunggu",
                actorType: "system",
                actorId: null,
              },
            },
          },
          include: { items: true },
        });

        return { order: created, replay: false };
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted,
        maxWait: 5000,
        timeout: 10000,
      }
    );

    return {
      order: {
        ...createdOrder.order,
        fulfillment: createdOrder.order.fulfillment as FulfillmentType,
      },
      store: {
        id: store.id,
        name: store.name,
        slug: store.slug,
        waNumber: store.waNumber,
      },
      isIdempotentReplay: createdOrder.replay,
    };
  } catch (err) {
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2002"
    ) {
      // Concurrent identical idempotency key race fallback
      const concurrentExisting = await db.order.findUnique({
        where: {
          storeId_idempotencyKey: {
            storeId: store.id,
            idempotencyKey: params.idempotencyKey,
          },
        },
        include: { items: true },
      });
      if (concurrentExisting) {
        return {
          order: {
            ...concurrentExisting,
            fulfillment: concurrentExisting.fulfillment as FulfillmentType,
          },
          store: {
            id: store.id,
            name: store.name,
            slug: store.slug,
            waNumber: store.waNumber,
          },
          isIdempotentReplay: true,
        };
      }
    }
    throw err;
  }
}
