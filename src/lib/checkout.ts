export type CheckoutItem = { productId: string; quantity: number; variant: string };
export type CheckoutResult = { status: "not-connected"; message: string } | { status: "ready"; url: string };

export type BankAccountDetails = { bankName: string; accountName: string; accountNumber: string };

export const bankTransferDetails: BankAccountDetails & { whatsappNumber: string; deliveryFee: number } = {
  bankName: "OPay",
  accountName: "TONY-Artilugio Stores",
  accountNumber: "8131047483",
  whatsappNumber: "+2348131047483",
  deliveryFee: 4000,
} as const;

export function createOrderReference(date = new Date()) {
  const datePart = date.toISOString().slice(0, 10).replaceAll("-", "");
  const randomPart = crypto.randomUUID().replaceAll("-", "").slice(0, 6).toUpperCase();
  return `TS-${datePart}-${randomPart}`;
}

// Replace this adapter with Shopify cartCreate when the store is connected.
// Checkout must use Shopify variant IDs and Shopify-authoritative pricing.
export function prepareCheckout(items: CheckoutItem[]): CheckoutResult {
  if (items.length === 0) return { status: "not-connected", message: "Add an item to your bag before checkout." };
  return { status: "not-connected", message: "Checkout is not available yet. Your cart is ready, but payments will open when our store launches." };
}
