import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft, Check, ShoppingBag } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ProductCard } from "@/components/product-card";
import { ProductPageSkeleton } from "@/components/page-skeletons";
import { formatPrice, getProduct, products } from "@/lib/catalog";
import { useCart } from "@/lib/cart";
import { useNotifications } from "@/lib/notifications";
import { toast } from "sonner";

export const Route = createFileRoute("/products/$productId")({
  pendingMs: 100,
  pendingComponent: ProductPageSkeleton,
  loader: ({ params }) => {
    const product = getProduct(params.productId);
    if (!product) throw notFound();
    return product;
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: `${loaderData?.name ?? "Product unavailable"} | TONY STORES` },
      { name: "description", content: loaderData?.description ?? "Explore gadgets and accessories at TONY STORES." },
      { property: "og:title", content: `${loaderData?.name ?? "Product unavailable"} | TONY STORES` },
      { property: "og:description", content: loaderData?.description ?? "Explore gadgets and accessories at TONY STORES." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: `https://tonystores.vercel.app/products/${loaderData?.id ?? ""}` },
      { property: "og:site_name", content: "TONY STORES" }, { property: "og:image", content: "https://tonystores.vercel.app/favicon.png" },
      { property: "og:image:type", content: "image/png" }, { property: "og:image:width", content: "512" },
      { property: "og:image:height", content: "512" },
      { property: "og:image:alt", content: "TONY STORES logo" }, { name: "twitter:card", content: "summary" },
      { name: "twitter:image", content: "https://tonystores.vercel.app/favicon.png" },
    ],
  }),
  component: ProductDetail,
});

function ProductDetail() {
  const product = Route.useLoaderData();
  const { add, ready } = useCart();
  const { addNotification } = useNotifications();
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const [color, setColor] = useState(product.colors[0] ?? "Default");
  const relatedProducts = products.filter((item) => item.id !== product.id).slice(0, 3);

  return (
    <main className="content-wrap product-detail-page">
      <Link className="back-link detail-back-link" aria-label="Back to products" title="Back to products" to="/" search={{ category: "All products", q: "" }} hash="catalog">
        <span className="back-link-arrow"><ArrowLeft size={15} /></span>
      </Link>

      <div className="detail-grid">
        <div className="detail-gallery">
          <div className="detail-image-panel">
            <img className="detail-image" src={product.image} alt={product.name} />
          </div>
          <div className="detail-thumbnails" aria-label="Product image">
            <div className="detail-thumbnail is-active"><img src={product.image} alt="" /></div>
          </div>
        </div>
        <section className="detail-copy" aria-labelledby="product-title">
          <p className="detail-category">{product.subcategory ?? product.category}</p>
          <h1 className="detail-title" id="product-title">{product.name}</h1>

          <div className="detail-price-row">
            <strong>{formatPrice(product.price)}</strong>
            {product.originalPrice && <span>{formatPrice(product.originalPrice)}</span>}
          </div>

          <p className="detail-description">{product.description}</p>

          {product.colors.length > 0 && (
            <div className="detail-option">
              <p>Colour: <strong>{color}</strong></p>
              <div className="detail-colors">
                {product.colors.map((option) => (
                  <button
                    className={color === option ? "detail-color is-selected" : "detail-color"}
                    key={option}
                    type="button"
                    aria-pressed={color === option}
                    onClick={() => setColor(option)}
                  >
                    {option}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="detail-buy-row">
            <div className="detail-quantity" aria-label="Quantity">
              <button type="button" aria-label="Decrease quantity" disabled={quantity <= 1} onClick={() => setQuantity((value) => Math.max(1, value - 1))}>−</button>
              <span>{quantity}</span>
              <button type="button" aria-label="Increase quantity" onClick={() => setQuantity((value) => value + 1)}>+</button>
            </div>
            <Button className="detail-buy-now" asChild disabled={!ready}>
              <Link to="/cart" onClick={() => { add(product.id, color, quantity); addNotification("Added to cart", `${product.name} is ready for checkout.`); }}>Buy now</Link>
            </Button>
            <Button disabled={!ready} className={`detail-add-button ${added ? "is-added" : ""}`} onClick={() => { add(product.id, color, quantity); setAdded(true); toast.success(`${product.name} added to cart`); addNotification("Added to cart", `${product.name} is now in your cart.`); }}>
              {added ? <><Check size={17} /> Added to cart</> : <><ShoppingBag size={17} /> Add to cart</>}
            </Button>
          </div>

          {added && <p className="detail-cart-status" role="status">Added to your cart. <Link to="/cart">View cart</Link></p>}

        </section>
      </div>

      <section className="detail-specifications" aria-label="Product specifications">
        <div className="detail-features">
          <h2>Product details</h2>
          <p>{product.description}</p>
          <dl>
            <div><dt>Category</dt><dd>{product.subcategory ? `${product.category} · ${product.subcategory}` : product.category}</dd></div>
            <div><dt>Available colour</dt><dd>{product.colors.join(", ") || "Default"}</dd></div>
          </dl>
        </div>
        <div className="detail-key-features">
          <h2>Key features</h2>
          <ul>{product.features.map((feature) => <li key={feature}>{feature}</li>)}</ul>
        </div>
      </section>

      {relatedProducts.length > 0 && <section className="detail-related">
        <div className="detail-related-heading"><h2>Similar products</h2><Link to="/" search={{ category: "All products", q: "" }} hash="catalog">See all</Link></div>
        <div className="product-grid">{relatedProducts.map((item) => <ProductCard key={item.id} product={item} />)}</div>
      </section>}
    </main>
  );
}
