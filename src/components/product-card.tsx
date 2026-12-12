import { Link } from "@tanstack/react-router";
import { Check, Heart, ShoppingBag } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "./ui/button";
import { useCart } from "@/lib/cart";
import { formatPrice, type Product } from "@/lib/catalog";
import { useNotifications } from "@/lib/notifications";
import { useWishlist } from "@/lib/wishlist";

export function ProductCard({ product }: { product: Product }) {
  const { add, ready } = useCart();
  const { isSaved, ready: wishlistReady, toggle } = useWishlist();
  const { addNotification } = useNotifications();
  const saved = isSaved(product.id);
  const [added, setAdded] = useState(false);

  return (
    <article className="product-card">
      <div className="product-card-media">
        <Link to="/products/$productId" params={{ productId: product.id }} className="product-image-link" aria-label={`View ${product.name}`}>
          <img src={product.image} alt={product.name} loading="lazy" className="product-image" />
        </Link>
        <button className={`favorite-button ${saved ? "is-saved" : ""}`} type="button" disabled={!wishlistReady} aria-label={saved ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`} aria-pressed={saved} onClick={() => { toggle(product.id); toast(saved ? "Removed from wishlist" : "Added to wishlist"); }}>
          <Heart size={19} fill={saved ? "currentColor" : "none"} />
        </button>
      </div>
      <Link to="/products/$productId" params={{ productId: product.id }} className="product-card-info">
        <span className="product-title">{product.name}</span>
      </Link>
      <div className="product-card-bottom">
        <div className="product-price">
          <strong>{formatPrice(product.price)}</strong>
          {product.originalPrice && <span>{formatPrice(product.originalPrice)}</span>}
        </div>
        <Button disabled={!ready} className={`add-button product-cart-button ${added ? "is-added" : ""}`} aria-label={added ? `${product.name} added to cart` : `Add ${product.name} to cart`} onClick={() => { add(product.id, product.colors[0] ?? "Default"); setAdded(true); window.setTimeout(() => setAdded(false), 900); toast.success(`${product.name} added to cart`); addNotification("Added to cart", `${product.name} is now in your cart.`); }}>
          {added ? <Check size={19} /> : <ShoppingBag size={19} />}
        </Button>
      </div>
    </article>
  );
}
