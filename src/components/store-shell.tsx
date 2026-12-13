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
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const isAdminPage = pathname === "/admin";
  useProductCatalog();
  const { count } = useCart();
  const { count: wishlistCount } = useWishlist();
  const { notifications, unreadCount, markAllRead, clearNotifications } = useNotifications();
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  if (isAdminPage) return <div key={pathname} className="route-content-enter">{children}</div>;
  return <>
    <header className="store-header">
      <Button asChild variant="link" className="brand"><Link to="/" search={{ category: undefined, q: undefined }} aria-label="TONY STORES home"><BrandLogo /></Link></Button>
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
    <main key={pathname} className="route-content-enter">{children}</main>
    <footer className="store-footer">
      <div className="footer-picks" aria-label="Featured products">
        <span className="footer-picks-label">EVERYDAY TECH, SELECTED</span>
        {products.slice(0, 3).map((product) => <Link className="footer-pick" key={product.id} to="/products/$productId" params={{ productId: product.id }}>
          <img src={product.image} alt="" loading="lazy" />
          <span>Explore {product.category}</span>
        </Link>)}
      </div>
      <Link to="/" search={{ category: undefined, q: undefined }} className="footer-wordmark" aria-label="TONY STORES home"><img className="footer-wordmark-symbol" src="/tony-stores-symbol.svg" alt="" /><span>TONY STORES</span></Link>
      <div className="footer-bottom">
        <div className="footer-links">
          <div><h2>Shop</h2><Link to="/" search={{ category: "Phones", q: "" }} hash="catalog">Phones</Link><Link to="/" search={{ category: "PCs & Laptops", q: "" }} hash="catalog">PCs &amp; Laptops</Link><Link to="/" search={{ category: "Accessories", q: "" }} hash="catalog">Accessories</Link></div>
          <div><h2>Store</h2><Link to="/cart">Your cart ({count})</Link><Link to="/wishlist">Wishlist ({wishlistCount})</Link><Link to="/terms">Terms of sale</Link><Link to="/privacy">Privacy policy</Link></div>
          <div><h2>Visit us</h2><address className="footer-address">8a Otigba Street<br />Adjacent Microstation<br />Computer Village, Ikeja Lagos</address></div>
        </div>
        <nav className="footer-social" aria-label="Social media">
          <h2>Follow us</h2>
          <div className="footer-social-links">
            <a className="footer-social-link" href="https://wa.me/2348131047483" target="_blank" rel="noreferrer" aria-label="Chat with TONY STORES on WhatsApp" title="WhatsApp"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 11.8a8.4 8.4 0 0 1-12.4 7.4L3 20.5l1.3-4.9a8.4 8.4 0 1 1 16.2-3.8Z"/><path d="M8.4 7.7c.2-.4.4-.4.7-.4h.5c.2 0 .4.1.5.4l.8 1.8c.1.2.1.4 0 .6l-.6.8c-.2.2-.2.4 0 .6.6 1 1.4 1.7 2.4 2.2.2.1.4.1.6-.1l.8-1c.2-.2.4-.3.7-.2l1.7.8c.3.1.4.3.4.5 0 .5-.3 1.3-.8 1.7-.5.5-1.2.7-2 .6-1.1-.1-2.5-.7-3.8-1.8-1.4-1.2-2.4-2.8-2.7-3.9-.3-1.1.1-1.9.5-2.6Z"/></svg></a>
            <a className="footer-social-link" href="https://www.instagram.com/tonystoress/" target="_blank" rel="noreferrer" aria-label="Follow TONY STORES on Instagram" title="Instagram"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle className="instagram-dot" cx="17.5" cy="6.8" r=".8"/></svg></a>
            <a className="footer-social-link" href="https://www.tiktok.com/@tonystores?_r=1&_t=ZS-9CBwKGjVUe7" target="_blank" rel="noreferrer" aria-label="Follow TONY STORES on TikTok" title="TikTok"><svg className="social-fill" viewBox="0 0 24 24" aria-hidden="true"><path d="M19.6 7.4a6 6 0 0 1-4.1-2V15a5.7 5.7 0 1 1-5.7-5.7c.4 0 .8 0 1.2.1v3.2a2.6 2.6 0 1 0 1.3 2.3V2h3.2c.2 2.1 1.7 3.9 4.1 4.3v3.2Z"/></svg></a>
          </div>
        </nav>
      </div>
      <div className="footer-legal"><span>© 2026 TONY STORES</span><span>Gadgets &amp; accessories</span></div>
    </footer>
  </>;
}
