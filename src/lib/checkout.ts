export type CheckoutItem = { productId: string; quantity: number; variant: string };
export type CheckoutResult = { status: "not-connected"; message: string } | { status: "ready"; url: string };

// Replace this adapter with Shopify cartCreate when the store is connected.
// Checkout must use Shopify variant IDs and Shopify-authoritative pricing.
export function prepareCheckout(items: CheckoutItem[]): CheckoutResult {
  if (items.length === 0) return { status: "not-connected", message: "Add an item to your bag before checkout." };
  return { status: "not-connected", message: "Checkout is not available yet. Your cart is ready, but payments will open when our store launches." };
}