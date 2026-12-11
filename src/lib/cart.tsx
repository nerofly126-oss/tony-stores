import { createContext, useContext, useState, type ReactNode } from "react";
import { getProduct } from "./catalog";
import type { CheckoutItem } from "./checkout";

export function updateQuantity(items: CheckoutItem[], productId: string, variant: string, quantity: number): CheckoutItem[] {
  if (quantity <= 0) return items.filter((item) => item.productId !== productId || item.variant !== variant);
  return items.map((item) => item.productId === productId && item.variant === variant ? { ...item, quantity: Math.floor(quantity) } : item);
}
export function cartTotal(items: CheckoutItem[]) { return items.reduce((total, item) => total + (getProduct(item.productId)?.price ?? 0) * item.quantity, 0); }
type CartContextValue = { items: CheckoutItem[]; add: (productId: string, variant: string, quantity?: number) => void; setQuantity: (productId: string, variant: string, quantity: number) => void; clear: () => void; count: number; total: number };
const CartContext = createContext<CartContextValue | null>(null);
export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CheckoutItem[]>([]);
  function add(productId: string, variant: string, quantity = 1) {
    if (!getProduct(productId) || quantity < 1) return;
    setItems((current) => {
      const existing = current.find((item) => item.productId === productId && item.variant === variant);
      return existing ? updateQuantity(current, productId, variant, existing.quantity + quantity) : [...current, { productId, variant, quantity }];
    });
  }
  return <CartContext.Provider value={{ items, add, setQuantity: (id, variant, quantity) => setItems((current) => updateQuantity(current, id, variant, quantity)), clear: () => setItems([]), count: items.reduce((count, item) => count + item.quantity, 0), total: cartTotal(items) }}>{children}</CartContext.Provider>;
}
export function useCart() { const cart = useContext(CartContext); if (!cart) throw new Error("Cart must be used inside CartProvider"); return cart; }
