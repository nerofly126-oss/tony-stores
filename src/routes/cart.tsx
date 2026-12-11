import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Minus, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useCart } from "@/lib/cart";
import { getProduct, formatPrice } from "@/lib/catalog";
import { prepareCheckout } from "@/lib/checkout";
import { useNotifications } from "@/lib/notifications";
import { CartPageSkeleton } from "@/components/page-skeletons";
import { toast } from "sonner";

export const Route = createFileRoute("/cart")({
  pendingMs: 100,
  pendingComponent: CartPageSkeleton,
  head: () => ({ meta: [
    { title: "Your Shopping Cart | TONY STORES" }, { name: "description", content: "Review your gadgets and accessories, adjust quantities, and view your cart total in Nigerian naira at TONY STORES." },
    { property: "og:title", content: "Your Shopping Cart | TONY STORES" }, { property: "og:description", content: "Your next everyday essentials, all in one bag." },
    { property: "og:type", content: "website" }, { property: "og:url", content: "https://tonystores.vercel.app/cart" },
    { property: "og:site_name", content: "TONY STORES" }, { property: "og:image", content: "https://tonystores.vercel.app/favicon.png" },
    { property: "og:image:type", content: "image/png" }, { property: "og:image:width", content: "512" },
    { property: "og:image:height", content: "512" },
    { property: "og:image:alt", content: "TONY STORES logo" }, { name: "twitter:card", content: "summary" },
    { name: "twitter:image", content: "https://tonystores.vercel.app/favicon.png" },
  ] }),
  component: CartPage,
});
function CartPage() {
  const { items, count, total, setQuantity } = useCart();
  const { addNotification } = useNotifications();
  const [checkoutMessage, setCheckoutMessage] = useState("");
  function checkout() { const result = prepareCheckout(items); if (result.status === "not-connected") { setCheckoutMessage(result.message); toast.error("Checkout is not available yet", { description: result.message }); addNotification("Checkout unavailable", result.message); } else window.location.assign(result.url); }
  return <main className="content-wrap checkout-page">
    <div className="checkout-topline"><Link className="back-link" aria-label="Continue shopping" title="Continue shopping" to="/" search={{ category: "All products", q: "" }} hash="catalog"><span className="back-link-arrow"><ArrowLeft size={15} /></span></Link><span>{count} {count === 1 ? "item" : "items"}</span></div>
    <h1 className="checkout-title">Shopping cart</h1>
    {items.length === 0 ? <div className="checkout-empty"><h2>Your cart is empty</h2><p>Find your next everyday essential.</p><Button asChild className="mt-5"><Link to="/" search={{ category: "All products", q: "" }} hash="catalog">Explore products</Link></Button></div> : <>
      <div className="checkout-columns"><span>Product</span><span>Quantity</span><span>Total</span><span>Action</span></div>
      <div className="cart-layout">
        <section className="checkout-items" aria-label="Cart items">{items.map((item) => {
          const product = getProduct(item.productId);
          if (!product) return null;
          return <article className="cart-row" key={`${item.productId}-${item.variant}`}>
            <Link className="checkout-product-image" to="/products/$productId" params={{ productId: product.id }}><img src={product.image} alt={product.name} /></Link>
            <div className="checkout-product-copy"><Link to="/products/$productId" params={{ productId: product.id }} className="checkout-product-name">{product.name}</Link><p>{product.category} · {item.variant}</p><span>{formatPrice(product.price)} each</span></div>
            <div className="checkout-quantity"><Button variant="ghost" size="icon" aria-label={`Decrease ${product.name} quantity`} onClick={() => setQuantity(item.productId, item.variant, item.quantity - 1)}><Minus /></Button><span>{item.quantity}</span><Button variant="ghost" size="icon" aria-label={`Increase ${product.name} quantity`} onClick={() => setQuantity(item.productId, item.variant, item.quantity + 1)}><Plus /></Button></div>
            <div className="checkout-line-total"><strong>{formatPrice(product.price * item.quantity)}</strong><Button variant="ghost" size="icon" aria-label={`Remove ${product.name}`} title="Remove item" onClick={() => { setQuantity(item.productId, item.variant, 0); toast(`${product.name} removed from cart`); addNotification("Removed from cart", `${product.name} was removed from your cart.`); }}><Trash2 /></Button></div>
          </article>;
        })}</section>
        <aside className="cart-summary"><h2>Order summary</h2><div className="summary-line"><span>Subtotal</span><strong>{formatPrice(total)}</strong></div><div className="summary-line"><span>Delivery</span><span>Calculated at checkout</span></div><div className="summary-total"><span>Total</span><strong>{formatPrice(total)}</strong></div><Button className="checkout-button" onClick={checkout}>Continue to checkout</Button><p className="checkout-note">Checkout will be available when the store launches.</p>{checkoutMessage && <p role="status" className="checkout-message">{checkoutMessage}</p>}</aside>
      </div>
    </>}
  </main>;
}
