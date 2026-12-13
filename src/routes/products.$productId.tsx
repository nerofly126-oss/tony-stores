import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft, Check, Heart, ShoppingBag } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { ProductGrid } from "@/components/product-grid";
import { ProductPageSkeleton } from "@/components/page-skeletons";
import { formatPrice } from "@/lib/catalog";
import { loadProduct } from "@/lib/catalog.functions";
import { useProductCatalog, useUpdateProductCatalog } from "@/lib/product-catalog";
import { useCart } from "@/lib/cart";
import { useNotifications } from "@/lib/notifications";
import { toast } from "sonner";
import { useWishlist } from "@/lib/wishlist";

type ProductReview = { id: string; productId: string; productName: string; customerName: string; rating: number; comment: string; status: "pending" | "approved"; createdAt: string };
const reviewListSchema = z.object({ reviews: z.array(z.object({ id: z.string(), productId: z.string(), productName: z.string(), customerName: z.string(), rating: z.number(), comment: z.string(), status: z.enum(["pending", "approved"]), createdAt: z.string() })) });

async function fetchProductReviews(productId: string) {
  const response = await fetch(`/api/reviews?productId=${encodeURIComponent(productId)}`);
  if (!response.ok) throw new Error("Reviews could not be loaded.");
  return reviewListSchema.parse(await response.json()).reviews;
}

export const Route = createFileRoute("/products/$productId")({
  pendingMs: 100,
  pendingComponent: ProductPageSkeleton,
  loader: async ({ params }) => {
    const product = await loadProduct({ data: { productId: params.productId } });
    if (!product) throw notFound();
    return product;
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: "TONY STORES" },
      { name: "description", content: "Shop phones, PCs, gadgets and everyday tech accessories at TONY STORES." },
      { property: "og:title", content: "TONY STORES" },
      { property: "og:description", content: "Shop phones, PCs, gadgets and everyday tech accessories at TONY STORES." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: `https://tonystores.vercel.app/products/${loaderData?.id ?? ""}` },
      { property: "og:site_name", content: "TONY STORES" }, { property: "og:image", content: "https://tonystores.vercel.app/tony-stores-share-square.png" },
      { property: "og:image:type", content: "image/png" }, { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "1200" },
      { property: "og:image:alt", content: "TONY STORES logo" }, { name: "twitter:card", content: "summary" },
      { name: "twitter:image", content: "https://tonystores.vercel.app/tony-stores-share-square.png" },
    ],
  }),
  component: ProductDetail,
});

