import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Heart, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ProductGrid } from "@/components/product-grid";
import { loadCatalogProductsByIds } from "@/lib/catalog.functions";
import type { Product } from "@/lib/catalog";
import { useUpdateProductCatalog } from "@/lib/product-catalog";
import { useWishlist } from "@/lib/wishlist";

export const Route = createFileRoute("/wishlist")({
  head: () => ({ meta: [{ title: "TONY STORES" }, { name: "description", content: "Your saved TONY STORES products." }] }),
  component: WishlistPage,
});

function WishlistPage() {
  const { ids, ready: wishlistReady, clear } = useWishlist();
  const updateCatalog = useUpdateProductCatalog();
  const [savedProducts, setSavedProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const wishlistIdsKey = ids.join("\u0000");

  useEffect(() => {
    if (!wishlistReady) return;
    let cancelled = false;
    setLoading(true);
    const productIds = wishlistIdsKey ? wishlistIdsKey.split("\u0000") : [];
    loadCatalogProductsByIds({ data: { ids: productIds } }).then((loadedProducts) => {
      if (cancelled) return;
      setSavedProducts(loadedProducts);
      updateCatalog((current) => [...new Map([...current, ...loadedProducts].map((product) => [product.id, product])).values()]);
    }).catch((error: unknown) => {
      if (!cancelled) console.error("Wishlist products could not be loaded.", error);
      if (!cancelled) setSavedProducts([]);
    }).finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [wishlistIdsKey, wishlistReady, updateCatalog]);

  const ready = wishlistReady && !loading;

  function clearWishlist() {
    clear();
    toast("Wishlist cleared");
  }

  return <main className="content-wrap wishlist-page">
    <Link className="back-link" aria-label="Back to products" title="Back to products" to="/" search={{ category: undefined, q: undefined }} hash="catalog"><span className="back-link-arrow"><ArrowLeft size={15} /></span></Link>
    <header className="wishlist-heading">
      <div><h1>Wishlist</h1></div>
      <div className="wishlist-actions">
        <span className="wishlist-item-count">{ready ? `${savedProducts.length} ${savedProducts.length === 1 ? "item" : "items"}` : "Loading saved items…"}</span>
        {ready && savedProducts.length > 0 && <button className="wishlist-clear-button" type="button" onClick={clearWishlist}><Trash2 size={15} />Clear wishlist</button>}
      </div>
    </header>
    {!ready ? <div className="product-grid">{Array.from({ length: 4 }, (_, index) => <div className="catalog-skeleton-card" key={index}><div className="loading-skeleton aspect-square w-full rounded-xl" /><div className="loading-skeleton mt-3 h-4 w-4/5" /><div className="loading-skeleton mt-2 h-4 w-2/5" /></div>)}</div> : savedProducts.length > 0 ? <ProductGrid key={ids.join(":")} products={savedProducts} /> : <section className="wishlist-empty"><span className="wishlist-empty-icon"><Heart size={25} /></span><h2>Your wishlist is empty</h2><p>Tap the heart on anything you like and it’ll be waiting here.</p><Link to="/" search={{ category: undefined, q: undefined }} hash="catalog">Explore products</Link></section>}
  </main>;
}
