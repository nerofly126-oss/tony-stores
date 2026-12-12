import { Link, useRouterState } from "@tanstack/react-router";
import { Bell, Heart, ShoppingCart, X } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { useCart } from "@/lib/cart";
import { products } from "@/lib/catalog";
import { useNotifications } from "@/lib/notifications";
import { useState } from "react";
import { useProductCatalog } from "@/lib/product-catalog";
import { useWishlist } from "@/lib/wishlist";
import { BrandLogo } from "@/components/brand-logo";

export function StoreShell({ children }: { children: ReactNode }) {
  const isAdminPage = useRouterState({ select: (state) => state.location.pathname === "/admin" });
  useProductCatalog();
  const { count } = useCart();
  const { count: wishlistCount } = useWishlist();
  const { notifications, unreadCount, markAllRead, clearNotifications } = useNotifications();
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  if (isAdminPage) return <>{children}</>;
  return <>
    <header className="store-header">
      <Button asChild variant="link" className="brand"><Link to="/" search={{ category: "All products", q: "" }} aria-label="TONY STORES home"><BrandLogo /></Link></Button>
      <div className="header-actions">
        <Button asChild variant="ghost" className="header-wishlist"><Link to="/wishlist" aria-label={`Wishlist, ${wishlistCount} saved products`}><Heart size={19} aria-hidden="true" />{wishlistCount > 0 && <span className="wishlist-count">{wishlistCount > 9 ? "9+" : wishlistCount}</span>}</Link></Button>
        <div className="notification-wrap">
          <button className="notification-toggle" type="button" aria-label={`Notifications, ${unreadCount} unread`} aria-expanded={notificationsOpen} aria-controls="notification-panel" onClick={() => setNotificationsOpen((open) => !open)}>
            <Bell size={19} aria-hidden="true" />{unreadCount > 0 && <span className="notification-count">{unreadCount > 9 ? "9+" : unreadCount}</span>}
          </button>
          {notificationsOpen && <section className="notification-panel" id="notification-panel" aria-label="Notifications">
            <div className="notification-panel-heading"><h2>Notifications</h2><button type="button" aria-label="Close notifications" onClick={() => setNotificationsOpen(false)}><X size={16} /></button></div>
            {notifications.length === 0 ? <p className="notification-empty">You’re all caught up.</p> : <>
              <div className="notification-actions"><button type="button" onClick={markAllRead}>Mark all read</button><button type="button" onClick={clearNotifications}>Clear</button></div>
              <div className="notification-list">{notifications.map((notification) => <article className={`notification-item ${notification.read ? "is-read" : ""}`} key={notification.id}><span className="notification-dot" /><div><h3>{notification.title}</h3><p>{notification.description}</p><time>Just now</time></div></article>)}</div>
            </>}
          </section>}
        </div>
        <Button asChild variant="ghost" className="header-cart">
          <Link to="/cart" aria-label={`Cart, ${count} items`}><ShoppingCart size={20} aria-hidden="true" /><span>Cart</span><span className="cart-count">{count}</span></Link>
        </Button>
      </div>
    </header>
    <main>{children}</main>
    <footer className="store-footer">
      <div className="footer-picks" aria-label="Featured products">
        <span className="footer-picks-label">EVERYDAY TECH, SELECTED</span>
        {products.slice(0, 3).map((product) => <Link className="footer-pick" key={product.id} to="/products/$productId" params={{ productId: product.id }}>
          <img src={product.image} alt="" loading="lazy" />
          <span>Explore {product.category}</span>
        </Link>)}
      </div>
      <Link to="/" search={{ category: "All products", q: "" }} className="footer-wordmark" aria-label="TONY STORES home">TONY</Link>
      <div className="footer-bottom">
        <div className="footer-links">
          <div><h2>Shop</h2><Link to="/" search={{ category: "Phones", q: "" }} hash="catalog">Phones</Link><Link to="/" search={{ category: "PCs & Laptops", q: "" }} hash="catalog">PCs &amp; Laptops</Link><Link to="/" search={{ category: "Accessories", q: "" }} hash="catalog">Accessories</Link></div>
          <div><h2>Store</h2><Link to="/cart">Your cart ({count})</Link><Link to="/wishlist">Wishlist ({wishlistCount})</Link><Link to="/terms">Terms of sale</Link><Link to="/privacy">Privacy policy</Link></div>
        </div>
        <nav className="footer-social" aria-label="Social media">
          <h2>Follow us</h2>
          <div className="footer-social-links">
            <span className="footer-social-placeholder" role="img" aria-label="WhatsApp URL coming soon" title="WhatsApp · link coming soon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 11.8a8.4 8.4 0 0 1-12.4 7.4L3 20.5l1.3-4.9a8.4 8.4 0 1 1 16.2-3.8Z"/><path d="M8.4 7.7c.2-.4.4-.4.7-.4h.5c.2 0 .4.1.5.4l.8 1.8c.1.2.1.4 0 .6l-.6.8c-.2.2-.2.4 0 .6.6 1 1.4 1.7 2.4 2.2.2.1.4.1.6-.1l.8-1c.2-.2.4-.3.7-.2l1.7.8c.3.1.4.3.4.5 0 .5-.3 1.3-.8 1.7-.5.5-1.2.7-2 .6-1.1-.1-2.5-.7-3.8-1.8-1.4-1.2-2.4-2.8-2.7-3.9-.3-1.1.1-1.9.5-2.6Z"/></svg></span>
            <span className="footer-social-placeholder" role="img" aria-label="Facebook URL coming soon" title="Facebook · link coming soon"><svg className="social-fill" viewBox="0 0 24 24" aria-hidden="true"><path d="M14 21v-8h2.7l.4-3H14V8.1c0-.9.3-1.5 1.5-1.5h1.7V4a22 22 0 0 0-2.5-.1c-2.5 0-4.2 1.5-4.2 4.3V10H8v3h2.5v8Z"/></svg></span>
            <span className="footer-social-placeholder" role="img" aria-label="Instagram URL coming soon" title="Instagram · link coming soon"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle className="instagram-dot" cx="17.5" cy="6.8" r=".8"/></svg></span>
            <span className="footer-social-placeholder" role="img" aria-label="TikTok URL coming soon" title="TikTok · link coming soon"><svg className="social-fill" viewBox="0 0 24 24" aria-hidden="true"><path d="M14 3v11.1a4.1 4.1 0 1 1-3.4-4.1v3.2a1.1 1.1 0 1 0 .4.9V3h3c.2 2 1.5 3.5 3.8 3.9v3.2A8 8 0 0 1 14 8.6"/></svg></span>
            <span className="footer-social-placeholder" role="img" aria-label="X URL coming soon" title="X · link coming soon"><svg className="social-fill" viewBox="0 0 24 24" aria-hidden="true"><path d="m4 4 6.2 8.3L4.4 20h2.8l4.3-5.5 4.1 5.5H20l-6.5-8.8L19.6 4h-2.8l-3.9 5-3.7-5Zm3.9 2h1.2l7 12h-1.2Z"/></svg></span>
          </div>
        </nav>
      </div>
      <div className="footer-legal"><span>© 2026 TONY STORES</span><span>Gadgets &amp; accessories · Store opening soon</span></div>
    </footer>
  </>;
}
