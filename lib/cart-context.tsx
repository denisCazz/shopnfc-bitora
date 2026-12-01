"use client";

import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from "react";
import { DEFAULT_MIN_QUANTITY, minQuantityForProduct } from "@/lib/min-quantity";
import { parsePrintOption, type PrintOption } from "@/lib/print-options";
import { trackEvent } from "@/lib/analytics";

export interface CartItem {
  id: number;
  name: string;
  slug: string;
  price: number;
  image: string | null;
  quantity: number;
  weight?: number | null;
  /** Pezzi minimi per questa riga */
  minQuantity?: number;
  /** Same product, different options (es. scheda programmata vs vergine) */
  lineKey?: string;
  /** Nota ordine (mostrata in checkout e ordine) */
  lineNotes?: string | null;
  printOption?: PrintOption;
  /** Sovrapprezzo stampa per pezzo, già incluso in `price`. */
  printSurcharge?: number;
}

export function normalizeCartLineKey(lineKey?: string | null): string {
  return lineKey ?? "";
}

export function cartLineId(item: Pick<CartItem, "id" | "lineKey">): string {
  return `${item.id}::${normalizeCartLineKey(item.lineKey)}`;
}

function sameLine(
  a: Pick<CartItem, "id" | "lineKey">,
  b: Pick<CartItem, "id" | "lineKey">
): boolean {
  return a.id === b.id && normalizeCartLineKey(a.lineKey) === normalizeCartLineKey(b.lineKey);
}

interface CartContextType {
  items: CartItem[];
  /** false until localStorage has been read (avoids empty-cart flash) */
  loaded: boolean;
  addItem: (product: Omit<CartItem, "quantity">, quantity?: number) => void;
  removeItem: (id: number, lineKey?: string) => void;
  updateQuantity: (id: number, quantity: number, lineKey?: string) => void;
  clearCart: () => void;
  /** Replace cart contents (e.g. restore after a cancelled checkout) */
  replaceCart: (next: CartItem[]) => void;
  totalItems: number;
  totalPrice: number;
  isOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
}

const CartContext = createContext<CartContextType | null>(null);

const CART_KEY = "shopnfc_cart_v2";

function minForCartItem(item: Pick<CartItem, "minQuantity" | "name" | "slug">): number {
  return minQuantityForProduct(item.minQuantity ?? DEFAULT_MIN_QUANTITY, {
    name: item.name,
    slug: item.slug,
  });
}

function normalizeCartItem(item: CartItem): CartItem {
  const minQuantity = minForCartItem(item);
  const raw = Math.floor(Number(item.quantity));
  // Keep a typed quantity even when it is under the minimum. Checkout rejects it
  // explicitly instead of silently raising the number.
  const quantity = Number.isFinite(raw) && raw >= 1 ? raw : minQuantity;
  const printOption = parsePrintOption(item.printOption);
  const printSurcharge =
    printOption === "none" ? 0 : Math.max(0, Number(item.printSurcharge) || 0);
  return { ...item, minQuantity, quantity, printOption, printSurcharge };
}

function loadCart(): CartItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(CART_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map((item: CartItem) => normalizeCartItem(item)) : [];
  } catch {
    return [];
  }
}

function saveCart(items: CartItem[]) {
  try {
    localStorage.setItem(CART_KEY, JSON.stringify(items));
  } catch {
    // quota exceeded — ignore
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setItems(loadCart());
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (loaded) saveCart(items);
  }, [items, loaded]);

  const addItem = useCallback((product: Omit<CartItem, "quantity">, quantity = 1) => {
    const minQuantity = minForCartItem(product);
    const qty = Math.max(1, Math.floor(quantity) || 1);
    trackEvent("add_to_cart", {
      currency: "EUR",
      value: Math.round(product.price * Math.max(qty, minQuantity) * 100) / 100,
      items: [{ item_id: String(product.id), item_name: product.name, price: product.price, quantity: Math.max(qty, minQuantity) }],
    });
    setItems((prev) => {
      const existing = prev.find((i) => sameLine(i, product));
      if (existing) {
        return prev.map((i) =>
          sameLine(i, product)
            ? {
                ...i,
                minQuantity,
                quantity: i.quantity + qty,
                lineNotes: product.lineNotes ?? i.lineNotes,
              }
            : i
        );
      }
      return [...prev, { ...product, minQuantity, quantity: Math.max(qty, minQuantity) }];
    });
  }, []);

  const removeItem = useCallback((id: number, lineKey?: string) => {
    setItems((prev) =>
      prev.filter((i) => !sameLine(i, { id, lineKey }))
    );
  }, []);

  const updateQuantity = useCallback((id: number, quantity: number, lineKey?: string) => {
    setItems((prev) =>
      prev.map((i) => {
        if (!sameLine(i, { id, lineKey })) return i;
        const minQuantity = minForCartItem(i);
        const next = Math.floor(quantity);
        if (!Number.isFinite(next) || next < 1) return i;
        return { ...i, minQuantity, quantity: next };
      })
    );
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const replaceCart = useCallback((next: CartItem[]) => {
    setItems(next.map((item) => normalizeCartItem(item)));
  }, []);

  const totalItems = items.reduce((sum, i) => sum + i.quantity, 0);
  const totalPrice = items.reduce((sum, i) => sum + i.price * i.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        loaded,
        addItem,
        removeItem,
        updateQuantity,
        clearCart,
        replaceCart,
        totalItems,
        totalPrice,
        isOpen,
        openCart: () => setIsOpen(true),
        closeCart: () => setIsOpen(false),
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
