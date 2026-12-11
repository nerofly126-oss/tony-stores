import { Link } from "@tanstack/react-router";
import { Bell, ShoppingCart, X } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { useCart } from "@/lib/cart";
import { products } from "@/lib/catalog";
import { useNotifications } from "@/lib/notifications";
import { useState } from "react";

export function StoreShell({ children }: { children: ReactNode }) {
  const { count } = useCart();
  const { notifications, unreadCount, markAllRead, clearNotifications } = useNotifications();
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  return <>
    <header className="store-header">
      <Button asChild variant="link" className="brand"><Link to="/" search={{ category: "All products", q: "" }}><span>TONY STORES</span></Link></Button>
      <div className="header-actions">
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
          <div><h2>Shop</h2><Link to="/" search={{ category: "Audio", q: "" }} hash="catalog">Audio</Link><Link to="/" search={{ category: "Wearables", q: "" }} hash="catalog">Wearables</Link><Link to="/" search={{ category: "Accessories", q: "" }} hash="catalog">Accessories</Link></div>
          <div><h2>Store</h2><Link to="/cart">Your cart ({count})</Link><span>New collection coming soon</span></div>
        </div>
      </div>
      <div className="footer-legal"><span>© 2026 TONY STORES</span><span>Gadgets &amp; accessories · Store opening soon</span></div>
    </footer>
  </>;
}
