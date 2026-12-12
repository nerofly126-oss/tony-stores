import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { getProduct } from "./catalog";
import type { CheckoutItem } from "./checkout";
import { useProductCatalog } from "./product-catalog";

export function updateQuantity(items: CheckoutItem[], productId: string, variant: string, quantity: number): CheckoutItem[] {
  if (quantity <= 0) return items.filter((item) => item.productId !== productId || item.variant !== variant);
  return items.map((item) => item.productId === productId && item.variant === variant ? { ...item, quantity: Math.floor(quantity) } : item);
}
export function cartTotal(items: CheckoutItem[]) { return items.reduce((total, item) => total + (getProduct(item.productId)?.price ?? 0) * item.quantity, 0); }
type CartContextValue = { items: CheckoutItem[]; ready: boolean; add: (productId: string, variant: string, quantity?: number) => void; setQuantity: (productId: string, variant: string, quantity: number) => void; clear: () => void; count: number; total: number };
const CartContext = createContext<CartContextValue | null>(null);
const CART_STORAGE_KEY = "tony-stores-cart-v1";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readStoredItems(): CheckoutItem[] {
  try {
    const stored = localStorage.getItem(CART_STORAGE_KEY);
    const parsed: unknown = stored ? JSON.parse(stored) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed.flatMap((value: unknown) => {
      if (!isRecord(value)) return [];
      const item = value;
      if (typeof item.productId !== "string" || !getProduct(item.productId) || typeof item.variant !== "string" || !item.variant.trim() || typeof item.quantity !== "number" || !Number.isFinite(item.quantity) || item.quantity < 1) return [];
      return [{ productId: item.productId, variant: item.variant, quantity: Math.floor(item.quantity) }];
    });
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  useProductCatalog();
  const [items, setItems] = useState<CheckoutItem[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setItems(readStoredItems());
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // The in-memory cart continues to work when browser storage is unavailable.
    }
  }, [items, ready]);

  function add(productId: string, variant: string, quantity = 1) {
    if (!ready || !getProduct(productId) || quantity < 1) return;
    setItems((current) => {
      const existing = current.find((item) => item.productId === productId && item.variant === variant);
      return existing ? updateQuantity(current, productId, variant, existing.quantity + quantity) : [...current, { productId, variant, quantity }];
    });
  }
  return <CartContext.Provider value={{ items, ready, add, setQuantity: (id, variant, quantity) => { if (ready) setItems((current) => updateQuantity(current, id, variant, quantity)); }, clear: () => { if (ready) setItems([]); }, count: items.reduce((count, item) => count + item.quantity, 0), total: cartTotal(items) }}>{children}</CartContext.Provider>;
}
export function useCart() { const cart = useContext(CartContext); if (!cart) throw new Error("Cart must be used inside CartProvider"); return cart; }
