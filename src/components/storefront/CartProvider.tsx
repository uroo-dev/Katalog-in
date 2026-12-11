"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

export interface CartItem {
  variantId: string;
  productId: string;
  productName: string;
  variantName: string;
  unitPrice: number;
  qty: number;
  imagePath: string | null;
  maxStock: number | null;
}

interface CartContextValue {
  items: CartItem[];
  totalQty: number;
  subtotal: number;
  hydrated: boolean;
  addItem: (item: CartItem) => void;
  updateQty: (variantId: string, qty: number) => void;
  removeItem: (variantId: string) => void;
  syncUnitPrices: (updates: Array<{ variantId: string; unitPrice: number; maxStock?: number | null }>) => void;
  removeMany: (variantIds: string[]) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({
  storeId,
  children,
}: {
  storeId: string;
  children: React.ReactNode;
}) {
  const storageKey = `katalogin_cart_${storeId}`;
  const [items, setItems] = useState<CartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setItems(parsed);
        }
      }
    } catch {
      // Ignore malformed localStorage data
    } finally {
      setHydrated(true);
    }
  }, [storageKey]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(items));
    } catch {
      // Ignore storage quota errors
    }
  }, [hydrated, items, storageKey]);

  const addItem = useCallback((incoming: CartItem) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.variantId === incoming.variantId);
      if (!existing) {
        const capped =
          incoming.maxStock !== null
            ? Math.min(incoming.qty, incoming.maxStock)
            : incoming.qty;
        if (capped <= 0) return prev;
        return [...prev, { ...incoming, qty: capped }];
      }
      return prev.map((i) => {
        if (i.variantId !== incoming.variantId) return i;
        const nextQty = i.qty + incoming.qty;
        const capped =
          incoming.maxStock !== null ? Math.min(nextQty, incoming.maxStock) : nextQty;
        return {
          ...i,
          unitPrice: incoming.unitPrice,
          maxStock: incoming.maxStock,
          qty: Math.max(1, capped),
        };
      });
    });
  }, []);

  const updateQty = useCallback((variantId: string, qty: number) => {
    if (qty <= 0) {
      setItems((prev) => prev.filter((i) => i.variantId !== variantId));
      return;
    }
    setItems((prev) =>
      prev.map((i) => {
        if (i.variantId !== variantId) return i;
        const capped = i.maxStock !== null ? Math.min(qty, i.maxStock) : qty;
        return { ...i, qty: Math.max(1, capped) };
      })
    );
  }, []);

  const removeItem = useCallback((variantId: string) => {
    setItems((prev) => prev.filter((i) => i.variantId !== variantId));
  }, []);

  const syncUnitPrices = useCallback(
    (updates: Array<{ variantId: string; unitPrice: number; maxStock?: number | null }>) => {
      const map = new Map(updates.map((u) => [u.variantId, u]));
      setItems((prev) =>
        prev.map((item) => {
          const patch = map.get(item.variantId);
          if (!patch) return item;
          const nextMaxStock =
            patch.maxStock !== undefined ? patch.maxStock : item.maxStock;
          const cappedQty =
            nextMaxStock !== null && nextMaxStock > 0
              ? Math.min(item.qty, nextMaxStock)
              : item.qty;
          return {
            ...item,
            unitPrice: patch.unitPrice,
            maxStock: nextMaxStock,
            qty: cappedQty,
          };
        })
      );
    },
    []
  );

  const removeMany = useCallback((variantIds: string[]) => {
    const dropSet = new Set(variantIds);
    setItems((prev) => prev.filter((i) => !dropSet.has(i.variantId)));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const totalQty = useMemo(
    () => items.reduce((sum, item) => sum + item.qty, 0),
    [items]
  );

  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.unitPrice * item.qty, 0),
    [items]
  );

  return (
    <CartContext.Provider
      value={{
        items,
        totalQty,
        subtotal,
        hydrated,
        addItem,
        updateQty,
        removeItem,
        syncUnitPrices,
        removeMany,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useStoreCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useStoreCart must be used within CartProvider");
  }
  return ctx;
}
