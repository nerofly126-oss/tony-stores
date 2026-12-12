import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";

export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [
      { title: "Terms of Sale | TONY STORES" },
      { name: "description", content: "Terms for ordering from TONY STORES." },
    ],
  }),
  component: TermsPage,
});

function TermsPage() {
  return (
    <main className="policy-page">
      <Link className="back-link" aria-label="Back to products" title="Back to products" to="/" search={{ category: "All products", q: "" }} hash="catalog"><span className="back-link-arrow"><ArrowLeft size={15} /></span></Link>
      <p className="policy-eyebrow">TONY STORES</p>
      <h1>Terms of sale</h1>
      <p className="policy-updated">Last updated: December 12, 2026</p>

      <section className="policy-section"><h2>Placing an order</h2><p>Product availability and prices are shown on the store and may change. An order request is submitted when you complete checkout. We will review the order details and contact you if an item is unavailable or a detail needs clarification.</p></section>
      <section className="policy-section"><h2>Bank transfer and confirmation</h2><p>Payment is by bank transfer to the account shown at checkout. Marking a transfer as made and receiving an invoice do not confirm that payment has cleared. Your order remains pending until TONY STORES verifies the payment amount and payer details against the order.</p></section>
      <section className="policy-section"><h2>Prices and delivery</h2><p>Checkout shows the item subtotal, delivery fee, and total amount due before you place your order. The current standard delivery fee is ₦4,000. Delivery arrangements and timing are confirmed with you after the order and payment have been reviewed.</p></section>
      <section className="policy-section"><h2>Order changes and support</h2><p>If you need to correct an order or delivery detail, contact the store through the WhatsApp link provided at checkout as soon as possible. An invoice is an order record; it is not proof of payment or a dispatch confirmation.</p></section>
      <section className="policy-section"><h2>Product reviews</h2><p>Reviews should describe your experience with the product and must not include private or harmful content. Reviews are checked by the store and may be approved or removed before publication.</p></section>
      <section className="policy-section"><h2>Returns and product issues</h2><p>If an item arrives damaged, incorrect, or not as described, contact the store with your order reference and details so the issue can be reviewed. Any return or replacement arrangement will be confirmed with you directly before the item is sent back.</p></section>
    </main>
  );
}
