import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy Policy | TONY STORES" },
      { name: "description", content: "How TONY STORES uses information when you browse or place an order." },
    ],
  }),
  component: PrivacyPage,
});

function PrivacyPage() {
  return (
    <main className="policy-page">
      <Link className="back-link" aria-label="Back to products" title="Back to products" to="/" search={{ category: "All products", q: "" }} hash="catalog"><span className="back-link-arrow"><ArrowLeft size={15} /></span></Link>
      <p className="policy-eyebrow">TONY STORES</p>
      <h1>Privacy policy</h1>
      <p className="policy-updated">Last updated: December 12, 2026</p>

      <section className="policy-section"><h2>Information you provide</h2><p>When you place an order, checkout asks for your name, phone number, delivery address, and the name used to make the bank transfer. The order information is used to prepare your invoice, verify payment, contact you about the order, and arrange delivery.</p></section>
      <section className="policy-section"><h2>Information stored on your device</h2><p>This storefront saves your cart and wishlist in your browser so they remain available after a reload. Checkout progress is kept in the current browser tab. If you choose “Remember my details,” your delivery name, phone number, and address are saved in your browser on that device. You can remove saved details by clearing this site’s browser storage. Transfer sender name is not saved as a remembered detail.</p></section>
      <section className="policy-section"><h2>Product reviews</h2><p>If you submit a review, your display name, rating, review text, and the product reviewed are stored so the store can moderate the submission. Reviews remain unpublished until approved. Approved reviews are displayed on the product page. Contact the store through WhatsApp to request removal of a review.</p></section>
      <section className="policy-section"><h2>Sharing with the store</h2><p>When you continue to WhatsApp from checkout, your order reference and order summary are included in a message to the store. You choose whether to send it. WhatsApp is operated separately and its own privacy terms apply to information you share there.</p></section>
      <section className="policy-section"><h2>Payments</h2><p>Bank transfers are made through your bank to the account displayed at checkout. TONY STORES uses the payer name, amount, and order information to check that payment before dispatch. Do not send bank passwords, PINs, or one-time passcodes to the store.</p></section>
      <section className="policy-section"><h2>Data access and questions</h2><p>You may contact TONY STORES through the WhatsApp contact shown during checkout to ask about information associated with an order or request a correction. Do not include sensitive banking credentials in your message.</p></section>
    </main>
  );
}