function ProductDetail() {
  const catalog = useProductCatalog();
  const updateCatalog = useUpdateProductCatalog();
  const product = Route.useLoaderData();
  const { add, ready } = useCart();
  const { addNotification } = useNotifications();
  const { isSaved, ready: wishlistReady, toggle } = useWishlist();
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const [color, setColor] = useState(product.colors[0] ?? "Default");
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [reviewName, setReviewName] = useState("");
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [reviewWebsite, setReviewWebsite] = useState("");
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewError, setReviewError] = useState("");
  const [reviewLoadError, setReviewLoadError] = useState(false);
  const [reviewSuccess, setReviewSuccess] = useState(false);
  const productImages = product.images?.length ? product.images.map((image) => image.url) : [product.image];
  const relatedProducts = catalog.filter((item) => item.id !== product.id).slice(0, 3);

  useEffect(() => {
    updateCatalog((current) => [...new Map([...current, product].map((item) => [item.id, item])).values()]);
  }, [product, updateCatalog]);

  useEffect(() => {
    let cancelled = false;
    fetchProductReviews(product.id).then((nextReviews) => {
      if (!cancelled) setReviews(nextReviews);
    }).catch((error: unknown) => {
      if (!cancelled) {
        console.error("Product reviews could not be loaded.", error);
        setReviewLoadError(true);
      }
    }).finally(() => {
      if (!cancelled) setReviewsLoading(false);
    });
    return () => { cancelled = true; };
  }, [product.id]);

  async function submitReview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setReviewSubmitting(true);
    setReviewError("");
    setReviewSuccess(false);
    try {
      const response = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId: product.id, customerName: reviewName, rating: reviewRating, comment: reviewComment, website: reviewWebsite }),
      });
      const result: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        const message = typeof result === "object" && result !== null && "error" in result && typeof result.error === "string" ? result.error : "Review could not be submitted.";
        throw new Error(message);
      }
      setReviewName("");
      setReviewComment("");
      setReviewSuccess(true);
      toast.success("Review sent for approval");
    } catch (error) {
      setReviewError(error instanceof Error ? error.message : "Review could not be submitted.");
    } finally {
      setReviewSubmitting(false);
    }
  }

  return (
    <main className="content-wrap product-detail-page">
      <Link className="back-link detail-back-link" aria-label="Back to products" title="Back to products" to="/" search={{ category: undefined, q: undefined }} hash="catalog">
        <span className="back-link-arrow"><ArrowLeft size={15} /></span>
      </Link>

      <div className="detail-grid">
        <div className="detail-gallery">
          <div className="detail-image-panel">
            <img className="detail-image" src={productImages[activeImageIndex] ?? product.image} alt={`${product.name}, view ${activeImageIndex + 1}`} />
          </div>
          <div className="detail-thumbnails" aria-label="Product image">
            {productImages.map((image, index) => <button className={`detail-thumbnail ${activeImageIndex === index ? "is-active" : ""}`} key={`${image}-${index}`} type="button" aria-label={`Show product photo ${index + 1}`} aria-pressed={activeImageIndex === index} onClick={() => setActiveImageIndex(index)}><img src={image} alt="" /></button>)}
          </div>
        </div>
        <section className="detail-copy" aria-labelledby="product-title">
          <p className="detail-category">{product.subcategory ?? product.category}</p>
          <h1 className="detail-title" id="product-title">{product.name}</h1>
          <button type="button" className={`detail-wishlist-button ${isSaved(product.id) ? "is-saved" : ""}`} disabled={!wishlistReady} aria-pressed={isSaved(product.id)} onClick={() => { const saved = isSaved(product.id); toggle(product.id); toast(saved ? "Removed from wishlist" : "Added to wishlist"); }}><Heart size={17} fill={isSaved(product.id) ? "currentColor" : "none"} />{isSaved(product.id) ? "Saved to wishlist" : "Add to wishlist"}</button>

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

      <section className="product-reviews" aria-labelledby="product-reviews-title">
        <div className="product-reviews-heading"><div><h2 id="product-reviews-title">Customer reviews</h2><p>Reviews are checked by the store before they appear.</p></div><span>{reviews.length} {reviews.length === 1 ? "review" : "reviews"}</span></div>
        {reviewsLoading ? <p className="product-reviews-state">Loading reviews…</p> : reviewLoadError ? <p className="product-reviews-state">Reviews are unavailable right now.</p> : reviews.length === 0 ? <p className="product-reviews-state">No approved reviews yet. Share your experience with this product.</p> : <div className="product-review-list">{reviews.map((review) => <article className="product-review" key={review.id}><div className="product-review-meta"><strong>{review.customerName}</strong><span aria-label={`${review.rating} out of 5 stars`}>{"★".repeat(review.rating)}{"☆".repeat(5 - review.rating)} <small>{review.rating}/5</small></span><time dateTime={review.createdAt}>{new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(review.createdAt))}</time></div><p>{review.comment}</p></article>)}</div>}
        <form className="product-review-form" onSubmit={submitReview}>
          <h3>Write a review</h3>
          <label>Your name<input required minLength={2} maxLength={60} value={reviewName} onChange={(event) => setReviewName(event.target.value)} /></label>
          <label>Rating<select value={reviewRating} onChange={(event) => setReviewRating(Number(event.target.value))}>{[5, 4, 3, 2, 1].map((rating) => <option key={rating} value={rating}>{rating} out of 5</option>)}</select></label>
          <label>Your review<textarea required minLength={10} maxLength={1200} rows={4} value={reviewComment} onChange={(event) => setReviewComment(event.target.value)} /></label>
          <label className="review-honeypot" aria-hidden="true">Website<input tabIndex={-1} autoComplete="off" value={reviewWebsite} onChange={(event) => setReviewWebsite(event.target.value)} /></label>
          {reviewError && <p className="admin-form-error" role="alert">{reviewError}</p>}
          {reviewSuccess && <p className="product-review-success" role="status">Thanks—your review is waiting for store approval.</p>}
          <Button className="review-submit-button" disabled={reviewSubmitting}>{reviewSubmitting ? "Sending review…" : "Submit review"}</Button>
        </form>
      </section>

      {relatedProducts.length > 0 && <section className="detail-related">
        <div className="detail-related-heading"><h2>Similar products</h2><Link to="/" search={{ category: undefined, q: undefined }} hash="catalog">See all</Link></div>
        <ProductGrid key={product.id} products={relatedProducts} />
      </section>}
    </main>
  );
}
